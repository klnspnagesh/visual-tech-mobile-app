import React, { useState, useEffect, useCallback, useMemo } from "react";
import NetInfo from "@react-native-community/netinfo";
import { Keyboard, InteractionManager } from "react-native";

// Modals
import RequiredStepsExistAllModal from "../../../WorkFlowModals/RequiredStepsExistAllModal";
import CompleteWoModal from "../../../WorkFlowModals/CompleteWoModal";
import YesOrNoModal from "../../../WorkFlowModals/YesOrNoModal";
import GenericActionModal from "../../../WorkFlowModals/GenericActionModal";

// Utils
import { completeworkflowLevel } from "../../utils/CompletionUtils/wfCompleteEvaluation";
import { wostatusasync } from "../../../../../services/WorkOrderService";
import { updateOfflineStatus } from "../../../../../sqlDatabase/LocalDbComponents/WorkOrderRepository";
import { saveUserInLocalStorageAsync } from "../../../../../services/LocalStorage";
// Stores
import useWorkflowAsyncStore from "../../../WorkflowStore/stores/WorkflowAsyncStore";
// Contexts
import { WorkOrderUseContext } from "../../../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext";
import { EventRegister } from "react-native-event-listeners";
import { BACKEND_TO_UI, EquipmentWorkFlows_Values, getRoundedHHMM, LUNCH_DONE_GATE_STATUS, notesTagsTypes, TOP_TABS_NAVIGATION } from "../../../../../utils/constants";
import useWorkflowDataStore from "../../../WorkflowStore/stores/WorkflowDataStore";
import { areAllWorkflowsComplete } from "../../../../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes";
import { fetchSingleNormalizedWorkflow } from "../../../WorkflowStore/Services/workflowDbService";
import { fetchLabourTimeSheetFromdb, statusChangeApi, updateStatusForWorkOrderAndAssignment } from "../../../../../services/StatusChangeService";
import { getIsManualWorkflow } from "../../../../../utils/rolePermissions";
import useWorkflowUIStore from "../../../WorkflowStore/stores/WorkflowUIStore";
import WoStatusUpdateModal from "../../../WorkFlowModals/WoStatusUpdateModal";
import { generateUUID } from "../../../../../services/uuidOperations";
import { insertOrUpdateTimeSheetFromStatusChange } from "../../../../../sqlDatabase/LocalDbComponents/localdbTimeSheet";
import useLabourStore from "../../../../../components/TopDetailLabour/LabourStore";
import LunchUpdateModal from "../../../WorkFlowModals/LunchUpdateModal";
import { insertAssignments } from "../../../../../sqlDatabase/LocalDbComponents/DbAssignmentTable";
import { fetchDetails, getClosestOpenAssignmentByTechnician } from "../../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline";
import { replaceNavigation, SubNavigation } from "../../../../../navigation/SubNavigation";
import { useLoginDetailsStore } from "../../../../../store/globalStore";
import Strings from "../../../../../utils/Strings";
import CameraVideoModalHost from "./CameraVideoModalHost";
import NoteModalHost from "./NoteModalHost";
import { shallow } from "zustand/shallow";
import { useWorkOrderListStore } from "../../../../workorder/Store/WorkOrderListStore";
import { handleTimerClickEvent } from "../../../WorkFlowUtils/WorkFlowTimerUtils/WfTimerUtils";
import { ModalActions } from "../../../WorkFlowModals/ModalStrings";
import { workflowFeature } from '../../../WorkflowParent';
import StatusUpdateFailedModal from "../../../WorkFlowModals/StatusUpdateFailedModal";




