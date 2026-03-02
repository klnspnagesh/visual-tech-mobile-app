import useLabourStore from "../../../../components/TopDetailLabour/LabourStore";
import { statusChangeApi, updateStatusForWorkOrderAndAssignment } from "../../../../services/StatusChangeService";
import { generateUUID } from "../../../../services/uuidOperations";
import { upsertTimeSheet } from "../../../../sqlDatabase/LocalDbComponents/localdbTimeSheet";
import { getRoundedHHMM, notesTagsTypes } from "../../../../utils/constants";
import useWorkflowDataStore from "../../WorkflowStore/stores/WorkflowDataStore";

export const handleTimerClickEvent = async ({workflowId, sono, assignmentId}) => {

  const {workflowsById, updateWorkflow} = useWorkflowDataStore.getState();
  const isWfStarted = workflowsById[workflowId]?.is_started_workflow;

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
  //need to call statusChangeApi with link

  const apiBody = {
    workorder_id: sono,
    laborstatus: assignmentStatus === 'STARTED' ? 'link' : 'STARTED',
    starttime: roundTime,
    stoptime: null,
    reference_id: workflowId,
    reference_type: notesTagsTypes.work_order_work_flow,
    uuid: await generateUUID(),
    assignmentid: assignmentId || '',
  };
  const changeFun = await statusChangeApi(apiBody);
  if (changeFun?.timesheet) {
    setLabourStatus({currentLabourStatus: 'Started' || ''});
    const res = await upsertTimeSheet(changeFun?.timesheet);
  }
  await updateStatusForWorkOrderAndAssignment(
    sono,
    changeFun?.workorderstatus,
    changeFun?.assignment_status,
    assignmentId,
  );
};
