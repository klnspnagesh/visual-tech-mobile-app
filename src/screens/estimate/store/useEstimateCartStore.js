import {create} from 'zustand';

const toId = id => String(id);

/**
 * An estimate's Registry cart, as loaded from the line items API (see
 * data/proposalData loadEstimateLineItems): every proposal's lines plus the
 * items added to the cart directly.
 *   cartByEstimateId: { [estimateId]: [entry] }  (entry shape: store/estimateCartModel)
 */
const useEstimateCartStore = create(set => ({
  cartByEstimateId: {},

  setCart: (estimateId, entries) =>
    set(state => ({cartByEstimateId: {...state.cartByEstimateId, [toId(estimateId)]: entries}})),

  /** A deleted estimate: drop its cart. */
  removeCart: estimateId =>
    set(state => {
      const {[toId(estimateId)]: _removed, ...rest} = state.cartByEstimateId;
      return {cartByEstimateId: rest};
    }),

  resetEstimateCarts: () => set({cartByEstimateId: {}}),
}));

export default useEstimateCartStore;
