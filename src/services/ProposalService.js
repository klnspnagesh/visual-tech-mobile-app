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


export const PROPOSAL_REFERENCE_TYPE = String(notesTagsTypes.estimate);


export const LINE_ITEM_REFERENCE_TYPE = {
  ESTIMATE: notesTagsTypes.estimate,
  PROPOSAL: notesTagsTypes.proposal,
};


const proposalUrl = () => `${Environment.middleWareUrl}/CommonIntegrations/Proposal`;
const lineItemsUrl = () => `${proposalUrl()}/LineItems`;

const sponsorId = () => MathTruncHandler(useLoginDetailsStore.getState()?.[Strings.SPONSOR]) || 0;

const headers = () => ({
  'Content-Type': 'application/json',
  Accept: 'application/json',
  Authorization: `Bearer ${getToken()}`,
});


export const getProposalsAsync = async estimateId => {
  const {isConnected} = await NetInfo.fetch();
  if (!isConnected) {
    return {success: false, message: PROPOSAL_OFFLINE_MESSAGE};
  }
  try {
    const query = `reference_id=${encodeURIComponent(estimateId)}&reference_type=${PROPOSAL_REFERENCE_TYPE}`;
    const response = await fetch(`${proposalUrl()}?${query}`, {method: 'GET', headers: headers()});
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
    const response = await fetch(proposalUrl(), {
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


export const getLineItemsAsync = async ({referenceType: lineReferenceType, referenceId}) => {
  const query = `reference_type=${lineReferenceType}&reference_id=${encodeURIComponent(referenceId)}`;
  const result = await lineItemsRequest(`${lineItemsUrl()}?${query}`, {method: 'GET'});
  return result.success
    ? {success: true, data: Array.isArray(result.data) ? result.data : []}
    : result;
};


export const saveLineItemsAsync = async ({referenceType: lineReferenceType, referenceId, items}) =>
  lineItemsRequest(
    lineItemsUrl(),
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


export const deleteLineItemsAsync = async lineItemIds =>
  lineItemsRequest(
    lineItemsUrl(),
    {method: 'DELETE', body: JSON.stringify({line_item_ids: lineItemIds})},
    LINE_ITEMS_SAVE_FAILED_MESSAGE,
  );


export const deleteProposalAsync = async proposalId =>
  lineItemsRequest(
    `${proposalUrl()}?proposal_id=${encodeURIComponent(proposalId)}`,
    {method: 'DELETE'},
    'Unable to delete the proposal. Please try again.',
  );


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
