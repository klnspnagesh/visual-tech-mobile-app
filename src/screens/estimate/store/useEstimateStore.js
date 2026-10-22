import {create} from 'zustand';

// iOS stores downloaded ids as '41.0' while the API and navigation use 41; key both as '41'.
const toId = id => String(id).replace(/\.0+$/, '');

/**
 * Estimates kept in memory for the list / card / details screens.
 * Rows are the local `estimate` table rows, keyed by estimate_id (string).
 *
 * Separate from useWorkOrderListStore on purpose; the two get merged later if
 * the shapes converge.
 */
const useEstimateStore = create(set => ({
  estimatesById: {},
  estimateIds: [], // display order, newest first
  // True once the list was read from the local DB this session; after that,
  // creates/edits keep the store current (storeServerEstimate) without re-reading.
  hasLoaded: false,

  setEstimates: rows =>
    set({
      estimatesById: Object.fromEntries(rows.map(row => [toId(row.estimate_id), row])),
      estimateIds: rows.map(row => toId(row.estimate_id)),
      hasLoaded: true,
    }),

  upsertEstimate: row =>
    set(state => {
      const id = toId(row.estimate_id);
      return {
        estimatesById: {...state.estimatesById, [id]: row},
        estimateIds: state.estimateIds.includes(id)
          ? state.estimateIds
          : [id, ...state.estimateIds],
      };
    }),

  removeEstimate: estimateId =>
    set(state => {
      const id = toId(estimateId);
      const {[id]: _removed, ...rest} = state.estimatesById;
      const {[id]: _children, ...childrenById} = state.childrenById;
      return {
        estimatesById: rest,
        estimateIds: state.estimateIds.filter(existing => existing !== id),
        childrenById,
      };
    }),

  // Per estimate, what the card and Estimate Details show from its own tables
  // (counts, tags, memory board, primary contact, equipment):
  //   { [estimateId]: { data, row } } - row: the estimate row it was read for.
  // Filled / refreshed by data/estimateChildren (useEstimateChildren, refreshEstimateChildren).
  childrenById: {},

  setChildren: (estimateId, data, row) =>
    set(state => ({childrenById: {...state.childrenById, [toId(estimateId)]: {data, row}}})),

  resetEstimates: () =>
    set({estimatesById: {}, estimateIds: [], hasLoaded: false, childrenById: {}}),
}));

export default useEstimateStore;
