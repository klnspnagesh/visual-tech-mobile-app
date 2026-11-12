import {
  deactivateProposal,
  fetchProposalsByEstimate,
  upsertProposals,
} from '../../../sqlDatabase/LocalDbComponents/DbProposal';
import {
  LINE_ITEM_REFERENCE_TYPE,
  deleteLineItemsAsync,
  deleteProposalAsync,
  getLineItemsAsync,
  getProposalsAsync,
  saveLineItemsAsync,
  saveProposalAsync,
} from '../../../services/ProposalService';
import {generateUuidV32} from '../../../services/Uuid';
import useProposalStore, {toId as toProposalStoreId} from '../store/useProposalStore';
import useEstimateCartStore from '../store/useEstimateCartStore';
import {
  lineItemsChanged,
  needsProposalSave,
  proposalSectionKey,
  removedLineItemIds,
  toLineItem,
  toLineItemRequest,
  toProposalRequestData,
  toProposalSection,
} from '../store/proposalModel';
import {toCartEntry, toCartLineItemRequests} from '../store/estimateCartModel';
import {sumLineItems} from '../proposals/proposalTotals';

/** Put stored rows into the store, keeping what only lives in memory (flags) and the loaded lines. */
const applyRows = (estimateId, rows) => {
  const {proposalsByEstimateId, lineItemsByProposalId} = useProposalStore.getState();
  const current = proposalsByEstimateId[toProposalStoreId(estimateId)]?.sections ?? [];
  const currentByKey = new Map(current.map(section => [section.key, section]));
  useProposalStore
    .getState()
    .setSections(
      estimateId,
      rows.map(row =>
        toProposalSection(
          row,
          currentByKey.get(proposalSectionKey(row.proposal_id)),
          lineItemsByProposalId[toProposalStoreId(row.proposal_id)],
        ),
      ),
    );
};

/**
 * An estimate's line items (GET /Proposal/LineItems, estimate reference): the
 * whole Registry cart into useEstimateCartStore, and each proposal's lines into
 * its section. Resolves true when loaded; never throws.
 */
const fetchEstimateLineItems = estimateId =>
  getLineItemsAsync({
    referenceType: LINE_ITEM_REFERENCE_TYPE.ESTIMATE,
    referenceId: estimateId,
  });

/** Line items (getLineItemsAsync result) into the cart and the proposal sections. */
const applyLineItems = (estimateId, result) => {
  if (!result.success) {
    return false;
  }
  useEstimateCartStore.getState().setCart(estimateId, result.data.map(toCartEntry));

  // Every known proposal of the estimate gets an entry, so one whose lines
  // were all removed does not keep showing its old ones.
  const byProposalId = {};
  const sections = useProposalStore.getState().proposalsByEstimateId[toProposalStoreId(estimateId)]?.sections ?? [];
  sections.forEach(section => {
    if (section.proposalId != null) {
      byProposalId[toProposalStoreId(section.proposalId)] = [];
    }
  });
  result.data.forEach(row => {
    if (row.proposal_id != null) {
      const id = toProposalStoreId(row.proposal_id);
      byProposalId[id] = [...(byProposalId[id] ?? []), toLineItem(row)];
    }
  });
  useProposalStore.getState().setLineItems(estimateId, byProposalId);
  return true;
};

export const loadEstimateLineItems = async estimateId =>
  applyLineItems(estimateId, await fetchEstimateLineItems(estimateId));

// One load per estimate at a time: Estimate Details starts it on open and the
// Registry tab asks again when it mounts; both get the same promise.
const loadsInFlight = new Map();

/**
 * An estimate's proposals and Registry cart. The local proposal rows show at
 * once (offline too); GET /CommonIntegrations/Proposal and GET
 * /CommonIntegrations/Proposal/LineItems run together - the cart shows as soon as
 * its lines arrive, and each proposal gets its lines once both are in.
 */
export const loadProposals = estimateId => {
  const key = String(estimateId);
  if (!loadsInFlight.has(key)) {
    const load = runLoadProposals(estimateId).finally(() => loadsInFlight.delete(key));
    loadsInFlight.set(key, load);
  }
  return loadsInFlight.get(key);
};

const runLoadProposals = async estimateId => {
  const proposalsRequest = getProposalsAsync(estimateId);
  const lineItemsRequest = fetchEstimateLineItems(estimateId);

  try {
    applyRows(estimateId, await fetchProposalsByEstimate(estimateId));
  } catch (error) {
    console.error('Error loading proposals from local DB:', error);
  }

  // The cart does not need the proposals: show it as soon as its lines arrive.
  lineItemsRequest.then(lines => {
    if (lines.success) {
      useEstimateCartStore.getState().setCart(estimateId, lines.data.map(toCartEntry));
    }
  });

  const result = await proposalsRequest;
  if (result.success) {
    try {
      await upsertProposals(result.data);
      applyRows(estimateId, await fetchProposalsByEstimate(estimateId));
    } catch (error) {
      // e.g. the proposal table is not in this device's schema yet: still show them.
      console.error('Error storing proposals:', error);
      applyRows(
        estimateId,
        result.data
          .filter(row => row.active !== false)
          .sort((a, b) => String(a.created_date).localeCompare(String(b.created_date))),
      );
    }
  }

  // Every proposal is in the store now, so one whose lines were all removed is cleared too
  applyLineItems(estimateId, await lineItemsRequest);
};

