import {Alert} from 'react-native';
import moment from 'moment';
import NetInfo from '@react-native-community/netinfo';
import {useWorkOrderListStore} from '../../Store/WorkOrderListStore';
import {workorderListAsync} from '../../../../services/AuthService';
import {
  downloadMissingWorkflows,
  getLocalAssignmentDetails,
  ProcessTechEnrichedDataApi,
  processWoAttachmentApi,
} from '../../../../services/WorkOrderService';
import insertOrReplaceBulkObjects, {WritePriority} from '../../../../sqlDatabase/DownloadWoData';
import {fetchDetails, getStatusData} from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {MathTruncStringHandler, numericIdOrRaw} from '../../../../components/MathTruncHandler';
import {renameText} from '../../../../Hooks/usePageNames';
import {syncWoAttachmentsFromServer} from '../../../../services/AttachmentServices';

// Work orders returned by the date filter / search API that aren't on the device yet are put
// in the list store as "previews" so the regular WoCard can render them. They live under their
// own key namespace (never a real assignment id), so the `assignments[id]` "already downloaded"
// checks elsewhere aren't fooled, and they never enter allWoAssignAndWoIds(Master).
export const REMOTE_PREVIEW_PREFIX = 'remote:';

export const isRemotePreviewKey = key => String(key ?? '').startsWith(REMOTE_PREVIEW_PREFIX);

// Previews a details screen is showing (see holdRemotePreview).
const heldPreviews = new Set();

export const remotePreviewKey = (wo, assignment) =>
  `${REMOTE_PREVIEW_PREFIX}${assignment?.assignment_id ?? `wo-${wo?.interface_number}`}`;

// Ids can come back as numbers, strings or "123.0" floats depending on source and platform.
const sameId = (a, b) => a != null && b != null && (String(a) === String(b) || Number(a) === Number(b));

// Store key of the downloaded assignment for this API row, or undefined when it isn't on the device.
// The API's assignment_id is the ERP's id, which the device keeps as the assignment's reference_id;
// the store (like the socket sync) keys the assignment by its own assignment_id.
const findTechnicianRow = (techniciansById, storeAssignmentId) =>
  techniciansById?.[storeAssignmentId] ??
  Object.values(techniciansById || {}).find(t => sameId(t?.assignment_id, storeAssignmentId));

export const findDownloadedAssignmentKey = (workOrdersById, interfaceNumber, assignmentId, techniciansById) =>
  Object.entries(workOrdersById || {}).find(([storeAssignmentId, wo]) => {
    if (wo?.isRemotePreview) return false;
    if (!sameId(wo?.interfacenumber ?? wo?.interface_number, interfaceNumber)) return false;
    if (assignmentId == null) return true;
    return (
      sameId(storeAssignmentId, assignmentId) ||
      sameId(wo?.assignmentId, assignmentId) ||
      sameId(findTechnicianRow(techniciansById, storeAssignmentId)?.reference_id, assignmentId)
    );
  })?.[0];

// The assignment ProcessTechDataSync saved for the tapped row. The search API's ids are only for
// rendering the preview; the saved row (its reference_id is the ERP id) is what the device uses.
const findSyncedAssignmentId = (tables, remoteAssignmentId) => {
  const rows = tables?.find(({tableName}) => tableName === 'assignment')?.objects ?? [];
  const row = rows.length === 1 ? rows[0] : rows.find(r => sameId(r?.reference_id, remoteAssignmentId));
  return row?.assignment_id;
};

// The request body ProcessTechDataSync expects: the API work order with the assignment's fields on top.
const buildAssignmentWorkOrder = (wo, assignment) => ({
  ...wo,
  status: assignment?.assign_status ?? wo?.status,
  scheduled: assignment?.sdate ?? wo?.work_order_date,
  scheduled_time: assignment?.stime,
  assignment_id: assignment?.assignment_id,
  technician_code: assignment?.technician_code,
});

// stime arrives as an hour number from the API (same handling as formatAssignmentTime).
const toScheduledTime = stime => {
  if (typeof stime === 'string' && stime.includes(':')) return stime;
  const hour = Number(stime);
  return stime != null && Number.isFinite(hour) ? moment({hour}).format('HH:mm:ss') : '';
};

// Orders API rows ({wo, assignment}) by the schedule their cards show: date, then
// toScheduledTime(stime), the same `${scheduled}T${scheduled_time}` order as today's local list.
// toScheduledTime drops the fraction of stime, so equal times fall back to the raw stime.
const scheduleSortKey = ({wo, assignment}) =>
  `${String(assignment?.sdate ?? wo?.work_order_date ?? '').slice(0, 10)}T${toScheduledTime(assignment?.stime)}`;

// An API row's date and time as the card shows them, for sorting it among the
// local rows (woListItems.scheduleSortValue).
export const remoteRowSchedule = ({wo, assignment}) => ({
  scheduled: String(assignment?.sdate ?? wo?.work_order_date ?? '').slice(0, 10),
  scheduled_time: toScheduledTime(assignment?.stime),
});

