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

import { MathTruncHandler } from '../../components/MathTruncHandler';
import { checkNonReqStepValidity } from './NonRequiredStepRules';
import RemoveYesNoWorkFlows from './WorkFlowModals/RemoveYesNoWorkFlows';
import YesOrNoModal from './WorkFlowModals/YesOrNoModal';
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import ViewFormIconButton from './WorkFlowUtils/ViewFormModals/ViewFormModal';
import { WorkflowsTestIds } from '../../utils/AutomationTestId';
import SectionHeaderItems from './components/WorkFlowSection/SectionHeaderItems';
import SectionStepRenderItems from './components/WorkFlowSection/SectionStepRenderItems';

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
    workflows,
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

  const [loading, setLoading] = React.useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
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

  const [getWorkflowIds, setWorkflowIds] = React.useState([]);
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
  const workflowsRef = useRef(workflows);
  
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
  useEffect(() => {
    workflowsRef.current = workflows;
  }, [workflows]);

  const tagUpdated = value => {
    const tagId = value?.id ? value?.id : value?.tag_id;
    const updatedWorkflows = workflows.map(workflow => {
      const updatedTags = workflow.tags.filter(tag => tag.id !== tagId);
      return { ...workflow, tags: updatedTags };
    });
    setworkflows(updatedWorkflows);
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

          if (
            !stepToUpdate?.step_required &&
            stepToUpdate?.step_complete === 0 &&
            stepToUpdate?.series_number !== null &&
            (stepToUpdate?.children?.length ?? 0) === 0
          ) {
            return 0;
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
    const {
      step_required,
      step_complete,
      type,
      series_number,
      children = [],
      isWfStepsRemaining
    } = stepToUpdate ?? {};

    if (
      !step_required &&
      step_complete === 0 &&
      (type === 'Create Series' || (series_number == null && children.length === 0))
    ) {
      return 0;
    }

    if (workflowCompleteStatusFromSteps) return workflowCompleteStatusFromSteps;
    if (isWfStepsRemaining) {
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
      stepToUpdate?.children && stepToUpdate?.children.length > 0 ? true : false,
      true,
    );
  };

  const backwardworkflowfun = async (stepToUpdate, deleteFlag) => {
    return await updateWorkflowSteps(stepToUpdate, false, deleteFlag);
  };

  const checkForRemainingSteps = async item => {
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
  };
  

  const handleCheckbox = async (item, specificflow) => {
    const AttachContentRules = [];
    setErrorMsg([]);

    let valid_email = true;
    let valid_phoneNumber = true;

    const content = item?.content_note?.trim() ?? ''; // ✅ Cleaned content input once

    // ✅ Validate phone numbers
    if (
      item?.numeric_type === 'General Fields' &&
      item?.numeric_unit === 'Phone number input'
    ) {
      valid_phoneNumber = (content && await mobileNumberValidation(content)) || false;
    }

    // ✅ Validate emails
    if (
      item?.numeric_type === 'General Fields' &&
      item?.numeric_unit === 'Email input'
    ) {
      valid_email = (content && emailValidation(content)) || false;
    }
    // ✅ Handling series validation
    if (
      item?.step_complete !== 1 ? item.type === ContentTypes.CREATESERIES &&
      item.children?.length > 0 &&
      !(await checkIfAllChidCompleteDone(item)) : false
    ) {
      const incompleteChildren =
        item.children?.filter(child => child.step_complete !== 1) || [];
      if (item?.step_complete !== 1) {
        AttachContentRules.push(`Parent Step "${item.name}" is incomplete.`);
      }

      if (incompleteChildren.length > 0) {
        const incompleteSteps = incompleteChildren
          .map(child => `* ${child.name}.`)
          .join('\n');
        AttachContentRules.push(
          `Series Steps are incomplete:\n${incompleteSteps}`,
        );
      }
      if (AttachContentRules.length > 0) {
        await checkForRemainingSteps(item);
      }
    }
    else {
      await itemValidation(
        item,
        AttachContentRules,
        specificflow,
        valid_email,
        valid_phoneNumber,
      );
    }
    // ✅ Set error messages
    setErrorMsg(AttachContentRules);

    if (!valid_email || !valid_phoneNumber) {
      if (item?.step_complete !== 1) return;
    }

    if (!AttachContentRules.length) {
      const updatedItem = {
        ...item,
        step_complete: item.step_complete === 1 ? 0 : 1,
      };
      if (item?.isWfStepsRemaining) {
        await completeNonRequiredwoStep(updatedItem, item.step_complete === 1);
        await forwardworkflowStepfun(updatedItem); // ✅ This runs second if `throughRemainingSteps` is true
      } else {
        await forwardworkflowStepfun(updatedItem);
        await completeNonRequiredwoStep(updatedItem, item.step_complete === 1);
      }
    }
  };

  const itemValidation = async (
    item,
    AttachContentRules,
    specificflow,
    valid_email,
    valid_phoneNumber,
  ) => {
    // if (item?.step_required === true) {
      const choiceId = item?.choice_result;

      const matchedChoice = item?.step_choice?.find(
        (choice) => choice.choice_id === choiceId
      );
      if (matchedChoice && (item?.type === EquipmentWorkFlows_Values.YesNo_Selection || item?.type === EquipmentWorkFlows_Values.Create_Drop_Down)) {
        item.image_required = matchedChoice.image_required ?? item.image_required;
        item.note_required = matchedChoice.note_required ?? item.note_required;
      }

      if (
        item.note_required === true &&
        item.notes.workorder_workflow_step_notes.length === 0
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Note_Required);
      }

      if (item.image_required === true && item.attachment_list.length === 0) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Attachment_Required);
      }

      if (
        (item.type === EquipmentWorkFlows_Values.Add_Input_Field &&
          item.content_note === '') ||
        (item.type === EquipmentWorkFlows_Values.Add_Input_Field &&
          item.content_note === null) ||
        valid_email === false ||
        valid_phoneNumber === false
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Value_Required);
      }

      if (
        item.type === EquipmentWorkFlows_Values.Attach_Content &&
        item?.attachment_list?.length === 0 &&
        !AttachContentRules.includes(
          EquipmentWorkFlows_Values.Attachment_Required,
        )
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Attachment_Required);
      } else if (
        item.type === EquipmentWorkFlows_Values.Create_Equipment &&
        specificflow?.Equipments.length === 0
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Equipment_Required);
      } else if (
        item.type === EquipmentWorkFlows_Values.Create_Drop_Down &&
        (item.choice_result == null || item.choice_result === '')
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Choice_Required);
      } else if (
        item.type === EquipmentWorkFlows_Values.YesNo_Selection &&
        !item.choice_result
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Choice_Required);
      } else if (item.type === EquipmentWorkFlows_Values.Complete_Form) {
        if (!item?.attachment_list || item.attachment_list.length === 0) {
          // show error message
          setErrorMsgVisible(true);
          AttachContentRules.push(EquipmentWorkFlows_Values.ViewForm_Required);
        } else {
          // attachments exist → push rule
          AttachContentRules.push(EquipmentWorkFlows_Values.ViewForm_Required);
        }
      } else if(item.type === EquipmentWorkFlows_Values.Signature) {
        const attachments = item?.attachment_list || [];
        const hasSignature = attachments.some(
          att => att?.file_type === 'Signature',
        );

        if (attachments.length === 0 || !hasSignature) {
          setErrorMsgVisible(!ErrorMsgVisible);
          AttachContentRules.push(EquipmentWorkFlows_Values.Signature_Required);
        }
      }
    // } else {
    //   if (
    //     item.note_required === true &&
    //     item.notes.workorder_workflow_step_notes.length === 0
    //   ) {
    //     setErrorMsgVisible(!ErrorMsgVisible);
    //     AttachContentRules.push(EquipmentWorkFlows_Values.Note_Required);
    //   }

    //   if (item.image_required === true && item.attachment_list.length === 0) {
    //     setErrorMsgVisible(!ErrorMsgVisible);
    //     AttachContentRules.push(EquipmentWorkFlows_Values.Attachment_Required);
    //   }
    // }
  };
  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkorderworkflowId('');
  };

  //code is required
  const handleNewTagPush = tag => {
    const updatedWorkflows = workflows?.map(workflow => {
      if (workflow.work_order_workflow_id === workorderworkflowId) {
        const updatedTags = [...workflow.tags, tag];
        return { ...workflow, tags: updatedTags };
      }
      return workflow;
    });
    setworkflows(updatedWorkflows);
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
        const response = await woresponse(sono);
        setworkflows(response[0]);
        expandedStepsHandler(response[0])


    }
    setLoading(false);
    setInitialLoading(false);
      
    } catch (error) {
      setLoading(false);
     setInitialLoading(false);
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
    // await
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
      setLoading(true);
      resetFlagForTabRender();
    }
  }