export default function WorkflowModalHost({
  sono,
  navigation,
  assignmentId,
  customerId,
  interfacenumber,
}) {
  // ------------- State -------------

  const [requiredCount, setRequiredCount] = useState(null);
  const [nonRequiredCount, setNonRequiredCount] = useState(null);
  const [incompleteWorkflowNames, setIncompleteWorkflowNames] = useState([]);
  const [filteredWflows, setFilteredWflows] = useState([]);
  const [RequiredStepExistAllModalVisible, setRequiredStepExistAllModalVisible] =
    useState(false);
  const [workFlowStatus, setWorkFlowStatus] = useState(null);
  const [isAllStepsChecked, setIsAllStepsChecked] = useState(false);
  const [statusUpdateVisible, setStatusUpdateVisible] = useState(false);
  const [lunchUpdate, setLunchUpdate] = useState(false);
  const [stepInCompletedWfModalVisible, setStepInCompletedWfModalVisible] = useState(false);
  const [stepInCompletedWfData, setStepInCompletedWfData] = useState(null);
  const [statusRejection, setStatusRejection] = useState(null);


  const radioModalIsOpen = useWorkflowUIStore(state => state.radioModal.isOpen);
  const initialLoading = useWorkflowUIStore(state => state.initialLoading);
  const pendingStatusTrigger = useWorkflowUIStore(state => state.pendingStatusTrigger);
  const { workFlowModal, handleWorkFlowModalClose } = WorkOrderUseContext();
  const setLabourStatus = useLabourStore(state => state.setLabourStatus);
  const setLoadingStatus = useLabourStore(state => state.setLoadingStatus);
  // ------------- Functions -------------
    const fetchWorkflows = useWorkflowAsyncStore(state => state.fetchWorkflows);

    const setCompleteWoFun = useCallback(async () => {
        try {
            // Always re-fetch from DB first — viewRemainingOpenSteps may have
            // filtered the store to a subset, so we cannot trust its current state.
            await fetchWorkflows(sono, assignmentId);

            const workflowsById = useWorkflowDataStore.getState().workflows;
            const allWfs = Object.values(workflowsById);

            const isIncomplete = wf => {
                const v = wf.workflow_complete;
                return !(v === 1 || v === '1' || v === true || v === 'true');
            };

            const incompleteWfs = allWfs.filter(isIncomplete);
            const requiredWfs = incompleteWfs.filter(wf => wf.workflow_required === true);
            const nonRequiredWfs = incompleteWfs.filter(wf => wf.workflow_required !== true);

            const reqCount = requiredWfs.length;
            setRequiredCount(reqCount);

            if (reqCount > 0) {
                setFilteredWflows(requiredWfs);
                setIncompleteWorkflowNames(
                    requiredWfs.map(wf => ({
                        work_order_workflow_id: wf.work_order_workflow_id,
                        label: wf.work_order_label || 'Unnamed Workflow',
                    }))
                );
            } else {
                setFilteredWflows(nonRequiredWfs);
                setNonRequiredCount(nonRequiredWfs.length);
                setIncompleteWorkflowNames(
                    nonRequiredWfs.map(wf => ({
                        work_order_workflow_id: wf.work_order_workflow_id,
                        label: wf.work_order_label || 'Unnamed Workflow',
                    }))
                );
            }
            setIsAllStepsChecked(reqCount === 0);
        } catch (error) {
            console.error('[WFModal] setCompleteWoFun error:', error);
            setRequiredCount(0);
            setIsAllStepsChecked(true);
            setIncompleteWorkflowNames([]);
            setFilteredWflows([]);
        } finally {
            setRequiredStepExistAllModalVisible(true);
        }
    }, [sono, assignmentId, fetchWorkflows]);

  // ------------- Effects (defined after setCompleteWoFun to avoid TDZ) -------------
  useEffect(() => {
    if (workFlowModal === true && !initialLoading) {
      setCompleteWoFun();
      handleWorkFlowModalClose();
    }
  }, [workFlowModal, initialLoading, handleWorkFlowModalClose, setCompleteWoFun]);

  useEffect(() => {
    if (!pendingStatusTrigger) return;
    const upperTrigger = pendingStatusTrigger.toUpperCase();
    if (upperTrigger === 'LUNCHCOMPLETE') {
      setLunchUpdate(true);
    } else if (upperTrigger === 'DEPARTED_ALL_COMPLETE') {
      setWorkFlowStatus('Departed');
      InteractionManager.runAfterInteractions(() => setStatusUpdateVisible(true));
    } else {
      setWorkFlowStatus(pendingStatusTrigger);
      setCompleteWoFun();
    }
    useWorkflowUIStore.getState().clearPendingStatusTrigger();
  }, [pendingStatusTrigger, setCompleteWoFun]);

  React.useEffect(() => {
    const zoneWoStatusListener = EventRegister.addEventListener(
      EquipmentWorkFlows_Values.eventListener,
      _newStatus => {
        // if (_newStatus.toUpperCase() == 'LUNCHCOMPLETE') {
        //   setLunchUpdate(true);
        // } else 
          setWorkFlowStatus(_newStatus);
          setCompleteWoFun();
      },
    );
    return () => {
      EventRegister.removeEventListener(zoneWoStatusListener);
    };
  }, [setCompleteWoFun]);

  React.useEffect(() => {
    const stepActionListener = EventRegister.addEventListener(
      'STEP_ACTION_IN_COMPLETED_WF',
      (data) => {
        setStepInCompletedWfData(data);
        setStepInCompletedWfModalVisible(true);
      }
    );
    return () => {
      EventRegister.removeEventListener(stepActionListener);
    };
  }, []);


  const viewRemainingOpenSteps = useCallback(async (val, id, wflows) => {
      const setData = useWorkflowDataStore.getState();

      if (!wflows?.length) {
        setRequiredStepExistAllModalVisible(false);
        return;
      }

      // Both phases: load all steps of the filtered workflows (filtering is done via filteredWflows,
      // based on workflow_required — not inner step_required)
      const results = await Promise.all(
        wflows.map(async (w) =>
          fetchSingleNormalizedWorkflow(sono, w.work_order_workflow_id, assignmentId)
        )
      );
      const allWorkflows = results.filter(Boolean).map(r => r.workflows).flat();
      const allStepsById = results.filter(Boolean).reduce((acc, r) => ({ ...acc, ...r.stepsById }), {});
      const allStepsByWorkflowId = results.filter(Boolean).reduce((acc, r) => ({ ...acc, ...r.stepsByWorkflowId }), {});

      if (allWorkflows.length > 0) {
        setData.setWorkflows({
          workflows: allWorkflows,
          stepsById: allStepsById,
          stepsByWorkflowId: allStepsByWorkflowId,
        });
      }
      setRequiredStepExistAllModalVisible(false);
  }, [sono, assignmentId]);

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

    // if (status === 'Departed') {
    //   setWorkFlowStatus(status);
    //   InteractionManager.runAfterInteractions(() => setStatusUpdateVisible(true));
    //   return;
    // }
    if (status === 'LUNCH') {
      setRequiredStepExistAllModalVisible(false);
      setWorkFlowStatus(status);
      // InteractionManager.runAfterInteractions(() => setLunchUpdate(true));
      return;
    }

    try {
      if (isConnected) {
        res = await wostatusasync(work_order_id, status);
        if (res?.rejected) {
          setStatusRejection(res);
          return;
        }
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
        // handleWoStatusFun(res);
      }
    } catch (error) {
      console.error('Error finalizing status update:', error);
    }
  };

  const closeRequiredStepsExistAllModal = async (assignmentId) => {

    if(workFlowStatus == 'DONE' || workFlowStatus == Strings.LUNCH){
      const dbLabourTimeSheet = await fetchLabourTimeSheetFromdb(sono, assignmentId);
      const labourPrevStatus = dbLabourTimeSheet[0]
          ? BACKEND_TO_UI[
          (dbLabourTimeSheet?.[0]?.status || dbLabourTimeSheet?.[0]?.timesheet_status)
            ?.trim()
            ?.toUpperCase()
          ] || "Open"
          : "Open"
      setLabourStatus({currentLabourStatus: labourPrevStatus, isWfStarted: dbLabourTimeSheet?.[0]?.is_started_workflow || 1});
      setLoadingStatus('');
    }
    setRequiredStepExistAllModalVisible(false);
  }
  
  const handleNewStatusPush = async (newstatus, assignmentId) => {
    const setLoadingStatus = useWorkflowUIStore.getState().setLoadingStatus;
    const updateWorkOrderFields = useWorkOrderListStore.getState().updateWorkOrderField;
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    try {
      const isManual = getIsManualWorkflow();
      const apiObj = {
        workorder_id: Number(sono),
        laborstatus: workFlowStatus,
        starttime: getRoundedHHMM(),
        stoptime: getRoundedHHMM(),
        reference_id: Number(sono),
        reference_type: notesTagsTypes.work_order,
        uuid: await generateUUID(),
        assignmentid: assignmentId || '',
        DepartStatus: newstatus || '',
        LunchStatus: "",
        is_manual:  isManual,
      };
      const changeFun = await statusChangeApi(apiObj);
      // Moving to the next assignment unmounts this host, so it waits for the
      // WO status answer - a refused change keeps the user here to see why.
      let navigateToNextAssignment = null;
      if(changeFun) {
      await insertOrUpdateTimeSheetFromStatusChange(changeFun?.activity_line);
      setLabourStatus({ currentLabourStatus: 'Departure' });
      await updateStatusForWorkOrderAndAssignment(
        sono,
        changeFun?.workorderstatus,
        changeFun?.assignment_status,
        assignmentId
      );

      const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
      const closestOpenAssignment = await getClosestOpenAssignmentByTechnician(
        changeFun?.activity_line?.technician_code ?? Tech_Id
      );
      if (closestOpenAssignment?.assignment_id) {
        const navWoData = await fetchDetails(
          closestOpenAssignment?.work_order_id,
          closestOpenAssignment?.customer_id,
          interfacenumber,
          closestOpenAssignment?.status || '',
          closestOpenAssignment?.assignment_id,
          closestOpenAssignment?.reference_type,
        );
        const assignmentInStore = useWorkOrderListStore.getState().assignments?.[navWoData?.assignmentId];
        if (assignmentInStore) {
          navigateToNextAssignment = () => InteractionManager.runAfterInteractions(() => {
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
              navigation: navigation,
            });
          });
        }
      }
      }

      let res;
      if (isConnected) {
        res = await wostatusasync(sono, newstatus).catch(error => {
          navigateToNextAssignment?.();
          throw error;
        });
        if (res?.rejected) return res;
        updateOfflineStatus(sono, newstatus, assignmentId);
      } else {
        updateOfflineStatus(sono, newstatus, assignmentId);
        res = {
          success: true,
          data: { wrk_ord_nbr: sono, status: newstatus },
          reason: '',
        };
      }
      navigateToNextAssignment?.();
      if (res?.success) {
        EventRegister.emit(
          'Wo status change',
          newstatus,
        );
        updateWorkOrderFields(assignmentId, 'status', res?.data?.status || newstatus);
        setStatusUpdateVisible(false);
        navigation?.setParams({ screen: Strings.DETAILS });
      }
    } catch (error) {
      console.error("Error in handleClick:", error);
    } finally {
      setLoadingStatus('');
    }
  };