export const compareRemoteRowsBySchedule = (a, b) =>
  scheduleSortKey(a).localeCompare(scheduleSortKey(b)) ||
  (Number(a.assignment?.stime) || 0) - (Number(b.assignment?.stime) || 0);

// Same field names fetchDetails produces, so WoCard and its children read a preview like any other card.
const buildRemotePreview = (wo, assignment, statusData) => {
  const key = remotePreviewKey(wo, assignment);
  const address = {
    street_1: wo?.address || '',
    street_2: wo?.address_2 || '',
    city: wo?.city || '',
    state: wo?.state || '',
    zip: wo?.zip_code || '',
    country: wo?.country || '',
  };
  const customer = wo?.customer || {};

  return {
    key,
    workOrder: {
      isRemotePreview: true,
      remoteSource: buildAssignmentWorkOrder(wo, assignment),
      id: '',
      assignmentId: key,
      interfacenumber: wo?.interface_number || '',
      interface_number: wo?.interface_number || '',
      name: wo?.name || '',
      description: wo?.description || '',
      request_date: wo?.work_order_date || '',
      assignStatus: assignment?.assign_status ?? wo?.status ?? '',
      status: statusData?.status || wo?.status || '',
      status_data: statusData,
      isTaskLunch: false,
      isRecentViewExist: false,
      equipmentCount: wo?.equipment_count || 0,
      workflow_count: wo?.workflow_count || 0,
      media_count: wo?.media_count || 0,
      work_order_type: wo?.work_order_type || '',
      work_comment: wo?.work_comment,
      bill_comment: wo?.bill_comment,
      email_id: wo?.email || '',
      call_type_code: wo?.call_type_code || '',
      woAdress: address,
    },
    customer: {
      id: wo?.customer_id || customer?.interface_number || '',
      name: customer?.name || wo?.name || '',
      phone: customer?.Telephone || wo?.telephone || '',
      email: customer?.EmailId || '',
      latitude: wo?.num_lat || '',
      longitude: wo?.num_lng || '',
      address: {
        street_1: customer?.Address || '',
        street_2: customer?.address2 || '',
        city: customer?.City || '',
        state: customer?.St || '',
        zip: customer?.['Zip-code'] || '',
        country: customer?.Country || '',
      },
    },
    technician: assignment
      ? {
          assignment_id: assignment.assignment_id,
          technician_code: assignment.technician_code,
          status: assignment.assign_status,
          scheduled: String(assignment.sdate ?? '').slice(0, 10),
          scheduled_time: toScheduledTime(assignment.stime),
        }
      : null,
  };
};

// Puts a preview in the store for every API row that isn't downloaded yet, replacing the previous
// results' previews. Await it before rendering the rows so no card mounts without its data.
// isCurrent: lets a superseded search skip the replace, so it can't wipe the newer rows' previews.
export const seedRemotePreviews = async (results, {isCurrent = () => true} = {}) => {
  const {workOrdersById, techniciansById, replaceRemotePreviews} = useWorkOrderListStore.getState();
  const rows = [];
  (Array.isArray(results) ? results : []).forEach(wo => {
    (wo?.assignments?.length ? wo.assignments : [null]).forEach(assignment => {
      if (!findDownloadedAssignmentKey(workOrdersById, wo?.interface_number, assignment?.assignment_id, techniciansById)) {
        rows.push({wo, assignment});
      }
    });
  });
  if (!rows.length) {
    if (isCurrent()) clearRemotePreviews();
    return;
  }

  // Status colour comes from the local status table, as it does for downloaded cards.
  const statuses = [...new Set(rows.map(({wo}) => wo?.status).filter(Boolean))];
  const statusRows = await Promise.all(statuses.map(status => getStatusData(status).catch(() => null)));
  const statusByName = Object.fromEntries(
    statuses.map((status, idx) => [status, Array.isArray(statusRows[idx]) ? null : statusRows[idx]]),
  );

  if (!isCurrent()) return;
  replaceRemotePreviews(
    rows.map(({wo, assignment}) => buildRemotePreview(wo, assignment, statusByName[wo?.status] ?? null)),
    [...heldPreviews],
  );
};

// Drops the previews when the list stops showing API results (filter or search cleared).
export const clearRemotePreviews = () =>
  useWorkOrderListStore.getState().retainRemotePreviews([...heldPreviews]);

// Checks a preview can be downloaded (online, has an assignment) and tells the tech when it can't.
// Run it before opening the details screen, so an offline tap stays on the list.
export const canDownloadRemoteWorkOrder = async previewKey => {
  const item = useWorkOrderListStore.getState().workOrdersById[previewKey]?.remoteSource;
  if (!item?.assignment_id) {
    Alert.alert('', renameText('No assignment found for this work order.'));
    return false;
  }
  const netState = await NetInfo.fetch();
  if (!netState?.isConnected || netState?.isInternetReachable === false) {
    Alert.alert('Error', renameText('Please connect to the internet to download this work order.'));
    return false;
  }
  return true;
};

// In-flight downloads by preview key, so a second tap or the details screen shares one request.
const previewDownloads = new Map();
// Finished downloads: preview key -> real assignment key, for a details screen that mounts after its download finished.
const previewDownloadResults = new Map();

