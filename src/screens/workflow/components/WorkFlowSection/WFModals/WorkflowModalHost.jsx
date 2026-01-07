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
import { EquipmentWorkFlows_Values } from "../../../../../utils/constants";




export default function WorkflowModalHost({
  sono,
  workflows,
  navigation,
  handleWoStatusFun,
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

  const viewRemainingOpenSteps = useCallback(async (val, id, type) => {
    if (type === 'all') {
      const fetchIncompleteWorkflowsSteps = useWorkflowAsyncStore.getState().fetchIncompleteWorkflowsSteps;

      workflows.map(workflow =>
        fetchIncompleteWorkflowsSteps(
          sono,
          workflow.work_order_workflow_id,
          false,
          val,
        ),
      );
    }
  }, []);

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

  // ------------- Memoized Render -------------
  const renderedModals = useMemo(() => {
    return (
      <>
        {yesOrNoModalData.isOpen && <YesOrNoModal />}

        {removeWorkflowModalData.isOpen && <RemoveYesNoWorkFlows />}

        {RequiredStepExistAllModalVisible && (
          <RequiredStepsExistAllModal
            props={() => setRequiredStepExistAllModalVisible(false)}
            props3={RequiredStepExistAllModalVisible}
            viewRemaingOpenStepsFun={viewRemainingOpenSteps}
            isAllStepsChecked={isAllStepsChecked}
            nonRequiredCount={nonRequiredCount}
            requiredCount={requiredCount}
            forciblyCompletesAll={forciblyCompletesAll}
            wflows={workflows}
            work_order_id={sono}
            status={workFlowStatus}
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
