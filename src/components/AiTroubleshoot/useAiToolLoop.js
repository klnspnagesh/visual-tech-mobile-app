// The device side of the AI's tool calls. The AI runs on the server; when it
// needs something only this device has (its SQLite data, including edits not
// yet synced) or wants to change a record, its reply carries `tool_calls`:
//
//   - read tools run straight away and their results go back to the AI, which
//     may ask for more (up to MAX_TOOL_ROUNDS) before it answers;
//   - actions are shown in the conversation as a card and wait for the
//     technician: nothing changes until they tap Approve, and an approved
//     action goes through the app's own save path, so it syncs like any edit.
//
// Every tool is permission-gated (tools/index.js) and only the ones this user
// may use are offered to the AI. The server is expected to apply the same keys.

import { useCallback, useRef, useState } from 'react';
import { sendTroubleshootToolResults } from '../../services/AIServices';
import { availableToolSpecs, findTool, runReadTool, describeAction, runAction } from './tools';

// Lookups the AI may chain before it has to answer. Each round is a round trip
// to the server and a model call.
const MAX_TOOL_ROUNDS = 6;

export const AiActionStatus = {
  PENDING: 'pending',
  RUNNING: 'running',
  DONE: 'done',
  FAILED: 'failed',
  REJECTED: 'rejected',
  // The conversation moved on before the technician decided.
  EXPIRED: 'expired',
};