// The running download for this preview, or null when none is running.
export const getRemoteDownload = previewKey => previewDownloads.get(previewKey) ?? null;

// The real assignment key a finished download resolved to, or undefined.
export const getRemoteDownloadResult = previewKey => previewDownloadResults.get(previewKey);

// A details screen opened on a preview holds it until the downloaded ids are swapped in, so the
// preview stays in the store (and Info doesn't blank) even after the list has moved on.
export const holdRemotePreview = previewKey => heldPreviews.add(previewKey);

// Once downloaded, nothing shows the preview any more; a failed one stays for the list to retry.
export const releaseRemotePreview = previewKey => {
  heldPreviews.delete(previewKey);
  if (previewDownloadResults.has(previewKey)) {
    useWorkOrderListStore.getState().removeRemotePreview(previewKey);
  }
};

// Downloads a previewed work order onto the device and adds it to the list store. Resolves to the
// real assignment key (also kept for getRemoteDownloadResult), or null when the download failed.
export const downloadRemoteWorkOrder = previewKey => {
  if (previewDownloads.has(previewKey)) return previewDownloads.get(previewKey);

  const item = useWorkOrderListStore.getState().workOrdersById[previewKey]?.remoteSource;
  if (!item?.assignment_id) return Promise.resolve(null);

  const download = (async () => {
    try {
      const woNo = item?.interface_number;
      const localAssignment = await getLocalAssignmentDetails(item.assignment_id);

      let workOrderId = localAssignment?.work_order_id;
      let customerId = localAssignment?.customer_id ?? item?.customer_id;
      let interfaceNumber = localAssignment?.interface_number ?? woNo;
      // item.assignment_id is the ERP's id. Keying the store by it instead of the device's
      // assignment_id put a second card in the list when the socket sync added the same assignment.
      let assignmentId = localAssignment?.assignment_id;
      if (!localAssignment) {
        const enrichedData = await ProcessTechEnrichedDataApi(item, {includeData: true});
        if (!enrichedData?.success) {
          console.warn('not processed yet...');
        }

        // The sync returns the saved work order; only fall back to a second call when it didn't
        const workFlowRes = enrichedData?.data?.length
          ? enrichedData
          : await workorderListAsync(woNo ?? '');
        if (!workFlowRes?.data?.length) {
          Alert.alert('', 'Something went wrong.');
          return null;
        }

        // The details screen opens as soon as this resolves, so it goes ahead of any queued background sync.
        await insertOrReplaceBulkObjects(workFlowRes.data, {priority: WritePriority.HIGH});
        downloadMissingWorkflows(workFlowRes.data, woNo);

        const attachmentsProcessed = processWoAttachmentApi(woNo).catch(error =>
          console.error('processWoAttachmentApi error', error),
        );

        const workOrderObjects = workFlowRes.data.find(({tableName}) => tableName === 'work_order')?.objects;
        if (!workOrderObjects?.[0]) {
          Alert.alert('', renameText('No assignment found for this work order.'));
          return null;
        }

        workOrderId = workOrderObjects[0]?.work_order_id;
        const downloadedWorkOrderId = workOrderId;
        attachmentsProcessed
          .then(() => syncWoAttachmentsFromServer(downloadedWorkOrderId))
          .catch(error => console.warn('[RemoteWorkOrderPreview] attachment sync failed', error?.message));
        customerId = workOrderObjects[0]?.customer_id;
        interfaceNumber = workOrderObjects[0]?.interface_number;
        assignmentId = findSyncedAssignmentId(workFlowRes.data, item.assignment_id);
      }
      if (assignmentId == null) {
        Alert.alert('', renameText('No assignment found for this work order.'));
        return null;
      }

      // Same id form the socket sync uses (the server's numbers), whether the ids came from the
      // sync response or a local row (which can read back as "80903.0"), so both key one card.
      const navWoData = await fetchDetails(
        numericIdOrRaw(workOrderId),
        numericIdOrRaw(customerId),
        interfaceNumber,
        item?.status,
        numericIdOrRaw(assignmentId),
        null,
      );
      const assignmentKey = MathTruncStringHandler(navWoData?.assignmentId ?? numericIdOrRaw(assignmentId));
      const latest = useWorkOrderListStore.getState();
      latest.setHasAdHocDownloads(true);
      if (!latest.assignments[assignmentKey]) {
        await latest.addAssignmentWithDetails(navWoData);
      }
      previewDownloadResults.set(previewKey, assignmentKey);
      // The list row now resolves to the downloaded assignment; a details screen still showing the
      // preview drops it when it releases it.
      if (!heldPreviews.has(previewKey)) latest.removeRemotePreview(previewKey);
      // The preview itself is dropped by the list once its row resolves to the downloaded assignment.
      return assignmentKey;
    } catch (error) {
      console.error('[RemoteWorkOrderPreview] downloadRemoteWorkOrder error:', error);
      Alert.alert('Error', renameText('Failed to download this work order.'));
      return null;
    }
  })().finally(() => previewDownloads.delete(previewKey));

  previewDownloads.set(previewKey, download);
  return download;
};
