import { InteractionManager } from 'react-native';
import { statusChangeApi, updateStatusForWorkOrderAndAssignment } from './StatusChangeService';
import { insertOrUpdateTimeSheetFromStatusChange, stopAllRunningWorkflowTimers } from '../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import { insertAssignments } from '../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import { fetchDetails, getClosestOpenAssignmentByTechnician, isPostWorkSignatureMissing } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { generateUUID } from './uuidOperations';
import { replaceNavigation } from '../navigation/SubNavigation';
import { getRoundedHHMM, notesTagsTypes, TOP_TABS_NAVIGATION } from '../utils/constants';
import Strings from '../utils/Strings';
import { useLoginDetailsStore } from '../store/globalStore';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import useLabourStore from '../components/TopDetailLabour/LabourStore';

// Shared "Done" completion flow — status change API call, timesheet/timer bookkeeping,
// and forwarding to the next open assignment. Used both by the direct Done button
// (LabourStatusFilter) and by the RequiredStepsExistAllModal's Confirm action, which
// forces completion after the user acknowledges open (required or non-required) workflows.
export const completeWoDoneStatus = async ({
  sono,
  assignmentid,
  apiStatus,
  isManual,
  isLunchTask = false,
  interface_number = '',
  navigation,
}) => {
  const { setLoadingStatus, setAssignmentStatus, setToastMessage } = useLabourStore.getState();
  const { updateWorkOrderField } = useWorkOrderListStore.getState();
  const rounded = getRoundedHHMM();
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

  // Only the real "complete this work order" case (not a lunch task finishing)
  // is gated — the WO's current status decides whether a post-work signature
  // is required at all, via signature_settings synced onto the status table.
  if (apiStatus === 'DONE' && !isLunchTask) {
    const currentStatus = useWorkOrderListStore.getState().workOrdersById[assignmentid]?.status;
    const missing = await isPostWorkSignatureMissing(sono, currentStatus);
    if (missing) {
      // No JSX in this service module — the caller (LabourStatusFilter) shows
      // the styled "Post-work Signature Required" prompt off this signal,
      // matching the one shown from the Workflows tab's status modal.
      return { postSignatureRequired: true };
    }
  }

  setLoadingStatus(apiStatus);
  const customer_id = useWorkOrderListStore.getState().assignments[assignmentid]?.customerId;

  let timeData;
  try {
    const res = await statusChangeApi({
      workorder_id: isLunchTask ? interface_number : sono,
      laborstatus: apiStatus,
      LunchStatus: isLunchTask ? 'Lunch' : null,
      is_manual: isManual,
      starttime: isLunchTask ? null : rounded,
      stoptime: isLunchTask ? rounded : null,
      reference_id: isLunchTask ? interface_number : sono,
      reference_type: isLunchTask ? notesTagsTypes.unapplied_time : notesTagsTypes.work_order,
      uuid: await generateUUID(),
      assignmentid,
    });
    if (!res) {
      throw new Error('No response from status change API');
    }
    if (res?.activity_line) {
      await insertOrUpdateTimeSheetFromStatusChange(res.activity_line);
    }
    if (res?.assignment) {
      await insertAssignments([{ ...res.assignment, customer_id }]);
    }
    await updateStatusForWorkOrderAndAssignment(
      sono || 0,
      res?.workorderstatus,
      res?.assignment_status,
      assignmentid
    );
    updateWorkOrderField(assignmentid, 'assignStatus', res?.assignment_status);
    setAssignmentStatus(res?.assignment_status || '');
    if (res?.activity_line?.status) {
      setToastMessage(`${res.activity_line.status} time has been recorded`);
    }
    timeData = res;
  } catch (error) {
    console.error('Error in status change:', error);
  } finally {
    setLoadingStatus('');
  }

  if (timeData) {
    const { workflowsById, updateWorkflow } = useWorkflowDataStore.getState();
    Object.keys(workflowsById).forEach(id => {
      if (workflowsById[id]?.is_started_workflow) {
        updateWorkflow(id, { is_started_workflow: 0 });
      }
    });
    await stopAllRunningWorkflowTimers(assignmentid);
  }

  const closestOpenAssignment = await getClosestOpenAssignmentByTechnician(
    timeData?.activity_line?.technician_code ?? Tech_Id
  );
  if (closestOpenAssignment?.assignment_id && isLunchTask) {
    const navWoData = await fetchDetails(
      closestOpenAssignment?.work_order_id,
      closestOpenAssignment?.customer_id,
      interface_number,
      closestOpenAssignment?.status || '',
      closestOpenAssignment?.assignment_id,
      closestOpenAssignment?.reference_type,
    );
    const assignmentInStore = useWorkOrderListStore.getState().assignments?.[navWoData?.assignmentId];
    if (!assignmentInStore) return timeData;
    InteractionManager.runAfterInteractions(() => {
      useWorkflowDataStore.getState().clearZustData();
      replaceNavigation({
        to: TOP_TABS_NAVIGATION,
        params: {
          sono: navWoData?.id,
          interfacenumber: navWoData?.interfacenumber,
          custNo: navWoData?.Customer?.id,
          customerName: navWoData?.Customer?.name,
          customerDesc: navWoData?.Customer?.description
            ? navWoData?.Customer?.description
            : '',
          cookies: '',
          attachment: navWoData?.attachments,
          woObject: navWoData,
          woName: navWoData?.name || '',
          screen: Strings.DETAILS,
          assignmentId: navWoData?.assignmentId,
        },
        navigation,
      });
    });
  } else if (isLunchTask) {
    useWorkOrderListStore.getState().removeAssignmentById(assignmentid);
  }

  return timeData;
};
