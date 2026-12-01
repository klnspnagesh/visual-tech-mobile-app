// Downloads one work order from the server onto the device for a chosen
// assignment, and returns the params to open it with. Shared by Global Search
// (tapping a search result) and the AI assistant (tapping a record link), so
// both download and open a work order the same way.

import moment from 'moment';
import Strings from '../utils/Strings';
import {useAuthStore, useLoginDetailsStore} from '../store/globalStore';
import {useWorkOrderListStore} from '../screens/workorder/Store/WorkOrderListStore';
import {fetchDetails} from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {MathTruncStringHandler} from '../components/MathTruncHandler';
import {
  getTechDataFromSync,
  processWoAttachmentApi,
  getHighestAssignment,
  ProcessTechEnrichedDataApi,
} from './WorkOrderService';
import {GlobalSearchAsync} from './GlobalSearchServices';
import {syncWoAttachmentsFromServer} from './AttachmentServices';

const toDatePart = value => String(value ?? '').split('T')[0];

/** A search result's assignments, whether the API sent them as JSON text or an array. */
export const parseWorkOrderAssignments = item => {
  try {
    const assignments =
      typeof item?.assignments === 'string' ? JSON.parse(item.assignments) : item?.assignments;
    return Array.isArray(assignments) ? assignments : [];
  } catch (error) {
    return [];
  }
};

// Finds the assignment the user picked among the freshly downloaded assignment
// rows: by id first, then by technician + scheduled date in case the search
// payload didn't carry an id.
const findChosenAssignment = (assignmentObjects, chosen) => {
  if (!Array.isArray(assignmentObjects) || !chosen) return null;
  if (chosen.assignment_id != null) {
    const chosenId = MathTruncStringHandler(chosen.assignment_id);
    const byId = assignmentObjects.find(
      a => a?.assignment_id != null && MathTruncStringHandler(a.assignment_id) === chosenId,
    );
    if (byId) return byId;
  }
  const chosenDate = toDatePart(chosen.sdate);
  return (
    assignmentObjects.find(
      a => a?.technician_code === chosen.technician_code && toDatePart(a?.scheduled) === chosenDate,
    ) ?? null
  );
};

/**
 * The assignment to open without asking: the only one, or else the signed-in
 * technician's (their latest, if they have several). Null when the choice is
 * the user's to make - several assignments, none of them theirs.
 */
export const pickOwnAssignment = assignments => {
  if (!Array.isArray(assignments) || !assignments.length) return null;
  if (assignments.length === 1) return assignments[0];
  const techCode = String(useLoginDetailsStore.getState()?.[Strings.TECH_ID] ?? '').trim();
  if (!techCode) return null;
  const mine = assignments.filter(a => String(a?.technician_code ?? '').trim() === techCode);
  if (!mine.length) return null;
  return mine.reduce((latest, a) =>
    moment(a?.sdate).isAfter(moment(latest?.sdate)) ? a : latest,
  );
};

/**
 * Finds a work order on the server by its number (and id), as a Global Search
 * result. Null when the search finds no match.
 */
export const findWorkOrderOnServer = async ({search, workOrderId}) => {
  if (!search) return null;
  const res = await GlobalSearchAsync({
    SearchTerm: String(search),
    Type: 'work_order',
    SponsorId: String(useLoginDetailsStore.getState()?.[Strings.SPONSOR] ?? ''),
    PageNo: '1',
    PageCount: '20',
    TagTerm: '',
    FromDate: '',
    ToDate: '',
    Dates: [],
  });
  const rows = res?.work_orders ?? [];
  const same = (a, b) => a != null && b != null && MathTruncStringHandler(a) === MathTruncStringHandler(b);
  return (
    rows.find(r => same(r?.work_order_id, workOrderId)) ??
    rows.find(r => same(r?.interface_number, search)) ??
    null
  );
};

/**
 * Downloads `item` (a Global Search work order result) for `selectedAssignment`
 * and adds it to the work order list. Returns
 * { navParams, woName, woNumber } to open it with TOP_TABS_NAVIGATION, or null
 * when the server sent no work order. Throws on network errors.
 */
export const downloadWorkOrder = async (item, selectedAssignment, fromScreen = 'GlobalSearch') => {
  const enrichedData = await ProcessTechEnrichedDataApi(item, {includeData: true});
  if (!enrichedData?.success) {
    console.warn('[downloadWorkOrder] enriched data not processed yet');
  }

  const listAsyncdata = await getTechDataFromSync(
    enrichedData,
    item.interface_number,
    selectedAssignment.technician_code,
    selectedAssignment.sdate,
  );
  const workOrderObjects =
    listAsyncdata?.data?.find(({tableName}) => tableName === 'work_order')?.objects ?? [];
  if (!workOrderObjects.length) return null;

  const assignmentObjects = listAsyncdata?.data?.find(
    ({tableName}) => tableName === 'assignment',
  )?.objects;

  await processWoAttachmentApi(item.interface_number).catch(error =>
    console.error('[downloadWorkOrder] processWoAttachmentApi error:', error),
  );
  syncWoAttachmentsFromServer(workOrderObjects[0]?.work_order_id).catch(error =>
    console.warn('[downloadWorkOrder] attachment sync failed', error?.message),
  );

  // Fall back to the highest assignment if the chosen one isn't in the
  // response, so the download still completes.
  const primaryAssignment =
    findChosenAssignment(assignmentObjects, selectedAssignment) ??
    getHighestAssignment(assignmentObjects);
  if (!workOrderObjects[0] || !primaryAssignment) return null;

  const navWoData = await fetchDetails(
    workOrderObjects[0]?.work_order_id,
    workOrderObjects[0]?.customer_id,
    workOrderObjects[0]?.interface_number,
    '',
    primaryAssignment.assignment_id,
    null,
  );

  const listStore = useWorkOrderListStore.getState();
  const assignmentKey = MathTruncStringHandler(navWoData?.assignmentId ?? primaryAssignment.assignment_id);
  if (!listStore.assignments[assignmentKey]) {
    await listStore.addAssignmentWithDetails(navWoData);
  }

  return {
    woName: navWoData?.name || item.name,
    woNumber: workOrderObjects[0]?.interface_number || item.interface_number,
    navParams: {
      sono: workOrderObjects[0]?.work_order_id,
      interfacenumber: workOrderObjects[0]?.interface_number,
      custNo: navWoData?.Customer?.id || item.customer_id,
      customerName: navWoData?.Customer?.name || '',
      woName: navWoData?.name || '',
      woObject: navWoData,
      screen: Strings.WODETAIL,
      assignmentId: MathTruncStringHandler(primaryAssignment.assignment_id),
      workorderPreferences: useAuthStore.getState().preferences?.work_order,
      from_screen: fromScreen,
      isRemoveAssignment: false,
    },
  };
};
