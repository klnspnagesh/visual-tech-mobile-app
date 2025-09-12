import React, {useCallback, useEffect, useState, useRef, useMemo} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  Alert,
  StyleSheet,
  RefreshControl,
  Animated,
  SectionList,
  Platform,
  KeyboardAvoidingView,
  Modal,
  FlatList,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WorkFlowStyles} from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import {
  FlexProps,
  IconNames,
  IconSizes,
  increaseIconSize,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import ColorModal from '../workorderdetails/ColorModal';
import CompleteWoModal from '../workflow/WorkFlowModals/CompleteWoModal';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import RequiredStepsExistModal from '../workflow/WorkFlowModals/RequiredStepsExistModal';
import RequiredStepsExistAllModal from './WorkFlowModals/RequiredStepsExistAllModal';
import {
  deleteWorkFlowAsync,
  UpdateWorkorderstep,
  workflowCompelteUpdate,
  workflowUpDateStep,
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
import {useFocusEffect} from '@react-navigation/native';
import ErrorMsgModal from './WorkFlowModals/ErrorMsgModal';
import {checkStepRules} from './CheckStepRules';
import {wostatusasync} from '../../services/WorkOrderService';
import {deleteWorkorderWorkflows} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import WorkflowErrorModal from './WorkFlowModals/WorkflowErrorModal';
import {EventRegister} from 'react-native-event-listeners';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import EquipmentCard from '../equipment/components/EquipmentCard';
import woresponse, {
  checkWorkflowCompletion,
  getIncompleteStepsBySeriesNumber,
  getIncompleteStepsByWorkOrderAndWorkflow,
  getNonCompletedWorkflowStepLevelForCheck,
  getSeriesCompletedstepsFormatted,
  getWoFlowStepAndType,
  getwoworkflowstep,
  woFlowResponse,
  woresponseNonComplited,
} from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import {
  countByServiceOrderId,
  getRequiredCompletedWorkflowStepsCount,
  getRequiredNonCompletedWorkflowStepsCount,
  getWorkOrderStepsBasedOnWorkflowId,
  updateAllStepCompleteAsOne,
  updateStepComplete,
  updateWorkflowComplete,
  workflowCmpltStatus,
} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {useFontSize} from '../../components/FontSizeContext';
import WoStatusUpdateModal2 from './WorkFlowModals/WoStatusUpdateModal2';
import {updateOfflineStatus} from '../../sqlDatabase/LocalDbComponents/WorkOrderRepository';
import NetInfo from '@react-native-community/netinfo';
import {SubNavigation} from '../../navigation/SubNavigation';
import AddMemoryBoardNote from '../memoryBoard/AddMemoryBoardNote';
import {WorkOrderUseContext} from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {
  fetchSingeResultSet,
  findByRecordeRcentViewExists,
} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import MemoryBoardModalPreview from '../memoryBoard/MemoryBoardModalPreview';
import db from '../../sqlDatabase/SqliteMainDb';
import TagItems from '../workorder/workorder/tags/TagItems';
import {generateUuiduuidv4, useUuid} from '../../services/Uuid';
import ChildrenSerisSteps from './ChildrenSerisSteps';
import OverlayLoader from '../../utils/OverlayLoader';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../components/atoms/useIsConnected';
import {getModifiedWoByDate} from '../../services/AuthService';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import {useWebSocket} from '../WebSocket/WebSocketContext';
import {deleteWorkflowEquipFun} from '../equipment/workflows/workflowEquipUtils';
import {HandleModeChange} from '../../utils/OrientationChange';
import {processSocketWorkOrderData} from './SocketWorkflows/handleSocketWorkflows';
import {useWorkflowContext} from './WorkflowContext';
import {getCustomerEquipmentCount} from '../../services/EquipmentServices';
import {
  emailValidation,
  mobileNumberValidation,
} from '../../utils/MobileEmailValidations';
const MBOARD_ICON = require('../../assets/Images/MBoardimg.png');

import MemoryBoardIcon from '../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import EditPlusIcon from '../../assets/Images/EditPlus.svg';
import EquipmentAddIcon from '../../assets/Images/EquipAdd.svg';
import AddEquipmentModal from '../equipment/modals/AddEquipmentModal';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { checkNonReqStepValidity } from './NonRequiredStepRules';
import RemoveYesNoWorkFlows from './WorkFlowModals/RemoveYesNoWorkFlows';
import YesOrNoModal from './WorkFlowModals/YesOrNoModal';
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import AttachPickerModal from './WorkFlowModals/AttachPickerModal';

const FADE_DURATION = 100; // in ms
const FADE_OUT_DELAY = 1000; // in ms
const ITEM_HEIGHT = 50;
const HEADER_HEIGHT = 40;

const WorkFlow = ({
  route,
  navigation,
  handleWoStatusFun,
  jobStatus,
  handleNewStatusPush,
  EsLintIssues,
}) => {
  const [softRefersh, setSoftRefersh] = React.useState(true);
  const sono = route?.params?.sono;
  const {fontSize, iconSize} = useFontSize();
  EsLintIssues && iconSize && handleNewStatusPush;
  const customerNum = route?.params?.custNo;
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [tagViewExpanded, setTagViewExpanded] = React.useState({});
  const [CompleteWoModalVisible, setCompleteWoModalVisible] =
    React.useState(false);
  const {
    setExpandedLabel,
    expandedLabel,
    workflows,
    setworkflows,
    getFlagForTabRender,
    resetFlagForTabRender,
    expandedSteps,
    setExpandedSteps,
    setWorkOrderList,
    setServiceOrderNotes,
    setworkodrDetailsTags,

    /////////////////////////////// WorkFlow Steps Modal Handlers Start////////////////////////////////
    workflowStepsNoteModal,
    handleWorkFlowStepNoteModal,
    workflowStepsAttachPickerModal,
    handleWorkFlowStepAttachPickerModal,
    /////////////////////////////// WorkFlow Steps Modal Handlers End////////////////////////////////


    /////////////////////////////// WorkFlow Children Steps Modal Handlers Start////////////////////////////////
    workflowChildrenNoteModal,
    handleWorkFlowChildrenNoteModal,
    /////////////////////////////// WorkFlow Children Steps Modal Handlers End////////////////////////////////
  } = useTabData();

  const {
    getFlagForSocketRender,
    saveFlagForSocketRender,
    resetFlagForSocketRender,
  } = useWebSocket();
  const [wWflows, setWWflowsMain] = React.useState([]);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [initialLoading, setInitialLoading] = useState(workflows?.length === 0);
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [workflowId, setWorkflowId] = React.useState('');
  const [delworkflowId, setdelWorkflowId] = React.useState('');
  const [delworkordWrkflowId, setworkordWrkflowId] = React.useState('');
  const [deleteobj, setdeleteobj] = React.useState('');
  const [DeleteWorkFlowModalVisible, SetDeleteWorkFlowModalVisible] =
    React.useState(false);
  const [workorderworkflowId, setWorkorderworkflowId] = React.useState('');
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [RequiredStepExistModalVisible, setRequiredStepExistModalVisible] =
    React.useState(false);
    const [workflowStepType, setWorkflowStepType] = useState([]);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [TagFullName, SetTagFullName] = React.useState({});
  const [workflowData, setWorkflowData] = React.useState({steps: []});
  const [ErrorMsgVisible, setErrorMsgVisible] = React.useState(false);
  const [ErrorMsg, setErrorMsg] = React.useState(null);
  const [requiredSteps, setRequiredSteps] = React.useState([]);
  const [requiredStepsVisible, setRequiredStepsVisibleVisible] =
    React.useState(false);
  const [expandAllWorkflows, setExpandAllWorkflows] = React.useState(false);
  const [showInstructions, setShowInstructions] = React.useState(false);

  const [getWorkflowIds, setWorkflowIds] = React.useState([]);
  const [rerender, setRerender] = React.useState(false);
  const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] =
    React.useState(false);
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
  const [nonRequiredCountWorkflow, setNonRequiredCountWorkflow] =
    React.useState(null);
  const [requiredCountWorkflow, setRequiredCountWorkflow] =
    React.useState(null);
  const [softCheckMap, setSoftCheckMap] = useState({});
  const [internetConnection, setinternetConnection] = React.useState(true);
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [wfId, setWfId] = useState(null);

  const {
    workFlowModal,
    handleWorkFlowModalClose,
    workflowStepNoteDeleteUpdate,
    handleworkflowStepNoteDeleteUpdate,
  } = WorkOrderUseContext();
  const [memoryBoardObject, SetmemoryBoardObject] = React.useState({});
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [createEqpenable, setCreateEqpenable] = useState(false);
  const [isLayoutReady, setIsLayoutReady] = useState(scrollVertical > 0);
  const [initialScroll, setInitialScroll] = useState(true);
  const [lockAutoScroll, setLockAutoScroll] = useState(true);
  // const [addEquipmentModal, setAddEquipmentModal] = React.useState(false);
  // const [selectedWfId, setSelectedWfId] = React.useState(0);
  const isConnected = useIsConnected();

  const scrollY = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef(null);
  const timeoutRef = useRef(null);
  const workflowsRef = useRef(workflows);
   const scrollPosition = useRef(0);


  const [contentHeight, setContentHeight] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const [expandedSections, setExpandedSections] = useState({});
  const [custEquipCount, setCustEquipCount] = React.useState(0);
  const {
    collapsedSections,
    setCollapsedSections,
    handleScrollVerticalPostion,
    scrollVertical,
  } = useWorkflowContext();
  const orientation = HandleModeChange();
  const isScrollable = contentHeight > containerHeight;

  const indicatorHeight = isScrollable
    ? (containerHeight * containerHeight) / contentHeight
    : 0;

  const scrollableHeight = contentHeight - containerHeight;

  const translateY = scrollY.interpolate({
    inputRange: [0, scrollableHeight > 0 ? scrollableHeight : 1],
    outputRange: [0, containerHeight - indicatorHeight],
    extrapolate: 'clamp',
  });

  const handleLayout = e => {
    const {height} = e.nativeEvent.layout;
    if (height !== containerHeight) {
      setContainerHeight(height);
    }
  };

  const handleContentSizeChange = useCallback((_width, height) => {
    if (height !== contentHeight) {
      setContentHeight(height);
    }
  },[]);

  const iconSizeValue = increaseIconSize(22, iconSize);

  const fadeIn = () => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 0,
      useNativeDriver: true,
    }).start();
  };

  const fadeOut = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: FADE_DURATION,
      useNativeDriver: true,
    }).start();
  };

  const handleScroll = e => {
    const y = e.nativeEvent.contentOffset.y;

    if (isScrollable) {
      // Immediately set scroll position
      scrollY.setValue(y);

      // Instantly trigger fade in
      fadeIn();

      // Reset fade-out timer
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        fadeOut();
      }, FADE_OUT_DELAY);
    }
  };

  NetInfo.fetch().then(state => {
    if (state.isConnected === false) {
      setinternetConnection(state.isConnected);
    }
  });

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
  useEffect(()=>{
    return ()=>{
       handleScrollStorage(scrollPosition?.current)
    }
  },[])

  useEffect(() => {
    if (isLayoutReady && scrollViewRef.current && initialScroll) {
      setTimeout(() => {
        scrollViewRef.current
          ?.getScrollResponder()
          ?.scrollTo({x: 0, y: scrollVertical, animated: true});
        setIsLayoutReady(false);
        scrollPosition?.current >= scrollVertical - 20 &&  setInitialScroll(false);
      }, 1);
    }
  }, [
    isLayoutReady
  ]);

  const uuid = useUuid();

  const toggleStep = async (workorder_step_id, hasChildren) => {
    if (hasChildren) {
      const newSteps = {
        ...expandedSteps,
        [workorder_step_id]: !expandedSteps[workorder_step_id],
      };
      setExpandedSteps(newSteps);
      await saveUserInLocalStorageAsync(newSteps, 'expandedSteps');
      // setExpandedSteps(prevState => ({
      //   ...prevState,
      //   [work_order_workflow_id]: !prevState[work_order_workflow_id],
      // }));
    }
  };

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
      return {...workflow, tags: updatedTags};
    });
    setworkflows(updatedWorkflows);
    setWorkorderworkflowId('');
  };
  const completeNonRequiredwoStep = async (item, stepFlag) => {
    try {
      try {
        await updateStepComplete(item?.workorder_step_id, stepFlag, '');
      } catch (error) {}
    } catch (error) {}
  };

  EsLintIssues && rerender;

  const evaluateWorkflowCompletion =  (originalWorkflow, updatedSteps, forwardStatus, rqrdIncmpUpdt) => {
    const originalStepStatus =  areAllStepsCompleted(originalWorkflow);
    const anyRequiredStepIncomplete = updatedSteps.some(step => {
      const childrenIncomplete =
        step.children?.some(child => child.step_complete !== 1) ?? false;
      return step.step_required && (step.step_complete !== 1 || childrenIncomplete);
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
      return step.step_complete === 1 && childrenComplete;
    });

    const requiredStepsCompleted = updatedSteps.every(step => {
      const childrenComplete =
        step.children?.every(child => child.step_complete === 1) ?? true;
      return !step.step_required || (step.step_complete === 1 && childrenComplete);
    });

    const anyStepIncomplete = updatedSteps.some(step => {
      const childrenIncomplete =
        step.children?.some(child => child.step_complete !== 1) ?? false;
      return step.step_complete !== 1 || childrenIncomplete;
    });
    if (allStepsCompleted && rqrdIncmpUpdt) return 1;
    if (anyStepIncomplete) return 0;

    return 0;
  };

  const resolveWorkflowComplete = (
    isWfStepsRemaining,
    forwardStatus,
    rqrdIncmpUpdt,
    workflowCompleteStatusFromSteps,
  ) => {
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
          const allChildrenComplete = updatedChildren.every(
            child => child.step_complete === 1,
          );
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

          // ✅ Await getSeriesCompletedsteps
          isParentStepValid =
            stepToUpdate?.step_complete == 1 &&
            (isWfStepsRemaining
              ? await checkIfAllChidCompleteDone(step)
              : await checkParentStepCompletion(step.children, stepToUpdate));
          const newStepComplete =
            allChildrenComplete &&
            isNoteValid &&
            isImageValid &&
            isParentStepValid
              ? 1
              : 0;

          if (stepComplete !== newStepComplete) {
            completeNonRequiredwoStep(
              {...step, step_complete: newStepComplete},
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


          rqrdIncmpUpdt =
            forwardStatus &&
            stepToUpdate?.isWfStepsRemaining &&
            (await getWoFlowResponseFlag(
              updatedWorkflowObject.work_order_workflow_id
            ));

          const workflowCompleteStatusFromSteps = evaluateWorkflowCompletion(
            workflowObject,
            updatedWorkflowObject.Workflows_steps,
            forwardStatus, 
            rqrdIncmpUpdt
          );

          finalWorkflowCompleteStatus = resolveWorkflowComplete(
            stepToUpdate?.isWfStepsRemaining,
            forwardStatus,
            rqrdIncmpUpdt,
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

    return workflowsRef.current;
  };

  const getWoFlowResponseFlag = async workflowId => {
    try {
      const workflowData = await checkWorkflowCompletion(sono, workflowId);
      console.log(workflowData, 'workflowData>>>>>')
      // ✅ Check if all steps are complete
      const isWkflComplete = workflowData?.Workflows_steps?.every(
        step => step.step_complete === 1,
      );
      console.log(isWkflComplete, 'isWkflComplete>>>>>')
      return isWkflComplete;
    } catch (error) {
      console.error('Error fetching workflow response flag:', error);
      return false; // ✅ Return false in case of an error
    }
  };

  const checkParentStepCompletion = async (childSteps, CheckWF) => {
    try {
      // ✅ Extract only `step_complete` values
      const seriesSteps = childSteps.map(
        ({workorder_step_id, step_complete}) => ({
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

      const parsedSteps = seriesSteps.flatMap((workflowStep) => {
        try {
          const attributes = JSON.parse(workflowStep?.attribute);
          return Array.isArray(attributes)
            ? attributes.map(({ step_name, step_type, step_required }) => ({
                step_name,
                step_type,
                step_required,
              }))
            : [];
        } catch (e) {
          console.warn('Invalid JSON in attribute:', workflowStep?.attribute);
          return [];
        }
      });

      setWorkflowStepType(parsedSteps);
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
      valid_phoneNumber = (await mobileNumberValidation(content)) || false;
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
      item.type === ContentTypes.CREATESERIES &&
      item.children?.length > 0 &&
      !(await checkIfAllChidCompleteDone(item))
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
    // ✅ Handling cases where item has no children
    // else if (
    //   item.type === ContentTypes.CREATESERIES &&
    //   item.children?.length === 0 &&
    //   !(await checkIfAllChidCompleteDone(item))
    // ) {
    //   AttachContentRules.push(
    //     `Series Steps are incomplete:\n${item.name} has no children steps.`,
    //   );
    //   await checkForRemainingSteps(item);
    // }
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
    if (item?.step_required === true) {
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
        AttachContentRules.push(EquipmentWorkFlows_Values.Value_Required);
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
      }
      
    } else {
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
    }
  };
  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
    setWorkorderworkflowId('');
  };

  //code is required
  const handleNewTagPush = tag => {
    const updatedWorkflows = workflows?.map(workflow => {
      if (workflow.work_order_workflow_id === workorderworkflowId) {
        const updatedTags = [...workflow.tags, tag];
        return {...workflow, tags: updatedTags};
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
    async function fetchData() {
      try {
        const LocalExpandedLabel = await getUserFromStorageAsync(
          EquipmentWorkFlows_Values.ExpandedLabel,
        );
        setExpandedLabel(LocalExpandedLabel || []);
      } catch (error) {}
    }
    if (workflows?.length === 0) {
      fetchData();
      sectionCollapseExpandHandler();
    }
  }, []);

  const toggleIconExpand = async item => {
    let data = [...expandedLabel];

    if (data.includes(item.work_order_workflow_id)) {
      data = data.filter(it => it !== item.work_order_workflow_id);
    } else {
      data.push(item.work_order_workflow_id);
    }

    await saveUserInLocalStorageAsync(
      data,
      EquipmentWorkFlows_Values.ExpandedLabel,
    );

    const LocalExpandedLabel = await getUserFromStorageAsync(
      EquipmentWorkFlows_Values.ExpandedLabel,
    );
    setExpandedLabel(LocalExpandedLabel || data);
  };

  const handleDeleteWorkflow = async it => {
    setdeleteobj(it);
    setdelWorkflowId(it.workflow_id);
    setworkordWrkflowId(it.work_order_workflow_id);
    SetDeleteWorkFlowModalVisible(true, deleteobj);
  };
  EsLintIssues && handleDeleteWorkflow;

  const toggleExpands = item => {
    setTagViewExpanded(prevState => ({
      ...prevState,
      [item.workflow_id]: !prevState[item.workflow_id],
    }));
  };

  const DeleteWorkFlows = React.useCallback(async () => {
    const response = await deleteWorkFlowAsync(
      delworkflowId,
      delworkordWrkflowId,
      sono,
    );

    if (response.success) {
      const res = await deleteWorkorderWorkflows(delworkordWrkflowId);
      if (res) {
        Alert.alert(Strings.DELETESUCCESS);
        const deletedWFArr = workflows.filter(
          item => item.work_order_workflow_id !== delworkordWrkflowId,
        );
        setworkflows(deletedWFArr);
        SetDeleteWorkFlowModalVisible(false);
      }
    }
  }, [delworkflowId, delworkordWrkflowId, sono, workflows]);

  const getWoResponse = React.useCallback(async () => {
    try {
      const ifExist = await countByServiceOrderId(sono);
      const response = await woresponse(sono);
      if (ifExist > 0) {
        setworkflows(response[0]);
        setWWflowsMain(response[0]);
      } else {
        setworkflows([]);
        setWWflowsMain([]);
      }

      const expSteps = await getUserFromStorageAsync('expandedSteps');
      const initialExpandedSteps = {...expSteps};
      if (Object.keys(initialExpandedSteps).length > 0) {
        response[0]?.forEach((workflow, index) => {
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
        response[0]?.forEach((workflow, index) => {
          workflow?.Workflows_steps?.forEach(step => {
            if (step?.children?.length > 0) {
              initialExpandedSteps[step.workorder_step_id] = true;
            }
          });
        });
        setExpandedSteps(initialExpandedSteps);
      }

      setLoading(false);
      setInitialLoading(false);
    } catch (error) {
      setLoading(false);
      setInitialLoading(false);
    }
  }, [sono]);

  useEffect(() => {
    if (workflowStepNoteDeleteUpdate) {
      // getWoResponse();
      handleworkflowStepNoteDeleteUpdate();
    }
  }, [workflowStepNoteDeleteUpdate]);

  // useEffect(() => {
  //   getWoResponse();
  // }, [RequiredStepExistAllModalVisible]);

  const triggerApiIfNeeded = useCallback(() => {
    checkMemoryBoard();
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');

    if (softRefersh) {
      getWoResponse();
    }
  }, [softRefersh, getWoResponse]);

  const checkAndUpdateData = useCallback(async () => {
    if (loading) return;
    const parsedTabFlag = await getFlagForTabRender();
    const {fetchFlag, workOrderData} = getFlagForSocketRender();

    await processSocketWorkOrderData({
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
      if (workflows?.length === 0) {
        setInitialLoading(true);
      } else {
        setInitialLoading(false);
      }
      triggerApiIfNeeded();
    }

    if (parsedTabFlag) {
      setLoading(true);
      resetFlagForTabRender();
    }
  }, [loading, triggerApiIfNeeded, getFlagForSocketRender]);

  const getEnabledvalues = async () => {
    const create_equipment = await getUserFromStorageAsync('create_equipment');
    setCreateEqpenable(create_equipment);
  };

  useFocusEffect(
    useCallback(() => {
      getEnabledvalues();
      checkAndUpdateData();
    }, [loading, checkAndUpdateData]),
  );

  const checkMemoryBoard = async () => {
    workflows.map(async (it, _index) => {
      const flag = await findByRecordeRcentViewExists(
        10,
        it.work_order_workflow_id,
        notesTagsTypes.work_order_work_flow,
        sono,
      );

      setIsInMemoryBoard(flag);
    });
  };

  React.useEffect(() => {
    const getMemoryBoardworkflowInfo = async () => {
      workflows.map(async (it, index) => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT * FROM recent_view where reference_id=?',
            [it.work_order_workflow_id],
            async (_, results) => {
              if (results.rows.length > 0) {
                const memoryNoteData = [];
                for (let i = 0; i < results.rows.length; i++) {
                  memoryNoteData.push(results.rows.item(i));
                }
                const filteredData = memoryNoteData;
                const res = await fetchSingeResultSet(filteredData);
                setmemoryBoardNote(res);
              } else {
                // Handle case when there are no results
              }
            },
            (_, _error) => {
              // Handle SQL error
            },
          );
        });
      });
    };
    const getAllCustEquipCount = async () => {
      const count = await getCustomerEquipmentCount(route?.params?.custNo);
      setCustEquipCount(count);
    };
    getMemoryBoardworkflowInfo();
    getAllCustEquipCount();
  }, [workflows]);

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };

  const handleTagDeletePush = tagId => {
    const updatedWorkflows = workflows.map(workflow => {
      const updatedTags = workflow.tags.filter(tag => tag.id !== tagId);
      return {...workflow, tags: updatedTags};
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

  const setWorkflowsCounts = React.useCallback(
    async wwfid => {
      const getRequiredCount = await getRequiredNonCompletedWorkflowStepsCount(
        sono,
        wwfid,
        false,
        true,
      );
      setRequiredCountWorkflow(getRequiredCount);
      if (getRequiredCount === 0) {
        const getNonRequiredCount =
          await getRequiredNonCompletedWorkflowStepsCount(
            sono,
            wwfid,
            false,
            false,
          );
        setNonRequiredCountWorkflow(getNonRequiredCount);
      }
    },
    [sono],
  );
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
    const showInst = EventRegister.addEventListener(
      'SHOW_INSTUCTIONS',
      async () => {
        setInitialLoading(false);
        setShowInstructions(!showInstructions);
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showInstructions]);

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
              setWWflowsMain(updateWorkflows);
            } catch (_error) {
              console.error('Error fetching non-completed workflows:', _error);
            }
          } else if (val2 === 'required') {
            try {
              const woresult = await woresponseNonComplited(sono, false, true);
              updateWorkflows = woresult[0];
              setWWflowsMain(updateWorkflows);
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
    [sono, setworkflows, setSoftRefersh],
  );

  const titleWorkflowTuch = React.useCallback(
    async Ids => {
      setExpandedLabel(expandAllWorkflows ? Ids : []);
    },
    [expandAllWorkflows],
  );

  React.useEffect(() => {
    const expanded = EventRegister.addEventListener(
      'EXPANDED_ALL_WORKFLOWS',
      async () => {
        titleWorkflowTuch(getWorkflowIds);
        setExpandAllWorkflows(!expandAllWorkflows);
      },
    );
    return () => {
      EventRegister.removeEventListener(expanded);
    };
  }, [expandAllWorkflows, getWorkflowIds, titleWorkflowTuch]);

  function extractIds(list) {
    const ids = [];
    list.forEach(item => {
      if (item.hasOwnProperty('work_order_workflow_id')) {
        ids.push(item.work_order_workflow_id);
      }
    });
    return ids;
  }

  function areAllRequiredStepsCompleted(workflow) {
    return workflow.Workflows_steps.every(
      step =>
        !step.step_required ||
        checkStepRules({item: step, isConnected: isConnected}),
    );
  }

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

  const updateSoftCheck = (workflowId, value) => {
    setSoftCheckMap(prevState => ({...prevState, [workflowId]: value}));
  };
  const areAllStepsCompleted = (workflow, index) => {
    if (softRefersh) {
      const softCheckValue = workflow.Workflows_steps.every(step => {
        const isStepCompleted = step?.step_complete === 1;
        const areChildrenCompleted =
          step?.children?.every(child => child?.step_complete === 1) ?? true;
        return isStepCompleted && areChildrenCompleted;
      });

      return softCheckValue;
    } else {
      updateSoftCheck(workflow?.work_order_workflow_id, false);
      return false;
    }
  };

const completeStepLevel = async (specificWKflow, specificStep) => {
  try {
    const currentWorkflows = workflowsRef.current;
    let workflowCompleteStatusFromSteps = 0;
    let rqrdIncmpUpdt = false;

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

        // Evaluate if all steps are completed
        const forwardStatus = areAllStepsCompleted({
          ...item,
          Workflows_steps: updatedSteps,
        });

        // Check if workflow should be marked complete based on response flag
        rqrdIncmpUpdt =
          forwardStatus &&
          (await getWoFlowResponseFlag(specificStep?.work_order_workflow_id));

        workflowCompleteStatusFromSteps = evaluateWorkflowCompletion(
          item,
          updatedSteps,
          forwardStatus,
          rqrdIncmpUpdt
        );
        return {
          ...item,
          Workflows_steps: updatedSteps,
          workflow_complete: workflowCompleteStatusFromSteps ? workflowCompleteStatusFromSteps : rqrdIncmpUpdt ? 1 : 0,
        };
      }
      return item;
    }));


    // Commit state updates
    setworkflows(updatedWorkflows);
    workflowsRef.current = updatedWorkflows;

    // Update server workflow completion status
    await workflowCmpltStatus(
      specificWKflow.work_order_workflow_id, workflowCompleteStatusFromSteps ? workflowCompleteStatusFromSteps : rqrdIncmpUpdt ? 1 : 0
    );
     return  workflowsRef.current
  } catch (error) {
    console.error('❌ Error in completeStepLevel:', error);
  }
};


  const completeworkflowLevel = async (WoWfId, type) => {
    try {
      const currentWorkflows = workflowsRef.current;
        const updatedWorkflows = currentWorkflows.map(item => {
          if (MathTruncHandler(item.work_order_workflow_id) === MathTruncHandler(WoWfId)) {
            return {...item, workflow_complete: type};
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

  function areAllNonRequiredStepsCompleted(workflow) {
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

  function areAllNonRqudStepsCompleted(workflow) {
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

  function replaceWorkflowStep(workflow) {
    const softRelaod = areAllRequiredStepsCompleted(workflow);
    setRerender(softRelaod);
  }

  const forciblyCompletes = async key => {
    const WoWfId = typeof key === 'object' ? key.work_order_workflow_id : key;
    const WoWfSpId = typeof key === 'object' ? key.workorder_step_id : null;
  if (typeof key === 'object') {
    const updatedWorkflows = await Promise.all(
      workflows.map(async workflow => {
        if (
          MathTruncHandler(workflow.work_order_workflow_id) ===
          MathTruncHandler(WoWfId)
        ) {
          const updatedSteps = workflow.Workflows_steps.map(step => {
            const originalStep = step.step_complete;
            const isTargetStep = MathTruncHandler(WoWfSpId)
              ? MathTruncHandler(step.workorder_step_id) ===
                MathTruncHandler(WoWfSpId)
              : true;

            if (isTargetStep) {
              const isNoteValid =
                step.note_required === true
                  ? step.notes?.workorder_workflow_step_notes?.length > 0
                  : true;

              const isImageValid =
                step.image_required === true
                  ? step.attachment_list?.length > 0
                  : true;

              const isStepValid = step.step_required
                ? step.step_complete === 0
                : true;

              const areAllValid = isStepValid && isNoteValid && isImageValid;
              const newStepComplete = areAllValid ? 1 : step.step_complete;

              const updatedChildren = step.children
                ? step.children.map(child => {
                    const newChildComplete =
                      child.step_required === false ? 1 : child.step_complete;
                    if (newChildComplete !== child.step_complete) {
                      completeNonRequiredwoStep(child, false);
                    }
                    return {
                      ...child,
                      step_complete: newChildComplete,
                    };
                  })
                : [];
              if (newStepComplete !== originalStep) {
                completeNonRequiredwoStep(step, false);
              }
              return {
                ...step,
                step_complete: newStepComplete,
                children: updatedChildren,
              };
            }

            return step;
          });

          const CmplWkfl = {
            ...workflow,
            Workflows_steps: updatedSteps,
          };

          const forwardStatus = areAllStepsCompleted(CmplWkfl);
          const rqrdIncmpUpdt =
            forwardStatus &&
            (await getWoFlowResponseFlag(CmplWkfl?.work_order_workflow_id));

          return {
            ...CmplWkfl,
            workflow_complete: forwardStatus && rqrdIncmpUpdt ? 1 : 0,
          };
        }

        return workflow;
      }),
    );

    // Now set updated workflows
    setworkflows(updatedWorkflows);

    typeof key !== 'object' &&
      (await updateWorkflowComplete(WoWfId, internetConnection));
    setIsforciblyCompletesPrevious(prevState => ({
      ...prevState,
      [key]: true,
    }));
    setIsAllRequiredStepsAreDone(false);
    setIsAllNonRequiredStepsAreDone(false);
    setRequiredStepExistModalVisible(false);
  } else {
    await completeworkflowLevel(WoWfId, 1);
  }
  // setSoftRefersh(true);
};

  const forciblyCompletesFalse = key => {
    if (isforciblyCompletesPrevious.hasOwnProperty(key)) {
      const updatedState = {...isforciblyCompletesPrevious};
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
      // try {
      //   const uuidNo = await generateUuiduuidv4();
      //   if (internetConnection) {
      //     await workflowUpDateStep(
      //       workflow.work_order_workflow_id,
      //       0,
      //       1,
      //       uuidNo,
      //     );
      //     await updateAllStepCompleteAsOne(workflow.work_order_workflow_id);
      //     await workflowcomplete(workflow.work_order_workflow_id);
      //   } else {
      //     await workflowUpDateStep(
      //       workflow.work_order_workflow_id,
      //       0,
      //       1,
      //       uuidNo,
      //     );
      //     await updateAllStepCompleteAsOne(workflow.work_order_workflow_id);
      //     await workflowcomplete(workflow.work_order_workflow_id);
      //   }

      //   const flag = await getWorkOrderStepsBasedOnWorkflowId(
      //     workflow.work_order_workflow_id,
      //   );

      //   if (flag) {
      //     await forciblyCompletes(workflow.work_order_workflow_id);
      //   }
      // } catch (error) {
      //   console.error(
      //     `Error in workflow ${workflow.work_order_workflow_id}:`,
      //     error,
      //   );
      // }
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
          data: {wrk_ord_nbr: work_order_id, status: status},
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

  const savePushInMemoryBoard = workflowIdToUpdate => {
    const updatedWorkflows = workflows.map(workflow => {
      if (workflow.work_order_workflow_id === workflowIdToUpdate) {
        SetmemoryBoardObject({
          ...workflow,
          isInMemoryBoard: true,
        });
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
        SetmemoryBoardObject({
          ...workflow,
          isInMemoryBoard: false,
        });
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

  const refreshnewEquipment = equipment => {
    setworkflows(prevWorkflows => {
      return prevWorkflows.map(workflow => {
        const equipmentIndex = workflow.Equipments.findIndex(
          eq => eq.equipment_id === equipment?.data?.equipment_id,
        );
        // If the equipment is found, replace it with the new equipment
        if (equipmentIndex !== -1) {
          const updatedWorkflow = {
            ...workflow,
            Equipments: [
              ...workflow.Equipments.slice(0, equipmentIndex),
              equipment,
              ...workflow.Equipments.slice(equipmentIndex + 1),
            ],
          };
          return updatedWorkflow;
        }
        // If equipment not found, return the original workflow
        return workflow;
      });
    });
  };

  const handleCreateButton = (item, work_order_workflow_id) => {
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        sono: route?.params?.sono,
        jobStatus: route?.params?.jobStatus,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        pageName: 'workflows',
        interfacenumber: route.params.interfacenumber,
        customerDesc: route.params.customerDesc,
        work_order_workflow_id: work_order_workflow_id || 0,
        workorder_step_id: 0,
        equipObj: item[0],
        type: 'Edit',
        refreshnewEquipment: refreshnewEquipment,
      },
    });
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const workFlowRes = await getModifiedWoByDate(sono);
      await insertOrReplaceBulkObjects(workFlowRes);

      await getWoResponse();
    } catch (error) {
    } finally {
      setRefreshing(false);
    }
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

  const getSortedWorkflows = (workflows, isConnected) => {
    return [...workflows].sort((a, b) => {
      if (isConnected) {
        // Online: sort by line_number (ascending)
        return a.line_number - b.line_number;
      } else {
        // Offline: sort by work_order_workflow_id (ascending so latest is at bottom)
        const aValue = String(a.work_order_workflow_id);
        const bValue = String(b.work_order_workflow_id);
        return aValue.localeCompare(bValue);
      }
    });
  };

  const sectionsData = () => {
    return [...workflows]
      .sort((a, b) => {
        if (isConnected) {
          // Online: sort by line_number (ascending)
          return a.line_number - b.line_number;
        } else {
          // Offline: sort by work_order_workflow_id (ascending so latest is at bottom)
          const aValue = String(a.work_order_workflow_id);
          const bValue = String(b.work_order_workflow_id);
          return aValue.localeCompare(bValue);
        }
      })
      .map((workflow, index) => ({
        title: workflow?.workflow_name,
        // data: expandedSections[workflow?.work_order_workflow_id] ? [workflow] : [], // Show steps only if expanded
        id: workflow?.work_order_workflow_id,
        data: [workflow],
        index,
      }));
  };

  const toggleSection = id => {
    setExpandedSections(prev => ({
      ...prev,
      [id]: !prev[id], // Toggle state
    }));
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

  const headerExpandHandler = id => {
  handleOpenCloseWorkFlows(id)
    setCollapsedSections(prev => {
      return {
        ...prev,
        [id]: !prev[id],
      };
    });
  };

  const resetReqStepModal = () => {
  setRequiredStepExistModalVisible(false);
  setIsAllRequiredStepsAreDone(false);
  setIsAllNonRequiredStepsAreDone(false);
  setIsReqWWID(null);
  setNonRequiredCountWorkflow(null);
  setRequiredCountWorkflow(null);
  setAllStepsChecked(false);
  setWorkflowStepType([]);
};


  const handleScrollStorage = useCallback(async position => {
    setLockAutoScroll(false);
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
      handleHeaderData = {[route?.params?.sono]: {scrollPostion: position}};
    }

    await saveUserInLocalStorageAsync(
      handleHeaderData,
      'WORKFLOW_SCROLL_POSITIONS',
    );

    handleScrollVerticalPostion(position);
  },[]);

const handleOpenRequiredStepsModal = async (workflowItem) => {
  if (jobStatus === Status.COMPLETED) return;

  const workflowComplete = workflowItem?.workflow_complete;

  const isIncomplete = 
    workflowComplete === 0 || workflowComplete === null;

  // const isIncomplete =  !(await getWoFlowResponseFlag(
  //                         it?.work_order_workflow_id,
  //                       ))
  if (isIncomplete) {
    setRequiredStepExistModalVisible(true);
    setWorkflowsCounts(workflowItem.work_order_workflow_id);
    setIsReqWWID(workflowItem.work_order_workflow_id);
    setIsAllRequiredStepsAreDone(areAllRequiredStepsCompleted(workflowItem));
    setIsAllNonRequiredStepsAreDone(areAllNonRequiredStepsCompleted(workflowItem));

    try {
      const wfStepData = await getWoFlowStepAndType(
        sono,
        workflowItem.work_order_workflow_id
      );
      setWorkflowStepType(wfStepData);
    } catch (error) {
      console.error('Failed to fetch workflow step data:>>>>>', error);
    }
  } else {
    completeworkflowLevel(
      workflowItem.work_order_workflow_id,
      workflowComplete === 1 ? 0 : 1
    );
  }
};

const caputeScrollOnUnmount = (event) => {
    scrollPosition.current = event.nativeEvent.contentOffset.y;
  };

  const WorkFlowChildrenStepList = ({childItem, it}) => {
      return (
        <View
                          
                          style={{
                            width: '100%',
                            alignItems: 'flex-end',
                            alignSelf: 'flex-end',
                             

                          }}>
                          <ChildrenSerisSteps
                            item={
                              showInstructions
                                ? {
                                    ...childItem,
                                    step_instructions: undefined,
                                  }
                                : childItem
                            }
                            route={route}
                            forwardworkflowfun={forwardworkflowfun}
                            customerNum={customerNum}
                            onChange={handleWorkflowData}
                            handleCheckbox={handleCheckbox}
                            navigation={navigation}
                            workorder_workflow_step_notes={
                              childItem?.notes?.workorder_workflow_step_notes
                            }
                            itemEquipmets={it?.Equipments}
                            sono={sono}
                            interfacenumber={route?.params?.interfacenumber}
                            jobStatus={jobStatus}
                            it={it}
                            replaceWorkflowStep={replaceWorkflowStep}
                            forciblyCompletesFalse={forciblyCompletesFalse}
                            wWfId={it?.work_order_workflow_id}
                            backwardworkflowfun={backwardworkflowfun}
                            equipmentUpdate={equipmentUpdate}
                          />
                          <View style={WorkFlowStyles.labelGap} />
                        </View>
      )
  }

  const WorkFlowStepsList = ({item, it}) => {
     const hasChildren = item?.children?.length > 0;
     const sortedChildren = useMemo(() => {
    return item?.children?.sort((a, b) => a.line_number - b.line_number)
  }, [item?.children]);

  
    return (
              <View
                style={{
                  paddingHorizontal: Platform.OS === 'ios' ? 3 : 2,
                  width: '100%',
                  borderWidth: item.type === ContentTypes.CREATESERIES ? 3 : 0,
                  borderColor:
                    item.type === ContentTypes.CREATESERIES ? '#d9d9d9' : '',
                  borderRadius: 10,
                  margin: 2,
  
                }}>
                {/* Parent Workflow Step */}
                <TouchableOpacity
                  onPress={
                    hasChildren
                      ? () => toggleStep(item?.workorder_step_id, hasChildren)
                      : null
                  }
                  disabled={!hasChildren}>
                  <WorkFlowSteps
                    item={
                      showInstructions
                        ? {
                            ...item,
                            step_instructions: undefined,
                          }
                        : item
                    }
                    route={route}
                    forwardworkflowfun={forwardworkflowfun}
                    customerNum={customerNum}
                    onChange={handleWorkflowData}
                    handleCheckbox={handleCheckbox}
                    navigation={navigation}
                    workorder_workflow_step_notes={
                      item?.notes?.workorder_workflow_step_notes
                    }
                    itemEquipmets={it?.Equipments}
                    sono={sono}
                    interfacenumber={route?.params?.interfacenumber}
                    jobStatus={jobStatus}
                    it={it}
                    replaceWorkflowStep={replaceWorkflowStep}
                    forciblyCompletesFalse={forciblyCompletesFalse}
                    wWfId={it?.work_order_workflow_id}
                    completeStepLevel={completeStepLevel}
                    equipmentUpdate={equipmentUpdate}
                  />
                </TouchableOpacity>
                
                {hasChildren && expandedSteps[item?.workorder_step_id] && (
                  
                    <FlatList
                    data={sortedChildren || []}
                    renderItem={({item:childItem})=>{
                            return (
                              <WorkFlowChildrenStepList
                              childItem={childItem}
                              it={it}
                              />
                            )
                    }}
                    contentContainerStyle={{flexGrow: 1,}}
                    keyExtractor={(_, i)=> i.toString()}
                    />
                )}
                
              </View>
            );
  }

  const SectionHeaderItems = React.memo(({section}) => {
    const it = section.data[0];
    return (
      <View
        style={styles.sectionHeaderContainerStyles(
          collapsedSections[section.id],
        )}>
        <TouchableOpacity onPress={() => headerExpandHandler(section.id)}>
          <View style={WorkFlowStyles.wfnameStyle}>
            <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
              <View
                style={{
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                <TouchableOpacity
                    onPress={() => handleOpenRequiredStepsModal(it)}
                  // disabled={
                  //   it?.workflow_complete === 1
                  // }
                  activeOpacity={0.8}>
                  <View style={WorkFlowStyles.checkmarkView}>
                    {it?.workflow_complete ? (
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
                style={{
                  width:
                    orientation === Varaitions.LANDSCAPE
                      ? (WINDOWHEIGHT * 75) / 100
                      : (WINDOWHEIGHT * 32) / 100,
                }}>
                <Text
                  numberOfLines={2}
                  style={WorkFlowStyles.workflownameView(fontSize)}>
                  {it.workflow_name}:
                </Text>
              </View>
            </View>
            <View
              pointerEvents={
                jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
              }
              style={styles.addquipment}>
              {createEqpenable === true && (
                <View style={styles.addequipmentimg}>
                  {it?.Equipments?.length > 0 ? (
                    <TouchableOpacity
                      onPress={() =>
                        handleCreateButton(
                          it?.Equipments,
                          it?.work_order_workflow_id,
                        )
                      } testID='WorkFlowEqptEdit'>
                      <Image
                        source={require('../../assets/Images/EditEqptimg.png')}
                        style={WorkFlowStyles.usericon(iconSize)}
                      />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      onPress={() => {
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
                                it?.work_order_workflow_id,
                              workorder_step_id: 0,
                              type: 'Add',
                              refreshnewEquipment: refreshnewEquipment,
                              pageName: 'workflows',
                              // route: route?.params?.route,
                              // from_screen: route?.params?.from_screen ? route?.params?.from_screen : '',
                            },
                          });
                        } else {
                          // setAddEquipmentModal(true);
                          // setSelectedWfId(it?.work_order_workflow_id);
                          SubNavigation({
                            to: ADDEQUIPMENT,
                            navigation: navigation,
                            params: {
                              sono: route?.params?.sono,
                              jobStatus: route?.params?.jobStatus,
                              custNo: route?.params?.custNo,
                              customerName: route?.params?.customerName,
                              work_order_workflow_id:
                                it?.work_order_workflow_id,
                              workorder_step_id: 0,
                              pageName: 'workflows',
                              interfacenumber: route?.params?.interfacenumber,
                              customerDesc: route?.params?.customerDesc,
                              type: 'Add',
                            },
                          });
                        }
                      }} testID='WorkFlowEqpt'>
                      <EquipmentAddIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={WorkFlowStyles.usericon(iconSize)}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
              {it.isInMemoryBoard || isInMemoryBoard ? (
                <TouchableOpacity
                  onPress={() => {
                    setMemoryBoardPreview(!MemoryBoardPreview);
                    setSelectedItem({...it, type: 'WORKFLOW'});
                  }}>
                  <BlueMemoryBoardIcon
                    width={iconSizeValue}
                    height={iconSizeValue}
                    style={WorkFlowStyles.usericon(iconSize)}
                  />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={() => {
                    setAddMemoryBoardModalVisible(true);
                    setWfId(it.work_order_workflow_id);
                  }}>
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
              {it?.workflow_note}
            </Text>
          </View>
          <View
            pointerEvents={
              jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
            }
            style={WorkFlowStyles.addTagView}>
            <View style={WorkFlowStyles.addTagsecondView}>
              <TouchableOpacity
                onPress={() => {
                  setColorModalVisible(true);
                  setWorkflowId(it?.workflow_id);
                  setServiceId(sono);
                  setWorkorderworkflowId(it?.work_order_workflow_id);
                }}
                style={{}}>
                <View style={WorkFlowStyles.descTag}>
                  <Text style={WorkFlowStyles.descTagTxt(fontSize)}>Tag</Text>

                  <EditPlusIcon
                    width={15}
                    height={15}
                    style={{color: 'black', marginLeft: 3}}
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
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                padding: 3,
              }}>
              {it?.tags?.map((it, i) => (
                <TagItems
                  key={i}
                  it={it}
                  item={it}
                  handlerClick={handlerClick}
                  handlerLongClick={handlerLongClick}
                  isEquipmentTag={true}
                />
              ))}
            </View>
          </View>
        </View>
        <View style={{paddingHorizontal: 8}}>
          {it?.Equipments?.map((item, eindex) => (
            <EquipmentCard
              key={eindex}
              item={item}
              index={eindex}
              navigation={navigation}
              route={{...route, pageName: 'workflows'}}
              equipmentUpdate={equipmentUpdate}
              referencetype={'workflows'}
              work_order_workflow_id={it?.work_order_workflow_id}
            />
          ))}
        </View>
      </View>
    );
  });

  const SectionRenderItems = useCallback(({item, section}) => {
    const sortedSteps = useMemo(() => {
  return item?.Workflows_steps?.sort((a, b) => a.line_number - b.line_number) || [];
}, [item?.Workflows_steps]);
    if (!collapsedSections[section.id]) return null;
    return (
      <View style={styles.renderItemContainerStyles}>
        <View
          style={{
            width: '100%',
            paddingHorizontal: 4,
          }}>
            <FlatList
              data={sortedSteps}
              renderItem={({item:stepsItem})=>(<WorkFlowStepsList
                                                  item={stepsItem}
                                                  it={item}
                                                  style={{width:"100%"}}
                                                />)}
              keyExtractor={(item)=> item?.line_number.toString()}
              initialNumToRender={sortedSteps.length}
              contentContainerStyle={{flexGrow: 1}}
            />
          
        </View>
      </View>
    );
  },[collapsedSections, expandedSteps]);

  const SectionItemSeparator = () => {
    return <View style={{height: 1, width: '100%', backgroundColor: '#fff'}} />;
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
                  onPress={() =>
                    setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
                  }
                  style={{flexDirection: FlexProps.DIRECTIONROW}}>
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

  const SectionEmptyItems = () => {
    return (
      <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
        <Text>{Strings.NOWORKFLOWS}</Text>
      </View>
    );
  };

  // ✅ Memoize transformed data
  const WorkFlowsdata = useMemo(() => {
    return [...workflows]
      .sort((a, b) => a.line_number - b.line_number)
      .map((workflow) => ({
        title: workflow?.workflow_name,
        id: workflow?.work_order_workflow_id,
        data: [workflow], // SectionList expects data as an array
      }));
  }, [workflows]);

   const keyExtractor = useCallback(
    (item) =>
      item?.work_order_step_id?.toString() ||
      item?.work_order_workflow_id?.toString(),
    [workflows]
  );

  const SectionsListComponent = () => {
    // const WorkFlowsdata = [...workflows]
    //           .sort((a, b) => a.line_number - b.line_number)
    //           .map((workflow, index) => ({
    //             title: workflow?.workflow_name,
    //             id: workflow?.work_order_workflow_id,
    //             data: [workflow],
    //             index,
    //           }))
    return (
      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 133 : 0}
        >
        <View style={{flex: 1}}>
          <SectionList
            getItemLayout={getItemLayout}
            stickySectionHeadersEnabled={true}
            sections={WorkFlowsdata}
            keyExtractor={keyExtractor}
            // keyExtractor={({work_order_workflow_id}) => work_order_workflow_id}
            // renderSectionHeader={SectionHeaderItems}
                renderSectionHeader={({section})=> <SectionHeaderItems section={section} />}
            SectionSeparatorComponent={SectionItemSeparator}
            renderItem={SectionRenderItems}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={SectionEmptyItems}
            ListFooterComponent={SectionFooterItems}
            style={WorkFlowStyles.mainView}
            contentContainerStyle={{flexGrow: 1, paddingTop: 4}}
            onScrollToIndexFailed={({}) => {}} // don't remove this it's a fallback
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            ref={scrollViewRef}
            onScroll={caputeScrollOnUnmount}
            onLayout={() =>{

              setIsLayoutReady(true)}
              }
            // onContentSizeChange={(w, h) => {
            //   // handleContentSizeChange(w, h);
            //   if (lockAutoScroll) {
            //     setInitialScroll(true);
            //     setIsLayoutReady(true);
            //   }
            // }}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps={'handled'}
          />
        </View>
      </KeyboardAvoidingView>
    );
  };

  return (
    <View style={{flex: 1}}>
      {initialLoading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        SectionsListComponent()
      )}

      <RemoveYesNoWorkFlows/>
      <YesOrNoModal />

      <ColorModal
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
      />

      <DeleteTagModal
        handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
        handleDeleteTagCloseModal={DeleteTagModalVisible}
        navigation={navigation}
        tagname={DeleteTag}
        onHandleTagDeletePush={handleTagDeletePush}
        action={'workflow'}
        tagupdate={value => tagUpdated(value)}
      />

      <CompleteWoModal
        handleCompleteWoModal={() => setCompleteWoModalVisible(false)}
        handleWoCloseModal={CompleteWoModalVisible}
        navigation={navigation}
        completeData={workflowData}
      />

      <WorkflowErrorModal
        handleAddWorkFlowModal={() => setRequiredStepsVisibleVisible(false)}
        handleAddWorkFlowCloseModal={requiredStepsVisible}
        requiredSteps={requiredSteps}
      />
      <TagNameModal
        handleTagNameModal={() => setTagNameModalVisible(false)}
        handleTagNameCloseModal={TagNameModalVisible}
        navigation={navigation}
        tagfullname={TagFullName}
      />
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
            nonRequiredCountWorkflow={nonRequiredCountWorkflow}
            requiredCountWorkflow={requiredCountWorkflow}
            allStepsChecked={allStepsChecked}
            workflowStepType={workflowStepType}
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
            custNo: customerNum,
            customerName: route.params.customerName,
          }}
          setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
        />
      )}
      <ErrorMsgModal
        props={() => setErrorMsgVisible(false)}
        props3={ErrorMsgVisible}
        message={ErrorMsg}
      />

      <WoStatusUpdateModal2
        modalVisible={workFlowStatusModalVisible}
        handleModal={() =>
          setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
        }
        navigation={navigation}
        params={route?.params}
        handleWoStatusFun={handleWoStatusFun}
      />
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

  {/* Workflow steps Modal Start */}
      {workflowStepsNoteModal.isOpen && (
          <AddEditNoteNewModal
            {...workflowStepsNoteModal.AddEditModalDataState}
              NoteModalVisible={workflowStepsNoteModal.isOpen}
              handleNoteModal={()=>{
                handleWorkFlowStepNoteModal({isOpen:false, AddEditModalDataState:{}})
              }}
            />
        )}

      {workflowStepsAttachPickerModal.isOpen && (<AttachPickerModal
          {...workflowStepsAttachPickerModal.modalProps}
          handleAttachPickerModal={() =>{
            handleWorkFlowStepAttachPickerModal({isOpen:false, modalProps:{}})
          }}
          handleAttachPickerCloseModal={workflowStepsAttachPickerModal.isOpen}
        />)}

{/* Workflow steps Modal End */}

{/* Workflow Chidlren steps Modal Start */}
          {workflowChildrenNoteModal.isOpen && (
            <AddEditNoteNewModal
              NoteModalVisible={workflowChildrenNoteModal.isOpen}
              {...workflowChildrenNoteModal.AddEditModalDataState}
              handleNoteModal={()=>{
                handleWorkFlowChildrenNoteModal({isOpen:false, AddEditModalDataState:{}})
              }}
            />
          )}

{/* Workflow Chidlren steps Modal Start */}

      {/* <AddEquipmentModal
        addEquipmentModal={addEquipmentModal}
        HandleModalClose={() => {
          setAddEquipmentModal(false);
        }}
        route={route}
        navigation={navigation}
        pageName={'workflows'}
        refreshnewEquipment={refreshnewEquipment}
        selectedWfId={selectedWfId}
      /> */}
      {/* {0 && isScrollable && (
        <View style={styles.scrollBar}>
          <Animated.View
            style={[
              styles.indicator,
              {
                height: indicatorHeight,
                transform: [{translateY}],
                opacity: fadeAnim, // Fade in/out
              },
            ]}
          />
        </View>
      )} */}
    </View>
  );
};

export default WorkFlow;

const styles = StyleSheet.create({
  UnFilledDoc: iconSize => ({
    height: increaseIconSize(17, iconSize),
    width: increaseIconSize(13, iconSize),
    marginRight: 5,
    resizeMode: 'contain',
  }),
  addequipmentimg: {paddingRight: 10},
  addquipment: {marginTop: 2, flexDirection: 'row'},
  checkbox: {backgroundColor: 'red'},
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
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
      },
    }),
  }),
});