const handleLunchStatusPush = async (status) => {
  const isSuspend = status.toUpperCase() == 'SUSPEND';
  const rounded = getRoundedHHMM();

     if (!isSuspend) {
       const areAllWfComplete = await areAllWorkflowsComplete(sono);
       if (!areAllWfComplete) {
         setLunchUpdate(false);
         setWorkFlowStatus(LUNCH_DONE_GATE_STATUS);
        setCompleteWoFun();
         return;
       }
     }
  try {
    // First API call

    const isManual = getIsManualWorkflow();
    const reqBody = {
      workorder_id: Number(sono),
      laborstatus: isSuspend ? 'Suspend' : status,
      is_manual:  isManual,
      starttime: rounded,
      stoptime: null,
      reference_id: Number(sono),
      reference_type: notesTagsTypes.work_order,
      uuid: await generateUUID(),
      assignmentid: assignmentId || '',
      LunchStatus: "",
      DepartStatus: "",
    };

    const changeFun = await statusChangeApi(reqBody);

    await insertOrUpdateTimeSheetFromStatusChange(changeFun?.activity_line);

    if (changeFun?.assignment) {
      await insertAssignments([changeFun.assignment]);
    }

    await updateStatusForWorkOrderAndAssignment(
      sono,
      changeFun?.workorderstatus,
      changeFun?.assignment_status,
      assignmentId
    );

    // Lunch API call
    const lunchReqBody = {
      workorder_id: Number(sono),
      laborstatus: 'Lunch',
      LunchStatus: "LUN",
      is_manual:  isManual,
      starttime: rounded,
      stoptime: null,
      reference_id: Number(sono),
      reference_type: notesTagsTypes.unapplied_time,
      uuid: await generateUUID(),
      DepartStatus: '',
      assignmentid: assignmentId || '',
    };

    const lunchChangeFun = await statusChangeApi(lunchReqBody);

    if (lunchChangeFun?.assignment) {
      const workorder = await insertAssignments([{ ...lunchChangeFun.assignment, customer_id: customerId || null }]);

      replaceNavigation({
        to: TOP_TABS_NAVIGATION,
        params: {
          sono: workorder?.id,
          interfacenumber: workorder?.interfacenumber,
          custNo: workorder?.Customer?.id,
          customerName: workorder?.Customer?.name,
          customerDesc: workorder?.Customer?.description ?? '',
          cookies: '',
          attachment: workorder?.attachments,
          woObject: workorder,
          woName: workorder?.name || '',
          screen: Strings.DETAILS,
          assignmentId: workorder?.assignmentId,
        },
        navigation: navigation,
      });

      // Start API call
      const startReqBody = {
        workorder_id: lunchChangeFun?.assignment?.interface_number,
        laborstatus: "STARTED",
        LunchStatus: "Lunch",
        is_manual:  isManual,
        starttime: rounded,
        stoptime: '',
        reference_id: lunchChangeFun?.assignment?.interface_number,
        reference_type: notesTagsTypes.unapplied_time,
        uuid: await generateUUID(),
        DepartStatus: '',
        assignmentid: lunchChangeFun?.assignment?.assignment_id || '',
        taskid: lunchChangeFun?.assignment?.interface_number || '',
      };

      const changeStartFun = await statusChangeApi(startReqBody);

      if (changeStartFun?.activity_line) {
        await insertOrUpdateTimeSheetFromStatusChange(changeStartFun.activity_line);
      }

      await updateStatusForWorkOrderAndAssignment(
        lunchChangeFun?.assignment?.work_order_id || 0,
        changeStartFun?.workorderstatus,
        changeStartFun?.assignment_status,
        lunchChangeFun?.assignment?.assignment_id || 0
      );

      // setLunchLabourStatus(BACKEND_TO_UI[changeStartFun?.timesheet?.status?.toUpperCase()] || '');
    }
  } catch (err) {
    console.error('handleLunchStatusPush failed:', err);
  } finally {
    setLunchUpdate(false);
  }
};

  const handleCloseStatusUpdateModal = () => {
    setRequiredStepExistAllModalVisible(false);
    setStatusUpdateVisible(false)
  }

    const closeLunchUpdateModal = () => {
    setRequiredStepExistAllModalVisible(false);
    setLunchUpdate(false)
  }

  const handleStepInCompletedWfConfirm = useCallback(async () => {
    if (!stepInCompletedWfData) return;
    try {
      const { workflow, sono: stepSono, assignmentId: stepAssignmentId, onConfirmProceed } = stepInCompletedWfData;

      if (stepAssignmentId) {
        completeworkflowLevel(workflow?.work_order_workflow_id, 0, stepSono, stepAssignmentId);
        // Nested/automation child workflows don't show a clock/start-timer UI.
        if (!workflow?.is_child_workflow) {
          handleTimerClickEvent({ workflowId: workflow?.work_order_workflow_id, sono: stepSono, assignmentId: stepAssignmentId });
        }
      }

      if (onConfirmProceed && typeof onConfirmProceed === 'function') {
         onConfirmProceed();
         setStepInCompletedWfModalVisible(false);
         setStepInCompletedWfData(null);
      }
    } catch (error) {
      console.error('❌ Error completing step in completed workflow:', error);
    } finally {
      setStepInCompletedWfModalVisible(false);
      setStepInCompletedWfData(null);
    }
  }, [stepInCompletedWfData]);


  // ------------- Memoized Render -------------
  // Work order completion / status / lunch modals: not on estimates (WorkflowParent features)
  const showWorkOrderModals = workflowFeature('status');
  const renderedModals = useMemo(() => {
    return (
      <>
        {radioModalIsOpen && <YesOrNoModal />}

        {showWorkOrderModals && RequiredStepExistAllModalVisible && (
          <RequiredStepsExistAllModal
            onClose={closeRequiredStepsExistAllModal}
            isOpen={RequiredStepExistAllModalVisible}
            viewRemaingOpenStepsFun={viewRemainingOpenSteps}
            nonRequiredCount={nonRequiredCount}
            requiredCount={requiredCount}
            forciblyCompletesAll={forciblyCompletesAll}
            wflows={filteredWflows}
            work_order_id={sono}
            status={workFlowStatus}
            navigation={navigation}
            assignmentId={assignmentId}
            incompleteWorkflowNames={incompleteWorkflowNames}
          />
        )}

        {showWorkOrderModals && statusUpdateVisible && <WoStatusUpdateModal
          modalVisible={statusUpdateVisible}
          handleModal={handleCloseStatusUpdateModal}
          navigation={navigation}
          status={workFlowStatus}
          sono={sono}
          assignmentId={assignmentId}
          handleNewStatusPush={handleNewStatusPush}
        />}
        {showWorkOrderModals && lunchUpdate && (
          <LunchUpdateModal
            modalVisible={lunchUpdate}
            handleModal={closeLunchUpdateModal}
            title="Break for Lunch"
            actions={[
              { key: 'SUSPEND', label: 'Suspend' },
              { key: 'DONE', label: 'Done' },
            ]}
            onSelectStatus={handleLunchStatusPush}
            isPrevAssignment={null}
          />
        )}

        {stepInCompletedWfModalVisible && (
          <GenericActionModal
            modalVisible={stepInCompletedWfModalVisible}
            title="Reopen Workflow"
            description={`This will re-open the "${stepInCompletedWfData?.workflow?.workflow_name || 'workflow'}". Continue?`}
            actions={[
              ModalActions.CANCEL,
              ModalActions.REOPEN,
            ]}
            onSelectAction={(actionKey) => {
              if (actionKey === ModalActions.REOPEN.key) {
                handleStepInCompletedWfConfirm();
              } else {
                Keyboard.dismiss();
                setStepInCompletedWfModalVisible(false);
                setStepInCompletedWfData(null);
              }
            }}
            onClose={() => {
              Keyboard.dismiss();
              setStepInCompletedWfModalVisible(false);
              setStepInCompletedWfData(null);
            }}
          />
        )}

        <StatusUpdateFailedModal
          rejection={statusRejection}
          onClose={() => setStatusRejection(null)}
        />

         <CameraVideoModalHost
  navigation={navigation}
/>
        <NoteModalHost />
      </>
    
    );
  }, [
    radioModalIsOpen,
    RequiredStepExistAllModalVisible,
    requiredCount,
    nonRequiredCount,
    isAllStepsChecked,
    incompleteWorkflowNames,
    filteredWflows,
    workFlowStatus,
    statusUpdateVisible,
    lunchUpdate,
    stepInCompletedWfModalVisible,
    stepInCompletedWfData,
    handleStepInCompletedWfConfirm,
    showWorkOrderModals,
    statusRejection,
  ]);

  return renderedModals;
}