useFocusEffect(
  useCallback(() => {
    checkAndUpdateData();
  }, [])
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




  const handleTagDeletePush = tagId => {
    const updatedWorkflows = workflows.map(workflow => {
      const updatedTags = workflow.tags.filter(tag => tag.id !== tagId);
      return { ...workflow, tags: updatedTags };
    });
    setworkflows(updatedWorkflows);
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
      type !== 'children' && setInitialLoading(true);
      try {
        let updateWorkflows = [];

        if (type === 'single') {
          const workflowRes = await getIncompleteStepsByWorkOrderAndWorkflow(
            sono,
            id,
            false,
            val2 ?? true,
          );

          setWorkflowIds(extractIds(workflowRes));
          updateWorkflows = workflowRes.flat();
        } else if (type === 'all') {
          const woresult = await woresponse(sono);

          const workflowPromises = woresult[0].map(workflow =>
            getIncompleteStepsByWorkOrderAndWorkflow(
              sono,
              workflow.work_order_workflow_id,
              false,
              val,
            ),
          );

          const workflowsResults = await Promise.all(workflowPromises);

          updateWorkflows = workflowsResults?.flatMap(item => item[0]);
        } else if (type === 'header') {
          if (val2 === 'all') {
          await getWoResponse();
          updateWorkflows = null;
          } else if (val2 === 'open') {
            try {
              const woresult = await woresponseNonComplited(sono, false, false);
              updateWorkflows = woresult[0];
            } catch (_error) {
              console.error('Error fetching non-completed workflows:', _error);
            }
          } else if (val2 === 'required') {
            try {
              const woresult = await woresponseNonComplited(sono, false, true);
              updateWorkflows = woresult[0];
            } catch (_error) {
              console.error('Error fetching required workflows:', _error);
            }
          } else {
            console.warn('Unknown val2 mode:', val2);
          }
        } else if (type === 'children') {
          const workflowRes = await getIncompleteStepsBySeriesNumber(
            sono,
            id?.work_order_workflow_id,
            id?.series_number,
            !val,
          );
          updateWorkflows = null
          setworkflows(prevWorkflows =>
            prevWorkflows.map(workflow =>
              workflow.work_order_workflow_id === id?.work_order_workflow_id
                ? {
                  ...workflow,
                  Workflows_steps: workflow.Workflows_steps.map(step =>
                    step.workorder_step_id === id?.workorder_step_id
                      ? {
                        ...step,
                        children: workflowRes,
                      }
                      : step,
                  ),
                }
                : workflow,
            ),
          );
        } else {
          console.warn('No matching workflow found for ID:', id);
        }
       if (updateWorkflows != null) {
         setworkflows(updateWorkflows || []);
       }
      } catch (error) {
        console.error('Error in viewRemainingOpenSteps:', error);
      } finally {
        setAllStepsChecked(false);
        setIsAllStepsChecked(false);
        setIsReqWWID(null);
        setRequiredStepExistModalVisible(false);
        setRequiredCountWorkflow(null);
        setInitialLoading(false);
      }
    },
    [sono, setworkflows],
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
  }, [expandAllWorkflows, getWorkflowIds]);

  const extractIds = (list) => {
    const ids = [];
    list.forEach(item => {
      if (item.hasOwnProperty('work_order_workflow_id')) {
        ids.push(item.work_order_workflow_id);
      }
    });
    return ids;
  }

  const areAllRequiredStepsCompleted = (workflow) => {
    return workflow.Workflows_steps.every(
      step =>
        !step.step_required ||
        checkStepRules({ item: step, isConnected: internetConnection }),
    );
  }




