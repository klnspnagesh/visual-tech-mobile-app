import NetInfo from '@react-native-community/netinfo';
import Environment from '../config/Environment';
import {action, notesTagsTypes, referenceType} from '../utils/constants';
import Strings from '../utils/Strings';
import {MathTruncHandler} from '../components/MathTruncHandler';
import {getToken, useLoginDetailsStore} from '../store/globalStore';
import {middlewareApi} from './ApiClient';

export const PROPOSAL_SAVE_FAILED_MESSAGE = 'Unable to save the proposal. Please try again.';
export const PROPOSAL_OFFLINE_MESSAGE =
  'You are offline. Connect to the internet to save proposals.';

/** reference_type of an estimate's proposals (110 = estimate); reference_id is the estimate_id. */
export const PROPOSAL_REFERENCE_TYPE = String(notesTagsTypes.estimate);

/**
 * What a line item (work_order_line row) belongs to:
 *   PROPOSAL - reference_id = proposal_id
 *   ESTIMATE - reference_id = estimate_id: items added to the cart outside any proposal.
 *              Reading with ESTIMATE returns the whole cart (these + every proposal's lines).
 */
export const LINE_ITEM_REFERENCE_TYPE = {
  ESTIMATE: notesTagsTypes.estimate,
  PROPOSAL: notesTagsTypes.proposal,
};

const PROPOSAL_URL = `${Environment.middleWareUrl}/CommonIntegrations/Proposal`;
const LINE_ITEMS_URL = `${PROPOSAL_URL}/LineItems`;

const sponsorId = () => MathTruncHandler(useLoginDetailsStore.getState()?.[Strings.SPONSOR]) || 0;

const headers = () => ({
  'Content-Type': 'application/json',
  Accept: 'application/json',
  Authorization: `Bearer ${getToken()}`,
});

/**
 * An estimate's proposals - GET /CommonIntegrations/Proposal.
 * Resolves { success: true, data: [proposal] } or { success: false }; never throws.
 * Each proposal also carries `versions` and `line_items` (version history - the
 * current lines come from getLineItemsAsync).
 */
export const getProposalsAsync = async estimateId => {
  const {isConnected} = await NetInfo.fetch();
  if (!isConnected) {
    return {success: false, message: PROPOSAL_OFFLINE_MESSAGE};
  }
  try {
    const query = `reference_id=${encodeURIComponent(estimateId)}&reference_type=${PROPOSAL_REFERENCE_TYPE}`;
    const response = await fetch(`${PROPOSAL_URL}?${query}`, {method: 'GET', headers: headers()});
    const responseData = await response.json().catch(() => null);
    if (response.ok && responseData?.success === true) {
      return {success: true, data: Array.isArray(responseData?.data) ? responseData.data : []};
    }
    console.error('Proposal fetch failed:', response.status, responseData);
    return {success: false, message: responseData?.message};
  } catch (error) {
    console.error('Proposal fetch request error:', error);
    return {success: false};
  }
};

/**
 * Create / update a proposal - POST /CommonIntegrations/Proposal in the
 * CreateWoService envelope. proposal_id 0 creates; a server id updates.
 *
 * data: see toProposalRequestData (screens/estimate/proposals/proposalRequestData)
 * Resolves { success: true, data: proposal } or { success: false, message };
 * expected failures (offline, HTTP error, success:false) never throw.
 * Online only: nothing is queued in Transactions while offline.
 */
export const saveProposalAsync = async ({data, uuid}) => {
  const {isConnected} = await NetInfo.fetch();
  if (!isConnected) {
    return {success: false, message: PROPOSAL_OFFLINE_MESSAGE};
  }

  const body = {
    device_local_db_id: 0,
    device_id: referenceType.device_id,
    action: action.POST,
    uuid,
    sponsor_id: sponsorId(),
    data,
  };

  try {
    const response = await fetch(PROPOSAL_URL, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(body),
    });
    const responseData = await response.json().catch(() => null);
    if (response.ok && responseData?.success === true && responseData?.data?.proposal) {
      return {success: true, data: responseData.data.proposal};
    }
    console.error('Proposal save failed:', response.status, responseData);
    return {success: false, message: responseData?.message || PROPOSAL_SAVE_FAILED_MESSAGE};
  } catch (error) {
    console.error('Proposal save request error:', error);
    return {success: false, message: PROPOSAL_SAVE_FAILED_MESSAGE};
  }
};

export const LINE_ITEMS_SAVE_FAILED_MESSAGE = 'Unable to save the proposal items. Please try again.';

