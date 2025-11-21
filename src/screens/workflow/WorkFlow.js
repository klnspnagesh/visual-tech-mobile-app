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
import { WorkFlowStyles } from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import {
  equipmentDeleteProp,
  FlexProps,
  increaseIconSize,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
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
import Loader from '../../utils/Loader';
import { useFocusEffect } from '@react-navigation/native';
import ErrorMsgModal from './WorkFlowModals/ErrorMsgModal';
import {checkStepRules} from './CheckStepRules';
import {wostatusasync} from '../../services/WorkOrderService';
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
import { WorkOrderUseContext } from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {
  findByRecordeRcentViewExists,
} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../components/atoms/useIsConnected';
import { getModifiedWoByDate, workorderListAsync } from '../../services/AuthService';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { useWorkflowContext } from './WorkflowContext';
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
import useWorkflowStore from './WorkflowStore/stores/workflowStore';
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
  

  const [CompleteWoModalVisible, setCompleteWoModalVisible] =
    React.useState(false);
  const {
    // workflows,
    resetFlagForTabRender,
    setExpandedSteps,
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


  const [RequiredStepExistModalVisible, setRequiredStepExistModalVisible] =
    React.useState(false);
    const [workflowStepType, setWorkflowStepType] = useState([]);


  const [workflowData, setWorkflowData] = React.useState({steps: []});
  const [errorModal, setErrorModal] = React.useState({
    visible: false,
    message: []
  });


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


  const completeNonRequiredwoStep = async (item, stepFlag) => {
    try {
      try {
        await updateStepComplete(item?.workorder_step_id, stepFlag, '');
      } catch (error) { }
    } catch (error) { }
  };

  const evaluateWorkflowCompletion = (
    workflowId,
    updatedSteps,
    forwardStatus,
    rqrdIncmpUpdt
  ) => {

    const originalWorkflow = workflows.find(
      w => Number(w.work_order_workflow_id) === Number(workflowId)
    );

    const originalWorkflowComplete =
      originalWorkflow?.workflow_complete === 1 ? 1 : 0;

    // 1️⃣ Evaluate original completion based on its steps
    const originalStepStatus = updatedSteps.every(step => step.step_complete === 1);

    // 2️⃣ Check if ANY required step is incomplete
    const anyRequiredStepIncomplete = updatedSteps.some(step => {
      const childrenIncomplete =
        step.children?.some(child => child.step_complete !== 1) ?? false;
      return step.step_required && (step.step_complete !== 1 );
    });

    if (anyRequiredStepIncomplete) return 0;

    // 3️⃣ Was workflow previously complete?
    const wasComplete =
      (originalStepStatus && !forwardStatus)
        ? false
        : originalWorkflowComplete === 1;

    if (wasComplete) return 1;

    // 4️⃣ Check child + parent completion
    const allStepsCompleted = updatedSteps.every(step => {
      const childrenComplete =
        step.children?.every(child => child.step_complete === 1) ?? true;
      return step.step_complete === 1;
    });

    const anyStepIncomplete = updatedSteps.some(step => {
      return step.step_complete !== 1 ;
    });

    // 5️⃣ Use rqrdIncmpUpdt override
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
    if (stepToUpdate?.isWfStepsRemaining) {
      return forwardStatus && rqrdIncmpUpdt ? 1 : 0;
    }
    return forwardStatus ? 1 : 0;
  };

  const updateStepsWithChildren = async (
    stepIds,
    stepToUpdate,
    isChildExist,
    isForward,
    updateStep
  ) => {
    for (const stepId of stepIds) {
      const step = stepsById[stepId];
      if (!step) continue;

      let stepComplete = step.step_complete;

      const isTargetStep =
        Number(step.workorder_step_id) === Number(stepToUpdate.workorder_step_id);

      // ─────────────────────────
      // 🔹 1. UPDATE TARGET STEP
      // ─────────────────────────
      if (isTargetStep) {
        const isNoteValid = stepToUpdate.note_required
          ? (stepToUpdate.notes?.workorder_workflow_step_notes?.length ?? 0) > 0
          : true;

        const isImageValid = stepToUpdate.image_required
          ? (stepToUpdate.attachment_list?.length ?? 0) > 0
          : true;

        const isStepValid =
          stepToUpdate.step_required ? stepToUpdate.step_complete === 1 : true;

        const nonReqStep = stepToUpdate.step_required
          ? true
          : checkNonReqStepValidity(stepToUpdate);

        stepComplete = isForward
          ? isNoteValid && isImageValid
            ? stepComplete === 1 ? 0 : 1
            : stepComplete
          : isStepValid && isNoteValid && isImageValid && nonReqStep
            ? 1
            : 0;

        updateStep(stepId, { step_complete: stepComplete });
      }

      // ─────────────────────────
      // 🔹 2. UPDATE CHILD STEPS
      // ─────────────────────────
      if (Array.isArray(step.childrenIds) && step.childrenIds.length > 0) {
        await updateStepsWithChildren(
          step.childrenIds,
          stepToUpdate,
          isChildExist,
          isForward,
          updateStep
        );
      }

      // ─────────────────────────
      // 🔹 3. CREATE SERIES LOGIC
      // ─────────────────────────
      const isSameSeries = step.series_number === stepToUpdate.series_number;
      const isCreateSeries = step.type === ContentTypes.CREATESERIES;

      if (isSameSeries && isCreateSeries && !isChildExist) {
        const childrenComplete =
          step.childrenIds?.every(
            cid =>
              useWorkflowStore.getState().stepsById[cid]?.step_complete === 1
          ) ?? true;

        const isNoteValid = step.note_required
          ? (step.notes?.workorder_workflow_step_notes?.length ?? 0) > 0
          : true;

        const isImageValid = step.image_required
          ? (step.attachment_list?.length ?? 0) > 0
          : true;

        const newStepComplete =
          childrenComplete && isNoteValid && isImageValid ? 1 : 0;

        updateStep(stepId, { step_complete: newStepComplete });
      }
    }
  };


  const updateWorkflowSteps = async (stepToUpdate, isChildExist, isForward) => {
    const workflowId = stepToUpdate.work_order_workflow_id;


    const stepIds = stepsByWorkflowId[workflowId];
    if (!stepIds) return;

    // 1️⃣ Update step + children recursively
    await updateStepsWithChildren(
      stepIds,
      stepToUpdate,
      isChildExist,
      isForward,
      updateStep
    );

    // 2️⃣ Collect updated steps for this workflow
    const updatedSteps = stepIds.map(id => stepsById[id]);
    // 3️⃣ Evaluate workflow completion
    const forwardStatus = await areAllStepsCompleted(updatedSteps);
    const rqrdIncmpUpdt =
      stepToUpdate?.isWfStepsRemaining &&
      (await checkWorkflowCompletion(sono, workflowId, forwardStatus));

    const workflowCompleteStatus = resolveWorkflowComplete(
      stepToUpdate,
      forwardStatus,
      rqrdIncmpUpdt?.workflowComplete,
      evaluateWorkflowCompletion(
        workflowId,
        updatedSteps,
        forwardStatus,
        rqrdIncmpUpdt?.workflowComplete
      )
    );

    // 4️⃣ Save workflow status
    updateWorkflow(workflowId, {
      workflow_complete: workflowCompleteStatus,
    });

    // 5️⃣ DB write
    await workflowCmpltStatus(workflowId, workflowCompleteStatus);

    return workflowCompleteStatus;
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
      return false;
    }
  };

   const checkIfAllChildCompleteDone = async (step) => {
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
        setErrorModal({
          visible: true,
          message: AttachContentRules
        });
      }
      }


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


  // React.useEffect(() => {
   
  //   if (workflows?.length === 0) {
  //     sectionCollapseExpandHandler();
  //   }
  //    return ()=>{
  //      handleScrollStorage(scrollPosition.current)
  //   }
  // }, [scrollPosition.current]);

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
    getWoResponse();
  }

  const checkAndUpdateData = async () => {
    if (loading) return;
    // const parsedTabFlag = await getFlagForTabRender();
    // const { fetchFlag, workOrderData } = getFlagForSocketRender();
    // let reference_id = null;
    // const isArrayPayload = Array.isArray(workOrderData);
    // const needWoRender =
    //   isArrayPayload &&
    //   workOrderData.some(item => {
    //     const obj = item.objects?.[0];
    //     reference_id = obj?.reference_id;
    //     return (
    //       item.tableName === 'recent_view' &&
    //       obj?.reference_type === notesTagsTypes.work_order_work_flow
    //     );
    //   });
    // if (needWoRender) {
    //   savePushInMemoryBoard(reference_id.toString());
    // }
    // await
    //  processSocketWorkOrderData({
    //   fetchFlag,
    //   workOrderData,
    //   sono,
    //   workflows,
    //   setworkflows,
    //   resetFlagForSocketRender,
    //   expandedSteps,
    //   setExpandedSteps,
    //   setWorkOrderList,
    //   setServiceOrderNotes,
    //   setworkodrDetailsTags
    // });
    if (workflows?.length === 0 || parsedTabFlag) {
      triggerApiIfNeeded();
    }

    if (parsedTabFlag) {
      // setLoading(true);
      resetFlagForTabRender();
    }
  }


