import React, { useState, useEffect, useCallback, useMemo } from "react";
import NetInfo from "@react-native-community/netinfo";

// Modals
import RequiredStepsExistAllModal from "../../../WorkFlowModals/RequiredStepsExistAllModal";
import CompleteWoModal from "../../../WorkFlowModals/CompleteWoModal";
import YesOrNoModal from "../../../WorkFlowModals/YesOrNoModal";
import RemoveYesNoWorkFlows from "../../../WorkFlowModals/RemoveYesNoWorkFlows";
// Utils
import { completeworkflowLevel } from "../../utils/CompletionUtils/wfCompleteEvaluation";
import { getRequiredCompletedWorkflowStepsCount } from "../../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository";
import { wostatusasync } from "../../../../../services/WorkOrderService";
import { updateOfflineStatus } from "../../../../../sqlDatabase/LocalDbComponents/WorkOrderRepository";
import { saveUserInLocalStorageAsync } from "../../../../../services/LocalStorage";
// Stores
import useWorkflowAsyncStore from "../../../WorkflowStore/stores/WorkflowAsyncStore";
// Contexts
import { useTabData } from "../../../../../navigation/CreateTopTabContext/TabDataContext";
import { WorkOrderUseContext } from "../../../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext";
import { EventRegister } from "react-native-event-listeners";
import { BACKEND_TO_UI, EquipmentWorkFlows_Values } from "../../../../../utils/constants";
import useWorkflowDataStore from "../../../WorkflowStore/stores/WorkflowDataStore";
import { fetchIncompleteNormalizedWorkflows } from "../../../WorkflowStore/Services/workflowDbService";
import { fetchLabourTimeSheetFromdb } from "../../../../../services/StatusChangeService";
import useWorkflowUIStore from "../../../WorkflowStore/stores/WorkflowUIStore";