/** fetch + JSON for the line item endpoints. Resolves { success, ... } and never throws. */
const lineItemsRequest = async (url, options, failedMessage) => {
  const {isConnected} = await NetInfo.fetch();
  if (!isConnected) {
    return {success: false, message: PROPOSAL_OFFLINE_MESSAGE};
  }
  try {
    const response = await fetch(url, {...options, headers: headers()});
    const responseData = await response.json().catch(() => null);
    if (response.ok && responseData?.success === true) {
      return responseData;
    }
    console.error('Proposal line items request failed:', response.status, responseData);
    return {success: false, message: responseData?.message || failedMessage};
  } catch (error) {
    console.error('Proposal line items request error:', error);
    return {success: false, message: failedMessage};
  }
};

/**
 * Line items - GET /CommonIntegrations/Proposal/LineItems.
 * PROPOSAL + proposal_id -> that proposal's lines; ESTIMATE + estimate_id -> the
 * estimate's whole cart. Each line: { line_item_id, reference_type, reference_id,
 * line_type, line_number, part_number, manufacturer_part_number, name, description,
 * warehouse_code, warehouse_available_quantity, quantity, net_price, gross_price, cost,
 * extended_price, note, proposal_id, proposal_name, ... }.
 * Resolves { success: true, data: [line] } or { success: false, message }.
 */
export const getLineItemsAsync = async ({referenceType: lineReferenceType, referenceId}) => {
  const query = `reference_type=${lineReferenceType}&reference_id=${encodeURIComponent(referenceId)}`;
  const result = await lineItemsRequest(`${LINE_ITEMS_URL}?${query}`, {method: 'GET'});
  return result.success
    ? {success: true, data: Array.isArray(result.data) ? result.data : []}
    : result;
};

/**
 * Add / update line items - POST /CommonIntegrations/Proposal/LineItems.
 * items: [{ line_item_id (0 = add), line_type, part_number, warehouse_code, name,
 *           description, quantity, net_price, cost, line_number }] - all saved or none.
 * Resolves { success: true, data: { line_items, gross_amount, saved_line_item_ids } }
 * (line_items = every line of the reference after the save) or { success: false, message }.
 */
export const saveLineItemsAsync = async ({referenceType: lineReferenceType, referenceId, items}) =>
  lineItemsRequest(
    LINE_ITEMS_URL,
    {
      method: 'POST',
      body: JSON.stringify({
        sponsor_id: sponsorId(),
        reference_type: lineReferenceType,
        reference_id: Number(referenceId),
        items,
      }),
    },
    LINE_ITEMS_SAVE_FAILED_MESSAGE,
  );

/**
 * Delete line items - DELETE /CommonIntegrations/Proposal/LineItems.
 * Resolves { success: true, data: { deleted_line_item_ids, proposals } } or { success: false, message }.
 */
export const deleteLineItemsAsync = async lineItemIds =>
  lineItemsRequest(
    LINE_ITEMS_URL,
    {method: 'DELETE', body: JSON.stringify({line_item_ids: lineItemIds})},
    LINE_ITEMS_SAVE_FAILED_MESSAGE,
  );

/**
 * Delete a proposal - DELETE /CommonIntegrations/Proposal?proposal_id=: all its line
 * items (parts, labor, flat rate, misc) are deleted and the proposal is switched off.
 * Resolves { success: true, data: { proposal_id, deleted_line_item_ids } } or { success: false, message }.
 */
export const deleteProposalAsync = async proposalId =>
  lineItemsRequest(
    `${PROPOSAL_URL}?proposal_id=${encodeURIComponent(proposalId)}`,
    {method: 'DELETE'},
    'Unable to delete the proposal. Please try again.',
  );

/**
 * A proposal's media - GET /Maintenance/attachments/list/byreference with
 * reference_type 111 (proposal) and reference_id = proposal_id. Media is uploaded
 * through the shared attachment flow (uploadMediaToBlob) with the same reference,
 * which writes attachment + attachment_link + link.
 * Resolves [{ attachment_id, file_name, file_type, path_url, thumbnail_url, created_date }];
 * [] on failure (the API also answers success: false when there is no media).
 */
export const getProposalMediaAsync = async proposalId => {
  try {
    const response = await middlewareApi.get('/Maintenance/attachments/list/byreference', {
      params: {reference_id: proposalId, reference_type: LINE_ITEM_REFERENCE_TYPE.PROPOSAL},
    });
    const data = response?.data?.data;
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Proposal media fetch error:', error);
    return [];
  }
};
