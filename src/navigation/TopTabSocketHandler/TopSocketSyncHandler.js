import { use, useEffect, useMemo } from "react";
import { useWebSocket } from "../../screens/WebSocket/WebSocketContext";
import { useTabData } from "../CreateTopTabContext/TabDataContext";
import { processSocketWorkOrderData } from "../../screens/workflow/SocketWorkflows/handleSocketWorkflows";
import { BACKEND_TO_UI, notesTagsTypes } from "../../utils/constants";
import { EventRegister } from "react-native-event-listeners";
import { fetchLabourTimeSheetFromdb, getStartedWorkflowsByWorkOrderId } from "../../services/StatusChangeService";
import useWorkflowUIStore from "../../screens/workflow/WorkflowStore/stores/WorkflowUIStore";
import useWorkflowDataStore from "../../screens/workflow/WorkflowStore/stores/WorkflowDataStore";


export default function TopSocketSyncHandler({
    sono,
    customerId,
    assignmentId
}) {

    const { getFlagForSocketRender, resetFlagForSocketRender } = useWebSocket();
    const { setWorkOrderList, expandedSteps,
        setExpandedSteps, setServiceOrderNotes, setworkodrDetailsTags , additionalContacts, setAdditionalContacts,
      workorderAttachments, setWorkorderAttachments} = useTabData();
      const setCurrentWoStatus = useWorkflowUIStore(state => state.setCurrentWoStatus);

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

    // EARLY FILTER for work_order / tag / recent_view
    const needWoRender = payloadArray.some(item => {
      const obj = item?.objects?.[0];

      switch (item?.tableName) {
        case "work_order":
          return true;

        case "tag":
        return (obj?.reference_type === notesTagsTypes.equipment || (obj?.reference_type === notesTagsTypes.work_order && item?.operation == 'UPDATE'));

        case "recent_view":
          return obj?.reference_type === notesTagsTypes.work_order;

        default:
          return false;
      }
    });

    // ⚡ Only trigger sync when filtered
    if (needWoRender) {
      const first = payloadArray[0];

      // ensure this event is only for this WorkOrder
      if (Number(first?.work_order_id) === Number(sono)) {
        const isMemoryBoardDelete =
          payloadArray[0]?.tableName === 'recent_view' &&
          payloadArray[0]?.operation === 'DELETE';
          EventRegister.emit("DETAIL_SYNC_CALL", isMemoryBoardDelete);
      }
    }

    if (Array.isArray(socketPayload) && socketPayload?.[0].tableName === "time_sheet") {
      const uniqueAssignId = socketPayload?.[0]?.objects?.[0]?.assignment_id;
      const RefFromPayload = socketPayload?.[0]?.objects?.[0]?.reference_id;
      if (Number(uniqueAssignId) === Number(assignmentId)) {
        if( Number(RefFromPayload) === Number(sono)) {
            const dbLabourTimeSheet = await fetchLabourTimeSheetFromdb(sono, assignmentId);
            setCurrentWoStatus(
                dbLabourTimeSheet?.[0]
                    ? BACKEND_TO_UI[
                    (dbLabourTimeSheet?.[0]?.status || dbLabourTimeSheet?.[0]?.timesheet_status)
                        ?.trim()
                        ?.toUpperCase()
                    ] || "To Do"
                    : "To Do"
            );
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
      setWorkOrderList,
      setServiceOrderNotes,
      setworkodrDetailsTags,
      customerId,
      additionalContacts,
      setAdditionalContacts,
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