const areAllStepsCompleted = (workflow) => {
  return workflow?.Workflows_steps?.every(step => step?.step_complete === 1) || false;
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
            : step,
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
    try {
        const currentWorkflows = workflowsRef.current;
        const updatedWorkflows = currentWorkflows.map(item => {
          if (MathTruncHandler(item.work_order_workflow_id) === MathTruncHandler(WoWfId)) {
            return { ...item, workflow_complete: type };
          }
          return item;
        });

      setworkflows(updatedWorkflows);
      if (internetConnection) {
        workflowCompelteUpdate(WoWfId, type);
        await workflowCmpltStatus(WoWfId, type);
      } else {
        await workflowCmpltStatus(WoWfId, type);
      }
    } catch (error) {
      console.error('Error in completeStepLevel:', error);
    }
  };

  const areAllNonRequiredStepsCompleted = (workflow) => {
    // ✅ Identify incomplete parent steps
    const incompleteParentSteps = workflow.Workflows_steps.filter(
      step => step.step_required && step.step_complete === 0,
    );

    // ✅ Identify incomplete child steps (without extra `.some()` check)
    const incompleteChildrenSteps = workflow.Workflows_steps.flatMap(
      step =>
        step.children?.filter(
          child => child.step_required && child.step_complete === 0,
        ) || [],
    );

    // ✅ Return true if any parent or child step is incomplete
    return (
      incompleteParentSteps.length > 0 || incompleteChildrenSteps.length > 0
    );
  }

  const areAllNonRqudStepsCompleted = (workflow) => {
    return (
      workflow.children?.every(child => {
        const isStepValid = child.step_required
          ? child.step_complete === 1
          : true;
        const isNoteValid =
          child.note_required === true
            ? child.notes?.workorder_workflow_step_notes?.length > 0
            : true;
        const isImageValid =
          child.image_required === true
            ? child.attachment_list?.length > 0
            : true;

        return isStepValid && isNoteValid && isImageValid;
      }) ?? false
    );
  }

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