/** POST the proposal header; resolves { success, row } or { success: false, message }. */
const saveProposalHeader = async (section, estimateId) => {
  const uuid = await generateUuidV32();
  const result = await saveProposalAsync({data: toProposalRequestData(section, estimateId), uuid});
  if (!result.success) {
    return result;
  }
  try {
    await upsertProposals([result.data]);
  } catch (error) {
    // Saved on the server; the next load writes it locally.
    console.error('Error storing saved proposal:', error);
  }
  return {success: true, row: result.data};
};

/** Section with the server's lines; the total follows them. */
const withServerLines = (section, rows) => {
  const lineItems = rows.map(toLineItem);
  return {...section, lineItems, grossAmount: sumLineItems(lineItems)};
};

/**
 * Create / update one section on the server: the proposal header when it is
 * new or its name / total changed, then its line items when they changed
 * against `savedSection` (the section as last saved; undefined for a new one):
 * every line is sent (adds + updates, in the shown order), then removed lines
 * are deleted.
 *
 * Resolves { success: true, section } - section rebuilt from the server - or
 * { success: false, message, section?, savedSection? }. When part of the save
 * went through, `section` is what to show now and `savedSection` what the server
 * holds, so saving again only sends what is still missing.
 */
export const saveProposalSection = async (section, estimateId, savedSection) => {
  let saved = section;
  if (needsProposalSave(section, savedSection)) {
    const header = await saveProposalHeader(section, estimateId);
    if (!header.success) {
      return header;
    }
    saved = toProposalSection(header.row, section, section.lineItems);
  }

  if (!lineItemsChanged(section, savedSection)) {
    return {success: true, section: saved};
  }

  // Server state if the lines below fail: the header saved, the old lines kept.
  const headerOnly = {...saved, lineItems: savedSection?.lineItems ?? []};

  let serverRows = null;
  if (saved.lineItems.length > 0) {
    const result = await saveLineItemsAsync({
      referenceType: LINE_ITEM_REFERENCE_TYPE.PROPOSAL,
      referenceId: saved.proposalId,
      items: saved.lineItems.map(toLineItemRequest),
    });
    if (!result.success) {
      return {success: false, message: result.message, section: saved, savedSection: headerOnly};
    }
    serverRows = result.data?.line_items ?? [];
  }

  const removedIds = removedLineItemIds(section, savedSection);
  if (removedIds.length > 0) {
    const result = await deleteLineItemsAsync(removedIds);
    if (!result.success) {
      // Not deleted: show what the server has, so the removed lines come back.
      // With no lines left to save, that is the old lines that were to be removed.
      const shown = serverRows
        ? withServerLines(saved, serverRows)
        : {...headerOnly, grossAmount: sumLineItems(headerOnly.lineItems)};
      return {success: false, message: result.message, section: shown, savedSection: shown};
    }
  }

  const removed = new Set(removedIds);
  return {
    success: true,
    section: withServerLines(saved, (serverRows ?? []).filter(row => !removed.has(row.line_item_id))),
  };
};

/**
 * A section removed in Edit Proposals (on Save): delete it on the server with all
 * its line items - parts, labor, flat rate, misc - (DELETE /Proposal; the proposal
 * is switched off) and hide it in the local table.
 * Resolves { success } / { success: false, message }.
 */
export const deleteProposalSection = async section => {
  const result = await deleteProposalAsync(section.proposalId);
  if (!result.success) {
    return result;
  }
  try {
    await deactivateProposal(section.proposalId);
  } catch (error) {
    // Deleted on the server; the next download leaves it out.
    console.error('Error hiding deleted proposal locally:', error);
  }
  return {success: true};
};

/**
 * Registry cart hand-back: add the picked catalog items to the estimate itself
 * (not to a proposal), then reload the cart. Resolves { success } / { success: false, message }.
 */
export const addCatalogSelectionToCart = async (estimateId, catalogSelection) => {
  const cartEntries = useEstimateCartStore.getState().cartByEstimateId[String(estimateId)] ?? [];
  const items = toCartLineItemRequests(catalogSelection, cartEntries);
  if (items.length === 0) {
    return {success: true};
  }
  const result = await saveLineItemsAsync({
    referenceType: LINE_ITEM_REFERENCE_TYPE.ESTIMATE,
    referenceId: estimateId,
    items,
  });
  if (!result.success) {
    return result;
  }
  await loadEstimateLineItems(estimateId);
  return {success: true};
};
