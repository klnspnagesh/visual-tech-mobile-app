import NetInfo from '@react-native-community/netinfo';
import Environment from '../config/Environment';
import {action, notesTagsTypes, referenceType} from '../utils/constants';
import Strings from '../utils/Strings';
import {MathTruncHandler} from '../components/MathTruncHandler';
import {getToken, useLoginDetailsStore} from '../store/globalStore';
import {ninePackApi} from './ApiClient';

export const ESTIMATE_SAVE_FAILED_MESSAGE = 'Unable to save the estimate. Please try again.';
export const ESTIMATE_OFFLINE_MESSAGE =
  'You are offline. Connect to the internet to save the estimate.';

/** reference_type sent with estimate requests: 110 = estimate (reference_type table "Estimates"). */
export const ESTIMATE_REFERENCE_TYPE = notesTagsTypes.estimate;

// Functions, not constants: this module loads before initEnvironment() reads
// APP_MODE, so a constant would always hold the production URL.
const estimateUrl = () => `${Environment.middleWareUrl}/CommonIntegrations/Estimate`;
const getEstimateTechDataUrl = () =>
  `${Environment.middleWareUrl}/VTSWorkOrders/GetEstimates/TechData`;

// Device date as yyyy-MM-dd: the TechDate GetTechData sends (AuthService.getFormattedDate)
const deviceDate = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;

/**
 * Estimate tables - GET /VTSWorkOrders/GetEstimates/TechData, the estimate
 * counterpart of /CommonData/GetTechData. Resolves [{tableName, objects}] for
 * estimate, estimate_workflow, estimate_workflow_step, estimate_equipment, tag,
 * note, customer, contact and proposal (empty on failure, so the login download
 * never blocks). The sponsor comes from the token.
 *
 * estimateId: one estimate (no view limit); omit for the estimates inside the
 *   technician's view limit for today, like the GetTechData work order download.
 * tables: optional table names to keep, e.g. ['estimate_workflow', 'estimate_workflow_step'].
 */
