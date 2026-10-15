import { use, useEffect, useMemo } from "react";
import { useWebSocket } from "../../screens/WebSocket/WebSocketContext";
import { useTabData } from "../CreateTopTabContext/TabDataContext";
import { processSocketWorkOrderData } from "../../screens/workflow/SocketWorkflows/handleSocketWorkflows";
import { BACKEND_TO_UI, notesTagsTypes } from "../../utils/constants";
import { EventRegister } from "react-native-event-listeners";
import { fetchLabourTimeSheetFromdb, resolveLabourUiStatus } from "../../services/StatusChangeService";
import useWorkflowDataStore from "../../screens/workflow/WorkflowStore/stores/WorkflowDataStore";
import useLabourStore from "../../components/TopDetailLabour/LabourStore";


export default function TopSocketSyncHandler({
    sono,
    customerId,
    assignmentId
}) {

    const { getFlagForSocketRender, resetFlagForSocketRender } = useWebSocket();
    const { 
      workorderAttachments, setWorkorderAttachments} = useTabData();
      const setLabourStatus = useLabourStore(state => state.setLabourStatus);
    // ------------- State -------------

    useEffect(() => {
        const { fetchFlag, workOrderData } = getFlagForSocketRender();
        if (fetchFlag && workOrderData !== null) {
        handleSocketUpdate(fetchFlag, workOrderData);
        }
    }, [getFlagForSocketRender]);

const handleSocketUpdate = async (shouldFetch, socketPayload) => {
  try {
    if (!socketPayload) return;

    const payloadArray = Array.isArray(socketPayload)
      ? socketPayload
      : [socketPayload];

    const hasSignatureForThisWo = payloadArray.some(item =>
      item?.tableName === 'attachment' &&
      (item?.objects || []).some(obj =>
        (Number(obj?.reference_type) === notesTagsTypes.work_order_pre_signature ||
          Number(obj?.reference_type) === notesTagsTypes.work_order_post_signature) &&
        Number(obj?.reference_id) === Number(sono)
      )
    );
    if (hasSignatureForThisWo) {
      EventRegister.emit('WO_SIGNATURE_UPDATED', { sono });
    }

    const needWoRender = payloadArray.some(item => {
      const obj = item?.objects?.[0];

      switch (item?.tableName) {
        case "work_order":
          return true;

        case "tag":
          return (obj?.reference_type === notesTagsTypes.equipment || (obj?.reference_type === notesTagsTypes.work_order && item?.operation == 'UPDATE'));

        case "recent_view":
          return obj?.reference_type === notesTagsTypes.work_order;

        case "work_order_workflow_step":
          return item?.operation === 'UPDATE' && Number(item?.work_order_id) === Number(sono);

        case "work_order_workflow":
          return item?.operation === 'UPDATE' && Number(item?.work_order_id) === Number(sono);

        default:
          return false;
      }
    });

    if (needWoRender) {
      const first = payloadArray[0];

      if (Number(first?.work_order_id) === Number(sono)) {
        if (first?.tableName === 'work_order_workflow_step' && first?.operation === 'UPDATE') {
          const stepData = first?.objects?.[0];
          if (stepData?.step_complete === "1" || stepData?.choice_result) {
            EventRegister.emit("WORKFLOW_STEP_UPDATED", {
              step_id: stepData?.work_order_workflow_step_id,
              step_complete: stepData?.step_complete,
              choice_result: stepData?.choice_result
            });
          }
        }
      }
    }

    // An assignment row can change status on its own (e.g. the ERP sync in
    // DetailAsyncServices), with no timesheet/activity_line event alongside it.
    const assignmentEntry = payloadArray.find(item => item?.tableName === 'assignment');
    if (Number(assignmentEntry?.objects?.[0]?.assignment_id) === Number(assignmentId)) {
      const dbLabourTimeSheet = await fetchLabourTimeSheetFromdb(sono, assignmentId);
      if (dbLabourTimeSheet?.length) {
        setLabourStatus({currentLabourStatus: resolveLabourUiStatus(dbLabourTimeSheet[0]), isWfStarted: dbLabourTimeSheet[0]?.is_started_workflow || 1});
      }
    }

    if (Array.isArray(socketPayload) && (socketPayload?.[0].tableName === "timesheet" || socketPayload?.[0].tableName === 'activity_line') ) {
      const uniqueAssignId = socketPayload?.[0]?.objects?.[0]?.assignment_id;
      const RefFromPayload = socketPayload?.[0]?.objects?.[0]?.reference_id || socketPayload?.[0]?.objects?.[0]?.work_order_workflow_id;
      if (Number(uniqueAssignId) === Number(assignmentId)) {
        if( Number(RefFromPayload) === Number(sono)) {
            const dbLabourTimeSheet = await fetchLabourTimeSheetFromdb(sono, assignmentId);
            setLabourStatus({currentLabourStatus: BACKEND_TO_UI[dbLabourTimeSheet[0]?.status] || 'Open', isWfStarted: dbLabourTimeSheet[0]?.is_started_workflow || 1});
        } else {

          const { workflowsById, updateWorkflow } = useWorkflowDataStore.getState();
          const target = Number(socketPayload?.[0]?.objects?.[0]?.is_started_workflow);
          if (!target) {
            return;
          }
          Object.keys(workflowsById).forEach((id) => {
            updateWorkflow(id, (wf) => ({
              ...wf,
              is_started_workflow: String(id) === String(RefFromPayload) ? 1 : 0,
            }));
          });

        }
      } else {
        return; // Skip processing if assignmentId does not match
      }
    }

    // 🚀 ALWAYS process socket payload (light processing)
    await processSocketWorkOrderData({
      fetchFlag: shouldFetch,
      workOrderData: socketPayload,
      sono,
      resetFlagForSocketRender,
      workorderAttachments,
      setWorkorderAttachments,
      assignmentId
    });
  } catch (error) {
    console.error("Error in handleSocketUpdate:", error);
  }
};



    // ------------- Memoized Render -------------
    const renderedView = useMemo(() => {
        return (
            <>
            </>
        );
    }, [

    ]);

    return renderedView;
}
