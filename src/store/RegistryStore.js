import { create } from 'zustand';

const useRegistryStore = create((set) => ({
  RegistrycartCounter: {},
  RegistrypartSerialChecksApiData: {},

  RegistrySetCartCounter: (payload) => set((state) => {
    const { lineItemId, description, operation, quantity, isChange, costMethod, whscode, lineStatus } = payload;

    // A status pick only edits an existing line; never create a count-0 entry
    // (it would save as qtyshipped 0).
    if (operation === 'STATUS' && !state.RegistrycartCounter[lineItemId]) return {};

    const currentItem = state.RegistrycartCounter[lineItemId] || { count: 0, description };
    const currentQty = currentItem.count;

    if (operation === 'REMOVE') {
      const { [lineItemId]: _, ...rest } = state.RegistrycartCounter;
      return { RegistrycartCounter: rest };
    }

    let newQty = currentQty;
    if (operation === 'ADD') newQty = 1;
    else if (operation === 'INC') newQty = currentQty + 1;
    else if (operation === 'DEC') newQty = Math.max(0, currentQty - 1);
    else if (operation === 'INPUT') newQty = Math.max(0, quantity);
    else if (operation === 'STATUS') newQty = currentQty; // status-only edit, count unchanged

    const becomingChanged = (isChange ?? false) && !currentItem.isChange;
    const originalCount = becomingChanged ? currentQty : currentItem.originalCount;
    // Status is edited in place on the Registry (operation 'STATUS'), so it is
    // tracked like the count: a line is only unchanged when both match.
    const originalLineStatus = becomingChanged ? currentItem.lineStatus : currentItem.originalLineStatus;
    const newLineStatus = lineStatus ?? currentItem.lineStatus;

    const backToOriginal = originalCount !== undefined && newQty === originalCount && newLineStatus === originalLineStatus;
    const effectiveIsChange = backToOriginal ? false : (isChange ?? currentItem.isChange ?? false);

    return {
      RegistrycartCounter: {
        ...state.RegistrycartCounter,
        [lineItemId]: {
          count: newQty,
          description: description ?? currentItem.description,
          isChange: effectiveIsChange,
          costMethod: costMethod ?? currentItem.costMethod,
          // Kept through edits (set by BULK_DATA): the Parts Catalog matches
          // part + warehouse against these to count what the WO already has.
          part_number: currentItem.part_number,
          whscode: whscode ?? currentItem.whscode,
          lineStatus: newLineStatus,
          ...(effectiveIsChange && originalCount !== undefined ? { originalCount, originalLineStatus } : {}),
        },
      },
    };
  }),

  // Reverts a single line item's pending edit (used when the user discards an
  // in-progress change on just the item they're navigating away from), unlike
  // RESET_CART which reverts every changed item in the whole cart.
  RegistryRevertItem: (lineItemId) => set((state) => {
    const item = state.RegistrycartCounter[lineItemId];
    if (!item?.isChange) return {};
    if (item.originalCount === undefined) {
      const { [lineItemId]: _, ...rest } = state.RegistrycartCounter;
      return { RegistrycartCounter: rest };
    }
    const { originalCount, originalLineStatus, ...rest } = item;
    return {
      RegistrycartCounter: {
        ...state.RegistrycartCounter,
        [lineItemId]: { ...rest, count: originalCount, lineStatus: originalLineStatus, isChange: false },
      },
    };
  }),

  RegistryHandleBulkDataCartCounter: (payload) => set((state) => {
    if (payload?.type === 'RESET_CART') {
      const restored = Object.fromEntries(
        Object.entries(state.RegistrycartCounter)
          .map(([id, item]) => {
            if (!item.isChange) return [id, item];
            // item existed before and was modified → restore original count
            if (item.originalCount !== undefined) {
              const { originalCount, originalLineStatus, ...rest } = item;
              return [id, { ...rest, count: originalCount, lineStatus: originalLineStatus, isChange: false }];
            }
            // item was newly added → remove it
            return null;
          })
          .filter(Boolean)
      );
      return { RegistrycartCounter: restored };
    }
    if (payload?.type === 'COMMIT_CART') {
      // save succeeded → keep the new counts, just clear change-tracking
      // (unlike RESET_CART, which rolls counts back to their pre-edit value)
      const committed = Object.fromEntries(
        Object.entries(state.RegistrycartCounter).map(([id, item]) => {
          if (!item.isChange) return [id, item];
          const { originalCount, originalLineStatus, ...rest } = item;
          return [id, { ...rest, isChange: false }];
        })
      );
      return { RegistrycartCounter: committed };
    }
    if (payload?.type === 'BULK_DATA') {
      // return { RegistrycartCounter: { ...state.RegistrycartCounter, ...payload.data } };
      return { RegistrycartCounter: { ...payload.data } };
    }
    return {};
  }),

  RegistrySetPartSerialChecksApiData: (payload) => set((state) => {
    const updated = typeof payload === 'function'
      ? payload(state.RegistrypartSerialChecksApiData)
      : payload;
    return { RegistrypartSerialChecksApiData: updated };
  }),
}));

export default useRegistryStore;