useFocusEffect(
  useCallback(() => {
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




  // React.useEffect(() => {
  //   const zoneWoStatusListener = EventRegister.addEventListener(
  //     EquipmentWorkFlows_Values.eventListener,
  //     _newStatus => {
  //       setCompleteWoFun();
  //     },
  //   );
  //   return () => {
  //     EventRegister.removeEventListener(zoneWoStatusListener);
  //   };
  // }, [setCompleteWoFun]);


  // React.useEffect(() => {
  //   const showInst = EventRegister.addEventListener('SHOW_STEP_MODE', mode => {
  //     if (mode === 'open') {
  //       viewRemainingOpenSteps(false, 0, 'header', 'required');
  //     } else if (mode === 'all') {
  //       viewRemainingOpenSteps(true, 0, 'header', 'open');
  //     } else if (mode === 'required') {
  //       viewRemainingOpenSteps(true, 0, 'header', 'all');
  //     }
  //   });
 
  //   return () => {
  //     EventRegister.removeEventListener(showInst);
  //   };
  // }, [viewRemainingOpenSteps]);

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



  // React.useEffect(() => {
  //   const expanded = EventRegister.addEventListener(
  //     'EXPANDED_ALL_WORKFLOWS',
  //     async () => {
  //       setExpandAllWorkflows(!expandAllWorkflows);
  //     },
  //   );
  //   return () => {
  //     EventRegister.removeEventListener(expanded);
  //   };
  // }, [expandAllWorkflows]);

  const extractIds = (list) => {
    const ids = [];
    list.forEach(item => {
      if (item.hasOwnProperty('work_order_workflow_id')) {
        ids.push(item.work_order_workflow_id);
      }
    });
    return ids;
  }


const areAllStepsCompleted = (workflow) => {
  return workflow?.every(step => step?.step_complete === 1) || false;
};


const completeStepLevel = async specificStep => {
  try {

    const workflowId = Number(specificStep.work_order_workflow_id);
    const stepId = Number(specificStep.workorder_step_id);

    // 1️⃣ Update step in Zustand
    updateStep(stepId, specificStep);

    // 2️⃣ Fetch updated steps for that workflow
    const stepIds = stepsByWorkflowId[workflowId] || [];
    const updatedSteps = stepIds.map(id => stepsById[id]);

    // 3️⃣ Re-evaluate workflow completion logic
    const forwardStatus = areAllStepsCompleted(updatedSteps);
    const rqrdIncmpUpdt = await checkWorkflowCompletion(
      sono,
      workflowId,
      forwardStatus
    );
  const workflowCompleteStatusFromSteps = evaluateWorkflowCompletion(
    workflowId,
    updatedSteps,
    forwardStatus,
    rqrdIncmpUpdt?.workflowComplete
  );


    const finalWorkflowCompleteStatus = resolveWorkflowComplete(
      specificStep,
      forwardStatus,
      rqrdIncmpUpdt?.workflowComplete,
      workflowCompleteStatusFromSteps
    );

    // 4️⃣ Update workflow's workflow_complete in Zustand
    updateWorkflow(workflowId, {
      workflow_complete: finalWorkflowCompleteStatus,
    });

    // 5️⃣ Push to server
    await workflowCmpltStatus(workflowId, finalWorkflowCompleteStatus);

    return workflows;

  } catch (error) {
    console.error('❌ Error in completeStepLevel:', error);
  }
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
    stepsByWorkflowId
  ) => {
    if (!stepsByWorkflowId?.[workflowId]) return false;

    const checkStepRecursively = (stepId) => {
      const step = stepsById?.[stepId];
      if (!step) return true;

      const isStepValid =
        !step.step_required ||
        checkStepRules({ item: step });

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



const updateForcedSteps = (stepIds, WoWfSpId, updateStep) => {
  for (const id of stepIds) {
    const step = useWorkflowStore.getState().stepsById[id];
    if (!step) continue;

    const isTargetStep = WoWfSpId
      ? MathTruncHandler(step.workorder_step_id) === MathTruncHandler(WoWfSpId)
      : true;

    if (!isTargetStep) continue;

    const newStepComplete = isForceStepValid(step) ? 1 : step.step_complete;

    if (newStepComplete !== step.step_complete) {
      completeNonRequiredwoStep(step, false);
      updateStep(id, { step_complete: newStepComplete });
    }
  }
};


const isForceStepValid = (step) => {
  const noteValid = step.note_required ? step.notes?.workorder_workflow_step_notes?.length > 0 : true;
  const imageValid = step.image_required ? step.attachment_list?.length > 0 : true;
  const stepRequiredValid = step.step_required ? step.step_complete === 0 : true;

  return noteValid && imageValid && stepRequiredValid;
};

const forciblyCompletes = useCallback(async (key) => {
  try {
    const WoWfId = typeof key === "object"
      ? key.work_order_workflow_id
      : key;

    const WoWfSpId = typeof key === "object"
      ? key.workorder_step_id
      : null;

    const stepIds = stepsByWorkflowId[WoWfId];
    if (!stepIds) return;

    // 1️⃣ Update required forced steps
    updateForcedSteps(stepIds, WoWfSpId, updateStep);

    // 2️⃣ Collect updated steps
    const updatedSteps = stepIds.map(id => stepsById[id]);

    // 3️⃣ Evaluate workflow status
    const forwardStatus = areAllStepsCompleted(updatedSteps);

    const rqrdIncmpUpdt = await checkWorkflowCompletion(
      sono,
      WoWfId,
      forwardStatus
    );

    const workflowCompleteValue = rqrdIncmpUpdt?.workflowComplete ?? 0;

    // 4️⃣ Persist workflow status
    updateWorkflow(WoWfId, {
      workflow_complete: workflowCompleteValue
    });

    await workflowCmpltStatus(WoWfId, workflowCompleteValue);

    // 5️⃣ Local UI flags (unchanged)
    setIsforciblyCompletesPrevious(prev => ({ ...prev, [key]: true }));
    setIsAllRequiredStepsAreDone(false);
    setIsAllNonRequiredStepsAreDone(false);
    setRequiredStepExistModalVisible(false);

  } catch (error) {
    console.error("Error in forciblyCompletes:", error);
  }
},[]);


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


  // const handleScrollStorage = useCallback(async position => {
  //   const savedState = await getUserFromStorageAsync(
  //     'WORKFLOW_SCROLL_POSITIONS',
  //   );
  //   let handleHeaderData;
  //   if (savedState) {
  //     if (Object.hasOwn(savedState, route?.params?.sono)) {
  //       handleHeaderData = {
  //         ...savedState,
  //         [route?.params?.sono]: {
  //           ...savedState?.[route?.params?.sono],
  //           scrollPostion: position,
  //         },
  //       };
  //     } else {
  //       handleHeaderData = {
  //         ...savedState,
  //         [route?.params?.sono]: {
  //           scrollPostion: position,
  //         },
  //       };
  //     }
  //   } else {
  //     handleHeaderData = { [route?.params?.sono]: { scrollPostion: position } };
  //   }

  //   await saveUserInLocalStorageAsync(
  //     handleHeaderData,
  //     'WORKFLOW_SCROLL_POSITIONS',
  //   );

  //   handleScrollVerticalPostion(position);
  // },[]);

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
}, []);


const caputeScrollOnUnmount = (event) => {
    scrollPosition.current = event.nativeEvent.contentOffset.y;
  };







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
          handleOpenRequiredStepsModal={handleOpenRequiredStepsModal}
          completeStepLevel={completeStepLevel}
          handleCheckbox={handleCheckbox}
          handleWoStatusFun={handleWoStatusFun}
          backwardworkflowfun={backwardworkflowfun}
          completeworkflowLevel={completeworkflowLevel}
        />
      )}
        <>
      {removeWorkflowModalData.isOpen && (<RemoveYesNoWorkFlows/>)}
      {yesOrNoModalData.isOpen &&  (<YesOrNoModal />)}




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

        {errorModal.visible && (
          <ErrorMsgModal
            props={() => setErrorModal({ visible: false, message: [] })}
            props3={errorModal.visible}
            message={errorModal.message}
            woId={route?.params?.sono}
          />
        )}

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
    handleOpenRequiredStepsModal,
    completeStepLevel,
    handleWoStatusFun,
    backwardworkflowfun,
    //state

    //temp

    handleCheckbox,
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
      const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] = useState(false);

      const sono = route?.params?.sono;
    const internetConnection = useIsConnected();
    const { collapsedSections, setCollapsedSections} = useWorkflowContext();
    const { setworkflows, setWorkOrderList, isInMemoryBoard, handleIsInMemoryBoard, expandedSteps,setExpandedSteps}  = useTabData();

    const {fontSize, iconSize} = useFontSize();



    // const toggleStep =  useCallback(async(workorder_step_id) => {
    
    //   const newSteps = {
    //     ...expandedSteps,
    //     [workorder_step_id]: !expandedSteps[workorder_step_id],
    //   };
    //   setExpandedSteps(newSteps);
    //   await saveUserInLocalStorageAsync(newSteps, 'expandedSteps');
    
    // },[expandedSteps]);



    // const keyExtractor = useCallback(
    //   (item) => `${item?.workorder_step_id}`,
    //   []
    // );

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

    // const blueMemoryBoardHandler = useCallback((section) => {
    //     setMemoryBoardPreview(!MemoryBoardPreview);
    //                     setSelectedItem({...section, type: 'WORKFLOW'});
    // },[MemoryBoardPreview])

    // const memoryBoardHandler = useCallback((section) => {
    //      setAddMemoryBoardModalVisible(true);
    //      setWfId(section.work_order_workflow_id);
    // },[AddMemoryBoardModalVisible])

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

        const processedWorkflows = useMemo(() => {
      return workflows.map(wf => ({
        title: wf.workflow_name || wf.work_order_label,
        data: collapsedSections[wf.work_order_workflow_id]
          ? stepsByWorkflowId[wf.work_order_workflow_id] || []
          : [], // Array of step IDs
        wf, // Pass full wf for header if needed
        analyzed: analyzeWorkflows(
          stepsByWorkflowId[wf.work_order_workflow_id] || [],
          stepsById
        ),
      }));
    }, [stepsByWorkflowId, collapsedSections]);


    const workflowHeaderRouteParams = useMemo(() => ({
      sono: route.params?.sono,
      jobStatus: route.params?.jobStatus,
      custNo: route.params?.custNo,
      interfacenumber: route.params?.interfacenumber,
      customerName: route.params?.customerName,
      customerDesc: route.params?.customerDesc,
      woObject: route.params?.woObject
    }), [route?.params]);

    const SectionRenderHeader = useCallback(({ section }) => {
      return (
        <View key={section.work_order_workflow_id}>
          <SectionHeaderItems
            section={section?.wf}
            sectionData={section?.data}
            analyzedData={section.analyzed}
            workflowHeaderRouteParams={workflowHeaderRouteParams}
            sono={sono}
            navigation={navigation}
            completeStepLevel={completeStepLevel}
            handleOpenRequiredStepsModal={handleOpenRequiredStepsModal}
          />
        </View>
      )
    }, [])



    const SectionRenderItems = React.memo(
      ({ item: stepId }) => {
        const childrenIds = useWorkflowStore(
          React.useCallback(state => state.getChildrenOf(stepId), [stepId])
        );
        const hasChildren = childrenIds.length > 0;
        return (
          <SectionStepRenderItems
            stepId={stepId}
            hasChildren={hasChildren}
            completeStepLevel={completeStepLevel}
            handleCheckbox={handleCheckbox}
            navigation={navigation}
            route={route}
            sono={sono}
            completeworkflowLevel={completeworkflowLevel}
            backwardworkflowfun={backwardworkflowfun}
          />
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
            renderSectionHeader={SectionRenderHeader}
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
