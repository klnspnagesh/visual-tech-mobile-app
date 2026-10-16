import useLabourStore from "../../../../components/TopDetailLabour/LabourStore";
import { fetchAssignmentStatusFromdb, statusChangeApi, updateStatusForWorkOrderAndAssignment } from "../../../../services/StatusChangeService";
import { getIsManualWorkflow } from "../../../../utils/rolePermissions";
import { generateUUID } from "../../../../services/uuidOperations";
import { upsertTimeSheet } from "../../../../sqlDatabase/LocalDbComponents/localdbTimeSheet";
import { getRoundedHHMM, notesTagsTypes } from "../../../../utils/constants";
import useWorkflowDataStore from "../../WorkflowStore/stores/WorkflowDataStore";
import { workflowFeature } from '../../WorkflowParent';

export const handleTimerClickEvent = async ({workflowId, sono, assignmentId}) => {
  // Workflow timers record work order labour (activity lines): none on estimates
  if (!workflowFeature('timer')) {
    return;
  }

  const {workflowsById, updateWorkflow} = useWorkflowDataStore.getState();
  const targetWorkflow = workflowsById[workflowId];

  if (targetWorkflow?.is_child_workflow) {
    return; // Nested/automation child workflows don't run their own timer or status-change call
  }

  const isWfStarted = targetWorkflow?.is_started_workflow;

  if (isWfStarted) {
    return; // Timer already started for this workflow, do nothing on click
  }

  const roundTime = getRoundedHHMM();

  const assignmentStatus = useLabourStore.getState().assignmentStatus;
  const setLabourStatus = useLabourStore.getState().setLabourStatus;
  Object.keys(workflowsById).forEach(id => {
    updateWorkflow(id, wf => ({
      ...wf,
      is_started_workflow: String(id) === String(workflowId) ? 1 : 0,
    }));
  });
  const assignStatus = assignmentStatus ? assignmentStatus : await getAssignmentStatus(sono, assignmentId);

  try {
    // If assignment is NOT yet started, first transition it to STARTED
    // if (assignStatus !== 'STARTED') {

    //   // First API call: transition to STARTED
    //   const startApiBody = {
    //     workorder_id: sono,
    //     laborstatus: 'STARTED',
    //     starttime: roundTime,
    //     stoptime: null,
    //     reference_id: workflowId,
    //     reference_type: notesTagsTypes.work_order_work_flow,
    //     uuid: await generateUUID(),
    //     assignmentid: assignmentId || '',
    //   };

    //   const startChangeFun = await statusChangeApi(startApiBody);
    //   if (startChangeFun?.timesheet) {
    //     setLabourStatus({currentLabourStatus: 'STARTED'});
    //     await upsertTimeSheet(startChangeFun);
    //   }
    //   await updateStatusForWorkOrderAndAssignment(
    //     sono,
    //     startChangeFun?.workorderstatus,
    //     startChangeFun?.assignment_status,
    //     assignmentId,
    //   );
    // }

    const isManual = getIsManualWorkflow();
    // Second API call: transition to link
    const linkApiBody = {
      workorder_id: sono,
      laborstatus: 'link',
      ...(assignStatus !== 'STARTED' && { status: 'Started' }),
      LunchStatus: "",
      DepartStatus: "",
      is_manual:  isManual,
      starttime: roundTime,
      stoptime: null,
      reference_id: workflowId,
      reference_type: notesTagsTypes.work_order_work_flow,
      uuid: await generateUUID(),
      assignmentid: assignmentId || '',
    };

    const linkChangeFun = await statusChangeApi(linkApiBody);
    if (linkChangeFun?.activity_line) {
      setLabourStatus({currentLabourStatus: 'Started' || ''});
      await upsertTimeSheet(linkChangeFun);
    }
    await updateStatusForWorkOrderAndAssignment(
      sono,
      linkChangeFun?.workorderstatus,
      linkChangeFun?.assignment_status,
      assignmentId,
    );
    await getAssignmentStatus(sono, assignmentId);
  } catch (error) {
    console.error('Error in handleTimerClickEvent:', error);
    throw error;
  }
};


export const getAssignmentStatus = async (sono, assignmentId) => {
  if (!sono || !assignmentId) return null;

  try {
    const dbStatus = await fetchAssignmentStatusFromdb(sono, assignmentId);
    useLabourStore.getState().setAssignmentStatus(dbStatus);
    return dbStatus;
  } catch (error) {
    console.error('Error fetching assignment status:', error);
    return null;
  }
};
