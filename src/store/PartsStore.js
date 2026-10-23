import { create } from 'zustand';

const usePartsStore = create((set) => ({
  cartCounter: {},
  partSerialChecksApiData: {},
  partsViewMode: 'list',
  lineStatusByKey: {},
  isSavingCart: false,
  setIsSavingCart: (isSavingCart) => set({ isSavingCart }),

  setLineStatus: (key, status) => set((state) => ({
    lineStatusByKey: { ...state.lineStatusByKey, [key]: status },
  })),

  setCartCounter: (payload) => set((state) => {
    const {
      part_number, description, manufacturer_description, operation, quantity,
      isChange, costMethod, net_price, quantity_on_hand, manufacturer_code, whscode, lineStatus,
    } = payload;

    const compositeKey = part_number + (whscode || '');
    const currentItem = state.cartCounter[compositeKey] || { count: 0, description };
    const currentQty = currentItem.count;

    if (operation === 'REMOVE') {
      const next = { ...state.cartCounter };
      delete next[compositeKey];
      return { cartCounter: next };
    }

    let newQty = currentQty;
    if (operation === 'ADD') newQty = 1;
    else if (operation === 'INC') newQty = currentQty + 1;
    else if (operation === 'DEC') newQty = Math.max(0, currentQty - 1);
    else if (operation === 'INPUT') newQty = Math.max(0, quantity);

    return {
      cartCounter: {
        ...state.cartCounter,
        [compositeKey]: {
          count: newQty,
          part_number: part_number ?? currentItem.part_number,
          description: description ?? currentItem.description,
          isChange: isChange ?? currentItem.isChange ?? false,
          costMethod: costMethod ?? currentItem.costMethod,
          net_price: net_price ?? currentItem.net_price,
          quantity_on_hand: quantity_on_hand ?? currentItem.quantity_on_hand,
          manufacturer_code: manufacturer_code ?? currentItem.manufacturer_code,
          manufacturer_description: manufacturer_description ?? currentItem.manufacturer_description,
          whscode: whscode ?? currentItem.whscode,
          lineStatus: lineStatus ?? currentItem.lineStatus,
        },
      },
    };
  }),

  handleBulkDataCartCounter: (payload) => set((state) => {
    if (payload?.type === 'RESET_CART') return { cartCounter: {}, partSerialChecksApiData: {}, lineStatusByKey: {} };
    if (payload?.type === 'BULK_DATA') {
      return { cartCounter: { ...state.cartCounter, ...payload.data } };
    }
    return {};
  }),

  setPartSerialChecksApiData: (payload) => set((state) => {
    const updated = typeof payload === 'function'
      ? payload(state.partSerialChecksApiData)
      : payload;
    return { partSerialChecksApiData: updated };
  }),

  setPartsViewMode: (mode) => set({ partsViewMode: mode }),

  // Bumped whenever a part is added to or deleted from a work order, from
  // wherever that happens (Parts Catalog, Registry tab, …). Registry lives in
  // a sibling TabView scene under the same screen as the Workflow tab, so
  // switching between them never fires navigation focus events — components
  // that need to react to parts changing (e.g. AddPartsComponent's checkbox)
  // subscribe to this signal instead of relying on focus.
  partsChangeSignal: { sono: null, nonce: 0 },
  notifyPartsChanged: (sono) => set((state) => ({
    partsChangeSignal: { sono, nonce: state.partsChangeSignal.nonce + 1 },
  })),

  pendingSerialUncheck: [],
  queueSerialUncheck: (items) => set((state) => ({
    pendingSerialUncheck: [
      ...state.pendingSerialUncheck,
      ...(Array.isArray(items) ? items : [items]),
    ],
  })),
  clearSerialUncheckQueue: () => set({ pendingSerialUncheck: [] }),
}));

export default usePartsStore;
