import {create} from 'zustand';

// '65.0' (iOS SQLite) and 65 (API) are the same proposal / estimate.
export const toId = id => String(id).replace(/\.0+$/, '');

/**
 * Proposal sections per estimate, in the Edit Proposals draft shape
 * ({ acceptInFull, sections }). Filled from the proposal table / API and the
 * line items API (see data/proposalData). The optional / customer-view flags
 * and acceptInFull live only here until the backend stores them.
 *
 * lineItemsByProposalId keeps the last loaded lines of each proposal, so a
 * section rebuilt from its proposal row (setSections) gets them back.
 */
const useProposalStore = create(set => ({
  proposalsByEstimateId: {},
  lineItemsByProposalId: {},

  saveProposal: (estimateId, {acceptInFull, sections}) =>
    set(state => ({
      proposalsByEstimateId: {
        ...state.proposalsByEstimateId,
        [toId(estimateId)]: {acceptInFull, sections},
      },
    })),

  /** Sections from the server; acceptInFull stays as it is. */
  setSections: (estimateId, sections) =>
    set(state => {
      const current = state.proposalsByEstimateId[toId(estimateId)];
      return {
        proposalsByEstimateId: {
          ...state.proposalsByEstimateId,
          [toId(estimateId)]: {acceptInFull: current?.acceptInFull ?? true, sections},
        },
      };
    }),

  /**
   * Line items from the server for one estimate: { [proposalId]: [lineItem] },
   * covering every proposal of the estimate (one without lines maps to []).
   * Replaces the lines of the estimate's sections that have a server id.
   */
  setLineItems: (estimateId, lineItemsByProposalId) =>
    set(state => {
      const current = state.proposalsByEstimateId[toId(estimateId)];
      const sections = (current?.sections ?? []).map(section =>
        section.proposalId != null
          ? {...section, lineItems: lineItemsByProposalId[toId(section.proposalId)] ?? []}
          : section,
      );
      return {
        lineItemsByProposalId: {...state.lineItemsByProposalId, ...lineItemsByProposalId},
        proposalsByEstimateId: current
          ? {...state.proposalsByEstimateId, [toId(estimateId)]: {...current, sections}}
          : state.proposalsByEstimateId,
      };
    }),

  /** A deleted estimate: drop its proposals and their loaded lines. */
  removeEstimateProposals: (estimateId, proposalIds = []) =>
    set(state => {
      const {[toId(estimateId)]: current, ...proposalsByEstimateId} = state.proposalsByEstimateId;
      const dropped = new Set([
        ...proposalIds.map(toId),
        ...(current?.sections ?? [])
          .filter(section => section.proposalId != null)
          .map(section => toId(section.proposalId)),
      ]);
      const lineItemsByProposalId = Object.fromEntries(
        Object.entries(state.lineItemsByProposalId).filter(([proposalId]) => !dropped.has(proposalId)),
      );
      return {proposalsByEstimateId, lineItemsByProposalId};
    }),

  resetProposals: () => set({proposalsByEstimateId: {}, lineItemsByProposalId: {}}),
}));

export default useProposalStore;
