import React, {useCallback, useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  StyleSheet,
  RefreshControl,
  Animated,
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
  getIncompleteStepsByWorkOrderAndWorkflow,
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
import {useUuid} from '../../services/Uuid';
import ChildrenSerisSteps from './ChildrenSerisSteps';
import OverlayLoader from '../../utils/OverlayLoader';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../components/atoms/useIsConnected';
import {getModifiedWoByDate} from '../../services/AuthService';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import {getAttachmentDetailsByFilename} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import {useWebSocket} from '../WebSocket/WebSocketContext';
import {deleteWorkflowEquipFun} from '../equipment/workflows/workflowEquipUtils';
import {HandleModeChange} from '../../utils/OrientationChange';
const MBOARD_ICON = require('../../assets/Images/MBoardimg.png');
const FADE_DURATION = 100; // in ms
const FADE_OUT_DELAY = 1000; // in ms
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
  const isConnected = useIsConnected();

  const scrollY = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef(null);
  const timeoutRef = useRef(null);

  const [contentHeight, setContentHeight] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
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

  const handleContentSizeChange = (_width, height) => {
    if (height !== contentHeight) {
      setContentHeight(height);
    }
  };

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

  const uuid = useUuid();

  // const toggleStep = async (work_order_workflow_id, hasChildren) => {
  //   if (hasChildren) {
  //     const newSteps = {
  //       ...expandedSteps,
  //       [work_order_workflow_id]: !expandedSteps[work_order_workflow_id],
  //     };
  //     setExpandedSteps(newSteps);
  //     await saveUserInLocalStorageAsync(newSteps, 'expandedSteps');
  //     // setExpandedSteps(prevState => ({
  //     //   ...prevState,
  //     //   [work_order_workflow_id]: !prevState[work_order_workflow_id],
  //     // }));
  //   }
  // };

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
      if (internetConnection) {
        await UpdateWorkorderstep({
          workorder_step_id: item?.workorder_step_id,
          workorder_id: sono,
          workorder_workflow_id: item?.work_order_workflow_id,
          content_note: item?.content_note,
          choice_result: item?.choice_result,
        });
      }
      try {
        await updateStepComplete(item?.workorder_step_id, stepFlag, '');
      } catch (error) {}
    } catch (error) {}
  };

  EsLintIssues && rerender;

  const forwardworkflowStepfun = async workflow => {
    setworkflows(prevWorkflows => {
      let isNoteValidFlag = false;
      let isImageValidFlag = false;

      const updatedWorkflows = prevWorkflows.map((workflowObject, index) => {
        if (
          workflowObject.work_order_workflow_id.toString() ===
          workflow.work_order_workflow_id.toString()
        ) {
          const updateStepsWithChildren = steps => {
            return steps.map(step => {
              let updatedChildren = step.children || [];
              let stepFlag = false;

              if (updatedChildren.length > 0) {
                updatedChildren = updateStepsWithChildren(updatedChildren); // Recursive call for children
              }

              let stepComplete = step.step_complete;
              if (
                step.workorder_step_id.toString() ===
                workflow.workorder_step_id.toString()
              ) {
                const isNoteValid =
                  step.note_required === 1
                    ? step.notes?.workorder_workflow_step_notes?.length > 0
                    : true;
                const isImageValid =
                  step.image_required === 1
                    ? step.attachment_list?.length > 0
                    : true;

                stepComplete =
                  isNoteValid && isImageValid
                    ? stepComplete === 1
                      ? 0
                      : 1
                    : stepComplete;
                stepFlag = true;

                isNoteValidFlag = isNoteValid;
                isImageValidFlag = isImageValid;
              }

              if (updatedChildren.length > 0 && !stepFlag) {
                const allChildrenComplete = updatedChildren.every(
                  child => child.step_complete === 1,
                );

                const isNoteValid =
                  step.note_required === 1
                    ? step.notes?.workorder_workflow_step_notes?.length > 0
                    : true;
                const isImageValid =
                  step.image_required === 1
                    ? step.attachment_list?.length > 0
                    : true;

                const newStepComplete =
                  allChildrenComplete && isNoteValid && isImageValid ? 1 : 0;
                if (stepComplete !== newStepComplete) {
                  const updatedStep = {...step, step_complete: newStepComplete};
                  completeNonRequiredwoStep(updatedStep, stepComplete === 1);
                }
                stepComplete = newStepComplete;

                isNoteValidFlag = isNoteValid;
                isImageValidFlag = isImageValid;
              }

              return {
                ...step,
                step_complete: stepComplete,
                children: updatedChildren,
              };
            });
          };

          const updatedSteps = updateStepsWithChildren(
            workflowObject.Workflows_steps,
          );

          const updatedWorkflowObject = {
            ...workflowObject,
            Workflows_steps: updatedSteps,
          };

          // Dynamically pass the index to `areAllCompeted`
          if (isNoteValidFlag && isImageValidFlag) {
            areAllCompeted(updatedWorkflowObject, index);
          }

          return updatedWorkflowObject;
        }

        return workflowObject;
      });

      return updatedWorkflows;
    });
  };

  const handleCheckbox = async (item, specificflow) => {
    const AttachContentRules = [];
    let valid_email = true;
    let valid_phoneNumber = true;
    const content =
      item?.content_note === null || item?.content_note === undefined
        ? ''
        : item?.content_note;
    if (
      item?.numeric_type === 'General Fields' &&
      item?.numeric_unit === 'Phone number input'
    ) {
      const phoneRegex =
        /^(?:\+\d{1,2}\s?)?(?:\d{1,3}[-\s]?)?(?:\(\d{3}\)|\d{3})[-\s]?\d{3}[-\s]?\d{4}$/;
      if (content?.trim() !== '' && !phoneRegex.test(content)) {
        valid_phoneNumber = false;
      }
    }
    if (
      item?.numeric_type === 'General Fields' &&
      item?.numeric_unit === 'Email input'
    ) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (content.trim() !== '' && !emailRegex.test(content)) {
        valid_email = false;
      }
    }

    if (item.type === ContentTypes.CREATESERIES && item?.children.length > 0) {
      const incompleteChildren = item?.children?.filter(
        child => child.step_complete !== 1,
      );
      if (incompleteChildren.length > 0) {
        setErrorMsgVisible(!ErrorMsgVisible);

        // Generate a bullet list of incomplete steps
        const incompleteSteps = incompleteChildren
          .map(child => `* ${child.name}.`)
          .join('\n');
        AttachContentRules.push(
          `Series Steps are incomplete:\n${incompleteSteps}`,
        );
      }
      await itemValidation(item, AttachContentRules, specificflow);
    } else {
      await itemValidation(
        item,
        AttachContentRules,
        specificflow,
        valid_email,
        valid_phoneNumber,
      );
    }

    setErrorMsg(AttachContentRules);
    if (valid_email === false || valid_phoneNumber === false) {
      if (item?.step_complete !== 1) {
        return;
      }
    }
    if (AttachContentRules.length === 0) {
      // Toggle the step_complete value
      const updatedItem = {
        ...item,
        step_complete: item.step_complete === 1 ? 0 : 1, // Toggle step_complete
      };

      await forwardworkflowStepfun(updatedItem);
      await completeNonRequiredwoStep(
        updatedItem,
        item.step_complete === 1 ? true : false,
      );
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
      if (
        item.note_required === 1 &&
        item.notes.workorder_workflow_step_notes.length === 0
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Note_Required);
      }

      if (item.image_required === 1 && item.attachment_list.length === 0) {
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
        (item.choice_result === '' || item.choice_result === null)
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Choice_Required);
      } else if (
        item.type === EquipmentWorkFlows_Values.YesNo_Selection &&
        !item.choice_result
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Choice_Required);
      }
    } else {
      if (
        item.note_required === 1 &&
        item.notes.workorder_workflow_step_notes.length === 0
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Note_Required);
      }

      if (item.image_required === 1 && item.attachment_list.length === 0) {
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
      const initialExpandedSteps = {...expandedSteps};
      response[0]?.forEach((workflow, index) => {
        const result = areAllCompeted(workflow, index);
        workflow?.Workflows_steps?.forEach(step => {
          if (step?.children?.length > 0) {
            initialExpandedSteps[step.workorder_step_id] =
              expSteps[step.workorder_step_id];
          }
        });
      });
      setExpandedSteps(initialExpandedSteps);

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
    if (fetchFlag && Array.isArray(workOrderData)) {
      if (workOrderData.length > 0) {
        // New condition to handle the case where workOrderData contains nested arrays
        if (
          Array.isArray(workOrderData[0]) && // Check if the first element is an array
          workOrderData[0].length > 0 && // Ensure the nested array has data
          workOrderData[0][0]?.tableName === 'work_order_workflow' // Check if it's a work_order_workflow
        ) {
          // Call handleWorkflowSocket for the nested array
          await handleWorkflowSocket(workOrderData);
        }
        // Original conditions preserved
        else if (workOrderData[0]?.work_order_id !== '') {
          if (
            (workOrderData[0]?.operation === 'INSERT' ||
              workOrderData[0]?.operation === 'UPDATE') &&
            workOrderData[0]?.tableName === 'note' &&
            workOrderData[0]?.objects[0]?.reference_type ===
              notesTagsTypes.work_order_workflow_step
          ) {
            const workOrderWorkflowId =
              workOrderData[0]?.objects[0]?.reference_id;
            const newNotes = workOrderData[0]?.objects[0];

            setworkflows(prevWorkflows => {
              return prevWorkflows.map(workflow => {
                // Helper function to update notes based on operation
                const updateNotes = currentNotes => {
                  return workOrderData[0]?.operation === 'INSERT'
                    ? {
                        ...currentNotes,
                        workorder_workflow_step_notes: [
                          ...(currentNotes?.workorder_workflow_step_notes ||
                            []),
                          newNotes,
                        ],
                      }
                    : {
                        ...currentNotes,
                        workorder_workflow_step_notes: [newNotes], // Replace notes for UPDATE
                      };
                };

                // Function to update a single step or its children recursively
                const updateStep = step => {
                  if (
                    String(step.workorder_step_id) ===
                    String(workOrderWorkflowId)
                  ) {
                    return {
                      ...step,
                      notes: updateNotes(step.notes),
                    };
                  }
                  return step;
                };
                // Update the Workflows_steps array
                const updatedSteps = workflow.Workflows_steps.map(step => {
                  // Update the step itself
                  const updatedStep = updateStep(step);
                  // Update the children (if present)
                  const updatedChildren =
                    step.children && step.children.length > 0
                      ? step.children.map(child => updateStep(child))
                      : step.children; // Keep children unchanged if empty or not present
                  return {
                    ...updatedStep,
                    children: updatedChildren, // Replace with updated children
                  };
                });
                // Return the updated workflow with modified Workflows_steps
                return {
                  ...workflow,
                  Workflows_steps: updatedSteps,
                };
              });
            });
          } else if (
            workOrderData[0]?.operation === 'UPDATE' &&
            workOrderData[0]?.tableName === 'work_order_workflow_step'
          ) {
            const workOrderWorkflowId =
              workOrderData[0]?.objects[0]?.work_order_workflow_step_id;
            const newNotes = workOrderData[0]?.objects[0];
            setworkflows(prevWorkflows => {
              return prevWorkflows.map(workflow => {
                const updatedSteps = workflow.Workflows_steps.map(step => {
                  // Helper function to update a step or its children
                  const updateStep = currentStep => {
                    if (
                      String(currentStep.workorder_step_id) ===
                      String(workOrderWorkflowId)
                    ) {
                      // Update content_note and choice_result with values from newNotes
                      return {
                        ...currentStep,
                        content_note:
                          newNotes.content_note || currentStep.content_note,
                        choice_result:
                          newNotes.choice_result || currentStep.choice_result,
                      };
                    }
                    return currentStep;
                  };

                  // Update the current step
                  const updatedStep = updateStep(step);

                  // Update the children array (if it exists and has elements)
                  const updatedChildren =
                    step.children && step.children.length > 0
                      ? step.children.map(child => updateStep(child))
                      : step.children; // Keep it unchanged if no children
                  return {
                    ...updatedStep,
                    children: updatedChildren, // Replace with updated children
                  };
                });

                // Return the updated workflow with the modified steps
                return {...workflow, Workflows_steps: updatedSteps};
              });
            });
          } else if (
            workOrderData[0]?.operation === 'UPDATE' &&
            workOrderData[0]?.tableName === 'work_order_workflow'
          ) {
            const woequip = [
              {
                ...workOrderData[1]?.objects[0], // Object from second array (work_order_equipment)
                ...workOrderData[2]?.objects[0], // Object from third array (equipment)
              },
            ];

            const workOrderWorkflowId =
              workOrderData[0]?.objects[0]?.work_order_workflow_id;

            setworkflows(prevWorkflows => {
              return prevWorkflows.map(workflow => {
                // Check if the workflow's Workflows_steps contains a step with the matching work_order_workflow_id
                if (
                  String(workflow.work_order_workflow_id) ===
                  String(workOrderWorkflowId)
                ) {
                  // If found, push woequip into Equipments
                  return {
                    ...workflow,
                    Equipments: [...workflow.Equipments, ...woequip], // Add the woequip to Equipments
                  };
                }

                // If no match is found, return the workflow unchanged
                return workflow;
              });
            });

            //await fetchWOEquipmentDetails(workOrderData[0]?.objects[0]?.work_order_workflow_id)
          } else if (
            workOrderData[0]?.operation === 'INSERT' &&
            workOrderData[0]?.tableName === 'attachment'
          ) {
            const workOrderWorkflowId =
              workOrderData[0]?.objects[0]?.reference_id;
            const newNotes = workOrderData[0]?.objects[0];

            // Fetch the attachment details
            const attachSocket = await getAttachmentDetailsByFilename(
              sono,
              '',
              newNotes.reference_id,
              newNotes.filename,
            );
            setworkflows(prevWorkflows => {
              return prevWorkflows.map(workflow => {
                // Helper function to update attachment_list
                const updateAttachmentList = step => {
                  if (
                    String(step.workorder_step_id) ===
                    String(workOrderWorkflowId)
                  ) {
                    return {
                      ...step,
                      attachment_list: [
                        ...step.attachment_list,
                        ...attachSocket,
                      ],
                    };
                  }
                  return step;
                };
                // Update the Workflows_steps array
                const updatedSteps = workflow.Workflows_steps.map(step => {
                  // Update the step itself
                  const updatedStep = updateAttachmentList(step);
                  // Update the children array (if present)
                  const updatedChildren =
                    step.children && step.children.length > 0
                      ? step.children.map(child => updateAttachmentList(child))
                      : step.children; // Keep children unchanged if empty or not present
                  return {
                    ...updatedStep,
                    children: updatedChildren, // Replace with updated children
                  };
                });
                // Return the updated workflow with modified Workflows_steps
                return {
                  ...workflow,
                  Workflows_steps: updatedSteps,
                };
              });
            });
          }
        }
        resetFlagForSocketRender();
      }
    } else if (typeof workOrderData === 'object' && workOrderData !== null) {
      // Handle when workOrderData is a single object
      if (workOrderData.objects?.length > 0) {
        // const workOrderId = Number(workOrderData?.work_order_id);
        // socketFlag = fetchFlag && workOrderId === Number(sono);
        const tableName = workOrderData?.tableName; // "work_order_workflow"
        const operation = workOrderData?.operation;
        const firstObject = workOrderData?.objects[0];

        if (operation === 'DELETE' && tableName === 'work_order_workflow') {
          const workflowIdToDelete = firstObject?.work_order_workflow_id;

          setworkflows(prevState =>
            prevState.filter(
              workflow =>
                String(workflow.work_order_workflow_id) !==
                String(workflowIdToDelete),
            ),
          );
        } else if (operation === 'DELETE' && tableName === 'note') {
          const workOrderWorkflowId = firstObject.reference_id;
          const noteToDelete = firstObject; // Note to remove from the array

          setworkflows(prevWorkflows => {
            return prevWorkflows.map(workflow => {
              // Update only the relevant workflow steps with matching ID
              const updatedSteps = workflow.Workflows_steps.map(step => {
                // Remove the specific note from the step's notes array
                const updatedNotes = {
                  ...step.notes,
                  workorder_workflow_step_notes:
                    step.notes?.workorder_workflow_step_notes?.filter(
                      note => note.note_id !== noteToDelete.note_id, // Match by `note_id`
                    ) || [],
                };

                // Remove the specific note from the children array
                const updatedChildren =
                  step.children && step.children.length > 0
                    ? step?.children.map(child => {
                        const updatedChildNotes = {
                          ...child.notes,
                          workorder_workflow_step_notes:
                            child.notes?.workorder_workflow_step_notes?.filter(
                              note => note.note_id !== noteToDelete.note_id, // Match by `note_id`
                            ) || [],
                        };
                        return {
                          ...child,
                          notes: updatedChildNotes,
                        };
                      })
                    : step.children; // Keep children unchanged if empty or not present

                return {
                  ...step,
                  notes: updatedNotes, // Replace with updated notes
                  children: updatedChildren, // Replace with updated children
                };
              });

              // Return the updated workflow with the modified steps
              return {
                ...workflow,
                Workflows_steps: updatedSteps,
              };
            });
          });
        }
      }
      resetFlagForSocketRender();
    }

    if (workflows?.length === 0 || parsedTabFlag) {
      if (workflows?.length === 0) {
        setInitialLoading(true);
      } else {
        setInitialLoading(false);
      }
      triggerApiIfNeeded();
    } else {
      const updatedWorkflows = await sortWorkflowsAsync(workflows);
      updatedWorkflows.forEach((workflow, index) => {
        const result = areAllCompeted(workflow, index);
      });
    }

    if (parsedTabFlag) {
      setLoading(true);
      resetFlagForTabRender();
    }
  }, [loading, triggerApiIfNeeded, getFlagForSocketRender]);

  const handleWorkflowSocket = async workflowData => {
    try {
      let updatedWorkflows = [...workflows];

      for (const workflowBatch of workflowData) {
        const workflowRecords = workflowBatch.filter(
          record => record.tableName === 'work_order_workflow',
        );

        for (const record of workflowRecords) {
          const workflowId = record?.objects[0]?.work_order_workflow_id;

          const isWorkflowAlreadyExists = workflows.some(
            workflow => workflow.work_order_workflow_id === workflowId,
          );

          if (isWorkflowAlreadyExists) {
            continue;
          }

          const addedWorkflow = await woFlowResponse(sono, workflowId);
          if (addedWorkflow?.length > 0) {
            updatedWorkflows.push(addedWorkflow[0]);
          }
        }
      }

      updatedWorkflows = await sortWorkflowsAsync(updatedWorkflows);
      const initialExpandedSteps = { ...expandedSteps };
      updatedWorkflows?.forEach((workflow, index) => {
        workflow?.Workflows_steps?.forEach(step => {
          if (step?.children?.length > 0) {
            initialExpandedSteps[step.workorder_step_id] = true;
          }
        });
      });
      setExpandedSteps(initialExpandedSteps);
      setworkflows(updatedWorkflows);
    } catch (error) {
      console.error('Error processing workflow data:', error);
    }
  };

  const sortWorkflowsAsync = async workflows => {
    return workflows.sort((a, b) => a.line_number - b.line_number);
  };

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
    getMemoryBoardworkflowInfo();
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
    const showInst = EventRegister.addEventListener(
      'SHOW_OPEN_STEPS',
      newStatus => {
        viewRemainingOpenSteps(newStatus, 0, 'header');
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [viewRemainingOpenSteps]);

  const viewRemainingOpenSteps = React.useCallback(
    async (val, id, type) => {
      setInitialLoading(true);
      try {
        if (type === 'single') {
          const workflowRes = await getIncompleteStepsByWorkOrderAndWorkflow(
            sono,
            id,
            false,
            true,
          );

          setWorkflowIds(extractIds(workflowRes));

          setworkflows(workflowRes[0]);
          workflowRes[0].forEach((workflow, index) => {
            areAllCompeted(workflow, index);
          });
          // setSoftRefersh(false);
        } else if (type === 'all') {
          const WwflowsRes = [];
          const woresult = await woresponse(sono);

          for (const workflow of woresult[0]) {
            const workflowRes = await getIncompleteStepsByWorkOrderAndWorkflow(
              sono,
              workflow.work_order_workflow_id,
              false,
              val,
            );

            WwflowsRes.push(workflowRes[0]);
          }
          const updateWorkflows = WwflowsRes.flat();
          setworkflows(updateWorkflows);
          updateWorkflows.forEach((workflow, index) => {
            areAllCompeted(workflow, index);
          });
          // setSoftRefersh(false);
        } else if (type === 'header' && val === true) {
          await getWoResponse();
        } else if (type === 'header' && val === false) {
          await woresponseNonComplited(sono, false)
            .then(woresult => {
              setworkflows(woresult[0]);
              woresult[0].forEach((workflow, index) => {
                areAllCompeted(workflow, index);
              });
            })
            .catch(_error => {});
          // setSoftRefersh(false);
        } else {
          /* empty */
        }
      } catch (error) {}
      setInitialLoading(false);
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

  const backwardworkflowfun = async workflow => {
    setworkflows(prevWorkflows => {
      const updatedWorkflows = prevWorkflows.map((workflowObject, index) => {
        if (
          workflowObject.work_order_workflow_id.toString() ===
          workflow.work_order_workflow_id.toString()
        ) {
          const updateStepsWithChildren = steps => {
            return steps.map(step => {
              let updatedChildren = step.children || [];
              let stepComplete = step.step_complete;

              if (updatedChildren.length > 0) {
                updatedChildren = updateStepsWithChildren(updatedChildren);

                const allChildrenComplete = updatedChildren.every(
                  child => child.step_complete === 1,
                );

                const isNoteValid =
                  step.note_required === 1
                    ? step.notes?.workorder_workflow_step_notes?.length > 0
                    : true;
                const isImageValid =
                  step.image_required === 1
                    ? step.attachment_list?.length > 0
                    : true;

                const newStepComplete =
                  allChildrenComplete && isNoteValid && isImageValid ? 1 : 0;

                if (stepComplete !== newStepComplete) {
                  const updatedStep = {...step, step_complete: stepComplete};
                  completeNonRequiredwoStep(updatedStep, stepComplete === 1);
                }

                return {
                  ...step,
                  step_complete: newStepComplete,
                  children: updatedChildren,
                };
              }

              if (
                step.workorder_step_id.toString() ===
                workflow.workorder_step_id.toString()
              ) {
                const isNoteValid =
                  step.note_required === 1
                    ? step.notes?.workorder_workflow_step_notes?.length > 0
                    : true;
                const isImageValid =
                  step.image_required === 1
                    ? step.attachment_list?.length > 0
                    : true;

                const finalStepComplete =
                  workflow.step_complete === 1 && isNoteValid && isImageValid
                    ? 1
                    : 0;

                return {
                  ...step,
                  step_complete: finalStepComplete,
                };
              }

              return step;
            });
          };

          const updatedSteps = updateStepsWithChildren(
            workflowObject.Workflows_steps,
          );

          const updatedWorkflowObject = {
            ...workflowObject,
            Workflows_steps: updatedSteps,
          };

          areAllCompeted(updatedWorkflowObject, index);

          return updatedWorkflowObject;
        }

        return workflowObject;
      });

      return updatedWorkflows;
    });
  };

  const updateSoftCheck = (workflowId, value) => {
    setSoftCheckMap(prevState => ({...prevState, [workflowId]: value}));
  };
  const areAllCompeted = (workflow, index) => {
    if (softRefersh) {
      const softCheckValue = workflow.Workflows_steps.every(step => {
        const isStepCompleted = step?.step_complete === 1;
        const areChildrenCompleted =
          step?.children?.every(child => child?.step_complete === 1) ?? true;
        return isStepCompleted && areChildrenCompleted;
      });

      updateSoftCheck(workflow?.work_order_workflow_id, softCheckValue);
      return softCheckValue;
    } else {
      updateSoftCheck(workflow?.work_order_workflow_id, false);
      return false;
    }
  };

  function areAllNonRequiredStepsCompleted(workflow) {
    return !(
      workflow.Workflows_steps.filter(
        step => !step?.step_required && step?.step_complete === 0,
      ).length > 1
    );
  }

  function replaceWorkflowStep(workflow) {
    const softRelaod = areAllRequiredStepsCompleted(workflow);
    setRerender(softRelaod);
  }
  const forciblyCompletes = key => {
    setworkflows(prevWorkflows => {
      return prevWorkflows.map(workflow => {
        if (workflow.work_order_workflow_id === key) {
          const updatedSteps = workflow.Workflows_steps.map(step => ({
            ...step,
            step_complete: 1,
          }));
          return {
            ...workflow,
            Workflows_steps: updatedSteps,
          };
        }
        return workflow;
      });
    });
    setIsforciblyCompletesPrevious(prevState => ({
      ...prevState,
      [key]: true,
    }));
    setSoftRefersh(true);
  };

  const forciblyCompletesFalse = key => {
    if (isforciblyCompletesPrevious.hasOwnProperty(key)) {
      const updatedState = {...isforciblyCompletesPrevious};
      delete updatedState[key];
      setIsforciblyCompletesPrevious(updatedState);
    }
  };

  const forciblyCompletesAll = async (wflows, work_order_id, status) => {
    let res;
    setRequiredStepExistAllModalVisible(false);

    for (const workflow of wflows) {
      try {
        if (internetConnection) {
          // Mark all steps complete online
          await updateAllStepCompleteAsOne(workflow.work_order_workflow_id);
        } else {
          // Mark steps complete offline
          await updateAllStepCompleteAsOne(workflow.work_order_workflow_id);
          await workflowUpDateStep(workflow.work_order_workflow_id, 0, 1);
        }

        // Fetch and process steps
        const flag = await getWorkOrderStepsBasedOnWorkflowId(
          workflow.work_order_workflow_id,
        );
        if (flag) {
          await forciblyCompletes(workflow.work_order_workflow_id);
        }
      } catch (error) {}
    }

    try {
      if (internetConnection) {
        // Call wostatusasync in online mode
        res = await wostatusasync(work_order_id, status);

        await updateOfflineStatus(work_order_id, status);
      } else {
        // Handle offline case
        await updateOfflineStatus(work_order_id, status);
        res = {
          success: true,
          data: {wrk_ord_nbr: work_order_id, status: status},
          reason: '',
        };
      }

      // Process the result
      if (res?.success) {
        saveUserInLocalStorageAsync(true, 'GOBACKHOME');
        saveUserInLocalStorageAsync(status, 'PrevS');
        handleWoStatusFun(res);
      }
    } catch (error) {}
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

  const equipmentUpdate = equipId => {
    deleteWorkflowEquipFun(
      equipId,
      setworkflows,
      setWorkOrderList,
      sono,
      internetConnection,
      areAllCompeted,
    );
  };

  return (
    // <ScrollView
    //   showsVerticalScrollIndicator={true}
    //   keyboardShouldPersistTaps="always"
    //   style={WorkFlowStyles.mainView}
    //   refreshControl={
    //     <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
    //   }>
    <View style={{flex: 1}} onLayout={handleLayout}>
      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        onContentSizeChange={handleContentSizeChange}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="always"
        style={WorkFlowStyles.mainView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        {initialLoading ? (
          <View style={WorkFlowStyles.loaderStyle}>
            <Loader />
          </View>
        ) : (
          <View>
            {workflows?.length > 0 ? (
              <View>
                {loading && <OverlayLoader visible={true} />}

                {[...workflows]
                  .sort((a, b) => a.line_number - b.line_number)
                  .map((it, index) => (
                    <View
                      key={it?.workflow_id}
                      style={
                        workflows?.length - 1 === index ? Colors.INWHITE : null
                      }>
                      <TouchableOpacity onPress={() => toggleIconExpand(it)}>
                        <View style={WorkFlowStyles.wfnameStyle}>
                          <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                            <View
                              style={{
                                justifyContent: 'center',
                                alignItems: 'center',
                              }}>
                              <TouchableOpacity
                                onPress={() => {
                                  setRequiredStepExistModalVisible(true);
                                  setIsReqWWID(it.work_order_workflow_id);
                                  setIsAllRequiredStepsAreDone(
                                    areAllRequiredStepsCompleted(it),
                                  );

                                  setIsAllNonRequiredStepsAreDone(
                                    areAllNonRequiredStepsCompleted(it),
                                  );
                                  setWorkflowsCounts(it.work_order_workflow_id);
                                }}
                                disabled={
                                  softCheckMap[it.work_order_workflow_id]
                                }
                                activeOpacity={0.8}>
                                <View style={WorkFlowStyles.checkmarkView}>
                                  {softCheckMap[it.work_order_workflow_id] ? (
                                    <Icon
                                      name={IconNames.CHECKMARK}
                                      size={increaseIconSize(
                                        IconSizes.SMALL,
                                        iconSize,
                                      )}
                                      style={WorkFlowStyles.checkMark}
                                    />
                                  ) : (
                                    <Icon
                                      name={IconNames.STOP}
                                      size={increaseIconSize(
                                        IconSizes.SMALL,
                                        iconSize,
                                      )}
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
                                style={WorkFlowStyles.workflownameView(
                                  fontSize,
                                )}>
                                {it.workflow_name}:
                              </Text>
                            </View>
                          </View>
                          <View
                            pointerEvents={
                              jobStatus === Status.COMPLETED
                                ? Status.NONE
                                : Status.AUTO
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
                                    }>
                                    <Image
                                      source={require('../../assets/Images/EditEqptimg.png')}
                                      style={WorkFlowStyles.usericon(iconSize)}
                                    />
                                  </TouchableOpacity>
                                ) : (
                                  <TouchableOpacity
                                    onPress={() =>
                                      SubNavigation({
                                        to: ADDEQUIPMENT,
                                        navigation: navigation,
                                        params: {
                                          sono: route.params.sono,
                                          jobStatus: route.params.jobStatus,
                                          custNo: route.params.custNo,
                                          customerName:
                                            route.params.customerName,
                                          work_order_workflow_id:
                                            it?.work_order_workflow_id,
                                          workorder_step_id: 0,
                                          pageName: 'workflows',
                                          interfacenumber:
                                            route.params.interfacenumber,
                                          customerDesc:
                                            route.params.customerDesc,
                                          type: 'Add',
                                        },
                                      })
                                    }>
                                    <Image
                                      source={require('../../assets/Images/AddEqptimg.png')}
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
                                <Image
                                  source={require('../../assets/Images/MBoardBlue.png')}
                                  style={WorkFlowStyles.usericon(iconSize)}
                                />
                              </TouchableOpacity>
                            ) : (
                              <TouchableOpacity
                                onPress={() => {
                                  setAddMemoryBoardModalVisible(true);
                                  setWfId(it.work_order_workflow_id);
                                }}>
                                <Image
                                  source={MBOARD_ICON}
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
                            jobStatus === Status.COMPLETED
                              ? Status.NONE
                              : Status.AUTO
                          }
                          style={WorkFlowStyles.addTagView}>
                          <View style={WorkFlowStyles.addTagsecondView}>
                            <TouchableOpacity
                              onPress={() => {
                                setColorModalVisible(true);
                                setWorkflowId(it?.workflow_id);
                                setServiceId(sono);
                                setWorkorderworkflowId(
                                  it?.work_order_workflow_id,
                                );
                              }}>
                              <View style={WorkFlowStyles.descTag}>
                                <Text
                                  style={WorkFlowStyles.descTagTxt(fontSize)}>
                                  Tag
                                </Text>
                                <Image
                                  source={require('../../assets/Images/addround.png')}
                                  style={WorkFlowStyles.tagImg(iconSize)}
                                />
                              </View>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                      <View
                        pointerEvents={
                          jobStatus === Status.COMPLETED
                            ? Status.NONE
                            : Status.AUTO
                        }>
                        <View style={WorkFlowStyles.tagsView}>
                          <ScrollView
                            contentContainerStyle={{flexGrow: 1}}
                            horizontal={false}
                            showsVerticalScrollIndicator={false}>
                            <View
                              style={{
                                flexDirection: 'row',
                                flexWrap: 'wrap',
                                padding: 3,
                              }}>
                              {it?.tags?.map(it => (
                                <TagItems
                                  key={it.id}
                                  it={it}
                                  item={it}
                                  handlerClick={handlerClick}
                                  handlerLongClick={handlerLongClick}
                                  isEquipmentTag={true}
                                />
                              ))}
                            </View>
                          </ScrollView>
                        </View>
                      </View>

                      {expandedLabel?.includes(it?.work_order_workflow_id) && (
                        <View style={WorkFlowStyles.labelStyle}>
                          <View>
                            {it?.Equipments?.map((item, eindex) => (
                              <EquipmentCard
                                key={eindex}
                                item={item}
                                index={eindex}
                                navigation={navigation}
                                route={{...route, pageName: 'workflows'}}
                                equipmentUpdate={equipmentUpdate}
                                referencetype={'workflows'}
                                work_order_workflow_id={
                                  it?.work_order_workflow_id
                                }
                              />
                            ))}
                          </View>
                          <View
                            style={{
                              justifyContent: 'center',
                              alignItems: 'center',
                              width: '100%',

                              paddingHorizontal: 5,
                            }}>
                            {it?.Workflows_steps?.sort(
                              (a, b) => a.line_number - b.line_number,
                            ).map(item => {
                              const hasChildren = item?.children?.length > 0;

                              return (
                                <View
                                  key={item?.name}
                                  style={{
                                    paddingHorizontal: 5,
                                    width: '100%',
                                    borderWidth:
                                      item.type === ContentTypes.CREATESERIES
                                        ? 3
                                        : 0,
                                    borderColor:
                                      item.type === ContentTypes.CREATESERIES
                                        ? '#d9d9d9'
                                        : '',
                                    borderRadius: 10,
                                    marginTop: 5,
                                  }}>
                                  {/* Parent Workflow Step */}
                                  <TouchableOpacity
                                    onPress={
                                      hasChildren
                                        ? () =>
                                            toggleStep(
                                              item?.workorder_step_id,
                                              hasChildren,
                                            )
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
                                        item?.notes
                                          ?.workorder_workflow_step_notes
                                      }
                                      itemEquipmets={it?.Equipments}
                                      sono={sono}
                                      jobStatus={jobStatus}
                                      it={it}
                                      replaceWorkflowStep={replaceWorkflowStep}
                                      forciblyCompletesFalse={
                                        forciblyCompletesFalse
                                      }
                                      wWfId={it?.work_order_workflow_id}
                                      areAllCompeted={areAllCompeted}
                                      equipmentUpdate={equipmentUpdate}
                                    />
                                  </TouchableOpacity>
                                  {/* Children Series Steps (Expanded/Collapsed) */}
                                  {hasChildren &&
                                    expandedSteps[item?.workorder_step_id] && (
                                      <View>
                                        {item?.children
                                          ?.sort(
                                            (a, b) =>
                                              a.line_number - b.line_number,
                                          )
                                          .map(childItem => (
                                            <View
                                              key={childItem?.name}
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
                                                        step_instructions:
                                                          undefined,
                                                      }
                                                    : childItem
                                                }
                                                route={route}
                                                forwardworkflowfun={
                                                  forwardworkflowfun
                                                }
                                                customerNum={customerNum}
                                                onChange={handleWorkflowData}
                                                handleCheckbox={handleCheckbox}
                                                navigation={navigation}
                                                workorder_workflow_step_notes={
                                                  childItem?.notes
                                                    ?.workorder_workflow_step_notes
                                                }
                                                itemEquipmets={it?.Equipments}
                                                sono={sono}
                                                jobStatus={jobStatus}
                                                it={it}
                                                replaceWorkflowStep={
                                                  replaceWorkflowStep
                                                }
                                                forciblyCompletesFalse={
                                                  forciblyCompletesFalse
                                                }
                                                wWfId={
                                                  it?.work_order_workflow_id
                                                }
                                                backwardworkflowfun={
                                                  backwardworkflowfun
                                                }
                                                equipmentUpdate={
                                                  equipmentUpdate
                                                }
                                              />
                                              <View
                                                style={WorkFlowStyles.labelGap}
                                              />
                                            </View>
                                          ))}
                                      </View>
                                    )}
                                  <View style={WorkFlowStyles.labelGap} />
                                </View>
                              );
                            })}
                          </View>
                        </View>
                      )}
                    </View>
                  ))}
                <View
                  pointerEvents={
                    jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
                  }>
                  <View style={WorkFlowStyles.cmpltBtnMainView}>
                    <View style={WorkFlowStyles.cmpltBtnSubView}>
                      <TouchableOpacity
                        onPress={() =>
                          setWorkFlowStatusModalVisible(
                            !workFlowStatusModalVisible,
                          )
                        }
                        style={{flexDirection: FlexProps.DIRECTIONROW}}>
                        <Image
                          source={require('../../assets/Images/UnFilledDoc.png')}
                          style={styles.UnFilledDoc(iconSize)}
                        />
                        <Text
                          style={WorkFlowStyles.dropdownStatusTxt(fontSize)}>
                          {'Update Work Order Status'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={WorkFlowStyles.bottomView} />
                </View>
              </View>
            ) : (
              <View style={WorkFlowStyles.noWorkFlowsView}>
                <View style={{marginTop: (WINDOWHEIGHT * 40) / 100}}>
                  <Text>{Strings.NOWORKFLOWS}</Text>
                </View>
              </View>
            )}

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
              handleAddWorkFlowModal={() =>
                setRequiredStepsVisibleVisible(false)
              }
              handleAddWorkFlowCloseModal={requiredStepsVisible}
              requiredSteps={requiredSteps}
            />
            <TagNameModal
              handleTagNameModal={() => setTagNameModalVisible(false)}
              handleTagNameCloseModal={TagNameModalVisible}
              navigation={navigation}
              tagfullname={TagFullName}
            />

            {RequiredStepExistModalVisible && (
              <RequiredStepsExistModal
                props={() => setRequiredStepExistModalVisible(false)}
                props3={RequiredStepExistModalVisible}
                viewRemaingOpenStepsFun={viewRemainingOpenSteps}
                forciblyCompletes={forciblyCompletes}
                isAllRequiredStepsAreDone={isAllRequiredStepsAreDone}
                isAllNonRequiredStepsAreDone={isAllNonRequiredStepsAreDone}
                getIsReqWWID={getIsReqWWID}
                nonRequiredCountWorkflow={nonRequiredCountWorkflow}
                requiredCountWorkflow={requiredCountWorkflow}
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
                wflows={wWflows}
                work_order_id={sono}
                status={Status.COMPLETED}
              />
            )}
          </View>
        )}
      </ScrollView>
      {isScrollable && (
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
      )}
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
});
