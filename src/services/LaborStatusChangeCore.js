import moment from 'moment';
import { statusChangeApi, updateStatusForWorkOrderAndAssignment } from './StatusChangeService';
import {
  insertOrUpdateTimeSheetFromStatusChange,
  closeOpenActivityLinesForTechnician,
  upsertTimeSheet,
} from '../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import { getAssignmentById, insertAssignments } from '../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import { insertTransactionFromObject, priorityValc } from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import { MathTruncStringHandler, numericIdOrRaw } from '../components/MathTruncHandler';
import { generateUuiduuidv4 } from './Uuid';
import { notesTagsTypes, tableName, transactionType } from '../utils/constants';
import Environment from '../config/Environment';
import Strings from '../utils/Strings';
import { useLoginDetailsStore } from '../store/globalStore';

const SERVER_STATUS_FOR = {
  Suspend: 'SUSPENDED',
  Travel : 'TRAVELING',
};

const buildOfflineFollowUpAssignment = async (request, assignmentId, technicianCode) => {
  const current = await getAssignmentById(assignmentId);
  const scheduledAt = moment.utc(request.starttime);
  return {
    assignment_id: request.uuid,
    sponsor_id: current?.sponsor_id ?? useLoginDetailsStore.getState()?.[Strings.SPONSOR],
    status: 'OPEN',
    note: null,
    scheduled: scheduledAt.format('YYYY-MM-DD'),
    scheduled_time: `${scheduledAt.format('HH:mm:ss')}+00`,
    transaction_id: null,
    technician_code: technicianCode,
    interface_number: current?.interface_number ?? null,
    work_order_id: numericIdOrRaw(request.workorder_id),
    reference_id: null,
    reference_type: current?.reference_type ?? notesTagsTypes.work_order,
  };
};

const synthesizeOfflineLaborStatusResponse = async (request, assignmentId) => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const technicianCode = String(useLoginDetailsStore.getState()?.[Strings.TECH_ID]);
  // Lunch-task Done sends only a stoptime (starttime null); BE uses it as the new row's
  // start_time. Every other call sends a starttime.
  const eventTime = request.starttime || request.stoptime;
  await closeOpenActivityLinesForTechnician(technicianCode, eventTime);

  const serverStatus = SERVER_STATUS_FOR[request.laborstatus] ?? request.laborstatus;

  const activity_line = {
    workflow_activity_id: request.uuid,
    work_order_workflow_id: 0,
    // Lunch-task calls carry the task number as workorder_id (a placeholder offline);
    // locally a lunch task lives under work_order_id 0, like its assignment row.
    work_order_id: request.reference_type === notesTagsTypes.unapplied_time ? 0 : numericIdOrRaw(request.workorder_id),
    sponsor_id: sponsorId,
    start_time: eventTime,
    // Departed sends both times, and BE closes that row on creation (end_time === start_time);
    // every other status (lunch Done included) opens a row that the next status closes.
    end_time: request.starttime && request.stoptime ? request.stoptime : null,
    status: serverStatus,
    total_time: null,
    assignment_id: MathTruncStringHandler(request.assignmentid) || null,
    work_order_timesheet_id: null,
    is_started_workflow: 0,
    activity_id: null,
    technician_code: technicianCode,
    is_manual: request.is_manual ?? null,
  };

  const assignment = request.laborstatus === 'Suspend'
    ? await buildOfflineFollowUpAssignment(request, assignmentId, technicianCode)
    : null;

  // On Departed, BE sets both the work order and the assignment to the chosen WO status
  // (DepartStatus, e.g. QUOTEC) rather than a labor status — the labor state is read from
  // the Departed activity row instead (fetchLabourTimeSheetFromdb).
  const departStatus = request.laborstatus === 'Departed' ? request.DepartStatus || null : null;

  return {
    activity_line,
    assignment,
    workorderstatus: departStatus,
    assignment_status: departStatus ?? serverStatus,
  };
};

const synthesizeOfflineWorkflowLinkResponse = async (request) => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const technicianCode = String(useLoginDetailsStore.getState()?.[Strings.TECH_ID]);
  await closeOpenActivityLinesForTechnician(technicianCode, request.starttime);

  const normalizedStatus = request.status ? 'STARTED' : null;

  const activity_line = {
    workflow_activity_id: request.uuid,
    work_order_workflow_id: numericIdOrRaw(request.reference_id),
    work_order_id: numericIdOrRaw(request.workorder_id),
    sponsor_id: sponsorId,
    start_time: request.starttime,
    end_time: null,
    status: normalizedStatus,
    total_time: null,
    assignment_id: MathTruncStringHandler(request.assignmentid) || null,
    work_order_timesheet_id: null,
    is_started_workflow: 1,
    activity_id: null,
    technician_code: technicianCode,
    is_manual: request.is_manual ?? null,
  };

  return {
    activity_line,
    assignment: null,
    workorderstatus: null,
    assignment_status: normalizedStatus,
  };
};