export default function WorkflowModalHost({
  sono,
  workflows,
  navigation,
  handleWoStatusFun,
  assignmentId
}) {
  // ------------- State -------------
  const [requiredCount, setRequiredCount] = useState(null);
  const [nonRequiredCount, setNonRequiredCount] = useState(null);
  const [RequiredStepExistAllModalVisible, setRequiredStepExistAllModalVisible] =
    useState(false);
  const [workFlowStatus, setWorkFlowStatus] = useState(null);
  const [isAllStepsChecked, setIsAllStepsChecked] = useState(false);
  const [CompleteWoModalVisible, setCompleteWoModalVisible] = useState(false);

  const { yesOrNoModalData, removeWorkflowModalData } = useTabData();
  const { workFlowModal, handleWorkFlowModalClose } = WorkOrderUseContext();
  const setCurrentWoStatus = useWorkflowUIStore(state => state.setCurrentWoStatus);
  const setLoadingStatus = useWorkflowUIStore(state => state.setLoadingStatus);
  // ------------- Effects -------------
  useEffect(() => {
    if (workFlowModal === true) {
      setCompleteWoFun();
      handleWorkFlowModalClose();
    }
  }, [workFlowModal, handleWorkFlowModalClose]);


    React.useEffect(() => {
    const zoneWoStatusListener = EventRegister.addEventListener(
      EquipmentWorkFlows_Values.eventListener,
      _newStatus => {
        setWorkFlowStatus(_newStatus);
        setCompleteWoFun();
      },
    );
    return () => {
      EventRegister.removeEventListener(zoneWoStatusListener);
    };
  }, [setCompleteWoFun]);

  // ------------- Functions -------------
    const setCompleteWoFun = useCallback(async () => {
        const getRequiredCount = await getRequiredCompletedWorkflowStepsCount(
            sono,
            false,
            true,
        );
        setRequiredCount(getRequiredCount);
        if (getRequiredCount === 0) {
            const getNonRequiredCount = await getRequiredCompletedWorkflowStepsCount(
                sono,
                false,
                false,
            );

            setNonRequiredCount(getNonRequiredCount);
        }
        setIsAllStepsChecked(getRequiredCount === 0);
        setRequiredStepExistAllModalVisible(true);
    }, [sono]);

  const viewRemainingOpenSteps = useCallback(async (val, id, type, wflows) => {
    if (type === 'all') {
      const setData = useWorkflowDataStore.getState();

      const results = await Promise.all(
        wflows.map(async (w) =>
          await fetchIncompleteNormalizedWorkflows(
            sono,
            w.work_order_workflow_id,
            false,
            val,
            assignmentId
          )
        )
      );
      const allWorkflows = results.map(r => r.workflows).flat();
      const allStepsById = results.reduce((acc, r) => ({ ...acc, ...r.stepsById }), {});
      const allStepsByWorkflowId = results.reduce((acc, r) => ({ ...acc, ...r.stepsByWorkflowId }), {});

      setData.setWorkflows({
        workflows: allWorkflows,
        stepsById: allStepsById,
        stepsByWorkflowId: allStepsByWorkflowId,
      });
      setRequiredStepExistAllModalVisible(false); 
      
    }
  }, [sono]);

  const forciblyCompletesAll = async (wflows, work_order_id, status) => {
     const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!Array.isArray(wflows)) {
      console.error('Invalid workflow input:', wflows);
      return;
    }

    let res;
    setRequiredStepExistAllModalVisible(false);
    for (const workflow of wflows) {
        await completeworkflowLevel(workflow.work_order_workflow_id, 1);
    }

    try {
      if (isConnected) {
        res = await wostatusasync(work_order_id, status);
         updateOfflineStatus(work_order_id, status);
      } else {
         updateOfflineStatus(work_order_id, status);
        res = {
          success: true,
          data: { wrk_ord_nbr: work_order_id, status: status },
          reason: '',
        };
      }

      if (res?.success) {
        saveUserInLocalStorageAsync(true, 'GOBACKHOME');
        saveUserInLocalStorageAsync(status, 'PrevS');
        handleWoStatusFun(res);
      }
    } catch (error) {
      console.error('Error finalizing status update:', error);
    }
  };

  const closeRequiredStepsExistAllModal = async (assignmentId) => {

    if(workFlowStatus == 'DONE'){
      const dbLabourTimeSheet = await fetchLabourTimeSheetFromdb(sono, assignmentId);
      const labourPrevStatus = dbLabourTimeSheet?.[0]
          ? BACKEND_TO_UI[
          (dbLabourTimeSheet?.[0]?.status || dbLabourTimeSheet?.[0]?.timesheet_status)
            ?.trim()
            ?.toUpperCase()
          ] || "To Do"
          : "To Do"
      setCurrentWoStatus(labourPrevStatus);
      setLoadingStatus('');
    }
    setRequiredStepExistAllModalVisible(false);
  }

  // ------------- Memoized Render -------------
  const renderedModals = useMemo(() => {
    return (
      <>
        {yesOrNoModalData.isOpen && <YesOrNoModal />}

        {removeWorkflowModalData.isOpen && <RemoveYesNoWorkFlows />}

        {RequiredStepExistAllModalVisible && (
          <RequiredStepsExistAllModal
            onClose={closeRequiredStepsExistAllModal}
            isOpen={RequiredStepExistAllModalVisible}
            viewRemaingOpenStepsFun={viewRemainingOpenSteps}
            isAllStepsChecked={isAllStepsChecked}
            nonRequiredCount={nonRequiredCount}
            requiredCount={requiredCount}
            forciblyCompletesAll={forciblyCompletesAll}
            wflows={workflows}
            work_order_id={sono}
            status={workFlowStatus}
            navigation={navigation}
            assignmentId={assignmentId}
          />
        )}

        {/* {CompleteWoModalVisible && (
          <CompleteWoModal
            handleCompleteWoModal={() => setCompleteWoModalVisible(false)}
            handleWoCloseModal={CompleteWoModalVisible}
          />
        )} */}
      </>
    );
  }, [
    yesOrNoModalData.isOpen,
    removeWorkflowModalData.isOpen,
    RequiredStepExistAllModalVisible,
    CompleteWoModalVisible,
    requiredCount,
    nonRequiredCount,
    isAllStepsChecked,
  ]);

  return renderedModals;
}
