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

const currentUser = () => String(useLoginDetailsStore.getState()?.[Strings.EMPID] ?? '');

// Where this user left the assistant's button: the screen edge it sits on,
// its height above the bottom, and whether it is tucked half off the edge.
const FAB_POSITION_KEY = 'AI_FAB_POSITION';

const readFabPositions = async () => {
  try {
    const stored = JSON.parse((await AsyncStorage.getItem(FAB_POSITION_KEY)) || '{}');
    return stored && typeof stored === 'object' ? stored : {};
  } catch {
    return {};
  }
};

// The button's place and visibility, shared by the button and the Settings
// switch. `fabHidden` is not stored: a button dragged away comes back on the
// next launch, so nobody loses the assistant for good.
export const useAiFabStore = create((set, get) => ({
  // { side: 'left' | 'right', fromBottom: number, tucked: boolean } or null
  // (the default corner) - for `positionUser`.
  position: null,
  positionUser: null,
  fabHidden: false,
  setFabHidden: fabHidden => set({ fabHidden }),
  loadPosition: async () => {
    const user = currentUser();
    if (get().positionUser === user) return;
    const stored = (await readFabPositions())[user] ?? null;
    set({ position: stored, positionUser: user });
  },
  savePosition: async position => {
    const user = currentUser();
    set({ position, positionUser: user });
    const all = await readFabPositions();
    try {
      await AsyncStorage.setItem(FAB_POSITION_KEY, JSON.stringify({ ...all, [user]: position }));
    } catch {}
  },
}));

export const useAiAssistantStore = create(set => ({
  // Most recent last: going back from a pushed screen reveals the one below.
  contexts: [],
  register: context =>
    set(state => ({
      contexts: [...state.contexts.filter(c => c.key !== context.key), context],
    })),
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