export const getEstimateTechDataAsync = async ({estimateId, tables} = {}) => {
  try {
    // technician_code: the view limit, and whose memory board comes back
    const techCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID] ?? '';
    const params = [`technician_code=${encodeURIComponent(techCode)}`];
    if (estimateId) {
      params.push(`estimate_id=${encodeURIComponent(estimateId)}`);
    } else {
      params.push(`tech_date=${deviceDate()}`);
    }
    if (tables?.length) {
      params.push(`tables=${encodeURIComponent(tables.join(','))}`);
    }
    const query = params.length ? `?${params.join('&')}` : '';
    const response = await fetch(`${getEstimateTechDataUrl()}${query}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
    });
    if (!response.ok) {
      throw new Error(`GetEstimates/TechData failed with status ${response.status}`);
    }
    const responseData = await response.json();
    return Array.isArray(responseData?.data) ? responseData.data : [];
  } catch (error) {
    console.error('Error fetching estimate data:', error);
    return [];
  }
};

export const ESTIMATE_DELETE_FAILED_MESSAGE = 'Unable to delete the estimate. Please try again.';
export const ESTIMATE_DELETE_OFFLINE_MESSAGE =
  'You are offline. Connect to the internet to delete the estimate.';

/**
 * Delete an estimate with everything tied to it - DELETE /VTSWorkOrders/Estimate/{id}
 * (workflows, steps, equipment, proposals and their lines, tags, notes, memory board,
 * attachments). The sponsor comes from the token. Online only.
 * Resolves { success: true, deleted } or { success: false, message }; never throws.
 */
export const deleteEstimateAsync = async estimateId => {
  const {isConnected} = await NetInfo.fetch();
  if (!isConnected) {
    return {success: false, message: ESTIMATE_DELETE_OFFLINE_MESSAGE};
  }
  try {
    const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID];
    const response = await fetch(
      `${Environment.middleWareUrl}/VTSWorkOrders/Estimate/${encodeURIComponent(estimateId)}` +
        (userId ? `?modified_by=${encodeURIComponent(userId)}` : ''),
      {
        method: 'DELETE',
        headers: {Accept: 'application/json', Authorization: `Bearer ${getToken()}`},
      },
    );
    const responseData = await response.json().catch(() => null);
    if (!response.ok || !responseData?.success) {
      return {success: false, message: responseData?.message || ESTIMATE_DELETE_FAILED_MESSAGE};
    }
    return {success: true, deleted: responseData.deleted ?? null};
  } catch (error) {
    console.error('Error deleting estimate:', error);
    return {success: false, message: ESTIMATE_DELETE_FAILED_MESSAGE};
  }
};

export const ESTIMATE_CHILD_SAVE_FAILED_MESSAGE = 'Unable to save the change. Please try again.';
export const ESTIMATE_CHILD_OFFLINE_MESSAGE =
  'You are offline. Connect to the internet to change the estimate.';

/**
 * One change to an estimate child table - POST
 * /VTSWorkOrders/Estimate/{table}/Save, table: estimate_workflow |
 * estimate_workflow_step | estimate_equipment. body is the row plus "action"
 * (add | update | delete); the sponsor comes from the token.
 *
 * Resolves { success: true, data: [{tableName, objects}], deleted } with the
 * saved rows in the GetEstimates/TechData shape, or { success: false, message }.
 * Online only, like saveEstimate: nothing is queued while offline.
 */
export const saveEstimateChildAsync = async (table, body) => {
  const {isConnected} = await NetInfo.fetch();
  if (!isConnected) {
    return {success: false, message: ESTIMATE_CHILD_OFFLINE_MESSAGE};
  }
  try {
    const response = await fetch(
      `${Environment.middleWareUrl}/VTSWorkOrders/Estimate/${encodeURIComponent(table)}/Save`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(body),
      },
    );
    const responseData = await response.json().catch(() => null);
    if (!response.ok || !responseData?.success) {
      return {
        success: false,
        message: responseData?.reason || ESTIMATE_CHILD_SAVE_FAILED_MESSAGE,
        status: response.status,
      };
    }
    return {
      success: true,
      data: Array.isArray(responseData.data) ? responseData.data : [],
      deleted: responseData.deleted ?? null,
    };
  } catch (error) {
    console.error(`Error saving ${table}:`, error);
    return {success: false, message: ESTIMATE_CHILD_SAVE_FAILED_MESSAGE};
  }
};

/**
 * Change only an estimate's primary contact (Estimate Details > Contacts). The
 * update writes just the columns sent, so nothing else on the estimate changes.
 * Resolves like saveEstimate.
 */
export const saveEstimateContactAsync = (row, contactId) =>
  saveEstimate({
    data: {
      estimate_id: MathTruncHandler(row?.estimate_id),
      uuid_id: row?.uuid_id,
      contact_id: MathTruncHandler(contactId) || null,
    },
    uuid: row?.uuid_id,
  });

/**
 * Create / update an estimate - POST /CommonIntegrations/Estimate, wrapped in
 * the same envelope CreateWoService sends for work orders.
 *
 * data: EstimateDataDto (see screens/estimate/form/toEstimateRequestData)
 * Resolves { success: true, data } or { success: false, message }; expected
 * failures (offline, HTTP error, success:false) never throw.
 *
 * Online only for now: there is no local estimate table / sync handler yet,
 * so nothing is queued in Transactions while offline.
 */
export const saveEstimate = async ({data, uuid}) => {
  const {isConnected} = await NetInfo.fetch();
  if (!isConnected) {
    return {success: false, message: ESTIMATE_OFFLINE_MESSAGE};
  }

  const body = {
    device_local_db_id: 0,
    device_id: referenceType.device_id,
    action: action.POST,
    uuid,
    sponsor_id: MathTruncHandler(useLoginDetailsStore.getState()?.[Strings.SPONSOR]) || 0,
    reference_type: ESTIMATE_REFERENCE_TYPE,
    data,
  };

  try {
    const response = await fetch(estimateUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify(body),
    });

    const responseData = await response.json().catch(() => null);

    if (response.ok && responseData?.success === true) {
      return {success: true, data: responseData?.data};
    }

    console.error('Estimate save failed:', response.status, responseData);
    return {
      success: false,
      message: responseData?.message || ESTIMATE_SAVE_FAILED_MESSAGE,
    };
  } catch (error) {
    console.error('Estimate save request error:', error);
    return {success: false, message: ESTIMATE_SAVE_FAILED_MESSAGE};
  }
};

export const ESTIMATE_EMAIL_FAILED_MESSAGE = 'Unable to send the estimate email. Please try again.';
export const ESTIMATE_EMAIL_OFFLINE_MESSAGE =
  'You are offline. Connect to the internet to email the estimate.';

/**
 * Email an estimate proposal to a customer - POST /maintenance/estimate/email
 * (Environment.ninePackUrl). Resolves { success: true } or
 * { success: false, message }; never throws.
 */
export const sendEstimateProposalEmailAsync = async ({
  estimateId,
  divisionId,
  showAs,
  showItems,
  singleLine,
  acceptInFull,
}) => {
  const {isConnected} = await NetInfo.fetch();
  if (!isConnected) {
    return {success: false, message: ESTIMATE_EMAIL_OFFLINE_MESSAGE};
  }
  try {
    const response = await ninePackApi.post('/maintenance/estimate/email', {
      estimate_id: estimateId,
      division_id: divisionId,
      show_as: showAs,
      show_items: showItems,
      single_line: singleLine,
      accept_in_full: acceptInFull,
    });
    if (!response.data?.success) {
      return {success: false, message: response.data?.message || ESTIMATE_EMAIL_FAILED_MESSAGE};
    }
    return {success: true};
  } catch (error) {
    console.error('Error sending estimate email:', error);
    return {success: false, message: ESTIMATE_EMAIL_FAILED_MESSAGE};
  }
};
