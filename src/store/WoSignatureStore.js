import { create } from 'zustand';
import { EventRegister } from 'react-native-event-listeners';
import {
  WO_SIGNATURE_UPDATED,
  getLatestWoSignature,
  readWoSignatures,
  resolveSignatureDataUrl,
  toWoId,
} from '../services/WoSignatureService';
import { MODAL_HANDOFF_DELAY } from '../services/StatusSignatureGate';

// Pre/post-work signatures of the work orders opened this session, keyed by
// work-order id (several assignments can share one WO):
//   byWoId[woId] = { status, settings, previousSettings, isCompletion, requiredStages,
//                    requiredStage, signatures: { pre, post }, loaded }
// `request` is the signature prompt currently open (rendered by WoSignatureHost):
//   { woId, sono, stage, mode: 'notice' | 'pad', existingUri, onResult, editable }

// One read per work order at a time; a call that lands mid-read re-reads once after.
const loadsInFlight = new Map();
// openWoSignature awaits the existing image before showing the pad; a newer open
// in that gap supersedes it, and its onResult is settled here.
let openToken = 0;
let pendingOnResult = null;

export const useWoSignatureStore = create((set, get) => ({
  byWoId: {},
  request: null,
  statusRejection: null,

  loadWoSignatures: (sono, status) => {
    const woId = toWoId(sono);
    if (!woId) return Promise.resolve();
    // A new status can require a different stage: back to "not checked yet" until re-read.
    // The old status's settings are kept — a completing status also needs what it required.
    const current = get().byWoId[woId];
    if (status !== undefined && current?.status !== status) {
      const previousSettings = current?.loaded ? current.settings : current?.previousSettings ?? null;
      set(state => ({
        byWoId: { ...state.byWoId, [woId]: { ...state.byWoId[woId], status, previousSettings, loaded: false } },
      }));
    }

    const running = loadsInFlight.get(woId);
    if (running) {
      running.again = true;
      return running.promise;
    }

    const job = { again: false };
    job.promise = (async () => {
      try {
        do {
          job.again = false;
          try {
            const { status: currentStatus, previousSettings } = get().byWoId[woId] || {};
            const result = await readWoSignatures(woId, currentStatus, previousSettings);
            set(state => ({
              byWoId: { ...state.byWoId, [woId]: { ...state.byWoId[woId], ...result, loaded: true } },
            }));
          } catch (error) {
            console.error('Error loading work order signatures:', error);
          }
        } while (job.again);
      } finally {
        loadsInFlight.delete(woId);
      }
    })();
    loadsInFlight.set(woId, job);
    return job.promise;
  },

  // Re-read a work order only if it has been opened — signature events for
  // work orders nobody is looking at cost nothing.
  refreshWoSignatures: sono => {
    const woId = toWoId(sono);
    if (woId && get().byWoId[woId]) return get().loadWoSignatures(woId);
    return Promise.resolve();
  },

  // Opens the pad on `stage`, preloaded with that stage's latest signature.
  // onResult(saved) settles once the pad closes. `editable` forces signing even
  // when the current status doesn't require the stage (the status-change gate).
  openWoSignature: async (sono, stage, { onResult, editable = false } = {}) => {
    const woId = toWoId(sono);
    if (!woId || !stage) {
      onResult?.(false);
      return;
    }
    // A prompt that is replaced counts as not signed.
    const token = ++openToken;
    get().request?.onResult?.(false);
    pendingOnResult?.(false);
    pendingOnResult = onResult || null;
    set({ request: null });

    let existingUri = null;
    try {
      existingUri = await resolveSignatureDataUrl(await getLatestWoSignature(woId, stage));
    } catch (error) {
      console.error('Error loading signature for stage:', error);
    }
    if (token !== openToken) return;
    pendingOnResult = null;
    set({ request: { woId, sono, stage, mode: 'pad', existingUri, onResult, editable } });
  },

  // The "this work order needs a signature first" notice for the required stage.
  promptWoSignatureRequired: sono => {
    const woId = toWoId(sono);
    const stage = get().byWoId[woId]?.requiredStage;
    if (!woId || !stage) return;
    set({ request: { woId, sono, stage, mode: 'notice' } });
  },

  closeWoSignature: (saved = false) => {
    const onResult = get().request?.onResult;
    set({ request: null });
    // Callers open their next modal from onResult; let this one finish closing first.
    if (onResult) setTimeout(() => onResult(saved), MODAL_HANDOFF_DELAY);
  },

  showStatusRejection: (sono, rejection) => {
    const woId = toWoId(sono);
    if (!woId || !rejection) return;
    set({ statusRejection: { woId, rejection } });
  },

  clearStatusRejection: () => set({ statusRejection: null }),

  resetWoSignatures: () => {
    openToken += 1;
    get().request?.onResult?.(false);
    pendingOnResult?.(false);
    pendingOnResult = null;
    set({ byWoId: {}, request: null, statusRejection: null });
  },
}));

// null until loaded, then whether the status's required signature is missing.
export const selectSignatureMissing = entry => {
  if (!entry?.loaded) return null;
  return entry.requiredStage ? !entry.signatures?.[entry.requiredStage] : false;
};

// A completed work order still missing a signature its completing status needs.
export const selectCompletionSignatureMissing = entry =>
  !!entry?.isCompletion && selectSignatureMissing(entry) === true;

export const reportStatusRejection = (sono, rejection, gate, showInModal) => {
  if (gate?.signed) {
    useWoSignatureStore.getState().showStatusRejection(sono, rejection);
    return;
  }
  showInModal(rejection);
};

export const useWoSignatureEntry = sono => useWoSignatureStore(state => state.byWoId[toWoId(sono)]);

export const useWoCompletionSignatureMissing = sono =>
  useWoSignatureStore(state => selectCompletionSignatureMissing(state.byWoId[toWoId(sono)]));

export const useWoSignatureMissing = sono =>
  useWoSignatureStore(state => {
    const woId = toWoId(sono);
    return woId ? selectSignatureMissing(state.byWoId[woId]) : false;
  });

EventRegister.addEventListener(WO_SIGNATURE_UPDATED, payload => {
  useWoSignatureStore.getState().refreshWoSignatures(payload?.sono);
});