const useAiToolLoop = ({ setChatMessages, setChatBusy, setChatError, getContext, onReply }) => {
  // What the busy line says while the device looks things up.
  const [toolStatus, setToolStatus] = useState('');
  // Actions waiting for the technician, by tool call id, with the read results
  // from the same round (they all go back to the AI together).
  const pendingRound = useRef(null);

  const toolSpecs = useCallback(() => availableToolSpecs(), []);

  const updateAction = useCallback(
    (toolCallId, patch) =>
      setChatMessages(prev =>
        prev.map(m =>
          (m.actions || []).some(a => a.tool_call_id === toolCallId)
            ? { ...m, actions: m.actions.map(a => (a.tool_call_id === toolCallId ? { ...a, ...patch } : a)) }
            : m,
        ),
      ),
    [setChatMessages],
  );

  // Shows one AI response, runs what it asked for, and keeps going until it
  // answers or waits on the technician. `data` is a chat or tool_results
  // response.
  const handleResponse = useCallback(
    async (data, sessionId, round = 0) => {
      const calls = Array.isArray(data?.tool_calls) ? data.tool_calls : [];
      const actionCalls = calls.filter(c => findTool(c?.name)?.kind === 'action');
      const readCalls = calls.filter(c => !actionCalls.includes(c));

      // An action this user may not take, or with arguments that do not hold
      // up, is shown already refused and answered without waiting.
      const actions = await Promise.all(
        actionCalls.map(async call => {
          const card = await describeAction(call, getContext());
          return {
            tool_call_id: call.id,
            name: call.name,
            args: call.arguments || {},
            title: card.title,
            lines: card.lines || [],
            status: card.blocked ? AiActionStatus.FAILED : AiActionStatus.PENDING,
            error: card.blocked || '',
          };
        }),
      );
      const blockedResults = actions
        .filter(a => a.status === AiActionStatus.FAILED)
        .map(a => ({ tool_call_id: a.tool_call_id, name: a.name, ok: false, status: a.status, error: a.error }));
      const waitingActions = actions.filter(a => a.status === AiActionStatus.PENDING);

      if (data?.reply || actions.length) {
        setChatMessages(prev => [
          ...prev,
          {
            message_id: data?.message_id ?? `tool-${Date.now()}`,
            role: 'model',
            content: data?.reply || '',
            links: data?.links || [],
            actions,
            estimated_cost_usd: data?.usage?.estimated_cost_usd,
          },
        ]);
      }
      onReply?.(data);
      if (calls.length === 0) return true;

      if (round >= MAX_TOOL_ROUNDS) {
        // Answer every call so the server is not left waiting on one, and
        // tell the AI to answer with what it has.
        const results = calls.map(call => ({
          tool_call_id: call.id,
          name: call.name,
          ok: false,
          error: 'Too many lookups for one question. Answer with what you have.',
        }));
        return submit(sessionId, results, round);
      }

      // The input stays locked from the lookups through the AI's answer.
      setChatBusy(true);
      if (readCalls.length) setToolStatus('Looking up your data…');
      const readResults = await Promise.all(readCalls.map(call => runReadTool(call, getContext())));
      setToolStatus('');

      if (waitingActions.length) {
        setChatBusy(false);
        pendingRound.current = {
          sessionId,
          round,
          readResults: [...readResults, ...blockedResults],
          results: {},
          waiting: new Set(waitingActions.map(a => a.tool_call_id)),
        };
        return true;
      }
      return submit(sessionId, [...readResults, ...blockedResults], round);
    },
    // submit is declared below and only read when called.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [getContext, onReply, setChatMessages],
  );

  const submit = useCallback(
    async (sessionId, results, round) => {
      setChatBusy(true);
      setChatError('');
      const response = await sendTroubleshootToolResults({
        troubleshootSessionId: sessionId,
        results,
        tools: availableToolSpecs(),
      });
      setChatBusy(false);
      if (!response.success) {
        setChatError(response.error);
        return false;
      }
      return handleResponse(response.data, sessionId, round + 1);
    },
    [handleResponse, setChatBusy, setChatError],
  );

  // The technician's answer on an action card. Approve runs it; either way
  // the outcome goes back to the AI once every action of that round is
  // decided.
  const decideAction = useCallback(
    async (action, approve) => {
      if (!action || action.status !== AiActionStatus.PENDING) return;
      let result;
      if (!approve) {
        updateAction(action.tool_call_id, { status: AiActionStatus.REJECTED });
        result = {
          tool_call_id: action.tool_call_id,
          name: action.name,
          ok: false,
          status: AiActionStatus.REJECTED,
          error: 'The technician rejected this change.',
        };
      } else {
        updateAction(action.tool_call_id, { status: AiActionStatus.RUNNING });
        const outcome = await runAction({ id: action.tool_call_id, name: action.name, arguments: action.args }, getContext());
        updateAction(action.tool_call_id, {
          status: outcome.ok ? AiActionStatus.DONE : AiActionStatus.FAILED,
          error: outcome.ok ? '' : outcome.error,
        });
        result = { ...outcome, status: outcome.ok ? AiActionStatus.DONE : AiActionStatus.FAILED };
      }

      const pending = pendingRound.current;
      if (pending?.waiting.has(action.tool_call_id)) {
        pending.results[action.tool_call_id] = result;
        pending.waiting.delete(action.tool_call_id);
        if (pending.waiting.size > 0) return;
        pendingRound.current = null;
        await submit(pending.sessionId, [...pending.readResults, ...Object.values(pending.results)], pending.round);
        return;
      }
      // An action from a conversation reopened later has no round in memory:
      // its outcome goes back on its own.
      const sessionId = getContext()?.sessionId;
      if (sessionId) await submit(sessionId, [result], 0);
    },
    [getContext, submit, updateAction],
  );

  // A new message from the technician moves on from any undecided action: it
  // is reported to the AI as expired rather than left hanging.
  const expirePending = useCallback(() => {
    const pending = pendingRound.current;
    if (!pending) return [];
    pendingRound.current = null;
    const expired = [...pending.waiting].map(id => {
      updateAction(id, { status: AiActionStatus.EXPIRED });
      return { tool_call_id: id, ok: false, status: AiActionStatus.EXPIRED, error: 'The technician moved on without deciding.' };
    });
    return [...pending.readResults, ...Object.values(pending.results), ...expired];
  }, [updateAction]);

  return { toolSpecs, handleResponse, decideAction, expirePending, toolStatus };
};

export default useAiToolLoop;
