import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { EventRegister } from 'react-native-event-listeners';
import { getWorkOrderStepNotes } from '../../sqlDatabase/LocalDbComponents/DbNotes';
import { useWebSocket } from '../WebSocket/WebSocketContext';
import { MathTruncStringHandler } from '../../components/MathTruncHandler';
import { notesTagsTypes } from '../../utils/constants';

export const WO_STEP_NOTES_UPDATED = 'WO_STEP_NOTES_UPDATED';

export const isStepNote = note => Number(note?.reference_type) === notesTagsTypes.work_order_step;

export const stepNoteLabel = note =>
  [note?.workflow_name, note?.step_name].filter(Boolean).join(' › ');

export const emitStepNotesUpdated = sono => EventRegister.emit(WO_STEP_NOTES_UPDATED, { sono });

const isNumericNoteId = noteId => /^\d+(\.0+)?$/.test(String(noteId ?? ''));

export const compareNotesNewestFirst = (a, b) => {
  const aSynced = isNumericNoteId(a?.note_id);
  const bSynced = isNumericNoteId(b?.note_id);
  if (aSynced !== bSynced) return aSynced ? 1 : -1;
  if (!aSynced) {
    return new Date(b?.modified_date || b?.created_date || 0) - new Date(a?.modified_date || a?.created_date || 0);
  }
  return Number(b.note_id) - Number(a.note_id);
};

const useWoStepNotes = (sono, enabled = true) => {
  const [stepNotes, setStepNotes] = useState([]);
  const { getFlagForSocketRender } = useWebSocket();

  const reload = useCallback(async () => {
    if (!sono || !enabled) {
      setStepNotes([]);
      return;
    }
    try {
      setStepNotes(await getWorkOrderStepNotes(sono));
    } catch (error) {
      console.error('Error loading work order step notes:', error);
    }
  }, [sono, enabled]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  useEffect(() => {
    const listener = EventRegister.addEventListener(WO_STEP_NOTES_UPDATED, payload => {
      if (!payload?.sono || String(MathTruncStringHandler(payload.sono)) === String(MathTruncStringHandler(sono))) {
        reload();
      }
    });
    return () => EventRegister.removeEventListener(listener);
  }, [reload, sono]);

  useEffect(() => {
    const { workOrderData } = getFlagForSocketRender();
    const entries = Array.isArray(workOrderData) ? workOrderData : workOrderData ? [workOrderData] : [];
    const touchesStepNote = entries.some(
      entry => entry?.tableName === 'note' && (entry?.objects || []).some(isStepNote),
    );
    if (touchesStepNote) {
      reload();
    }
  }, [getFlagForSocketRender, reload]);

  return { stepNotes, reload };
};

export default useWoStepNotes;
