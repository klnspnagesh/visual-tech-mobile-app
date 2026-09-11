import { create } from 'zustand';
import { normalizeId } from '../components/molecules/AttachmentUtils';

/**
 * Live progress of background attachment downloads, so the UI can show what the
 * downloader is doing instead of leaving it invisible.
 *
 * Keyed by normalized attachment id — a DB row carries the id as the TEXT
 * '46682.0' while the downloader is handed the number 46682, so both sides must
 * agree on the key or a component would never find its own download.
 *
 * Only the ORIGINAL file is tracked. Thumbnails finish in a single tick and
 * would just make the bar flicker.
 */
const useAttachmentDownloadStore = create(set => ({
  // { [normalizedId]: { percent, state: 'downloading' | 'failed', bytes } }
  progressById: {},

  startDownload: (attachmentId, expectedBytes = 0) =>
    set(state => {
      const key = normalizeId(attachmentId);
      if (key == null) return state;
      const bytes = Number(expectedBytes);
      return {
        progressById: {
          ...state.progressById,
          [key]: {
            percent: 0,
            state: 'downloading',
            bytes: Number.isFinite(bytes) ? bytes : 0,
          },
        },
      };
    }),

  setProgress: (attachmentId, percent) =>
    set(state => {
      const key = normalizeId(attachmentId);
      if (key == null) return state;
      const current = state.progressById[key];
      // Guard the arithmetic rather than trusting the caller: a non-finite value
      // here is what rendered as "NaN%" on the thumbnail badge.
      const numeric = Number(percent);
      if (!Number.isFinite(numeric)) return state;
      const rounded = Math.max(0, Math.min(100, Math.round(numeric)));
      // Skip no-op writes; the native module fires progress very frequently and
      // every store write re-renders every subscribed thumbnail.
      if (current?.percent === rounded && current?.state === 'downloading') return state;
      return {
        progressById: {
          ...state.progressById,
          [key]: { ...current, percent: rounded, state: 'downloading' },
        },
      };
    }),

  finishDownload: attachmentId =>
    set(state => {
      const key = normalizeId(attachmentId);
      if (key == null || !(key in state.progressById)) return state;
      const next = { ...state.progressById };
      delete next[key];
      return { progressById: next };
    }),

  failDownload: attachmentId =>
    set(state => {
      const key = normalizeId(attachmentId);
      if (key == null) return state;
      return {
        progressById: {
          ...state.progressById,
          [key]: { ...state.progressById[key], state: 'failed' },
        },
      };
    }),

  clearAll: () => set({ progressById: {} }),
}));

/** Selector for one attachment — returns undefined when nothing is downloading. */
export const selectDownloadProgress = attachmentId => state =>
  state.progressById[normalizeId(attachmentId)];

export default useAttachmentDownloadStore;
