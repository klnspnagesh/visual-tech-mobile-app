import useLabourStore from "../../../../components/TopDetailLabour/LabourStore";
import { statusChangeApi, updateStatusForWorkOrderAndAssignment } from "../../../../services/StatusChangeService";
import { generateUUID } from "../../../../services/uuidOperations";
import { upsertTimeSheet } from "../../../../sqlDatabase/LocalDbComponents/localdbTimeSheet";
import { getRoundedHHMM, notesTagsTypes } from "../../../../utils/constants";
import useWorkflowDataStore from "../../WorkflowStore/stores/WorkflowDataStore";

export const handleTimerClickEvent = async ({woWorkflowId, sono, assignmentId}) => {
  const roundTime = getRoundedHHMM();

  const {workflowsById, updateWorkflow} = useWorkflowDataStore.getState();
  const assignmentStatus = useLabourStore.getState().assignmentStatus;
  const setLabourStatus = useLabourStore.getState().setLabourStatus;
  const target = String(woWorkflowId);
  Object.keys(workflowsById).forEach(id => {
    updateWorkflow(id, wf => ({
      ...wf,
      is_started_workflow: String(id) === target ? 1 : 0,
    }));
  });
  //need to call statusChangeApi with link

  const apiBody = {
    workorder_id: sono,
    laborstatus: assignmentStatus === 'STARTED' ? 'link' : 'STARTED',
    starttime: roundTime,
    stoptime: null,
    reference_id: woWorkflowId,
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
