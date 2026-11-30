import { create } from 'zustand';
import { EventRegister } from 'react-native-event-listeners';
import {
  WO_SIGNATURE_UPDATED,
  fetchWoSignatureFromServer,
  getLatestWoSignature,
  getWoRequiredSignatureStages,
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

// A required signature missing from SQLite may still be on the server (logout
// clears the local DB, and the login sync doesn't bring signatures back). Ask the
// server once per work order and stage per login before reporting it missing.
// `${woId}:${stageKey}` -> { promise, settled }. Offline or failed checks are
// dropped so the next open asks again.
export const SERVER_CHECK_TIMEOUT_MS = 6000;
const serverChecks = new Map();
// Bumped on logout: a check or prefetch started before it saves nothing and stops.
let session = 0;

const checkStageOnServer = (woId, stageKey) => {
  const key = `${woId}:${stageKey}`;
  const existing = serverChecks.get(key);
  if (existing) return existing.promise;

  const check = { settled: false };
  const checkSession = session;
  check.promise = fetchWoSignatureFromServer(woId, stageKey, { isCurrent: () => checkSession === session })
    .then(found => {
      if (found === null && serverChecks.get(key) === check) serverChecks.delete(key);
      // Re-read: joins a load that is waiting on this, or refreshes the open
      // work order if the answer came after the wait timed out.
      if (found) EventRegister.emit(WO_SIGNATURE_UPDATED, { sono: woId });
      return found;
    })
    .catch(error => {
      if (serverChecks.get(key) === check) serverChecks.delete(key);
      console.warn('[WoSignatureStore] server signature check failed', error?.message);
      return false;
    })
    .finally(() => {
      check.settled = true;
    });
  serverChecks.set(key, check);
  return check.promise;
};

// Required stages the local read found no signature for and the server hasn't answered yet.
const stagesToCheckOnServer = (woId, result) => {
  const stages = result?.isCompletion ? result?.requiredStages || [] : [result?.requiredStage];
  return stages.filter(
    stageKey => stageKey && !result?.signatures?.[stageKey] && !serverChecks.get(`${woId}:${stageKey}`)?.settled,
  );
};

// Login prefetch, so a work order signed before logout still shows as signed if
// the device goes offline before its Details page is opened.
export const PREFETCH_BATCH_SIZE = 3;

// The required stages this work order has no local signature for and the server hasn't answered.
const stagesToPrefetch = async woId => {
  const stages = await getWoRequiredSignatureStages(woId);
  const missing = [];
  for (const stageKey of stages) {
    if (serverChecks.get(`${woId}:${stageKey}`)?.settled) continue;
    if (!(await getLatestWoSignature(woId, stageKey))) missing.push(stageKey);
  }
  return missing;
};

// Resolves to false when the device turned out to be offline.
const prefetchOne = async woId => {
  try {
    const stages = await stagesToPrefetch(woId);
    const results = await Promise.all(stages.map(stageKey => checkStageOnServer(woId, stageKey)));
    return !results.includes(null);
  } catch (error) {
    console.warn('[WoSignatureStore] signature prefetch failed', woId, error?.message);
    return true;
  }
};

const waitAtMost = (promise, ms) => {
  let timer;
  return Promise.race([
    promise,
    new Promise(resolve => {
      timer = setTimeout(resolve, ms);
    }),
  ]).finally(() => clearTimeout(timer));
};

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
            const serverStages = stagesToCheckOnServer(woId, result);
            if (serverStages.length) {
              const foundOnServer = await waitAtMost(
                Promise.all(serverStages.map(stageKey => checkStageOnServer(woId, stageKey)))
                  .then(results => results.some(Boolean)),
                SERVER_CHECK_TIMEOUT_MS,
              );
              // The server had it: re-read before reporting anything, so the pad
              // never flashes up. Its answer is settled now, so this can't loop.
              if (foundOnServer || job.again) {
                job.again = true;
                continue;
              }
            }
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

  // Background, after login: pulls the required signatures of these work orders
  // that aren't on the device yet. A few at a time; stops when offline or on logout.
  prefetchWoSignatures: async sonos => {
    const startedIn = session;
    const woIds = [...new Set((Array.isArray(sonos) ? sonos : []).map(toWoId).filter(Boolean))];
    for (let i = 0; i < woIds.length; i += PREFETCH_BATCH_SIZE) {
      if (startedIn !== session) return;
      const online = await Promise.all(woIds.slice(i, i + PREFETCH_BATCH_SIZE).map(prefetchOne));
      if (online.includes(false)) return;
    }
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
    serverChecks.clear();
    session += 1;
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
