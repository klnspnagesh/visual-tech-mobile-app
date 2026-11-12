// What the floating AI assistant is about right now. A screen that has
// something for the AI to read (a work order, a piece of equipment) registers
// it while it is focused and removes it when it loses focus; the assistant
// follows the most recently registered one. No registration, no button.

import { useCallback } from 'react';
import { create } from 'zustand';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLoginDetailsStore } from './globalStore';
import Strings from '../utils/Strings';

// The records this user opened lately, newest first, so the assistant can
// find "the work order I looked at this morning". Ids only: the server reads
// the records themselves, with the user's permissions.
const RECENT_RECORDS_KEY = 'AI_RECENT_RECORDS';
const RECENT_RECORDS_LIMIT = 10;
const currentUser = () => String(useLoginDetailsStore.getState()?.[Strings.EMPID] ?? '');

const recentRecordOf = context => {
  if (context?.scope === 'workOrder' && context.workOrderId) return { type: 'work_order', id: context.workOrderId };
  if (context?.scope === 'equipment' && context.equipmentList?.[0]?.equipment_id)
    return { type: 'equipment', id: context.equipmentList[0].equipment_id };
  if (context?.scope === 'customer' && context.customerId) return { type: 'customer', id: context.customerId };
  return null;
};

const readRecentRecords = async () => {
  try {
    const stored = JSON.parse((await AsyncStorage.getItem(RECENT_RECORDS_KEY)) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
};

const rememberRecentRecord = async context => {
  const record = recentRecordOf(context);
  const id = Math.trunc(Number(record?.id));
  if (!record || !(id > 0)) return;
  const user = currentUser();
  const kept = (await readRecentRecords()).filter(r => !(r.user === user && r.type === record.type && r.id === id));
  const mine = kept.filter(r => r.user === user).slice(0, RECENT_RECORDS_LIMIT - 1);
  const others = kept.filter(r => r.user !== user);
  const next = [{ type: record.type, id, viewed_at: new Date().toISOString(), user }, ...mine, ...others];
  try {
    await AsyncStorage.setItem(RECENT_RECORDS_KEY, JSON.stringify(next));
  } catch {}
};

// This user's recently opened records, for a chat message.
export const getRecentRecords = async () => {
  const user = currentUser();
  return (await readRecentRecords())
    .filter(r => r.user === user)
    .slice(0, RECENT_RECORDS_LIMIT)
    .map(({ type, id, viewed_at }) => ({ type, id, viewed_at }));
};

// The button's place and visibility, shared by the button and the Settings
// switch. Neither is stored: each launch starts with the button shown in its
// default corner, and so does showing it again after it was hidden.
export const useAiFabStore = create(set => ({
  // { side: 'left' | 'right', fromBottom: number, tucked: boolean }, or null
  // for the default corner.
  position: null,
  fabHidden: false,
  handleFromBottom: null,
  setFabHidden: fabHidden => set({ fabHidden, position: null }),
  setPosition: position => set({ position }),
  setHandleFromBottom: handleFromBottom => set({ handleFromBottom }),
  // Shown again at `position` (from the edge handle).
  showFabAt: position => set({ fabHidden: false, position }),
}));

export const useAiAssistantStore = create(set => ({
  // Most recent last: going back from a pushed screen reveals the one below.
  contexts: [],
  register: context => {
    rememberRecentRecord(context);
    set(state => ({
      contexts: [...state.contexts.filter(c => c.key !== context.key), context],
    }));
  },
  unregister: key =>
    set(state => ({ contexts: state.contexts.filter(c => c.key !== key) })),
}));

export const useCurrentAiContext = () =>
  useAiAssistantStore(state => state.contexts[state.contexts.length - 1] ?? null);

// For screens: register `context` while focused and `enabled`. `context.key`
// identifies the record; a new key starts a new assistant session.
//   scope: 'workOrder' | 'equipment' - where conversations and their files
//          belong (the work order, or the equipment record).
export const useRegisterAiContext = (context, enabled) => {
  const register = useAiAssistantStore(state => state.register);
  const unregister = useAiAssistantStore(state => state.unregister);
  const key = context?.key;
  // Re-register when the data behind the context changes (equipment loads
  // after the first render, for example, and a work order created moments
  // ago reaches the list store - and so the screen - after it opened). The
  // work order fields are the ones the AI reads.
  const wo = context?.workOrder;
  const signature = JSON.stringify([
    key,
    context?.scope,
    context?.workOrderId,
    (context?.equipmentList || []).map(e => e?.equipment_id),
    wo
      ? [wo.description, wo.reason, wo.work_comment, wo.call_type_code, wo.work_order_type, wo.status]
      : null,
  ]);
  useFocusEffect(
    useCallback(() => {
      if (!enabled || !key) return undefined;
      register(context);
      return () => unregister(key);
      // `context` is captured fresh whenever `signature` changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, signature, register, unregister]),
  );
};
