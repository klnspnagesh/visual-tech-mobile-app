import React, {useCallback, useEffect, useState, useRef, useMemo} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  RefreshControl,
  SectionList,
  Platform,
  FlatList,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { WorkFlowStyles } from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import {
  equipmentDeleteProp,
  FlexProps,
  IconNames,
  IconSizes,
  increaseIconSize,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import ColorModal from '../workorderdetails/ColorModal';
import CompleteWoModal from '../workflow/WorkFlowModals/CompleteWoModal';
import RequiredStepsExistModal from '../workflow/WorkFlowModals/RequiredStepsExistModal';
import RequiredStepsExistAllModal from './WorkFlowModals/RequiredStepsExistAllModal';
import {
  workflowCompelteUpdate,
} from '../../services/WorkFlowService';
import {
  ADDEQUIPMENT,
  ContentTypes,
  CREATEEQUIPMENT,
  EquipmentWorkFlows_Values,
  notesTagsTypes,
  Status,
  Varaitions,
  WINDOWHEIGHT,
} from '../../utils/constants';
import WorkFlowSteps from './WorkFlowSteps';
import Loader from '../../utils/Loader';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
import { useFocusEffect } from '@react-navigation/native';
import ErrorMsgModal from './WorkFlowModals/ErrorMsgModal';
import {checkStepRules} from './CheckStepRules';
import {wostatusasync} from '../../services/WorkOrderService';
import { EventRegister } from 'react-native-event-listeners';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import EquipmentCard from '../equipment/components/EquipmentCard';
import woresponse, {
  getIncompleteStepsBySeriesNumber,
  getIncompleteStepsByWorkOrderAndWorkflow,
  getNonCompletedWorkflowStepLevelForCheck,
  getWoFlowStepAndType,
  woresponseNonComplited,
} from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import {
  countByServiceOrderId,
  getRequiredCompletedWorkflowStepsCount,
  getRequiredNonCompletedWorkflowStepsCount,
  updateStepComplete,
  updateWorkflowComplete,
  workflowCmpltStatus,
} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { useFontSize } from '../../components/FontSizeContext';
import WoStatusUpdateModal2 from './WorkFlowModals/WoStatusUpdateModal2';
import { updateOfflineStatus } from '../../sqlDatabase/LocalDbComponents/WorkOrderRepository';
import { SubNavigation } from '../../navigation/SubNavigation';
import AddMemoryBoardNote from '../memoryBoard/AddMemoryBoardNote';
import { WorkOrderUseContext } from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {
  findByRecordeRcentViewExists,
} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import MemoryBoardModalPreview from '../memoryBoard/MemoryBoardModalPreview';
import TagItems from '../workorder/workorder/tags/TagItems';
import { useUuid} from '../../services/Uuid';
import ChildrenSerisSteps from './ChildrenSerisSteps';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../components/atoms/useIsConnected';
import { getModifiedWoByDate, workorderListAsync } from '../../services/AuthService';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { useWebSocket } from '../WebSocket/WebSocketContext';
import { deleteWorkflowEquipFun } from '../equipment/workflows/workflowEquipUtils';
import { HandleModeChange } from '../../utils/OrientationChange';
import { processSocketWorkOrderData } from './SocketWorkflows/handleSocketWorkflows';
import { useWorkflowContext } from './WorkflowContext';
import { getCustomerEquipmentCount } from '../../services/EquipmentServices';
import {
  emailValidation,
  mobileNumberValidation,
} from '../../utils/MobileEmailValidations';

import MemoryBoardIcon from '../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import EditPlusIcon from '../../assets/Images/EditPlus.svg';
import EquipmentAddIcon from '../../assets/Images/EquipAdd.svg';
import EquipAddRed from '../../assets/Images/EquipAddRed.svg';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { checkNonReqStepValidity } from './NonRequiredStepRules';
import RemoveYesNoWorkFlows from './WorkFlowModals/RemoveYesNoWorkFlows';
import YesOrNoModal from './WorkFlowModals/YesOrNoModal';
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import ViewFormIconButton from './WorkFlowUtils/ViewFormModals/ViewFormModal';
import useWorkflowStore from './WorkflowStore/stores/workflowStore';
import { WorkflowsTestIds } from '../../utils/AutomationTestId';

const ITEM_HEIGHT = 100;
const HEADER_HEIGHT = 40;

const WorkFlow = ({
  route,
  navigation,
  handleWoStatusFun,
  jobStatus,
}) => {
 
  const sono = route?.params?.sono;
  

  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [CompleteWoModalVisible, setCompleteWoModalVisible] =
    React.useState(false);
  const {
    // workflows,
    setworkflows,
    getFlagForTabRender,
    resetFlagForTabRender,
    expandedSteps,
    setExpandedSteps,
    setWorkOrderList,
    setServiceOrderNotes,
    setworkodrDetailsTags,
    handleIsInMemoryBoard,

    /////////////////////////////// WorkFlow Steps Modal Handlers Start////////////////////////////////
 

    removeWorkflowModalData,
    yesOrNoModalData,
    /////////////////////////////// WorkFlow Steps Modal Handlers End////////////////////////////////


    /////////////////////////////// WorkFlow Children Steps Modal Handlers Start////////////////////////////////
    workflowChildrenNoteModal,
    handleWorkFlowChildrenNoteModal,
    /////////////////////////////// WorkFlow Children Steps Modal Handlers End////////////////////////////////
  } = useTabData();

  const {
    getFlagForSocketRender,
    resetFlagForSocketRender,
  } = useWebSocket();

const {
    workflows,
    stepsByWorkflowId,
    loading,
    initialLoading,
    fetchWorkflows, // Action to fetch
    completeStep, // Example action
    stepsById,
    updateStep,
    updateWorkflow,
    updateWorkflowArray,
    updateStepField,
    fetchIncompleteWorkflowsSteps,
    fetchNonCompletedWorkflows,
    loadSeriesChildren
    // Add more as needed
  } = useWorkflowStore();

  // const [loading, setLoading] = React.useState(false);
  // const [initialLoading, setInitialLoading] = useState(true);
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [workorderworkflowId, setWorkorderworkflowId] = React.useState('');


  const [RequiredStepExistModalVisible, setRequiredStepExistModalVisible] =
    React.useState(false);
    const [workflowStepType, setWorkflowStepType] = useState([]);


  const [workflowData, setWorkflowData] = React.useState({steps: []});
  const [ErrorMsgVisible, setErrorMsgVisible] = React.useState(false);
  const [ErrorMsg, setErrorMsg] = React.useState(null);

  const [expandAllWorkflows, setExpandAllWorkflows] = React.useState(false);
  const [showInstructions, setShowInstructions] = React.useState(false);

  const [isAllRequiredStepsAreDone, setIsAllRequiredStepsAreDone] =
    React.useState(false);
  const [isAllNonRequiredStepsAreDone, setIsAllNonRequiredStepsAreDone] =
    React.useState(false);

  const [getIsReqWWID, setIsReqWWID] = React.useState(null);
  const [isforciblyCompletesPrevious, setIsforciblyCompletesPrevious] =
    React.useState([]);
  const [
    RequiredStepExistAllModalVisible,
    setRequiredStepExistAllModalVisible,
  ] = React.useState(false);
  const [isAllStepsChecked, setIsAllStepsChecked] = React.useState(false);
  const [allStepsChecked, setAllStepsChecked] = React.useState(false);
  const [nonRequiredCount, setNonRequiredCount] = React.useState(null);
  const [requiredCount, setRequiredCount] = React.useState(null);
  const [requiredCountWorkflow, setRequiredCountWorkflow] =
    React.useState(null);
  // const [internetConnection, setinternetConnection] = React.useState(true);



  const {
    workFlowModal,
    handleWorkFlowModalClose,
  } = WorkOrderUseContext();

  const [refreshing, setRefreshing] = useState(false);
  const [createEqpenable, setCreateEqpenable] = useState(false);
  const [isLayoutReady, setIsLayoutReady] = useState(scrollVertical > 0);
  const [initialScroll, setInitialScroll] = useState(true);
  const internetConnection = useIsConnected();

  const scrollViewRef = useRef(null);
  // const workflowsRef = useRef(workflows);
  
   const scrollPosition = useRef(0);



  const {
    collapsedSections,
    setCollapsedSections,
    handleScrollVerticalPostion,
    scrollVertical,
  } = useWorkflowContext();




  useEffect(() => {
    if (isLayoutReady && scrollViewRef.current && initialScroll) {
      setTimeout(() => {
        scrollViewRef.current
          ?.getScrollResponder()
          ?.scrollTo({ x: 0, y: scrollVertical, animated: true });
        setIsLayoutReady(false);
        setInitialScroll(false);
        handleScrollStorage(0)
      }, 1);
    }
  }, [
    isLayoutReady
  ]);

  const uuid = useUuid();



  useEffect(() => {
    if (workFlowModal === true) {
      setCompleteWoFun();
      handleWorkFlowModalClose();
    }
  }, [workFlowModal, handleWorkFlowModalClose, setCompleteWoFun]);


// Keep the ref always synced with the latest state
  // useEffect(() => {
  //   workflowsRef.current = workflows;
  // }, [workflows]);

  const tagUpdated = value => {
    const tagId = value?.id ?? value?.tag_id;
    workflows.forEach(wf => {
      updateWorkflowArray(wf.work_order_workflow_id, 'tags', prev =>
        prev.filter(tag => tag.id !== tagId)
      );
    });
    setWorkorderworkflowId('');
  };

  const completeNonRequiredwoStep = async (item, stepFlag) => {
    try {
      try {
        await updateStepComplete(item?.workorder_step_id, stepFlag, '');
      } catch (error) { }
    } catch (error) { }
  };

  const evaluateWorkflowCompletion =  (originalWorkflow, updatedSteps, forwardStatus, rqrdIncmpUpdt) => {
    const originalStepStatus =  areAllStepsCompleted(originalWorkflow);
    const anyRequiredStepIncomplete = updatedSteps.some(step => {
      const childrenIncomplete =
        step.children?.some(child => child.step_complete !== 1) ?? false;
      return step.step_required && (step.step_complete !== 1 );
    });

    const wasComplete =
      (originalStepStatus && !forwardStatus)
        ? false
        : originalWorkflow.workflow_complete === 1;
    if (anyRequiredStepIncomplete) return 0;
    if (wasComplete) return 1;

    const allStepsCompleted = updatedSteps.every(step => {
      const childrenComplete =
        step.children?.every(child => child.step_complete === 1) ?? true;
      return step.step_complete === 1;
    });

    const anyStepIncomplete = updatedSteps.some(step => {
      return step.step_complete !== 1 ;
    });
    if (allStepsCompleted && rqrdIncmpUpdt) return 1;
    if (anyStepIncomplete) return 0;

    return 0;
  };

    const evaluateStepCompletion = (parentStep, updatedSteps, rqrdIncmpUpdt, stepToUpdate) => {
        try {
          if (!parentStep?.children?.length) {
            return parentStep.step_complete;
          }

          if (!stepToUpdate?.step_required && stepToUpdate?.step_complete == 0) {
            if (
              stepToUpdate?.series_number !== null &
              stepToUpdate?.children?.length === 0
            ) {
              return 0
            }
          }

          const updatedChildren = parentStep.children.map(child => {
            const updatedChild = updatedSteps.find(
              s => s.workflow_step_id === child.workflow_step_id
            );
            return updatedChild || child;
          });
      
          const allChildrenComplete = updatedChildren.every(c => c.step_complete === 1);
          const anyRequiredChildIncomplete = updatedChildren.some(
            c => c.step_required && c.step_complete !== 1
          );
      
          if (anyRequiredChildIncomplete) return 0;
      
          if (parentStep.step_complete === 1) {
            if (rqrdIncmpUpdt) {
              return 0;
            }
            return 1;
          }
      
          if (allChildrenComplete) {
            return 1;
          }
      
          if (rqrdIncmpUpdt && allChildrenComplete) {
            return 1;
          }
      
          return 0;
        } catch (error) {
          console.error("Error in evaluateStepCompletion:", error);
          return parentStep.step_complete;
        }
      };


  const resolveWorkflowComplete = (
    stepToUpdate,
    forwardStatus,
    rqrdIncmpUpdt,
    workflowCompleteStatusFromSteps,
  ) => {
    if (!stepToUpdate?.step_required && stepToUpdate?.step_complete == 0) {
      if (
        stepToUpdate?.type === 'Create Series' ||
        (stepToUpdate?.series_number == null &&
          stepToUpdate?.children?.length === 0)
      ) {
        return 0
      }
    }
    if (workflowCompleteStatusFromSteps) return workflowCompleteStatusFromSteps;
    if (stepToUpdate?.isWfStepsRemaining) {
      return forwardStatus && rqrdIncmpUpdt ? 1 : 0;
    }
    return forwardStatus ? 1 : 0;
  };



    const updateStepsWithChildren = async (
    steps,
    stepToUpdate,
    isChildExist,
    isForward,
  ) => {
    let isParentStepValid = false;

    const updatedSteps = await Promise.all(
      steps.map(async step => {
        let updatedChildren = Array.isArray(step.children)
          ? await updateStepsWithChildren(
              step.children,
              stepToUpdate,
              isChildExist,
              isForward,
            )
          : [];

        let stepComplete = step.step_complete;
        const isTargetStep =
          step.workorder_step_id.toString() ===
          stepToUpdate.workorder_step_id.toString();
        const isSameSeries = step.series_number === stepToUpdate.series_number;
        const isCreateSeries = step.type === ContentTypes.CREATESERIES;

        if (isTargetStep) {
          const isNoteValid =
            stepToUpdate?.note_required === true
              ? stepToUpdate.notes?.workorder_workflow_step_notes?.length > 0
              : true;
          const isImageValid =
            stepToUpdate?.image_required === true
              ? stepToUpdate.attachment_list?.length > 0
              : true;
          const isStepValid =
            stepToUpdate?.step_required === true ? stepToUpdate?.step_complete === 1 : true;
          const nonReq_step = stepToUpdate?.step_required
            ? true
            : checkNonReqStepValidity(stepToUpdate);
            stepComplete = isForward
              ? isNoteValid && isImageValid
                ? stepComplete === 1
                  ? 0
                  : 1
                : stepComplete
              : isStepValid && isNoteValid && isImageValid && nonReq_step
              ? 1
              : 0;
          // }
        }

        if ( isSameSeries && isCreateSeries && !isChildExist) {

          // const allChildrenComplete = updatedChildren.every(
          //   child => child.step_complete === 1,
          // );
            const rqrdIncmpUpdt =  await checkIfAllChidCompleteDone(step)
          const seriesStatus = evaluateStepCompletion(step, updatedChildren, stepToUpdate);
          const isNoteValid =
            step.note_required === true
              ? step.notes?.workorder_workflow_step_notes?.length > 0
              : true;
          const isImageValid =
            step.image_required === true
              ? step.attachment_list?.length > 0
              : true;

          const isWfStepsRemaining =
            step?.isWfStepsRemaining || stepToUpdate?.isWfStepsRemaining;

          // // ✅ Await getSeriesCompletedsteps
          // isParentStepValid =
          //   stepToUpdate?.step_complete == 1 &&
          //   (isWfStepsRemaining
          //     ? await checkIfAllChidCompleteDone(step)
          //     : await checkParentStepCompletion(step.children, stepToUpdate));
          // const newStepComplete =
          //   allChildrenComplete &&
          //   isNoteValid &&
          //   isImageValid &&
          //   isParentStepValid
          //     ? 1
          //     : 0;

           // ✅ Await getSeriesCompletedsteps
          isParentStepValid =
          step.step_complete === 1 ? true :
            stepToUpdate?.step_complete == 1 &&
            (isWfStepsRemaining
              ? rqrdIncmpUpdt
              : await checkParentStepCompletion(step.children, stepToUpdate));
          const newStepComplete =
            seriesStatus &&
              isNoteValid &&
              isImageValid &&
              isParentStepValid
              ? 1
              : 0;

          if (stepComplete !== newStepComplete) {
            completeNonRequiredwoStep(
              { ...step, step_complete: newStepComplete },
              stepComplete === 1,
            );
            stepComplete = newStepComplete;
          }
        }
    return {
      ...(isTargetStep ? stepToUpdate : step),
      step_complete: stepComplete,
      children: updatedChildren,
    };

      }),
    );

    return updatedSteps;
  };

  const updateWorkflowSteps = async (stepToUpdate, isChildExist, isForward) => {
    const currentWorkflows = workflowsRef.current;
    let forwardStatus = false;
    let rqrdIncmpUpdt = false;
    let finalWorkflowCompleteStatus = 0;
    // Process workflows asynchronously
    const updatedWorkflows = await Promise.all(
      currentWorkflows.map(async workflowObject => {
        if (
          workflowObject.work_order_workflow_id.toString() ===
          stepToUpdate.work_order_workflow_id.toString()
        ) {
          const updatedSteps = await updateStepsWithChildren(
            workflowObject.Workflows_steps,
            stepToUpdate,
            isChildExist,
            isForward
          );

          const updatedWorkflowObject = {
            ...workflowObject,
            Workflows_steps: updatedSteps,
          };

          forwardStatus = await areAllStepsCompleted(updatedWorkflowObject);
          rqrdIncmpUpdt = stepToUpdate?.isWfStepsRemaining && await checkWorkflowCompletion(sono, updatedWorkflowObject?.work_order_workflow_id, forwardStatus);

          const workflowCompleteStatusFromSteps = evaluateWorkflowCompletion(
            workflowObject,
            updatedWorkflowObject.Workflows_steps,
            forwardStatus, 
            rqrdIncmpUpdt?.workflowComplete
          );
          finalWorkflowCompleteStatus = resolveWorkflowComplete(
            stepToUpdate,
            forwardStatus, 
            rqrdIncmpUpdt?.workflowComplete,
            workflowCompleteStatusFromSteps
          );

          return {
            ...updatedWorkflowObject,
            workflow_complete: finalWorkflowCompleteStatus,
          };
        }

        return workflowObject;
      })
    );

    setworkflows(updatedWorkflows);
    workflowsRef.current = updatedWorkflows;
  

    await workflowCmpltStatus(
      stepToUpdate?.work_order_workflow_id,
      updatedWorkflows.find(
        wf =>
          wf.work_order_workflow_id.toString() ===
          stepToUpdate.work_order_workflow_id.toString()
      )?.workflow_complete ?? 0
    );

    return updatedWorkflows;
  };



const responseFlagCache = new Map();

const getWoFlowResponseFlag = async (workflowId) => {
  if (responseFlagCache.has(workflowId)) {
    return responseFlagCache.get(workflowId);
  }

  try {
    const state = useWorkflowStore.getState();
    const { stepsById, stepsByWorkflowId } = state;

    const workflowStepIds = stepsByWorkflowId[workflowId] || [];

    // No steps → treat as incomplete
    if (workflowStepIds.length === 0) {
      responseFlagCache.set(workflowId, false);
      return false;
    }

    // Recursive check function
    const isStepFullyComplete = (stepId) => {
      const step = stepsById[stepId];
      if (!step) return false;

      if (step.step_complete !== 1) return false;

      if (Array.isArray(step.childrenIds) && step.childrenIds.length > 0) {
        return step.childrenIds.every(childId => isStepFullyComplete(childId));
      }

      return true;
    };

    // Workflow is complete only if all top-level steps are complete
    const isWorkflowComplete = workflowStepIds.every(stepId =>
      isStepFullyComplete(stepId)
    );

    responseFlagCache.set(workflowId, isWorkflowComplete);
    return isWorkflowComplete;

  } catch (error) {
    console.error("Error fetching workflow response flag:", error);
    return false;
  }
};

  

const checkWorkflowCompletion = async (sono, woWfId, forwardStatus) => {
    try {
      if (!forwardStatus) {
        return
      }

      const stepsFromDB = await getWoFlowStepAndType(
        sono,
        woWfId
      );

      const workflowComplete =
        stepsFromDB?.every(step => step.step_complete === 1) ? 1 : 0;

      return {
        workflowComplete,
      };
    } catch (error) {
      console.error("Error in checkWorkflowCompletion:", error);
      return {
        workflowComplete: false,
      };
    }
  };

  
  const checkParentStepCompletion = async (childSteps, CheckWF) => {
    try {
      // ✅ Extract only `step_complete` values
      const seriesSteps = childSteps.map(
        ({ workorder_step_id, step_complete }) => ({
          workorder_step_id,
          step_complete,
        }),
      );

      // ✅ Ensure `CheckWF` overrides step_complete status
      const updatedSeriesSteps = seriesSteps.map(step => ({
        ...step,
        step_complete:
          step.workorder_step_id === CheckWF.workorder_step_id
            ? CheckWF.step_complete
            : step.step_complete,
      }));
      // ✅ Validate all steps are complete
      const isParentStepValid = updatedSeriesSteps.every(
        s => s.step_complete === 1,
      );
      return isParentStepValid;
    } catch (error) {
      console.error('Error checking parent step completion:', error);
      return false;
    }
  };

   const checkIfAllChidCompleteDone = async (step) => {
    try {
      const seriesSteps = await getNonCompletedWorkflowStepLevelForCheck(step, false, sono);

      if (!Array.isArray(seriesSteps) || seriesSteps.length === 0) {
        setWorkflowStepType([]);
        return;
      }
      const requiredIncomplete = seriesSteps.filter(
        item => item.step_required && (!item.step_complete || item.step_complete === 0)
      );
      const requiredCount = requiredIncomplete.length;
      if (requiredCount === 0) {
        const nonRequiredSteps = seriesSteps.filter(item => !item.step_required && (item.step_complete !== 1));
        setWorkflowStepType(nonRequiredSteps);
      } else {
        setWorkflowStepType(requiredIncomplete);
      }

      const isAllChildStepsComplete = seriesSteps.every(step => step.step_complete === 1);
      return isAllChildStepsComplete;
    } catch (error) {
      console.error('Error checking child step completion:', error);
      return false;
    }
  };


  const forwardworkflowStepfun = async stepToUpdate => {
    await updateWorkflowSteps(
      stepToUpdate,
      stepToUpdate?.childrenIds && stepToUpdate?.childrenIds.length > 0 ? true : false,
      true,
    );
  };

  const backwardworkflowfun = async (stepToUpdate, deleteFlag) => {
    return await updateWorkflowSteps(stepToUpdate, false, deleteFlag);
  };

const checkForRemainingSteps = async (item) => {
try{
  setRequiredStepExistModalVisible(true);

  const checkStep = {
    work_order_workflow_id: item?.work_order_workflow_id,
    workorder_step_id: item?.workorder_step_id,
    series_number: item?.series_number,
  };

  setAllStepsChecked(true);
  setIsReqWWID(checkStep);

  const isAllStepsChecked = await areAllNonRqudStepsCompleted(item);
  setRequiredCountWorkflow(isAllStepsChecked ? 0 : 1);
  setIsAllRequiredStepsAreDone(isAllStepsChecked);
    } catch (e) {
  }
};


    const handleCheckbox = async (item, specificflow) => {
      const AttachContentRules = [];
      setErrorMsg([]);

      const content = item?.content_note?.trim() ?? '';
      const isStepComplete = item.step_complete === 1;
      const isGeneralField = item?.numeric_type === 'General Fields';

      // ✅ Run validations in parallel
      const [valid_phoneNumber, valid_email] = await Promise.all([
        isGeneralField && item?.numeric_unit === 'Phone number input'
          ? mobileNumberValidation(content)
          : true,
        isGeneralField && item?.numeric_unit === 'Email input'
          ? emailValidation(content)
          : true,
      ]);
      // ✅ Series validation
      if (
        !isStepComplete
          ? item.type === ContentTypes.CREATESERIES &&
            item.childrenIds?.length > 0 &&
            !(await checkIfAllChildCompleteDone(item))
          : false
      ) {
        const incompleteChildren = item.childrenIds
          .map(id => stepsById[Number(id)])

        if (item?.step_complete !== 1) {
          AttachContentRules.push(`Parent Step "${item.name}" is incomplete.`);
        }
        if (incompleteChildren.length > 0) {
          AttachContentRules.push(
            `Parent Step "${item.name}" is incomplete.`,
            `Series Steps are incomplete:\n${incompleteChildren
              .map(c => `* ${c.name}.`)
              .join('\n')}`,
          );
        }

        if (AttachContentRules.length > 0) {
          await checkForRemainingSteps(item);
        }
      } else {
        const validationErrors = itemValidation(
          item,
          specificflow,
          valid_email,
          valid_phoneNumber,
        );
        AttachContentRules.push(...validationErrors);

        // ✅ Update UI once
        if (validationErrors.length > 0) {
          setErrorMsgVisible(true);
        }
      }

      setErrorMsg(AttachContentRules);

      if ((!valid_email || !valid_phoneNumber) && !isStepComplete) return;

      // ✅ Workflow step handling
      if (!AttachContentRules.length) {
        const updatedItem = { ...item, step_complete: isStepComplete ? 0 : 1 };

        const actions = item?.isWfStepsRemaining
          ? [completeNonRequiredwoStep(updatedItem, isStepComplete), forwardworkflowStepfun(updatedItem)]
          : [forwardworkflowStepfun(updatedItem), completeNonRequiredwoStep(updatedItem, isStepComplete)];

        await Promise.all(actions); // ✅ Run both in parallel
      }
    };

    const itemValidation = (item, specificflow, valid_email, valid_phoneNumber) => {
      const errors = [];

      // ✅ Update requirements based on choice
      const choiceId = item?.choice_result;
      const matchedChoice = item?.step_choice?.find(choice => choice.choice_id === choiceId);

      if (matchedChoice && 
          (item?.type === EquipmentWorkFlows_Values.YesNo_Selection || 
          item?.type === EquipmentWorkFlows_Values.Create_Drop_Down)) {
        item.image_required = matchedChoice.image_required ?? item.image_required;
        item.note_required = matchedChoice.note_required ?? item.note_required;
      }

      // ✅ Validation rules
      const rules = [
        {
          condition: item.note_required && item.notes.workorder_workflow_step_notes.length === 0,
          message: EquipmentWorkFlows_Values.Note_Required
        },
        {
          condition: item.image_required && item.attachment_list.length === 0,
          message: EquipmentWorkFlows_Values.Attachment_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Add_Input_Field && 
                    (!item.content_note || valid_email === false || valid_phoneNumber === false),
          message: EquipmentWorkFlows_Values.Value_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Attach_Content && 
                    item.attachment_list.length === 0,
          message: EquipmentWorkFlows_Values.Attachment_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Create_Equipment && 
                    specificflow?.Equipments.length === 0,
          message: EquipmentWorkFlows_Values.Equipment_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Create_Drop_Down && 
                    (!item.choice_result),
          message: EquipmentWorkFlows_Values.Choice_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.YesNo_Selection && 
                    !item.choice_result,
          message: EquipmentWorkFlows_Values.Choice_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Complete_Form && 
                    (!item.attachment_list || item.attachment_list.length === 0),
          message: EquipmentWorkFlows_Values.ViewForm_Required
        },
        {
          condition: item.type === EquipmentWorkFlows_Values.Signature && 
                    !item.attachment_list.some(att => att.file_type === 'Signature'),
          message: EquipmentWorkFlows_Values.Signature_Required
        }
      ];

      // ✅ Collect errors
      for (const rule of rules) {
        if (rule.condition) errors.push(rule.message);
      }

      return errors;
    };

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkorderworkflowId('');
  };

  //code is required
  const handleNewTagPush = tag => {
    updateWorkflowArray(workorderworkflowId, 'tags', prev => [...prev, tag]);
    setWorkorderworkflowId('');
  };

  const handleWorkflowData = (stepName, data, workorderstepId) => {
    setWorkflowData(prevData => ({
      ...prevData,

      [stepName]: {
        content_note: data,
        work_order_step_id: workorderstepId,
      },
    }));
  };
  const sectionCollapseExpandHandler = async () => {
    const savedState = await getUserFromStorageAsync(
      'WORKFLOW_SCROLL_POSITIONS',
    );
    if (savedState && Object.hasOwn(savedState, route?.params?.sono)) {
      setCollapsedSections(savedState?.[route?.params?.sono]);
      handleScrollVerticalPostion(
        savedState?.[route?.params?.sono]?.scrollPostion,
      );
    } else {
      handleScrollVerticalPostion(0);
      setCollapsedSections({});
    }
  };
  React.useEffect(() => {
   
    if (workflows?.length === 0) {
      sectionCollapseExpandHandler();
    }
     return ()=>{
       handleScrollStorage(scrollPosition.current)
    }
  }, [scrollPosition.current]);

      const getWoResponse = async () => {
        try {
          const ifExist = await countByServiceOrderId(sono);
          if (ifExist > 0) {
            await fetchWorkflows(sono);
            // const response = await woresponse(sono);
          }
          // setLoading(false);
          // setInitialLoading(false);
        } catch (error) {
          // setLoading(false);
          //  setInitialLoading(false);
          // setworkflows([]);
        }
      };

  const expandedStepsHandler = async (response) => {
    const expSteps = await getUserFromStorageAsync('expandedSteps');
    const initialExpandedSteps = { ...expSteps };
    if (Object.keys(initialExpandedSteps).length > 0) {
      response?.forEach((workflow, index) => {
        workflow?.Workflows_steps?.forEach(step => {
          if (step?.children?.length > 0) {
            if (initialExpandedSteps[step.workorder_step_id] !== undefined) {
              initialExpandedSteps[step.workorder_step_id] =
                expSteps[step.workorder_step_id];
            } else {
              initialExpandedSteps[step.workorder_step_id] = true;
            }
          }
        });
      });
      setExpandedSteps(initialExpandedSteps);
    } else {
      response?.forEach((workflow, index) => {
        workflow?.Workflows_steps?.forEach(step => {
          if (step?.children?.length > 0) {
            initialExpandedSteps[step.workorder_step_id] = true;
          }
        });
      });
      setExpandedSteps(initialExpandedSteps);
    }
  }




  const triggerApiIfNeeded = () => {
    checkMemoryBoard();
    setServiceId('');
    setEquipmentId('');
    getWoResponse();
  }

  const checkAndUpdateData = async () => {
    if (loading) return;
    const parsedTabFlag = await getFlagForTabRender();
    const { fetchFlag, workOrderData } = getFlagForSocketRender();
    let reference_id = null;
    const isArrayPayload = Array.isArray(workOrderData);
    const needWoRender =
      isArrayPayload &&
      workOrderData.some(item => {
        const obj = item.objects?.[0];
        reference_id = obj?.reference_id;
        return (
          item.tableName === 'recent_view' &&
          obj?.reference_type === notesTagsTypes.work_order_work_flow
        );
      });
    if (needWoRender) {
      savePushInMemoryBoard(reference_id.toString());
    }
    await
     processSocketWorkOrderData({
      fetchFlag,
      workOrderData,
      sono,
      workflows,
      setworkflows,
      resetFlagForSocketRender,
      expandedSteps,
      setExpandedSteps,
      setWorkOrderList,
      setServiceOrderNotes,
      setworkodrDetailsTags
    });

    if (workflows?.length === 0 || parsedTabFlag) {
      triggerApiIfNeeded();
    }

    if (parsedTabFlag) {
      // setLoading(true);
      resetFlagForTabRender();
    }
  }

  const getEnabledvalues = async () => {
    const create_equipment = await getUserFromStorageAsync('create_equipment');
    setCreateEqpenable(create_equipment);
  };

  // useFocusEffect(
  //   useCallback(() => {
  //     getEnabledvalues();
  //     checkAndUpdateData();
  //   }, [loading, checkAndUpdateData, route]),
  // );

useFocusEffect(
  useCallback(() => {
    getEnabledvalues();
    checkAndUpdateData();
  }, [workflows?.length]) // 👈 safer & efficient
);
  

  const checkMemoryBoard = async () => {
  for (const it of workflows) {
    const flag = await findByRecordeRcentViewExists(
      10,
      it.work_order_workflow_id,
      notesTagsTypes.work_order_work_flow,
      sono
    );

    if (flag) {
      handleIsInMemoryBoard(true);
      return;
    }
  }

  handleIsInMemoryBoard(false);
};

    const handleTagDeletePush = (workflowId, tagId) => {
      updateWorkflowArray(workflowId, 'tags', prev => prev.filter(tag => tag.id !== tagId));
      setWorkorderworkflowId('');
    };


  const setCompleteWoFun = React.useCallback(async () => {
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


async function setWorkflowsCounts(wfStepData) {
  if (!Array.isArray(wfStepData) || wfStepData.length === 0) {
    setRequiredCountWorkflow(0);
    setWorkflowStepType([]);
    return;
  }

  const requiredIncomplete = wfStepData.filter(
    item => item.step_required && (!item.step_complete || item.step_complete === 0)
  );

  const requiredCount = requiredIncomplete.length;
  setRequiredCountWorkflow(requiredCount);
  if (requiredCount === 0) {
    const nonRequiredSteps = wfStepData.filter(item => !item.step_required && ( item.step_complete !== 1));
    setWorkflowStepType(nonRequiredSteps);
    return nonRequiredSteps
  } else {
    setWorkflowStepType(requiredIncomplete);
    return requiredIncomplete
  }
}




  React.useEffect(() => {
    const zoneWoStatusListener = EventRegister.addEventListener(
      EquipmentWorkFlows_Values.eventListener,
      _newStatus => {
        setCompleteWoFun();
      },
    );
    return () => {
      EventRegister.removeEventListener(zoneWoStatusListener);
    };
  }, [setCompleteWoFun]);


  React.useEffect(() => {
    const showInst = EventRegister.addEventListener('SHOW_STEP_MODE', mode => {
      if (mode === 'open') {
        viewRemainingOpenSteps(false, 0, 'header', 'required');
      } else if (mode === 'all') {
        viewRemainingOpenSteps(true, 0, 'header', 'open');
      } else if (mode === 'required') {
        viewRemainingOpenSteps(true, 0, 'header', 'all');
      }
    });
 
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [viewRemainingOpenSteps]);

  const viewRemainingOpenSteps = React.useCallback(
    async (val, id, type, val2) => {
      type !== 'children';

      try {
        if (type === 'single') {
           fetchIncompleteWorkflowsSteps(
            sono,
            id,
            false,
            val2 ?? true,
          );
        } else if (type === 'all') {
           workflows.map(workflow =>
             fetchIncompleteWorkflowsSteps(
              sono,
              workflow.work_order_workflow_id,
              false,
              val,
            ),
          );
        } else if (type === 'header') {
          if (val2 === 'all') {
          await getWoResponse();
          } else if (val2 === 'open') {
            fetchNonCompletedWorkflows(sono, false, false);
          } else if (val2 === 'required') {
            fetchNonCompletedWorkflows(sono, false, true);
          } else {
            console.warn('Unknown val2 mode:', val2);
          }
        } else if (type === 'children') {
          loadSeriesChildren(
           sono,
           id.workorder_step_id, // parent step ID
           id.work_order_workflow_id, // workflow ID
           id.series_number, // series number
           !val, // required only?
         );
        } else {
          console.warn('No matching workflow found for ID:', id);
        }
      //  if (updateWorkflows != null) {
      //    setworkflows(updateWorkflows || []);
      //  }
      } catch (error) {
        console.error('Error in viewRemainingOpenSteps:', error);
      } finally {
        setAllStepsChecked(false);
        setIsAllStepsChecked(false);
        setIsReqWWID(null);
        setRequiredStepExistModalVisible(false);
        setRequiredCountWorkflow(null);
        // setInitialLoading(false);
      }
    },
    [],
  );



  React.useEffect(() => {
    const expanded = EventRegister.addEventListener(
      'EXPANDED_ALL_WORKFLOWS',
      async () => {
        setExpandAllWorkflows(!expandAllWorkflows);
      },
    );
    return () => {
      EventRegister.removeEventListener(expanded);
    };
  }, [expandAllWorkflows]);

  const extractIds = (list) => {
    const ids = [];
    list.forEach(item => {
      if (item.hasOwnProperty('work_order_workflow_id')) {
        ids.push(item.work_order_workflow_id);
      }
    });
    return ids;
  }


const areAllStepsCompleted = (workflowId) => {
  const stepIds = stepsByWorkflowId[workflowId] || [];
  for (let id of stepIds) {
    const step = stepsById[id];
    if (!step) continue;
    if (step.step_complete !== 1) return false;
  }
  return true;
};

  const completeStepLevel = async (specificStep) => {
    try {
      const currentWorkflows = workflowsRef.current;
      let workflowCompleteStatusFromSteps = 0;
      let rqrdIncmpUpdt = false;
      let finalWorkflowCompleteStatus = 0;

      const updatedWorkflows = await Promise.all(currentWorkflows.map(async item => {
        if (
          item.work_order_workflow_id.toString() ===
          specificStep.work_order_workflow_id.toString()
        ) {
          const updatedSteps = item.Workflows_steps.map(step =>
            step.workorder_step_id.toString() ===
              specificStep.workorder_step_id.toString()
              ? specificStep
              : // step_complete: specificStep.step_complete ?? step.step_complete,
              // attachment_list: specificStep.choice_result ?? [],
              // notes: specificStep.notes?.workorder_workflow_step_notes ?? [],
              // choice_result: specificStep.choice_result ?? ''
              step,
          );

          const forwardStatus = areAllStepsCompleted({
            ...item,
            Workflows_steps: updatedSteps,
          });

          // Check if workflow should be marked complete based on response flag
          rqrdIncmpUpdt = await checkWorkflowCompletion(sono, specificStep?.work_order_workflow_id, forwardStatus);
          workflowCompleteStatusFromSteps = evaluateWorkflowCompletion(
            item,
            updatedSteps,
            forwardStatus,
            rqrdIncmpUpdt?.workflowComplete
          );

          finalWorkflowCompleteStatus = resolveWorkflowComplete(
            specificStep,
            forwardStatus,
            rqrdIncmpUpdt?.workflowComplete,
            workflowCompleteStatusFromSteps
          );
          return {
            ...item,
            Workflows_steps: updatedSteps,
            workflow_complete: finalWorkflowCompleteStatus,
          };
        }
        return item;
      }));


      // Commit state updates
      setworkflows(updatedWorkflows);
      workflowsRef.current = updatedWorkflows;


      // Update server workflow completion status
      await workflowCmpltStatus(
        specificStep.work_order_workflow_id, finalWorkflowCompleteStatus
      );
      return updatedWorkflows;
    } catch (error) {
      console.error('❌ Error in completeStepLevel:', error, "__________", "C");
    }
    // })
  };


    const completeworkflowLevel = async (WoWfId, type) => {
      updateWorkflow(WoWfId, { workflow_complete: type });

      if (internetConnection) {
        workflowCompelteUpdate(WoWfId, type);
        await workflowCmpltStatus(WoWfId, type);
      } else {
        await workflowCmpltStatus(WoWfId, type);
      }
    };



  const areAllRequiredStepsCompleted = (
    workflowId,
    stepsById,
    stepsByWorkflowId,
    internetConnection
  ) => {
    if (!stepsByWorkflowId?.[workflowId]) return false;

    const checkStepRecursively = (stepId) => {
      const step = stepsById?.[stepId];
      if (!step) return true;

      const isStepValid =
        !step.step_required ||
        checkStepRules({ item: step, isConnected: internetConnection });

      const areChildrenValid =
        step.childrenIds?.length > 0
          ? step.childrenIds.every(checkStepRecursively)
          : true;

      return isStepValid && areChildrenValid;
    };

    return stepsByWorkflowId[workflowId].every(checkStepRecursively);
  };

  const areAllNonRequiredStepsCompleted = (
    workflowId,
    stepsById,
    stepsByWorkflowId
  ) => {
    if (!stepsByWorkflowId?.[workflowId]) return false;

    const checkStepRecursively = (stepId) => {
      const step = stepsById?.[stepId];
      if (!step) return true;

      const isStepValid =
        !step.step_required ? step.step_complete === 1 : true;

      const areChildrenValid =
        step.childrenIds?.length > 0
          ? step.childrenIds.every(checkStepRecursively)
          : true;

      return isStepValid && areChildrenValid;
    };

    return stepsByWorkflowId[workflowId].every(checkStepRecursively);
  };


const areAllNonRqudStepsCompleted = (parentStep) => {

  if (!parentStep?.childrenIds || parentStep.childrenIds.length === 0) 
    return true;

  return parentStep.childrenIds.every((childId) => {
    const child = stepsById[childId];
    if (!child) return false; // defensive safety
    // Step completion rule
    const isStepValid = child.step_required
      ? child.step_complete === 1
      : true;

    // Note rule
    const isNoteValid = child.note_required === true
      ? child.notes?.workorder_workflow_step_notes?.length > 0
      : true;

    // Image rule
    const isImageValid = child.image_required === true
      ? child.attachment_list?.length > 0
      : true;

    return isStepValid && isNoteValid && isImageValid;
  });
};


  const replaceWorkflowStep = (workflow) => {
    const softRelaod = areAllRequiredStepsCompleted(workflow);
  }


  const updateForcedSteps = (workflow, WoWfSpId) => {
  return workflow.Workflows_steps.map(step => {
    const isTargetStep = WoWfSpId ? MathTruncHandler(step.workorder_step_id) === MathTruncHandler(WoWfSpId) : true;
    if (!isTargetStep) return step;

    const newStepComplete = isForceStepValid(step) ? 1 : step.step_complete;
    if (newStepComplete !== step.step_complete) {
      completeNonRequiredwoStep(step, false);
    }

    return { ...step, step_complete: newStepComplete };
  });
};

const isForceStepValid = (step) => {
  const noteValid = step.note_required ? step.notes?.workorder_workflow_step_notes?.length > 0 : true;
  const imageValid = step.image_required ? step.attachment_list?.length > 0 : true;
  const stepRequiredValid = step.step_required ? step.step_complete === 0 : true;

  return noteValid && imageValid && stepRequiredValid;
};

const forciblyCompletes = async (key) => {
  try {
    const WoWfId = typeof key === 'object' ? key.work_order_workflow_id : key;
    const WoWfSpId = typeof key === 'object' ? key.workorder_step_id : null;

    if (typeof key === 'object') {
      const updatedWorkflows = await Promise.all(
        workflows.map(async workflow => {
          if (MathTruncHandler(workflow.work_order_workflow_id) !== MathTruncHandler(WoWfId)) {
            return workflow;
          }

          const updatedSteps = updateForcedSteps(workflow, WoWfSpId);
          const CmplWkfl = { ...workflow, Workflows_steps: updatedSteps };
          const forwardStatus = areAllStepsCompleted(CmplWkfl);
          const rqrdIncmpUpdt = await checkWorkflowCompletion(sono, CmplWkfl?.work_order_workflow_id, forwardStatus);

          return { ...CmplWkfl, workflow_complete: rqrdIncmpUpdt?.workflowComplete };
        })
      );

      setworkflows(updatedWorkflows);
      if (typeof key !== 'object') {
        await updateWorkflowComplete(WoWfId, internetConnection);
      }

      setIsforciblyCompletesPrevious(prev => ({ ...prev, [key]: true }));
      setIsAllRequiredStepsAreDone(false);
      setIsAllNonRequiredStepsAreDone(false);
      setRequiredStepExistModalVisible(false);
    } else {
      await completeworkflowLevel(WoWfId, 1);
    }
  } catch (error) {
    console.error('Error in forciblyCompletes:', error);
  }
};

  const forciblyCompletesFalse = key => {
    if (isforciblyCompletesPrevious.hasOwnProperty(key)) {
      const updatedState = { ...isforciblyCompletesPrevious };
      delete updatedState[key];
      setIsforciblyCompletesPrevious(updatedState);
    }
  };

  const forciblyCompletesAll = async (wflows, work_order_id, status) => {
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
      if (internetConnection) {
        res = await wostatusasync(work_order_id, status);
        await updateOfflineStatus(work_order_id, status);
      } else {
        await updateOfflineStatus(work_order_id, status);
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


    const forwardworkflowfun = workflow => {
      setworkflows(prevWorkflows => {
        const updatedWorkflows = prevWorkflows.map(item => {
          if (item.workflow_id === workflow.workflow_id) {
            return workflow;
          }
          return item;
        });
        return updatedWorkflows;
      });
    };




  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const workFlowRes = await workorderListAsync(sono);
      await insertOrReplaceBulkObjects(workFlowRes);

      await getWoResponse();
    } catch (error) {
    } finally {
      setRefreshing(false);
    }
  };


  const resetReqStepModal = () => {
  setRequiredStepExistModalVisible(false);
  setIsAllRequiredStepsAreDone(false);
  setIsAllNonRequiredStepsAreDone(false);
  setIsReqWWID(null);
  setRequiredCountWorkflow(null);
  setAllStepsChecked(false);
  setWorkflowStepType([]);
};


  const handleScrollStorage = useCallback(async position => {
    const savedState = await getUserFromStorageAsync(
      'WORKFLOW_SCROLL_POSITIONS',
    );
    let handleHeaderData;
    if (savedState) {
      if (Object.hasOwn(savedState, route?.params?.sono)) {
        handleHeaderData = {
          ...savedState,
          [route?.params?.sono]: {
            ...savedState?.[route?.params?.sono],
            scrollPostion: position,
          },
        };
      } else {
        handleHeaderData = {
          ...savedState,
          [route?.params?.sono]: {
            scrollPostion: position,
          },
        };
      }
    } else {
      handleHeaderData = { [route?.params?.sono]: { scrollPostion: position } };
    }

    await saveUserInLocalStorageAsync(
      handleHeaderData,
      'WORKFLOW_SCROLL_POSITIONS',
    );

    handleScrollVerticalPostion(position);
  },[]);

const handleOpenRequiredStepsModal = async (workflowItem) => {
  try {
    if (jobStatus === Status.COMPLETED) return;

    const { workflow_complete, work_order_workflow_id } = workflowItem;
    const isIncomplete = workflow_complete === 0 || workflow_complete === null;


    if (!isIncomplete) {
      return completeworkflowLevel(
        work_order_workflow_id,
        workflow_complete === 1 ? 0 : 1
      );
    }

  // const isIncomplete =  !(await getWoFlowResponseFlag(
  //                         it?.work_order_workflow_id,
  //                       ))
    setRequiredStepExistModalVisible(true);
    setWorkflowsCounts(work_order_workflow_id);
    setIsReqWWID(work_order_workflow_id);
      const allRequiredDone = areAllRequiredStepsCompleted(
        work_order_workflow_id,
        stepsById,
        stepsByWorkflowId,
        internetConnection
      );

      const allNonRequiredDone = areAllNonRequiredStepsCompleted(
        work_order_workflow_id,
        stepsById,
        stepsByWorkflowId
      );

      setIsAllRequiredStepsAreDone(allRequiredDone);
      setIsAllNonRequiredStepsAreDone(allNonRequiredDone);


    const wfStepData = await getWoFlowStepAndType(sono, work_order_workflow_id);

    const requiredIncomplete = await setWorkflowsCounts(wfStepData);

    if (!requiredIncomplete?.length) {
      await completeworkflowLevel(
        work_order_workflow_id,
        workflow_complete === 1 ? 0 : 1
      );
    }
  } catch (error) {
    console.error('❌ handleOpenRequiredStepsModal error:', error);
  }
};


const caputeScrollOnUnmount = (event) => {
    scrollPosition.current = event.nativeEvent.contentOffset.y;
  };

const tagHandler = (work_order_workflow_id) => {
  setColorModalVisible(true);
  setServiceId(sono);
  setWorkorderworkflowId(work_order_workflow_id);

}





const memoizedRoute = useMemo(() => route, [route]);
const memoizedNavigation = useMemo(() => navigation, [navigation]);



  return (
    <View style={styles.flexContainer}>
      {initialLoading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (

        <SectionsListComponent
          // workflows={workflows}
          refreshing={refreshing}
          onRefresh={onRefresh}
          jobStatus={jobStatus}
          navigation={memoizedNavigation}
          route={memoizedRoute}
          tagHandler={tagHandler}
          tagUpdated={tagUpdated}
          createEqpenable={createEqpenable}
          handleOpenRequiredStepsModal={handleOpenRequiredStepsModal}
          showInstructions={showInstructions}
          completeStepLevel={completeStepLevel}
          handleTagDeletePush={handleTagDeletePush}
    handleCheckbox={handleCheckbox}
    replaceWorkflowStep={replaceWorkflowStep}
    handleWoStatusFun={handleWoStatusFun}
    backwardworkflowfun={backwardworkflowfun}
    completeworkflowLevel={completeworkflowLevel}
        />
      )}
        <>
      {removeWorkflowModalData.isOpen && (<RemoveYesNoWorkFlows/>)}
      {yesOrNoModalData.isOpen &&  (<YesOrNoModal />)}

      {ColorModalVisible && (<ColorModal
        handlecolorModal={() => setColorModalVisible(false)}
        handleCloseModal={ColorModalVisible}
        navigation={navigation}
        serviceId={serviceId}
        equipmentId={equipmentId}
        workflowId={workorderworkflowId}
        onNewTagPush={handleNewTagPush}
        workorderworkflowId={workorderworkflowId}
        onNewTagPushWorkFlow={handleNewTagPush}
        handleClearAction={handleClearAction}
        uuid={uuid}
        referenceType={notesTagsTypes.work_order_work_flow}
        workflowTag={true}
      />)}



      {CompleteWoModalVisible && (<CompleteWoModal
        handleCompleteWoModal={() => setCompleteWoModalVisible(false)}
        handleWoCloseModal={CompleteWoModalVisible}
        navigation={navigation}
        completeData={workflowData}
      />)}





      {RequiredStepExistModalVisible &&
        requiredCountWorkflow !== null &&
        Array.isArray(workflowStepType) &&
        workflowStepType.length > 0 && (
          <RequiredStepsExistModal
            onClose={resetReqStepModal}
            onVisible={RequiredStepExistModalVisible}
            viewRemaingOpenStepsFun={viewRemainingOpenSteps}
            forciblyCompletes={forciblyCompletes}
            isAllRequiredStepsAreDone={isAllRequiredStepsAreDone}
            isAllNonRequiredStepsAreDone={isAllNonRequiredStepsAreDone}
            getIsReqWWID={getIsReqWWID}
            requiredCountWorkflow={requiredCountWorkflow}
            allStepsChecked={allStepsChecked}
            workflowStepType={workflowStepType}
          />
      )}



      {ErrorMsgVisible && (<ErrorMsgModal
        props={() => setErrorMsgVisible(false)}
        props3={ErrorMsgVisible}
        message={ErrorMsg}
        woId={route?.params?.sono}
      />)}

      {/* {workFlowStatusModalVisible && (<WoStatusUpdateModal2
        modalVisible={workFlowStatusModalVisible}
        handleModal={() =>
          setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
        }
        navigation={navigation}
        params={route?.params}
        handleWoStatusFun={handleWoStatusFun}
      />)} */}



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
          status={Status.COMPLETED}
        />
      )}

      



          {workflowChildrenNoteModal.isOpen && (
            <AddEditNoteNewModal
              NoteModalVisible={workflowChildrenNoteModal.isOpen}
              {...workflowChildrenNoteModal.AddEditModalDataState}
              handleNoteModal={()=>{
                // Keyboard.dismiss();
                handleWorkFlowChildrenNoteModal({isOpen:false, AddEditModalDataState:{}})
              }}
            />
          )}
          </>
    </View>
  );
};
  const getItemLayout = (sections, index) => {
    let offset = 0;
    let itemIndex = index;

    for (let i = 0; i < sections.length; i++) {
      // Count the header
      if (itemIndex === 0) {
        return {
          index,
          length: HEADER_HEIGHT,
          offset,
        };
      }

      offset += HEADER_HEIGHT;
      itemIndex--;

      // Count items
      if (itemIndex < sections[i].data.length) {
        return {
          index,
          length: ITEM_HEIGHT,
          offset: offset + ITEM_HEIGHT * itemIndex,
        };
      }

      offset += ITEM_HEIGHT * sections[i].data.length;
      itemIndex -= sections[i].data.length;
    }

    // fallback
    return {
      index,
      length: ITEM_HEIGHT,
      offset,
    };
  };


  
  const SectionsListComponent =({refreshing,
    onRefresh,
    // workflows,
    jobStatus,
    route,
    navigation,

    //methods
    tagHandler,
    tagUpdated,
    handleOpenRequiredStepsModal,
    completeStepLevel,
    handleTagDeletePush,
    handleWoStatusFun,
    backwardworkflowfun,
    //state
    createEqpenable,
    showInstructions,

    //temp

    handleCheckbox,
    replaceWorkflowStep,
    completeworkflowLevel,
  }) => {
const {
    workflows,
    stepsByWorkflowId,
    loading,
    initialLoading,
    fetchWorkflows, // Action to fetch
    completeStep, // Example action
    stepsById,
    updateStep
    // Add more as needed
  } = useWorkflowStore();
      const [DeleteTagModalVisible, setDeleteTagModalVisible] = useState(false);
      const [DeleteTag, SetDeleteTag] = useState({});
      const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] = useState(false);
      const [wfId, setWfId] = useState(null);
      const [MemoryBoardPreview, setMemoryBoardPreview] = useState(false);
      const [selectedItem, setSelectedItem] = useState(null);
      const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] = useState(false);

      const sono = route?.params?.sono;
    const internetConnection = useIsConnected();
    const { collapsedSections, setCollapsedSections} = useWorkflowContext();
    const { setworkflows, setWorkOrderList, isInMemoryBoard, handleIsInMemoryBoard, expandedSteps,setExpandedSteps}  = useTabData();

    const {fontSize, iconSize} = useFontSize();
    const orientation = HandleModeChange();
    const iconSizeValue = increaseIconSize(22, iconSize);

    const handlerLongClick = tag => {
      setDeleteTagModalVisible(true);
      SetDeleteTag(tag);
    };


    const equipmentUpdate = (equipId, woWfId) => {
                        deleteWorkflowEquipFun(
                          equipId,
                          woWfId,
                          setworkflows,
                          setWorkOrderList,
                          sono,
                          internetConnection,
                        );
    };


    const savePushInMemoryBoard = id =>
      updateWorkflow(id, { isInMemoryBoard: true });

    const removeInMemoryBoard = id =>
      updateWorkflow(id, { isInMemoryBoard: false });


    
    const workflowEquipCreateHandler = async (item) => {
        const custEquipCount = await getCustomerEquipmentCount(route?.params?.custNo) ?? 0
      
                        if (custEquipCount <= 0) {
                          SubNavigation({
                            to: CREATEEQUIPMENT,
                            navigation: navigation,
                            params: {
                              equipment_id: 0,
                              sono: route?.params?.sono,
                              jobStatus: route?.params?.jobStatus,
                              custNo: route?.params?.custNo,
                              customerName: route?.params?.customerName,
                              interfacenumber: route?.params?.interfacenumber,
                              customerDesc: route?.params?.customerDesc,
                              work_order_workflow_id:
                                item?.work_order_workflow_id,
                              workorder_step_id: 0,
                              type: 'Add',
                              refreshnewEquipment: refreshnewEquipment,
                              pageName: 'workflows',
                              // route: route?.params?.route,
                              // from_screen: route?.params?.from_screen ? route?.params?.from_screen : '',
                            },
                          });
                        } else {

                          addWorkflowEquipment(item);
                        }
    }

      const refreshnewEquipment = equipment => {
        const eqId = equipment?.data?.equipment_id;
        updateWorkflowArray(equipment.workflowId, 'Equipments', prev => {
          const idx = prev.findIndex(eq => eq.equipment_id === eqId);
          if (idx === -1) return prev;
          const updated = [...prev];
          updated[idx] = equipment;
          return updated;
        });
      };

    const addWorkflowEquipment = (item) => {
    SubNavigation({
      to: ADDEQUIPMENT,
      navigation: navigation,
      params: {
        sono: route?.params?.sono,
        jobStatus: route?.params?.jobStatus,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        work_order_workflow_id:
          item?.work_order_workflow_id,
        workorder_step_id: 0,
        pageName: 'workflows',
        interfacenumber: route?.params?.interfacenumber,
        customerDesc: route?.params?.customerDesc,
        type: 'Add',
      },
    });
    }

    const toggleStep =  useCallback(async(workorder_step_id) => {
    
      const newSteps = {
        ...expandedSteps,
        [workorder_step_id]: !expandedSteps[workorder_step_id],
      };
      setExpandedSteps(newSteps);
      await saveUserInLocalStorageAsync(newSteps, 'expandedSteps');
    
    },[expandedSteps]);



    const keyExtractor = useCallback(
      (item) => `${item?.workorder_step_id}`,
      []
    );

    const SectionItemSeparator = () => {
    return <View style={styles.itemSeparator} />;
    };

    const SectionEmptyItems = () => {
      return (
        <View style={styles.sectionEmptyItem}>
          <Text>{Strings.NOWORKFLOWS}</Text>
        </View>
      );
    };

    const SectionFooterItems = () => {
      return (
        <>
          {workflows.length > 0 && (
            <View
              pointerEvents={
                jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
              }>
              <View style={WorkFlowStyles.cmpltBtnMainView}>
                <View style={WorkFlowStyles.cmpltBtnSubView}>
                  <TouchableOpacity
                    testID={WorkflowsTestIds.wfUpdateWoStatus}
                    onPress={() =>
                      setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
                    }
                    style={styles.flexIconRow}>
                    <Image
                      source={require('../../assets/Images/UnFilledDoc.png')}
                      style={styles.UnFilledDoc(iconSize)}
                    />
                    <Text style={WorkFlowStyles.dropdownStatusTxt(fontSize)}>
                      {'Update Work Order Status'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={WorkFlowStyles.bottomView} />
            </View>
          )}
        </>
      );
    };

        const processedWorkflows = useMemo(() => {
          return workflows.map(wf => ({
            title: wf.workflow_name || wf.work_order_label,
            data: collapsedSections[wf.work_order_workflow_id]
              ? stepsByWorkflowId[wf.work_order_workflow_id] || []
              : [], // Array of step IDs
            wf, // Pass full wf for header if needed
          }));
        }, [stepsByWorkflowId, collapsedSections]);

    const headerExpandHandler = useCallback((id) => {
          handleOpenCloseWorkFlows(id)
            setCollapsedSections(prev => {
              return {
                ...prev,
                [id]: !prev[id],
              };
            });
            // scrollViewRef.current?.recordInteraction();

    }, [collapsedSections]);
    
    const handleOpenCloseWorkFlows = async (id) => {
                    const savedState = await getUserFromStorageAsync(
                      'WORKFLOW_SCROLL_POSITIONS',
                    );
                    let handleHeaderData;
                    if (savedState) {
                      if (Object.hasOwn(savedState, route?.params?.sono)) {
                        handleHeaderData = {
                          ...savedState,
                          [route?.params?.sono]: {
                            ...savedState?.[route?.params?.sono],
                            [id]: !savedState?.[route?.params?.sono][id],
                          },
                        };
                      } else {
                        handleHeaderData = {
                          ...savedState,
                          [route?.params?.sono]: {
                            [id]: true,
                          },
                        };
                      }
                    } else {
                      handleHeaderData = {[route?.params?.sono]: {[id]: true}};
                    }

                    await saveUserInLocalStorageAsync(
                      handleHeaderData,
                      'WORKFLOW_SCROLL_POSITIONS',
                    );
      }

    const blueMemoryBoardHandler = useCallback((section) => {
        setMemoryBoardPreview(!MemoryBoardPreview);
                        setSelectedItem({...section, type: 'WORKFLOW'});
    },[MemoryBoardPreview])

    const memoryBoardHandler = useCallback((section) => {
         setAddMemoryBoardModalVisible(true);
         setWfId(section.work_order_workflow_id);
    },[AddMemoryBoardModalVisible])

    const analyzeWorkflows = (stepIds = [], stepsById) => {
      let viewFormRequired = false;
      let completedStepsCount = 0;
      let equipRequired = false;

      const checkStep = (stepId) => {
        const item = stepsById[stepId];
        if (!item) return;

        // Count step_complete
        if (item.step_complete === 1) {
          completedStepsCount++;
        }

        // REQUIRED: COMPLETEFORM with no attachments
        if (
          !viewFormRequired &&
          item.type === ContentTypes.COMPLETEFORM &&
          item.step_required &&
          (!item.attachment_list || item.attachment_list.length === 0)
        ) {
          viewFormRequired = true;
        }

        // REQUIRED: CREATEEQUIPMENT
        if (
          !equipRequired &&
          item.type === ContentTypes.CREATEEQUIPMENT &&
          item.step_required
        ) {
          equipRequired = true;
        }

        // Stop early if both found
        if (viewFormRequired && equipRequired) return;

        // Traverse childrenIds
        if (Array.isArray(item.childrenIds)) {
          for (const childId of item.childrenIds) {
            checkStep(childId);
            if (viewFormRequired && equipRequired) return; // early break
          }
        }
      };

      // MAIN LOOP
      for (const stepId of stepIds) {
        checkStep(stepId);
        if (viewFormRequired && equipRequired) break;
      }

      return {
        viewFormRequired,
        completedStepsCount,
        equipRequired,
      };
    };

    const SectionHeaderItems = ({ section, sectionData }) => {
      const analyzedData = analyzeWorkflows(
        stepsByWorkflowId[section.work_order_workflow_id] || [],
        stepsById
      );

    return (
      <View style={styles.sectionHeaderContainerStyles(
        collapsedSections[section.work_order_workflow_id]
      )}>
        <TouchableOpacity
          onPress={() => headerExpandHandler(section.work_order_workflow_id)}
          testID="woFlow"
        >
              <View style={WorkFlowStyles.wfnameStyle}>
                <View style={styles.flexRow}>
                  <View
                    style={styles.justifyAlignCenter}>
                    <TouchableOpacity
                        onPress={() => handleOpenRequiredStepsModal(section)}
                      // disabled={
                      //   it?.workflow_complete === 1
                      // }
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {section?.workflow_complete ? (
                          <Icon
                            name={IconNames.CHECKMARK}
                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                            style={WorkFlowStyles.checkMark}
                          />
                        ) : (
                          <Icon
                            name={IconNames.STOP}
                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                            color={Colors.white}
                            style={WorkFlowStyles.checkMark}
                          />
                        )}
                      </View>
                    </TouchableOpacity>
                  </View>
               
                  <View
                    style={[
                      styles.orientationBasedWidth(orientation),
                      { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end' },
                      ]}>
                    <Text
                      // numberOfLines={2}
                      style={[
                        WorkFlowStyles.workflownameView(fontSize),
                        { flexShrink: 1, marginRight: 4 },
                      ]}
                    >
                        {section.workflow_name} :
                          <Text style={{ color: Colors.gray10, fontSize: 12 }}>
                            {` (${analyzedData?.completedStepsCount}/${sectionData.length})`}
                        </Text>
                    </Text>

           
                  </View>
                </View>
                <View
                  pointerEvents={
                    jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
                  }
                  style={[styles.addquipment]}>
                <ViewFormIconButton
                  formItem={section}
                  navigation={navigation}
                  sono={sono}
                  completeStepLevel={completeStepLevel}
                  interfacenumber={route?.params?.interfacenumber}
                  viewFormRequired={analyzedData?.viewFormRequired}
                  replaceWorkflowStep={replaceWorkflowStep}
                />
                  {createEqpenable === true && (
                    <View style={styles.addequipmentimg}>
                      {section?.Equipments?.length > 0 ? (
                        <TouchableOpacity
                          testID='WorkFlowEqptEdit'
                          onPress={() =>
                            addWorkflowEquipment(section)
                          }>
                          <Image
                            source={require('../../assets/Images/EditEqptimg.png')}
                            style={WorkFlowStyles.usericon(iconSize)}
                          />
                        </TouchableOpacity>
                      ) : (
                          <TouchableOpacity
                            testID='wflEqptCreation'
                            onPress={() => workflowEquipCreateHandler(section)}>
                            {!analyzedData?.equipRequired
                              ? (<EquipmentAddIcon
                                width={iconSizeValue}
                                height={iconSizeValue}
                                style={WorkFlowStyles.usericon(iconSize)}
                              />) : (<EquipAddRed
                                width={iconSizeValue}
                                height={iconSizeValue}
                                style={WorkFlowStyles.usericon(iconSize)}
                              />)
                            }
                          </TouchableOpacity>
                      )}
                    </View>
                  )}
                  {section.isInMemoryBoard || isInMemoryBoard ? (
                    <TouchableOpacity  testID='mBoardBlue'
                      onPress={() => blueMemoryBoardHandler(section)}>
                      <BlueMemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={WorkFlowStyles.usericon(iconSize)}
                      />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      testID='mBoard'
                      onPress={() => memoryBoardHandler(section)}>
                      <MemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={WorkFlowStyles.usericon(iconSize)}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </TouchableOpacity>
            <View style={WorkFlowStyles.workorderLabelView}>
              <View>
                <Text style={WorkFlowStyles.labelText(fontSize)}>
                  {section?.workflow_note}
                </Text>
              </View>
              <View
                pointerEvents={
                  jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
                }
                style={WorkFlowStyles.addTagView}>
                <View style={WorkFlowStyles.addTagsecondView}>
                  <TouchableOpacity
                    testID={WorkflowsTestIds.wfTagAddButton}
                    onPress={()=>tagHandler(section?.work_order_workflow_id)}>
                    <View style={WorkFlowStyles.descTag}>
                      <Text style={WorkFlowStyles.descTagTxt(fontSize)}>Tag</Text>

                      <EditPlusIcon
                        width={15}
                        height={15}
                        style={styles.editPlusIcon}
                      />
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            <View
              pointerEvents={
                jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
              }>
              <View style={WorkFlowStyles.tagsView}>
                <View
                  style={styles.flexRowWrap}>
                  {section?.tags?.length > 0 && section?.tags?.map((it, i) => (
                    <TagItems
                      key={i}
                      it={it}
                      handlerLongClick={handlerLongClick}
                    />
                  ))}
                </View>
              </View>
            </View>
            <View style={styles.paddingH8}>
              {section?.Equipments?.length > 0 &&  (
                <EquipmentCard
                  item={section?.Equipments[0]}
                  section={section}
                  key={section?.Equipments[0]}
                  navigation={navigation}
                  route={{...route, pageName: 'workflows'}}
                  equipmentUpdate={equipmentUpdate}
                  referencetype={'workflows'}
                  work_order_workflow_id={section?.work_order_workflow_id}
                  deleteProp={equipmentDeleteProp?.workflow}
                />
              )}
            </View>
          </View>
        );
    }

  const ChildrenRenderItem = useCallback(({childItem,section}) => {
    return (
                  <View
                        pointerEvents={jobStatus === 'Completed' ? 'none' : 'auto'}   
                          style={styles.ChildrenStepsContainer}>
                             <WorkFlowSteps
              completeStepLevel={backwardworkflowfun}
              handleCheckbox={handleCheckbox}
              item={childItem}
              navigation={navigation}
              replaceWorkflowStep={replaceWorkflowStep}
              route={route}
              sono={sono} 
              selectedSection={section}                  
              completeworkflowLevel={completeworkflowLevel}                 
              />
                          <View style={WorkFlowStyles.labelGap} />
                        </View>
    )
  },[])

  const SectionRenderItems = React.memo(({item: stepId, section}) => {
    const step = stepsById[stepId]; // still used for hasChildren check
    if (!step) return null;

    const hasChildren = step.childrenIds?.length > 0;

    return (
      <View style={styles.stepsContainer(step.type)}>
        <TouchableOpacity onPress={() => hasChildren} disabled={!hasChildren}>
          <View pointerEvents={jobStatus === 'Completed' ? 'none' : 'auto'}>
            {/* ✅ Pass stepId instead of step */}
            <WorkFlowSteps
              stepId={stepId}
              selectedSection={section.wf}
              handleCheckbox={handleCheckbox}
              navigation={navigation}
              route={route}
              sono={sono}
              completeStepLevel={completeStepLevel}
              replaceWorkflowStep={replaceWorkflowStep}
              completeworkflowLevel={completeworkflowLevel}              
            />
          </View>
        </TouchableOpacity>

        {hasChildren && (
          <View style={styles.flexContainer}>
            <FlatList
              data={step.childrenIds}
              keyExtractor={id => id}
              renderItem={({item: childId}) => (
                <View style={styles.ChildrenStepsContainer}>
                  <WorkFlowSteps
                    stepId={childId} // ✅ Pass ID only
                    selectedSection={section.wf}
                    handleCheckbox={handleCheckbox}
                    navigation={navigation}
                    route={route}
                    sono={sono}
                    completeStepLevel={backwardworkflowfun}
                    replaceWorkflowStep={replaceWorkflowStep}
                  />
                  <View style={WorkFlowStyles.labelGap} />
                </View>
              )}
              scrollEnabled={false}
            />
          </View>
        )}
      </View>
    );
  });
    return (
      <>
        <View style={styles.flexContainer} collapsable={false}>
          <SectionList
            // getItemLayout={getItemLayout}
            updateCellsBatchingPeriod={100}
            stickySectionHeadersEnabled={true}
            sections={processedWorkflows}
            keyExtractor={item => item}
            renderSectionHeader={({section}) => (
              <SectionHeaderItems section={section?.wf} sectionData={section?.data}/>
            )}
            SectionSeparatorComponent={SectionItemSeparator}
            renderItem={({item, section}) => (
              <SectionRenderItems item={item} section={section} />
            )}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={SectionEmptyItems}
            ListFooterComponent={SectionFooterItems}
            automaticallyAdjustKeyboardInsets={true}
            style={WorkFlowStyles.mainView}
            contentContainerStyle={{flexGrow: workflows.length === 0 ? 1 : 0}}
            onScrollToIndexFailed={({}) => {}} // don't remove this it's a fallback
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            scrollEventThrottle={16}
            keyboardShouldPersistTaps={'handled'}
            initialNumToRender={20} // adjust based on screen
            maxToRenderPerBatch={10}
          />
        </View>
    {DeleteTagModalVisible && (
      <DeleteTagModal
        handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
        handleDeleteTagCloseModal={DeleteTagModalVisible}
        navigation={navigation}
        tagname={DeleteTag}
        onHandleTagDeletePush={handleTagDeletePush}
        action={'workflow'}
        tagupdate={tagUpdated}
      />
    )}

      {AddMemoryBoardModalVisible && (
        <AddMemoryBoardNote
          ModalVisible={() => setAddMemoryBoardModalVisible(false)}
          handleModal={AddMemoryBoardModalVisible}
          navigation={navigation}
          mBoardProps={{
            sono: route.params.sono,
            workflowId: wfId,
            custNo: route?.params?.custNo,
            customerName: route?.params?.customerName,
            customerDesc: route?.params?.woObject?.description,
          }}
          workflow={true}
          savePushInMemoryBoard={savePushInMemoryBoard}
        />
      )}

      {MemoryBoardPreview && (
        <MemoryBoardModalPreview
          ModalVisible={() => setMemoryBoardPreview(false)}
          handleModal={MemoryBoardPreview}
          navigation={navigation}
          preview={selectedItem}
          workflowpreview={true}
          removeInMemoryBoard={removeInMemoryBoard}
          onRefresh={onRefresh}
          mBoardProps={{
            sono: route.params.sono,
            custNo: route?.params?.custNo,
            customerName: route.params.customerName,
          }}
          setIsInMemoryBoardState={() => handleIsInMemoryBoard(false)}
        />
      )}

      {workFlowStatusModalVisible && (
      <WoStatusUpdateModal2
        modalVisible={workFlowStatusModalVisible}
        handleModal={() =>
          setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
        }
        navigation={navigation}
        params={route?.params}
        handleWoStatusFun={handleWoStatusFun}
      />
    )}
      </>
    );
  }


export default WorkFlow;

const styles = StyleSheet.create({
  flexContainer:{flex:1},
  flexGrowContainer:{flexGrow:1},
  UnFilledDoc: iconSize => ({
    height: increaseIconSize(17, iconSize),
    width: increaseIconSize(13, iconSize),
    marginRight: 5,
    resizeMode: 'contain',
  }),
  addequipmentimg: { paddingRight: 10 },
  addquipment: { marginTop: 2, flexDirection: 'row', alignItems: 'center', right: 9 },
  checkbox: { backgroundColor: 'red' },
  scrollBar: {
    position: 'absolute',
    top: 0,
    right: 2,
    bottom: 0,
    width: 5,
    backgroundColor: 'transparent',
  },
  indicator: {
    width: 5,
    backgroundColor: Colors.blue7, // Customize the color here
    borderRadius: 4,
  },
  renderItemContainerStyles: {
    marginHorizontal: 4,
    marginBottom: 4,
    borderColor: '#c9c9c9',
    borderWidth: 1,
    borderRadius: 8,
    padding: 2,
    borderTopWidth: 0,
    borderTopStartRadius: 0,
    borderTopEndRadius: 0,
  },
  sectionHeaderContainerStyles: flag => ({
    backgroundColor: '#fff',
    elevation: 4,
    margin: 4,
    marginTop: 0,
    marginBottom: flag ? 0 : 8,
    padding: Platform.OS === 'ios' ? 0 : 4,
    borderRadius: 8,
    borderColor: '#c9c9c9',
    borderWidth: flag ? 1 : 0,
    borderBottomWidth: flag ? 0 : 1,
    borderBottomLeftRadius: flag ? 0 : 8,
    borderBottomRightRadius: flag ? 0 : 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
      },
    }),
  }),
  ChildrenStepsContainer:{
    width: '100%',
  },
  stepsContainer:(type)=>({
                  flex:1,
                  paddingHorizontal: Platform.OS === 'ios' ? 3 : 2,
                  borderWidth: type === ContentTypes.CREATESERIES ? 3 : 0,
                  borderColor:
                    type === ContentTypes.CREATESERIES ? '#d9d9d9' : '',
                  borderRadius: 10,
                  marginVertical:2,
                  marginHorizontal:4,
}),
justifyAlignCenter:{
                  justifyContent: 'center',
                  alignItems: 'center',
                },
orientationBasedWidth:(orientation)=>({
                  width:
                    orientation === Varaitions.LANDSCAPE
                      ? (WINDOWHEIGHT * 75) / 100
                      : (WINDOWHEIGHT * 32) / 100,
                  flexDirection: FlexProps.COLUMN
}),
editPlusIcon:{color: 'black', marginLeft: 3},
flexRowWrap:{
                flexDirection: 'row',
                flexWrap: 'wrap',
                padding: 3,
},
// paddingH8:{paddingHorizontal: 8},
  paddingWidth: {
    width: '100%',
    paddingHorizontal: 4,
  },
itemSeparator:{height: 1, width: '100%', backgroundColor: '#fff'},
flexRow:{flexDirection: FlexProps.DIRECTIONROW},
flexIconRow:{flexDirection: FlexProps.DIRECTIONROW,padding:5,justifyContent:'center',alignItems:'center'},
sectionEmptyItem:{flex: 1, justifyContent: 'center', alignItems: 'center'}




});