const handleOpenRequiredStepsModal =  useCallback(async (workflowItem) => {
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

    setRequiredStepExistModalVisible(true);
    setIsReqWWID(work_order_workflow_id);
    setIsAllRequiredStepsAreDone(areAllRequiredStepsCompleted(workflowItem));
    setIsAllNonRequiredStepsAreDone(areAllNonRequiredStepsCompleted(workflowItem));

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
}, []);


const caputeScrollOnUnmount = (event) => {
    scrollPosition.current = event.nativeEvent.contentOffset.y;
  };

const tagHandler = useCallback((work_order_workflow_id) => {
  setColorModalVisible(true);
  setServiceId(sono);
  setWorkorderworkflowId(work_order_workflow_id);
}, [ColorModalVisible]);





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
          wflows={workflowsRef.current}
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
      const [DeleteTagModalVisible, setDeleteTagModalVisible] = useState(false);
      const [DeleteTag, SetDeleteTag] = useState({});
      const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] = useState(false);
      const [wfId, setWfId] = useState(null);
      const [MemoryBoardPreview, setMemoryBoardPreview] = useState(false);
      const [selectedItem, setSelectedItem] = useState(null);
      const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] = useState(false);

      const sono = route?.params?.sono;
    const { collapsedSections, setCollapsedSections} = useWorkflowContext();
    const { workflows, setworkflows, handleIsInMemoryBoard, expandedSteps}  = useTabData();

    const {fontSize, iconSize} = useFontSize();

    const handlerLongClick = tag => {
      setDeleteTagModalVisible(true);
      SetDeleteTag(tag);
    };


    const savePushInMemoryBoard = workflowIdToUpdate => {
      const updatedWorkflows = workflows.map(workflow => {
        if (workflow.work_order_workflow_id === workflowIdToUpdate) {

          return {
            ...workflow,
            isInMemoryBoard: true,
          };
        } else {
          return workflow;
        }
      });

      setworkflows(updatedWorkflows);
    };

    const removeInMemoryBoard = workflowIdToUpdate => {
      const updatedWorkflows = workflows.map(workflow => {
        if (workflow.work_order_workflow_id === workflowIdToUpdate) {
          return {
            ...workflow,
            isInMemoryBoard: false,
          };
        } else {
          return workflow;
        }
      });

      setworkflows(updatedWorkflows);
    };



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


    const analyzeWorkflows = (workflows = []) => {
      let viewFormRequired = false;
      let completedStepsCount = 0;
      let equipRequired = false;

      const checkItem = (item) => {
        if (!item) return;

        if (item.step_complete == 1) {
          completedStepsCount++;
        }

        if (!viewFormRequired) {
          if (
            item.type === ContentTypes.COMPLETEFORM &&
            item.step_required &&
            (!item.attachment_list || item.attachment_list.length <= 0)
          ) {
            viewFormRequired = true;
          }
        }

        if (!equipRequired) {
          if (item.type === ContentTypes.CREATEEQUIPMENT && item.step_required) {
            equipRequired = true;
          }
        }

        if (item.children?.length) {
          for (const child of item.children) {
            checkItem(child);
            if (viewFormRequired && equipRequired) break;
          }
        }
      };

      for (const item of workflows) {
        checkItem(item);
        if (viewFormRequired && equipRequired) break;
      }

      return { viewFormRequired, completedStepsCount, equipRequired };
    }



    const processedWorkflows = useMemo(() => {
      if (Array.isArray(workflows) && workflows.length > 0) {
        return workflows.map(wf => ({
          ...wf,
          data: collapsedSections[wf.work_order_workflow_id]
            ? wf.Workflows_steps ?? []
            : [],
          analyzed: analyzeWorkflows(wf?.Workflows_steps || []),
        }));
      }
      return [];
    }, [workflows, collapsedSections]);



    const blueMemoryBoardHandler = useCallback((section) => {
      setMemoryBoardPreview(!MemoryBoardPreview);
      setSelectedItem({ ...section, type: 'WORKFLOW' });
    }, [MemoryBoardPreview])

    const memoryBoardHandler = useCallback((section) => {
      setAddMemoryBoardModalVisible(true);
      setWfId(section.work_order_workflow_id);
    }, [AddMemoryBoardModalVisible])





    const SectionRenderItems = useCallback(
      ({ item, section }) => {
        return (
          <SectionStepRenderItems
            item={item}
            section={section}
            completeStepLevel={completeStepLevel}
            handleCheckbox={handleCheckbox}
            navigation={navigation}
            replaceWorkflowStep={replaceWorkflowStep}
            route={route}
            sono={sono}
            completeworkflowLevel={completeworkflowLevel}
            backwardworkflowfun={backwardworkflowfun}
            hasChildren={!!item?.children?.length}
          />
        );
      },
      [collapsedSections, expandedSteps])

    const workflowHeaderRouteParams = useMemo(() => ({
      sono: route.params?.sono,
      jobStatus: route.params?.jobStatus,
      custNo: route.params?.custNo,
      interfacenumber: route.params?.interfacenumber,
      customerName: route.params?.customerName,
      customerDesc: route.params?.customerDesc,
    }), [route?.params]);

  
    return (
      <>
        <View style={styles.flexContainer} collapsable={false}>
          <SectionList
            // getItemLayout={getItemLayout}
            updateCellsBatchingPeriod={100}
            stickySectionHeadersEnabled={true}
            sections={processedWorkflows}
            keyExtractor={keyExtractor}
            renderSectionHeader={({ section }) => (
              <View key={section.work_order_workflow_id}>
                <SectionHeaderItems
                  section={section}
                  analyzedData={section.analyzed}
                  workflowHeaderRouteParams={workflowHeaderRouteParams}
                  sono={sono}
                  navigation={navigation}
                  replaceWorkflowStep={replaceWorkflowStep}
                  handlerLongClick={handlerLongClick}
                  blueMemoryBoardHandler={blueMemoryBoardHandler}
                  memoryBoardHandler={memoryBoardHandler}
                  tagHandler={tagHandler}
                  completeStepLevel={completeStepLevel}
                  handleOpenRequiredStepsModal={handleOpenRequiredStepsModal}
                />
              </View>
            )}
            SectionSeparatorComponent={SectionItemSeparator}
            renderItem={SectionRenderItems}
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
            initialNumToRender={20}       // adjust based on screen
            maxToRenderPerBatch={10}
            // windowSize={3} 
          />
        </View>
  {DeleteTagModalVisible && (<DeleteTagModal
        handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
        handleDeleteTagCloseModal={DeleteTagModalVisible}
        navigation={navigation}
        tagname={DeleteTag}
        onHandleTagDeletePush={handleTagDeletePush}
        action={'workflow'}
        tagupdate={tagUpdated}
      />)}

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
            custNo:  route?.params?.custNo,
            customerName: route.params.customerName,
          }}
          setIsInMemoryBoardState={() => handleIsInMemoryBoard(false)}
        />
      )}

      {workFlowStatusModalVisible && (<WoStatusUpdateModal2
        modalVisible={workFlowStatusModalVisible}
        handleModal={() =>
          setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
        }
        navigation={navigation}
        params={route?.params}
        handleWoStatusFun={handleWoStatusFun}
      />)}
      </>
    );
  }


export default WorkFlow;

const styles = StyleSheet.create({
  flexContainer:{flex:1},
  UnFilledDoc: iconSize => ({
    height: increaseIconSize(17, iconSize),
    width: increaseIconSize(13, iconSize),
    marginRight: 5,
    resizeMode: 'contain',
  }),
  checkbox: { backgroundColor: 'red' },
  indicator: {
    width: 5,
    backgroundColor: Colors.blue7, // Customize the color here
    borderRadius: 4,
  },
editPlusIcon:{color: 'black', marginLeft: 3},
itemSeparator:{height: 1, width: '100%', backgroundColor: '#fff'},
flexIconRow:{flexDirection: FlexProps.DIRECTIONROW,padding:5,justifyContent:'center',alignItems:'center'},
sectionEmptyItem:{flex: 1, justifyContent: 'center', alignItems: 'center'}




});
