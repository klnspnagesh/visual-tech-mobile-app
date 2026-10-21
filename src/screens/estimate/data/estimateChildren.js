import {useEffect} from 'react';
import useEstimateStore from '../store/useEstimateStore';
import {fetchEstimateChildren} from '../../../sqlDatabase/LocalDbComponents/DbEstimateChildren';

/**
 * Per-estimate cache of what the card and Estimate Details show from the
 * estimate's own tables (counts, tags, memory board note, primary contact,
 * equipment), kept in useEstimateStore.childrenById - the estimate counterpart
 * of the work order list store's per-section data. Filled once when the card
 * shows; Details reads the same entry, so it opens already filled. Workflows and
 * the Registry (server data) are not in it.
 */

export const EMPTY_ESTIMATE_CHILDREN = Object.freeze({
  workflowCount: 0,
  equipmentCount: 0,
  mediaCount: 0,
  tags: [],
  memoryBoardNote: null,
  primaryContact: null,
  equipment: [],
});

// One read per estimate at a time; a refresh asked for during a read runs once it ends.
const readsInFlight = new Map();
const refreshQueued = new Set();

const readChildren = estimateId => {
  const id = String(estimateId);
  // The estimate row this read belongs to: a newer row (download / save) re-reads.
  const row = useEstimateStore.getState().estimatesById[id];
  const inFlight = readsInFlight.get(id);
  if (inFlight) {
    if (inFlight.row !== row) {
      refreshQueued.add(id);
    }
    return inFlight.read;
  }
  const read = fetchEstimateChildren(estimateId)
    .then(data => {
      // Skipped when the estimate was deleted meanwhile
      if (useEstimateStore.getState().estimatesById[id]) {
        useEstimateStore.getState().setChildren(id, data, row);
      }
    })
    .catch(error => console.error('Error reading estimate data:', error))
    .finally(() => {
      readsInFlight.delete(id);
      if (refreshQueued.delete(id)) {
        readChildren(estimateId);
      }
    });
  readsInFlight.set(id, {read, row});
  return read;
};

/**
 * Re-read one estimate's cache after a change to its tags, memory board, contact,
 * equipment, media or workflows. The screens keep showing the old values until
 * the new ones are in, so nothing flickers.
 */
export const refreshEstimateChildren = estimateId => {
  if (estimateId == null) {
    return Promise.resolve();
  }
  const id = String(estimateId);
  if (readsInFlight.has(id)) {
    refreshQueued.add(id); // that read may have started before the change
    return readsInFlight.get(id).read;
  }
  return readChildren(estimateId);
};

/**
 * The cached values for one estimate (EMPTY_ESTIMATE_CHILDREN until the first
 * read). Reads when there is no entry yet, or when the estimate row was replaced
 * since (login download, edit); otherwise renders straight from the cache.
 */
export const useEstimateChildren = estimateId => {
  const id = String(estimateId);
  const entry = useEstimateStore(state => state.childrenById[id]);
  const row = useEstimateStore(state => state.estimatesById[id]);
  const stale = !entry || (row && entry.row !== row);

  useEffect(() => {
    if (estimateId != null && row && stale) {
      readChildren(estimateId);
    }
  }, [estimateId, row, stale]);

  return entry?.data ?? EMPTY_ESTIMATE_CHILDREN;
};
