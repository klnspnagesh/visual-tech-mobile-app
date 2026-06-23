import { create } from 'zustand';

const useRegistryStore = create((set) => ({
  RegistrycartCounter: {},
  RegistrypartSerialChecksApiData: {},

  RegistrySetCartCounter: (payload) => set((state) => {
    const { lineItemId, description, operation, quantity, isChange, costMethod, whscode } = payload;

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

    return {
      RegistrycartCounter: {
        ...state.RegistrycartCounter,
        [lineItemId]: {
          count: newQty,
          description: description ?? currentItem.description,
          isChange: isChange ?? currentItem.isChange ?? false,
          costMethod: costMethod ?? currentItem.costMethod,
          whscode: whscode ?? currentItem.whscode,
        },
      },
    };
  }),

  RegistryHandleBulkDataCartCounter: (payload) => set((state) => {
    if (payload?.type === 'RESET_CART') return { RegistrycartCounter: {} };
    if (payload?.type === 'BULK_DATA') {
      return { RegistrycartCounter: { ...state.RegistrycartCounter, ...payload.data } };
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