// Online, the Lunch call makes BE create the lunch-task assignment and its task number
// (interface_number). Offline both are the request uuid until the queued call syncs and
// DbInteractor swaps in the real values.
const synthesizeOfflineLunchResponse = async (request) => {
  const scheduledAt = moment.utc(request.starttime);
  return {
    activity_line: null,
    assignment: {
      assignment_id: request.uuid,
      sponsor_id: useLoginDetailsStore.getState()?.[Strings.SPONSOR],
      status: 'LUNCH',
      note: 'Lunch',
      scheduled: scheduledAt.format('YYYY-MM-DD'),
      scheduled_time: `${scheduledAt.format('HH:mm:ss')}+00`,
      transaction_id: null,
      technician_code: String(useLoginDetailsStore.getState()?.[Strings.TECH_ID]),
      interface_number: request.uuid,
      work_order_id: 0,
      reference_id: null,
      reference_type: notesTagsTypes.unapplied_time,
    },
    workorderstatus: null,
    assignment_status: null,
  };
};

// The Lunch step of the lunch chain (handleLunchStatusPush). Like the existing online code,
// no write-back here: the caller inserts response.assignment, and the Lunch response's
// status fields aren't usable statuses, so nothing is written from them.
export const performLunchAssignmentCreate = async (request) => {
  const online = await InternetConnectionCheck();
  if (online) {
    return statusChangeApi(request);
  }
  const offlineRequest = await withUniqueOfflineUuid(request);
  const response = await synthesizeOfflineLunchResponse(offlineRequest);
  await queueLaborStatusChangeTransaction(offlineRequest);
  return response;
};

const withUniqueOfflineUuid = async (request) => ({ ...request, uuid: await generateUuiduuidv4() });


// client_id/technician come from the request, not response.activity_line — the offline Lunch
// call has no activity row of its own (online, BE's one isn't stored either).
const queueLaborStatusChangeTransaction = async (request) => {
  const fullRequest = { ...request, technician_code: String(useLoginDetailsStore.getState()?.[Strings.TECH_ID]) };
  const transaction_object = {
    table_name: tableName.labor_status_change,
    transaction_type: transactionType.TYPE_ADD,
    server_sync: false,
    client_id: request.uuid,
    request_uri: Environment.middleWareUrl + '/PartsAndLabour/Addlabourlines',
    transaction_data: JSON.stringify(fullRequest),
    priority: priorityValc(transactionType.TYPE_ADD),
  };
  // console.log(fullRequest, 'transaction_data>>>>>');
  return insertTransactionFromObject(transaction_object, null, false);
};


export const performLaborStatusChange = async (
  request,
  { assignmentId, sono, customerId } = {}
) => {
  const online = await InternetConnectionCheck();
  const offlineRequest = online ? null : await withUniqueOfflineUuid(request);
  const response = online
    ? await statusChangeApi(request)
    : await synthesizeOfflineLaborStatusResponse(offlineRequest, assignmentId);

  if (!response) {
    throw new Error('No response from status change API');
  }
  if (!online) {
    await queueLaborStatusChangeTransaction(offlineRequest);
  }

  if (response?.activity_line) {
    await insertOrUpdateTimeSheetFromStatusChange(response.activity_line);
  }
  if (request.laborstatus === 'Suspend' && response?.assignment) {
    await insertAssignments([{ ...response.assignment, customer_id: customerId }]);
  }
  await updateStatusForWorkOrderAndAssignment(
    sono || 0, response?.workorderstatus, response?.assignment_status, assignmentId
  );

  return response;
};


export const performWorkflowLinkChange = async (
  request,
  { assignmentId, sono } = {}
) => {
  const online = await InternetConnectionCheck();
  const offlineRequest = online ? null : await withUniqueOfflineUuid(request);
  const response = online
    ? await statusChangeApi(request)
    : await synthesizeOfflineWorkflowLinkResponse(offlineRequest, assignmentId);

  if (!response) {
    throw new Error('No response from status change API');
  }
  if (!online) {
    await queueLaborStatusChangeTransaction(offlineRequest);
  }

  if (response?.activity_line) {
    await upsertTimeSheet(response);
  }
  await updateStatusForWorkOrderAndAssignment(
    sono || 0, response?.workorderstatus, response?.assignment_status, assignmentId
  );

  return response;
};
