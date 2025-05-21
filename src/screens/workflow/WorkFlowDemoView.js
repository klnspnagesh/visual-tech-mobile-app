import React, { useState } from "react";
import { View, Text, SectionList, TouchableOpacity, StyleSheet } from "react-native";

const workflows = [
  { id: "1", title: "Workflow 1", steps: Array.from({ length: 50 }, (_, i) => `Step ${i + 1}`) },
  { id: "2", title: "Workflow 2", steps: Array.from({ length: 50 }, (_, i) => `Step ${i + 10}`) },
  { id: "3", title: "Workflow 3", steps: Array.from({ length: 50 }, (_, i) => `Step ${i + 10}`) }, // Example with 50 steps
];

const WorkFlowDemoView = ({worflowData}) => {
  const [expandedSections, setExpandedSections] = useState({});

  console.log(worflowData,"mainData9999999ttttt")

  // Toggle expand/collapse
  const toggleSection = (id) => {
    setExpandedSections((prev) => ({
      ...prev,
      [id]: !prev[id], // Toggle state
    }));
  };

  const sections =  workflows.map((workflow) => ({
    title: workflow?.workflow_name,
    data: expandedSections[workflow?.work_order_workflow_id] ? workflow?.Workflows_steps : [], // Show steps only if expanded
    id: workflow?.work_order_workflow_id,
  }));

  return (
    <View style={styles.container}>
      <SectionList
        sections={sections}
        keyExtractor={(item, index) => item + index}
        renderItem={({ item }) => (
          <View style={styles.stepItem}>
            <Text style={styles.stepText}>{item?.name}</Text>
          </View>
        )}
        renderSectionHeader={({ section }) => (
          <TouchableOpacity
            style={styles.header}
            onPress={() => toggleSection(section.id)}
          >
            <Text style={styles.headerText}>{section.title}</Text>
          </TouchableOpacity>
        )}
        stickySectionHeadersEnabled={true} // Makes headers sticky
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
    marginTop:0
  },
  header: {
    backgroundColor: "#007AFF",
    padding: 15,
  },
  headerText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "white",
  },
  stepItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
    backgroundColor: "white",
  },
  stepText: {
    fontSize: 16,
  },
});

export default WorkFlowDemoView;



// import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
// import {
//   View,
//   Text,
//   ScrollView,
//   TouchableOpacity,
//   Image,
//   Alert,
//   StyleSheet,
//   RefreshControl,
//   Animated,
//   SectionList,
// } from 'react-native';
// import Icon from 'react-native-vector-icons/Ionicons';
// import {WorkFlowStyles} from './WorkFlowStyles';
// import Colors from '../../utils/Colors';
// import {
//   FlexProps,
//   IconNames,
//   IconSizes,
//   increaseIconSize,
// } from '../../utils/Values';
// import Strings from '../../utils/Strings';
// import ColorModal from '../workorderdetails/ColorModal';
// import CompleteWoModal from '../workflow/WorkFlowModals/CompleteWoModal';
// import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
// import RequiredStepsExistModal from '../workflow/WorkFlowModals/RequiredStepsExistModal';
// import RequiredStepsExistAllModal from './WorkFlowModals/RequiredStepsExistAllModal';
// import {
//   deleteWorkFlowAsync,
//   UpdateWorkorderstep,
//   workflowUpDateStep,
// } from '../../services/WorkFlowService';
// import {
//   ADDEQUIPMENT,
//   ContentTypes,
//   CREATEEQUIPMENT,
//   EquipmentWorkFlows_Values,
//   notesTagsTypes,
//   Status,
//   WINDOWHEIGHT,
// } from '../../utils/constants';
// import WorkFlowSteps from './WorkFlowSteps';
// import Loader from '../../utils/Loader';
// import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
// import {useFocusEffect} from '@react-navigation/native';
// import ErrorMsgModal from './WorkFlowModals/ErrorMsgModal';
// import {checkStepRules} from './CheckStepRules';
// import {wostatusasync} from '../../services/WorkOrderService';
// import {deleteWorkorderWorkflows} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
// import WorkflowErrorModal from './WorkFlowModals/WorkflowErrorModal';
// import {EventRegister} from 'react-native-event-listeners';
// import {
//   getUserFromStorageAsync,
//   saveUserInLocalStorageAsync,
// } from '../../services/LocalStorage';
// import EquipmentCard from '../equipment/components/EquipmentCard';
// import woresponse, {
//   fetchWOEquipmentDetails,
//   getIncompleteStepsByWorkOrderAndWorkflow,
//   woFlowResponse,
//   woresponseNonComplited,
// } from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
// import {
//   countByServiceOrderId,
//   getRequiredCompletedWorkflowStepsCount,
//   getRequiredNonCompletedWorkflowStepsCount,
//   getWorkOrderStepsBasedOnWorkflowId,
//   updateAllStepCompleteAsOne,
//   updateStepComplete,
// } from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
// import {useFontSize} from '../../components/FontSizeContext';
// import WoStatusUpdateModal2 from './WorkFlowModals/WoStatusUpdateModal2';
// import {updateOfflineStatus} from '../../sqlDatabase/LocalDbComponents/WorkOrderRepository';
// import NetInfo from '@react-native-community/netinfo';
// import {SubNavigation} from '../../navigation/SubNavigation';
// import AddMemoryBoardNote from '../memoryBoard/AddMemoryBoardNote';
// import {WorkOrderUseContext} from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
// import {
//   fetchSingeResultSet,
//   findByRecordeRcentViewExists,
// } from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
// import MemoryBoardModalPreview from '../memoryBoard/MemoryBoardModalPreview';
// import db from '../../sqlDatabase/SqliteMainDb';
// import TagItems from '../workorder/workorder/tags/TagItems';
// import {generateUuiduuidv4, useUuid} from '../../services/Uuid';
// import ChildrenSerisSteps from './ChildrenSerisSteps';
// import OverlayLoader from '../../utils/OverlayLoader';
// import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
// import useIsConnected from '../../components/atoms/useIsConnected';
// import {getModifiedWoByDate} from '../../services/AuthService';
// import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
// import {getAttachmentDetailsByFilename} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
// import { GestureHandlerRootView } from 'react-native-gesture-handler';
// import { useWorkflowContext, WorkflowProvider } from './WorkflowContext';
// import {useWebSocket} from '../WebSocket/WebSocketContext';
// import WorkFlowDemoView from './WorkFlowDemoView';
// const MBOARD_ICON = require('../../assets/Images/MBoardimg.png');
// const FADE_DURATION = 100; // in ms
// const FADE_OUT_DELAY = 1000; // in ms
// const WorkFlow = ({
//   route,
//   navigation,
//   handleWoStatusFun,
//   jobStatus,
//   handleNewStatusPush,
//   EsLintIssues,
// }) => {
//   const [softRefersh, setSoftRefersh] = React.useState(true);
//   const sono = route?.params?.sono;
//   const {fontSize, iconSize} = useFontSize();
//   EsLintIssues && iconSize && handleNewStatusPush;
//   const customerNum = route?.params?.custNo;
//   const [ColorModalVisible, setColorModalVisible] = React.useState(false);
//   const [tagViewExpanded, setTagViewExpanded] = React.useState({});
//   const [CompleteWoModalVisible, setCompleteWoModalVisible] =
//     React.useState(false);
//   const {
//     setExpandedLabel,
//     expandedLabel,
//     workflows,
//     setworkflows,
//     getFlagForTabRender,
//     resetFlagForTabRender,
//   } = useTabData();
//   console.log(route,"nane999t")

//   const {
//     getFlagForSocketRender,
//     saveFlagForSocketRender,
//     resetFlagForSocketRender,
//   } = useWebSocket();

//   const [wWflows, setWWflowsMain] = React.useState([]);
//   const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
//   const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
//   const [loading, setLoading] = React.useState(false);
//   const [initialLoading, setInitialLoading] = useState(workflows?.length === 0);
//   const [equipmentId, setEquipmentId] = React.useState('');
//   const [serviceId, setServiceId] = React.useState('');
//   const [workflowId, setWorkflowId] = React.useState('');
//   const [delworkflowId, setdelWorkflowId] = React.useState('');
//   const [delworkordWrkflowId, setworkordWrkflowId] = React.useState('');
//   const [deleteobj, setdeleteobj] = React.useState('');
//   const [DeleteWorkFlowModalVisible, SetDeleteWorkFlowModalVisible] =
//     React.useState(false);
//   const [workorderworkflowId, setWorkorderworkflowId] = React.useState('');
//   const [DeleteTagModalVisible, setDeleteTagModalVisible] =
//     React.useState(false);
//   const [selectedItem, setSelectedItem] = React.useState(null);
//   const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
//   const [RequiredStepExistModalVisible, setRequiredStepExistModalVisible] =
//     React.useState(false);
//   const [DeleteTag, SetDeleteTag] = React.useState({});
//   const [TagFullName, SetTagFullName] = React.useState({});
//   const [workflowData, setWorkflowData] = React.useState({steps: []});
//   const [ErrorMsgVisible, setErrorMsgVisible] = React.useState(false);
//   const [ErrorMsg, setErrorMsg] = React.useState(null);
//   const [requiredSteps, setRequiredSteps] = React.useState([]);
//   const [requiredStepsVisible, setRequiredStepsVisibleVisible] =
//     React.useState(false);
//   const [expandAllWorkflows, setExpandAllWorkflows] = React.useState(false);
//   const [showInstructions, setShowInstructions] = React.useState(false);

//   const [getWorkflowIds, setWorkflowIds] = React.useState([]);
//   const [rerender, setRerender] = React.useState(false);
//   const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] =
//     React.useState(false);
//   const [isAllRequiredStepsAreDone, setIsAllRequiredStepsAreDone] =
//     React.useState(false);
//   const [isAllNonRequiredStepsAreDone, setIsAllNonRequiredStepsAreDone] =
//     React.useState(false);

//   const [getIsReqWWID, setIsReqWWID] = React.useState(null);
//   const [isforciblyCompletesPrevious, setIsforciblyCompletesPrevious] =
//     React.useState([]);
//   const [
//     RequiredStepExistAllModalVisible,
//     setRequiredStepExistAllModalVisible,
//   ] = React.useState(false);
//   const [isAllStepsChecked, setIsAllStepsChecked] = React.useState(false);
//   const [nonRequiredCount, setNonRequiredCount] = React.useState(null);
//   const [requiredCount, setRequiredCount] = React.useState(null);
//   const [nonRequiredCountWorkflow, setNonRequiredCountWorkflow] =
//     React.useState(null);
//   const [requiredCountWorkflow, setRequiredCountWorkflow] =
//     React.useState(null);
//   const [softCheckMap, setSoftCheckMap] = useState({});
//   const [internetConnection, setinternetConnection] = React.useState(true);
//   const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
//     useState(false);
//   const [wfId, setWfId] = useState(null);

//   const {
//     workFlowModal,
//     handleWorkFlowModalClose,
//     workflowStepNoteDeleteUpdate,
//     handleworkflowStepNoteDeleteUpdate,
//   } = WorkOrderUseContext();
//   const [memoryBoardObject, SetmemoryBoardObject] = React.useState({});
//   const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
//   const [refreshing, setRefreshing] = useState(false);
//   const [createEqpenable, setCreateEqpenable] = useState(false);
//   const isConnected = useIsConnected();
//   const scrollRef = useRef(null);
//   const { lastItemId, setLastItemId ,selectedList, setSelectedList} = useWorkflowContext();





//   const scrollY = useRef(new Animated.Value(0)).current;
//   const fadeAnim = useRef(new Animated.Value(0)).current;
//   const scrollViewRef = useRef(null);
//   const timeoutRef = useRef(null);

//   const [contentHeight, setContentHeight] = useState(0);
//   const [containerHeight, setContainerHeight] = useState(0);

//   const isScrollable = contentHeight > containerHeight;

//   const indicatorHeight = isScrollable
//     ? (containerHeight * containerHeight) / contentHeight
//     : 0;

//   const scrollableHeight = contentHeight - containerHeight;

//   const translateY = scrollY.interpolate({
//     inputRange: [0, scrollableHeight > 0 ? scrollableHeight : 1],
//     outputRange: [0, containerHeight - indicatorHeight],
//     extrapolate: 'clamp',
//   });

//   const handleLayout = e => {
//     const {height} = e.nativeEvent.layout;
//     if (height !== containerHeight) {
//       setContainerHeight(height);
//     }
//   };

//   const handleContentSizeChange = (_width, height) => {
//     if (height !== contentHeight) {
//       setContentHeight(height);
//     }
//   };

//   const fadeIn = () => {
//     Animated.timing(fadeAnim, {
//       toValue: 1,
//       duration: 0,
//       useNativeDriver: true,
//     }).start();
//   };

//   const fadeOut = () => {
//     Animated.timing(fadeAnim, {
//       toValue: 0,
//       duration: FADE_DURATION,
//       useNativeDriver: true,
//     }).start();
//   };

//   const handleScroll = e => {
//     const y = e.nativeEvent.contentOffset.y;

//     if (isScrollable) {
//       // Immediately set scroll position
//       scrollY.setValue(y);

//       // Instantly trigger fade in
//       fadeIn();

//       // Reset fade-out timer
//       if (timeoutRef.current) {
//         clearTimeout(timeoutRef.current);
//       }

//       timeoutRef.current = setTimeout(() => {
//         fadeOut();
//       }, FADE_OUT_DELAY);
//     }
//   };

//   NetInfo.fetch().then(state => {
//     if (state.isConnected === false) {
//       setinternetConnection(state.isConnected);
//     }
//   });

//   const uuid = useUuid();

//   const [expandedSteps, setExpandedSteps] = React.useState({});


//   const toggleStep = (work_order_workflow_id, hasChildren) => {
//     if (hasChildren) {
//       setExpandedSteps(prevState => ({
//         ...prevState,
//         [work_order_workflow_id]: !prevState[work_order_workflow_id],
//       }));
//     }
//   };

//   useEffect(() => {
//     if (workFlowModal === true) {
//       setCompleteWoFun();
//       handleWorkFlowModalClose();
//     }
//   }, [workFlowModal, handleWorkFlowModalClose, setCompleteWoFun]);

//   const tagUpdated = value => {
//     const tagId = value?.id ? value?.id : value?.tag_id;
//     const updatedWorkflows = workflows.map(workflow => {
//       const updatedTags = workflow.tags.filter(tag => tag.id !== tagId);
//       return {...workflow, tags: updatedTags};
//     });
//     setworkflows(updatedWorkflows);
//     setWorkorderworkflowId('');
//   };
//   const completeNonRequiredwoStep = async item => {
//     try {
//       await new Promise(async (resolve, reject) => {
//         if (internetConnection) {
//           await UpdateWorkorderstep({
//             workorder_step_id: item?.workorder_step_id,
//             workorder_id: sono,
//             workorder_workflow_id: item?.work_order_workflow_id,
//           });
//         }
//         db.transaction(tx => {
//           tx.executeSql(
//             'UPDATE work_order_workflow_step  WHERE work_order_workflow_step_id = ?',
//             [item?.workorder_step_id],
//             (_tx, _res2) => {
//               tx.executeSql(
//                 'SELECT * from work_order_workflow_step',
//                 [],
//                 (_tx2, res) => {
//                   for (let i = 0; i < res.rows.length; i++) {}
//                   resolve();
//                 },
//                 error => {
//                   reject(error);
//                 },
//               );
//             },
//             error => {
//               reject(error);
//             },
//           );
//         });

//         try {
//           const uuidNo = await generateUuiduuidv4();
//           await updateStepComplete(item?.workorder_step_id, false, uuidNo);
//         } catch (error) {}
//         item.step_complete = 1;
//       });
//     } catch (error) {}
//   };

//   EsLintIssues && rerender;

//   const handleCheckbox = async item => {
//     const AttachContentRules = [];

//     if (item.type === ContentTypes.CREATESERIES && item?.children.length > 0) {
//       const incompleteChildren = item?.children?.filter(
//         child => child.step_complete !== 1,
//       );
//       if (incompleteChildren.length > 0) {
//         setErrorMsgVisible(!ErrorMsgVisible);

//         // Generate a bullet list of incomplete steps
//         const incompleteSteps = incompleteChildren
//           .map(child => `* ${child.name}.`)
//           .join('\n');
//         AttachContentRules.push(
//           `Series Steps are incomplete:\n${incompleteSteps}`,
//         );
//       }
//       await itemValidation(item, AttachContentRules);
//     } else {
//       await itemValidation(item, AttachContentRules);
//     }

//     setErrorMsg(AttachContentRules);
//   };

//   const itemValidation = async (item, AttachContentRules) => {
//     if (item?.step_required === true) {
//       if (
//         item.note_required === 1 &&
//         item.notes.workorder_workflow_step_notes.length === 0
//       ) {
//         setErrorMsgVisible(!ErrorMsgVisible);
//         AttachContentRules.push(EquipmentWorkFlows_Values.Note_Required);
//       }

//       if (item.image_required === 1 && item.attachment_list.length === 0) {
//         setErrorMsgVisible(!ErrorMsgVisible);
//         AttachContentRules.push(EquipmentWorkFlows_Values.Attachment_Required);
//       }

//       if (
//         (item.type === EquipmentWorkFlows_Values.Add_Input_Field &&
//           item.content_note === '') ||
//         (item.type === EquipmentWorkFlows_Values.Add_Input_Field &&
//           item.content_note === null)
//       ) {
//         setErrorMsgVisible(!ErrorMsgVisible);
//         AttachContentRules.push(EquipmentWorkFlows_Values.Value_Required);
//       }

//       if (
//         item.type === EquipmentWorkFlows_Values.Attach_Content &&
//         item?.attachment_list?.length === 0 &&
//         !AttachContentRules.includes(
//           EquipmentWorkFlows_Values.Attachment_Required,
//         )
//       ) {
//         setErrorMsgVisible(!ErrorMsgVisible);
//         AttachContentRules.push(EquipmentWorkFlows_Values.Attachment_Required);
//       } else if (
//         item.type === EquipmentWorkFlows_Values.Create_Equipment &&
//         item.content_note === ''
//       ) {
//         setErrorMsgVisible(!ErrorMsgVisible);
//         AttachContentRules.push(EquipmentWorkFlows_Values.Value_Required);
//       } else if (
//         item.type === EquipmentWorkFlows_Values.Create_Drop_Down &&
//         (item.choice_result === '' || item.choice_result === null)
//       ) {
//         setErrorMsgVisible(!ErrorMsgVisible);
//         AttachContentRules.push(EquipmentWorkFlows_Values.Choice_Required);
//       } else if (
//         item.type === EquipmentWorkFlows_Values.YesNo_Selection &&
//         !item.choice_result
//       ) {
//         setErrorMsgVisible(!ErrorMsgVisible);
//         AttachContentRules.push(EquipmentWorkFlows_Values.Choice_Required);
//       } else if (
//         item.type === ContentTypes.CREATESERIES &&
//         item?.children.length > 0
//       ) {
//         const incompleteChildren = item?.children?.filter(
//           child => child.step_complete !== 1,
//         );

//         if (incompleteChildren.length > 0) {
//           setErrorMsgVisible(!ErrorMsgVisible);

//           // Generate a bullet list of incomplete steps
//           const incompleteSteps = incompleteChildren
//             .map(child => `* ${child.name}.`)
//             .join('\n');

//           AttachContentRules.push(
//             `Series Steps are incomplete:\n${incompleteSteps}`,
//           );
//         }
//       }
//     } else {
//       if (
//         item.note_required === 1 &&
//         item.notes.workorder_workflow_step_notes.length === 0
//       ) {
//         setErrorMsgVisible(!ErrorMsgVisible);
//         AttachContentRules.push(EquipmentWorkFlows_Values.Note_Required);
//       }

//       if (item.image_required === 1 && item.attachment_list.length === 0) {
//         setErrorMsgVisible(!ErrorMsgVisible);
//         AttachContentRules.push(EquipmentWorkFlows_Values.Attachment_Required);
//       }
//       if (AttachContentRules?.length === 0) {
//         completeNonRequiredwoStep(item);
//       }
//     }
//   };
//   const handleClearAction = () => {
//     setServiceId('');
//     setEquipmentId('');
//     setWorkflowId('');
//     setWorkorderworkflowId('');
//   };

//   //code is required
//   const handleNewTagPush = tag => {
//     const updatedWorkflows = workflows?.map(workflow => {
//       if (workflow.work_order_workflow_id === workorderworkflowId) {
//         const updatedTags = [...workflow.tags, tag];
//         return {...workflow, tags: updatedTags};
//       }
//       return workflow;
//     });
//     setworkflows(updatedWorkflows);
//     setWorkorderworkflowId('');
//   };

//   const handleWorkflowData = (stepName, data, workorderstepId) => {
//     setWorkflowData(prevData => ({
//       ...prevData,

//       [stepName]: {
//         content_note: data,
//         work_order_step_id: workorderstepId,
//       },
//     }));
//   };

//   React.useEffect(() => {
//     async function fetchData() {
//       try {
//         const LocalExpandedLabel = await getUserFromStorageAsync(
//           EquipmentWorkFlows_Values.ExpandedLabel,
//         );
//         setExpandedLabel(LocalExpandedLabel || []);
//       } catch (error) {}
//     }
//     if (workflows?.length === 0) {
//       fetchData();
//     }
//   }, []);

//   // eslint-disable-next-line react-hooks/exhaustive-deps
//   const toggleIconExpand = async item => {
//     let data = [...expandedLabel];

//     if (data.includes(item.work_order_workflow_id)) {
//       data = data.filter(it => it !== item.work_order_workflow_id);
//     } else {
//       data.push(item.work_order_workflow_id);
//     }

//     await saveUserInLocalStorageAsync(
//       data,
//       EquipmentWorkFlows_Values.ExpandedLabel,
//     );

//     const LocalExpandedLabel = await getUserFromStorageAsync(
//       EquipmentWorkFlows_Values.ExpandedLabel,
//     );
//     setExpandedLabel(LocalExpandedLabel || data);
//   };

//   const handleDeleteWorkflow = async it => {
//     setdeleteobj(it);
//     setdelWorkflowId(it.workflow_id);
//     setworkordWrkflowId(it.work_order_workflow_id);
//     SetDeleteWorkFlowModalVisible(true, deleteobj);
//   };
//   EsLintIssues && handleDeleteWorkflow;

//   const toggleExpands = item => {
//     setTagViewExpanded(prevState => ({
//       ...prevState,
//       [item.workflow_id]: !prevState[item.workflow_id],
//     }));
//   };

//   const DeleteWorkFlows = React.useCallback(async () => {
//     const response = await deleteWorkFlowAsync(
//       delworkflowId,
//       delworkordWrkflowId,
//       sono,
//     );

//     if (response.success) {
//       const res = await deleteWorkorderWorkflows(delworkordWrkflowId);
//       if (res) {
//         Alert.alert(Strings.DELETESUCCESS);
//         const deletedWFArr = workflows.filter(
//           item => item.work_order_workflow_id !== delworkordWrkflowId,
//         );
//         setworkflows(deletedWFArr);
//         SetDeleteWorkFlowModalVisible(false);
//       }
//     }
//   }, [delworkflowId, delworkordWrkflowId, sono, workflows]);

//   const getWoResponse = React.useCallback(async () => {
//     try {
//       const ifExist = await countByServiceOrderId(sono);

//       const response = await woresponse(sono);

//       if (ifExist > 0) {
//         setworkflows(response[0]);
//         setWWflowsMain(response[0]);
//       } else {
//         setworkflows([]);
//         setWWflowsMain([]);
//       }

//       const initialExpandedSteps = {};
//       response[0]?.forEach(workflow => {
//         workflow?.Workflows_steps?.forEach(step => {
//           if (step?.children?.length > 0) {
//             initialExpandedSteps[step.work_order_workflow_id] = true;
//           }
//         });
//       });
//       setExpandedSteps(initialExpandedSteps);

//       setLoading(false);
//       setInitialLoading(false);

//       if (response?.length > 0) {
//         response[0].forEach((workflow, index) => {
//           const result = areAllCompeted(workflow, index);
//           updateSoftCheck(index, result);
//         });
//       }
//     } catch (error) {
//       setLoading(false);
//       setInitialLoading(false);
//     }
//   }, [sono]);

//   useEffect(() => {
//     if (workflowStepNoteDeleteUpdate) {
//       getWoResponse();
//       handleworkflowStepNoteDeleteUpdate();
//     }
//   }, [workflowStepNoteDeleteUpdate]);

//   const triggerApiIfNeeded = useCallback(() => {
//     checkMemoryBoard();
//     setServiceId('');
//     setEquipmentId('');
//     setWorkflowId('');

//     if (softRefersh) {
//       getWoResponse();
//     }
//   }, [softRefersh, getWoResponse]);

//   const checkAndUpdateData = useCallback(async () => {
//     if (loading) return;
//     const parsedTabFlag = await getFlagForTabRender();
//     const {fetchFlag, workOrderData} = getFlagForSocketRender();
//     if (fetchFlag && Array.isArray(workOrderData)) {
//       if (workOrderData.length > 0) {
//         // New condition to handle the case where workOrderData contains nested arrays
//         if (
//           Array.isArray(workOrderData[0]) && // Check if the first element is an array
//           workOrderData[0].length > 0 && // Ensure the nested array has data
//           workOrderData[0][0]?.tableName === 'work_order_workflow' // Check if it's a work_order_workflow
//         ) {
//           // Call handleWorkflowSocket for the nested array
//           await handleWorkflowSocket(workOrderData);
//         }
//         // Original conditions preserved
//         else if (workOrderData[0]?.work_order_id !== '') {
//           if (
//             (workOrderData[0]?.operation === 'INSERT' ||
//               workOrderData[0]?.operation === 'UPDATE') &&
//             workOrderData[0]?.tableName === 'note' &&
//             workOrderData[0]?.objects[0]?.reference_type ===
//               notesTagsTypes.work_order_workflow_step
//           ) {
//             const workOrderWorkflowId =
//               workOrderData[0]?.objects[0]?.reference_id;
//             const newNotes = workOrderData[0]?.objects[0];

//             setworkflows(prevWorkflows => {
//               return prevWorkflows.map(workflow => {
//                 // Helper function to update notes based on operation
//                 const updateNotes = currentNotes => {
//                   return workOrderData[0]?.operation === 'INSERT'
//                     ? {
//                         ...currentNotes,
//                         workorder_workflow_step_notes: [
//                           ...(currentNotes?.workorder_workflow_step_notes ||
//                             []),
//                           newNotes,
//                         ],
//                       }
//                     : {
//                         ...currentNotes,
//                         workorder_workflow_step_notes: [newNotes], // Replace notes for UPDATE
//                       };
//                 };

//                 // Function to update a single step or its children recursively
//                 const updateStep = step => {
//                   if (
//                     String(step.workorder_step_id) ===
//                     String(workOrderWorkflowId)
//                   ) {
//                     return {
//                       ...step,
//                       notes: updateNotes(step.notes),
//                     };
//                   }
//                   return step;
//                 };
//                 // Update the Workflows_steps array
//                 const updatedSteps = workflow.Workflows_steps.map(step => {
//                   // Update the step itself
//                   const updatedStep = updateStep(step);
//                   // Update the children (if present)
//                   const updatedChildren =
//                     step.children && step.children.length > 0
//                       ? step.children.map(child => updateStep(child))
//                       : step.children; // Keep children unchanged if empty or not present
//                   return {
//                     ...updatedStep,
//                     children: updatedChildren, // Replace with updated children
//                   };
//                 });
//                 // Return the updated workflow with modified Workflows_steps
//                 return {
//                   ...workflow,
//                   Workflows_steps: updatedSteps,
//                 };
//               });
//             });
//           } else if (
//             workOrderData[0]?.operation === 'UPDATE' &&
//             workOrderData[0]?.tableName === 'work_order_workflow_step'
//           ) {
//             const workOrderWorkflowId =
//               workOrderData[0]?.objects[0]?.work_order_workflow_step_id;
//             const newNotes = workOrderData[0]?.objects[0];
//             setworkflows(prevWorkflows => {
//               return prevWorkflows.map(workflow => {
//                 const updatedSteps = workflow.Workflows_steps.map(step => {
//                   // Helper function to update a step or its children
//                   const updateStep = currentStep => {
//                     if (
//                       String(currentStep.workorder_step_id) ===
//                       String(workOrderWorkflowId)
//                     ) {
//                       // Update content_note and choice_result with values from newNotes
//                       return {
//                         ...currentStep,
//                         content_note:
//                           newNotes.content_note || currentStep.content_note,
//                         choice_result:
//                           newNotes.choice_result || currentStep.choice_result,
//                       };
//                     }
//                     return currentStep;
//                   };

//                   // Update the current step
//                   const updatedStep = updateStep(step);

//                   // Update the children array (if it exists and has elements)
//                   const updatedChildren =
//                     step.children && step.children.length > 0
//                       ? step.children.map(child => updateStep(child))
//                       : step.children; // Keep it unchanged if no children
//                   return {
//                     ...updatedStep,
//                     children: updatedChildren, // Replace with updated children
//                   };
//                 });

//                 // Return the updated workflow with the modified steps
//                 return {...workflow, Workflows_steps: updatedSteps};
//               });
//             });
//           } else if (
//             workOrderData[0]?.operation === 'UPDATE' &&
//             workOrderData[0]?.tableName === 'work_order_workflow'
//           ) {
//             const woequip = [
//               {
//                 ...workOrderData[1]?.objects[0], // Object from second array (work_order_equipment)
//                 ...workOrderData[2]?.objects[0], // Object from third array (equipment)
//               },
//             ];

//             const workOrderWorkflowId =
//               workOrderData[0]?.objects[0]?.work_order_workflow_id;

//             setworkflows(prevWorkflows => {
//               return prevWorkflows.map(workflow => {
//                 // Check if the workflow's Workflows_steps contains a step with the matching work_order_workflow_id
//                 if (
//                   String(workflow.work_order_workflow_id) ===
//                   String(workOrderWorkflowId)
//                 ) {
//                   // If found, push woequip into Equipments
//                   return {
//                     ...workflow,
//                     Equipments: [...workflow.Equipments, ...woequip], // Add the woequip to Equipments
//                   };
//                 }

//                 // If no match is found, return the workflow unchanged
//                 return workflow;
//               });
//             });

//             //await fetchWOEquipmentDetails(workOrderData[0]?.objects[0]?.work_order_workflow_id)
//           } else if (
//             workOrderData[0]?.operation === 'INSERT' &&
//             workOrderData[0]?.tableName === 'attachment'
//           ) {
//             const workOrderWorkflowId =
//               workOrderData[0]?.objects[0]?.reference_id;
//             const newNotes = workOrderData[0]?.objects[0];

//             // Fetch the attachment details
//             const attachSocket = await getAttachmentDetailsByFilename(
//               sono,
//               '',
//               newNotes.reference_id,
//               newNotes.filename,
//             );
//             setworkflows(prevWorkflows => {
//               return prevWorkflows.map(workflow => {
//                 // Helper function to update attachment_list
//                 const updateAttachmentList = step => {
//                   if (
//                     String(step.workorder_step_id) ===
//                     String(workOrderWorkflowId)
//                   ) {
//                     return {
//                       ...step,
//                       attachment_list: [
//                         ...step.attachment_list,
//                         ...attachSocket,
//                       ],
//                     };
//                   }
//                   return step;
//                 };
//                 // Update the Workflows_steps array
//                 const updatedSteps = workflow.Workflows_steps.map(step => {
//                   // Update the step itself
//                   const updatedStep = updateAttachmentList(step);
//                   // Update the children array (if present)
//                   const updatedChildren =
//                     step.children && step.children.length > 0
//                       ? step.children.map(child => updateAttachmentList(child))
//                       : step.children; // Keep children unchanged if empty or not present
//                   return {
//                     ...updatedStep,
//                     children: updatedChildren, // Replace with updated children
//                   };
//                 });
//                 // Return the updated workflow with modified Workflows_steps
//                 return {
//                   ...workflow,
//                   Workflows_steps: updatedSteps,
//                 };
//               });
//             });
//           }
//         }
//         resetFlagForSocketRender();
//       }
//     } else if (typeof workOrderData === 'object' && workOrderData !== null) {
//       // Handle when workOrderData is a single object
//       if (workOrderData.objects?.length > 0) {
//         // const workOrderId = Number(workOrderData?.work_order_id);
//         // socketFlag = fetchFlag && workOrderId === Number(sono);
//         const tableName = workOrderData?.tableName; // "work_order_workflow"
//         const operation = workOrderData?.operation;
//         const firstObject = workOrderData?.objects[0];

//         if (operation === 'DELETE' && tableName === 'work_order_workflow') {
//           const workflowIdToDelete = firstObject?.work_order_workflow_id;

//           setworkflows(prevState =>
//             prevState.filter(
//               workflow =>
//                 String(workflow.work_order_workflow_id) !==
//                 String(workflowIdToDelete),
//             ),
//           );
//         } else if (operation === 'DELETE' && tableName === 'note') {
//           const workOrderWorkflowId = firstObject.reference_id;
//           const noteToDelete = firstObject; // Note to remove from the array

//           setworkflows(prevWorkflows => {
//             return prevWorkflows.map(workflow => {
//               // Update only the relevant workflow steps with matching ID
//               const updatedSteps = workflow.Workflows_steps.map(step => {
//                 // Remove the specific note from the step's notes array
//                 const updatedNotes = {
//                   ...step.notes,
//                   workorder_workflow_step_notes:
//                     step.notes?.workorder_workflow_step_notes?.filter(
//                       note => note.note_id !== noteToDelete.note_id, // Match by `note_id`
//                     ) || [],
//                 };

//                 // Remove the specific note from the children array
//                 const updatedChildren =
//                   step.children && step.children.length > 0
//                     ? step?.children.map(child => {
//                         const updatedChildNotes = {
//                           ...child.notes,
//                           workorder_workflow_step_notes:
//                             child.notes?.workorder_workflow_step_notes?.filter(
//                               note => note.note_id !== noteToDelete.note_id, // Match by `note_id`
//                             ) || [],
//                         };
//                         return {
//                           ...child,
//                           notes: updatedChildNotes,
//                         };
//                       })
//                     : step.children; // Keep children unchanged if empty or not present

//                 return {
//                   ...step,
//                   notes: updatedNotes, // Replace with updated notes
//                   children: updatedChildren, // Replace with updated children
//                 };
//               });

//               // Return the updated workflow with the modified steps
//               return {
//                 ...workflow,
//                 Workflows_steps: updatedSteps,
//               };
//             });
//           });
//         }
//       }
//       resetFlagForSocketRender();
//     }

//     if (workflows?.length === 0 || parsedTabFlag) {
//       if (workflows?.length === 0) {
//         setInitialLoading(true);
//       } else {
//         setInitialLoading(false);
//       }
//       triggerApiIfNeeded();
//     } else {
//       workflows.forEach((workflow, index) => {
//         const result = areAllCompeted(workflow, index);
//         updateSoftCheck(index, result);
//       });
//     }

//     if (parsedTabFlag) {
//       setLoading(true);
//       resetFlagForTabRender();
//     }
//   }, [loading, triggerApiIfNeeded, getFlagForSocketRender]);

//   const handleWorkflowSocket = async workflowData => {
//     try {
//       let updatedWorkflows = [...workflows];

//       for (const workflowBatch of workflowData) {
//         const workflowRecords = workflowBatch.filter(
//           record => record.tableName === 'work_order_workflow',
//         );

//         for (const record of workflowRecords) {
//           const workflowId = record?.objects[0]?.work_order_workflow_id;

//           const isWorkflowAlreadyExists = workflows.some(
//             workflow => workflow.work_order_workflow_id === workflowId,
//           );

//           if (isWorkflowAlreadyExists) {
//             continue;
//           }

//           const addedWorkflow = await woFlowResponse(sono, workflowId);
//           if (addedWorkflow?.length > 0) {
//             updatedWorkflows.push(addedWorkflow[0]);
//           }
//         }
//       }

//       updatedWorkflows = await sortWorkflowsAsync(updatedWorkflows);

//       setworkflows(updatedWorkflows);
//     } catch (error) {
//       console.error('Error processing workflow data:', error);
//     }
//   };

//   const sortWorkflowsAsync = async workflows => {
//     return workflows.sort((a, b) => a.line_number - b.line_number);
//   };

//   const getEnabledvalues = async () => {
//     const create_equipment = await getUserFromStorageAsync('create_equipment');
//     setCreateEqpenable(create_equipment);
//   };
//   useFocusEffect(
//     useCallback(() => {
//       getEnabledvalues();
//       checkAndUpdateData();
//     }, [loading, checkAndUpdateData]),
//   );

//   const checkMemoryBoard = async () => {
//     workflows.map(async (it, _index) => {
//       const flag = await findByRecordeRcentViewExists(
//         10,
//         it.work_order_workflow_id,
//         notesTagsTypes.work_order_work_flow,
//         sono,
//       );

//       setIsInMemoryBoard(flag);
//     });
//   };

//   React.useEffect(() => {
//     const getMemoryBoardworkflowInfo = async () => {
//       workflows.map(async (it, index) => {
//         db.transaction(tx => {
//           tx.executeSql(
//             'SELECT * FROM recent_view where reference_id=?',
//             [it.work_order_workflow_id],
//             async (_, results) => {
//               if (results.rows.length > 0) {
//                 const memoryNoteData = [];
//                 for (let i = 0; i < results.rows.length; i++) {
//                   memoryNoteData.push(results.rows.item(i));
//                 }
//                 const filteredData = memoryNoteData;
//                 const res = await fetchSingeResultSet(filteredData);
//                 setmemoryBoardNote(res);
//               } else {
//                 // Handle case when there are no results
//               }
//             },
//             (_, _error) => {
//               // Handle SQL error
//             },
//           );
//         });
//       });
//     };
//     getMemoryBoardworkflowInfo();
//   }, [workflows]);

//   const handlerLongClick = tag => {
//     setDeleteTagModalVisible(true);
//     SetDeleteTag(tag);
//   };

//   const handlerClick = tag => {
//     setTagNameModalVisible(true);
//     SetTagFullName(tag);
//   };

//   const handleTagDeletePush = tagId => {
//     const updatedWorkflows = workflows.map(workflow => {
//       const updatedTags = workflow.tags.filter(tag => tag.id !== tagId);
//       return {...workflow, tags: updatedTags};
//     });
//     setworkflows(updatedWorkflows);
//     setWorkorderworkflowId('');
//   };

//   const setCompleteWoFun = React.useCallback(async () => {
//     const getRequiredCount = await getRequiredCompletedWorkflowStepsCount(
//       sono,
//       false,
//       true,
//     );
//     setRequiredCount(getRequiredCount);
//     if (getRequiredCount === 0) {
//       const getNonRequiredCount = await getRequiredCompletedWorkflowStepsCount(
//         sono,
//         false,
//         false,
//       );

//       setNonRequiredCount(getNonRequiredCount);
//     }
//     setIsAllStepsChecked(getRequiredCount === 0);
//     setRequiredStepExistAllModalVisible(true);
//   }, [sono]);

//   const setWorkflowsCounts = React.useCallback(
//     async wwfid => {
//       const getRequiredCount = await getRequiredNonCompletedWorkflowStepsCount(
//         sono,
//         wwfid,
//         false,
//         true,
//       );
//       setRequiredCountWorkflow(getRequiredCount);
//       if (getRequiredCount === 0) {
//         const getNonRequiredCount =
//           await getRequiredNonCompletedWorkflowStepsCount(
//             sono,
//             wwfid,
//             false,
//             false,
//           );
//         setNonRequiredCountWorkflow(getNonRequiredCount);
//       }
//     },
//     [sono],
//   );
//   React.useEffect(() => {
//     const zoneWoStatusListener = EventRegister.addEventListener(
//       EquipmentWorkFlows_Values.eventListener,
//       _newStatus => {
//         setCompleteWoFun();
//       },
//     );
//     return () => {
//       EventRegister.removeEventListener(zoneWoStatusListener);
//     };
//   }, [setCompleteWoFun]);

//   React.useEffect(() => {
//     const showInst = EventRegister.addEventListener(
//       'SHOW_INSTUCTIONS',
//       async () => {
//         setInitialLoading(false);
//         setShowInstructions(!showInstructions);
//       },
//     );
//     return () => {
//       EventRegister.removeEventListener(showInst);
//     };
//   }, [showInstructions]);

//   React.useEffect(() => {
//     const showInst = EventRegister.addEventListener(
//       'SHOW_OPEN_STEPS',
//       newStatus => {
//         viewRemainingOpenSteps(newStatus, 0, 'header');
//       },
//     );
//     return () => {
//       EventRegister.removeEventListener(showInst);
//     };
//   }, [viewRemainingOpenSteps]);

//   const viewRemainingOpenSteps = React.useCallback(
//     async (val, id, type) => {
//       setInitialLoading(true);
//       try {
//         if (type === 'single') {
//           const workflowRes = await getIncompleteStepsByWorkOrderAndWorkflow(
//             sono,
//             id,
//             false,
//             val,
//           );

//           setWorkflowIds(extractIds(workflowRes));

//           setworkflows(workflowRes[0]);
//           setSoftRefersh(false);
//         } else if (type === 'all') {
//           const WwflowsRes = [];
//           const woresult = await woresponse(sono);

//           for (const workflow of woresult[0]) {
//             const workflowRes = await getIncompleteStepsByWorkOrderAndWorkflow(
//               sono,
//               workflow.work_order_workflow_id,
//               false,
//               val,
//             );

//             WwflowsRes.push(workflowRes[0]);
//           }

//           const updateWorkflows = WwflowsRes.flat();
//           setworkflows(updateWorkflows);
//           setSoftRefersh(false);
//         } else if (type === 'header' && val === true) {
//           await getWoResponse();
//         } else if (type === 'header' && val === false) {
//           await woresponseNonComplited(sono, false)
//             .then(woresult => {
//               setworkflows(woresult[0]);
//             })
//             .catch(_error => {});
//           setSoftRefersh(false);
//         } else {
//           /* empty */
//         }
//       } catch (error) {}
//       setInitialLoading(false);
//     },
//     [sono, setworkflows, setSoftRefersh],
//   );

//   const titleWorkflowTuch = React.useCallback(
//     async Ids => {
//       setExpandedLabel(expandAllWorkflows ? Ids : []);
//     },
//     [expandAllWorkflows],
//   );

//   React.useEffect(() => {
//     const expanded = EventRegister.addEventListener(
//       'EXPANDED_ALL_WORKFLOWS',
//       async () => {
//         titleWorkflowTuch(getWorkflowIds);
//         setExpandAllWorkflows(!expandAllWorkflows);
//       },
//     );
//     return () => {
//       EventRegister.removeEventListener(expanded);
//     };
//   }, [expandAllWorkflows, getWorkflowIds, titleWorkflowTuch]);

//   function extractIds(list) {
//     const ids = [];
//     list.forEach(item => {
//       if (item.hasOwnProperty('work_order_workflow_id')) {
//         ids.push(item.work_order_workflow_id);
//       }
//     });
//     return ids;
//   }

//   function areAllRequiredStepsCompleted(workflow) {
//     return workflow.Workflows_steps.every(
//       step =>
//         !step.step_required ||
//         checkStepRules({item: step, isConnected: isConnected}),
//     );
//   }

//   const forwardworkflowfun = workflow => {
//     setworkflows(prevWorkflows => {
//       const updatedWorkflows = prevWorkflows.map(item => {
//         if (item.workflow_id === workflow.workflow_id) {
//           return workflow;
//         }
//         return item;
//       });
//       return updatedWorkflows;
//     });
//   };

//   const updateSoftCheck = (index, value) => {
//     setSoftCheckMap(prevState => ({...prevState, [index]: value}));
//   };

//   const areAllCompeted = (workflow, index) => {
//     if (softRefersh) {
//       const softCheckValue = workflow.Workflows_steps.every(step => {
//         // Check if step is completed
//         const isStepCompleted = step?.step_complete === 1;

//         // Check if all children of this step are completed
//         const areChildrenCompleted =
//           step?.children?.every(child => child?.step_complete === 1) ?? true;

//         // Return true if both the step and its children are completed
//         return isStepCompleted && areChildrenCompleted;
//       });

//       updateSoftCheck(index, softCheckValue);
//       return softCheckValue;
//     } else {
//       updateSoftCheck(index, false);
//       return false;
//     }
//   };

//   function areAllNonRequiredStepsCompleted(workflow) {
//     return !(
//       workflow.Workflows_steps.filter(
//         step => !step?.step_required && step?.step_complete === 0,
//       ).length > 1
//     );
//   }

//   function replaceWorkflowStep(workflow) {
//     const softRelaod = areAllRequiredStepsCompleted(workflow);
//     setRerender(softRelaod);
//   }
//   const forciblyCompletes = key => {
//     setworkflows(prevWorkflows => {
//       return prevWorkflows.map(workflow => {
//         if (workflow.work_order_workflow_id === key) {
//           const updatedSteps = workflow.Workflows_steps.map(step => ({
//             ...step,
//             step_complete: 1,
//           }));
//           return {
//             ...workflow,
//             Workflows_steps: updatedSteps,
//           };
//         }
//         return workflow;
//       });
//     });
//     setIsforciblyCompletesPrevious(prevState => ({
//       ...prevState,
//       [key]: true,
//     }));
//     setSoftRefersh(true);
//   };

//   const forciblyCompletesFalse = key => {
//     if (isforciblyCompletesPrevious.hasOwnProperty(key)) {
//       const updatedState = {...isforciblyCompletesPrevious};
//       delete updatedState[key];
//       setIsforciblyCompletesPrevious(updatedState);
//     }
//   };

//   const forciblyCompletesAll = async (wflows, work_order_id, status) => {
//     let res;
//     setRequiredStepExistAllModalVisible(false);

//     for (const workflow of wflows) {
//       try {
//         if (internetConnection) {
//           // Mark all steps complete online
//           await updateAllStepCompleteAsOne(workflow.work_order_workflow_id);
//         } else {
//           // Mark steps complete offline
//           await updateAllStepCompleteAsOne(workflow.work_order_workflow_id);
//           await workflowUpDateStep(workflow.work_order_workflow_id, 0, 1);
//         }

//         // Fetch and process steps
//         const flag = await getWorkOrderStepsBasedOnWorkflowId(
//           workflow.work_order_workflow_id,
//         );
//         if (flag) {
//           await forciblyCompletes(workflow.work_order_workflow_id);
//         }
//       } catch (error) {}
//     }

//     try {
//       if (internetConnection) {
//         // Call wostatusasync in online mode
//         res = await wostatusasync(work_order_id, status);

//         await updateOfflineStatus(work_order_id, status);
//       } else {
//         // Handle offline case
//         await updateOfflineStatus(work_order_id, status);
//         res = {
//           success: true,
//           data: {wrk_ord_nbr: work_order_id, status: status},
//           reason: '',
//         };
//       }

//       // Process the result
//       if (res?.success) {
//         saveUserInLocalStorageAsync(true, 'GOBACKHOME');
//         saveUserInLocalStorageAsync(status, 'PrevS');
//         handleWoStatusFun(res);
//       }
//     } catch (error) {}
//   };

//   const savePushInMemoryBoard = workflowIdToUpdate => {
//     const updatedWorkflows = workflows.map(workflow => {
//       if (workflow.work_order_workflow_id === workflowIdToUpdate) {
//         SetmemoryBoardObject({
//           ...workflow,
//           isInMemoryBoard: true,
//         });
//         return {
//           ...workflow,
//           isInMemoryBoard: true,
//         };
//       } else {
//         return workflow;
//       }
//     });

//     setworkflows(updatedWorkflows);
//   };

//   const removeInMemoryBoard = workflowIdToUpdate => {
//     const updatedWorkflows = workflows.map(workflow => {
//       if (workflow.work_order_workflow_id === workflowIdToUpdate) {
//         SetmemoryBoardObject({
//           ...workflow,
//           isInMemoryBoard: false,
//         });
//         return {
//           ...workflow,
//           isInMemoryBoard: false,
//         };
//       } else {
//         return workflow;
//       }
//     });

//     setworkflows(updatedWorkflows);
//   };

//   const refreshnewEquipment = equipment => {
//     setworkflows(prevWorkflows => {
//       return prevWorkflows.map(workflow => {
//         const equipmentIndex = workflow.Equipments.findIndex(
//           eq => eq.equipment_id === equipment?.data?.equipment_id,
//         );
//         // If the equipment is found, replace it with the new equipment
//         if (equipmentIndex !== -1) {
//           const updatedWorkflow = {
//             ...workflow,
//             Equipments: [
//               ...workflow.Equipments.slice(0, equipmentIndex),
//               equipment,
//               ...workflow.Equipments.slice(equipmentIndex + 1),
//             ],
//           };
//           return updatedWorkflow;
//         }
//         // If equipment not found, return the original workflow
//         return workflow;
//       });
//     });
//   };

//   const handleCreateButton = item => {
//     SubNavigation({
//       to: CREATEEQUIPMENT,
//       navigation: navigation,
//       params: {
//         sono: route?.params?.sono,
//         jobStatus: route?.params?.jobStatus,
//         custNo: route?.params?.custNo,
//         customerName: route?.params?.customerName,
//         pageName: 'workflows',
//         interfacenumber: route.params.interfacenumber,
//         customerDesc: route.params.customerDesc,
//         work_order_workflow_id: 0,
//         workorder_step_id: 0,
//         equipObj: item[0],
//         type: 'Edit',
//         refreshnewEquipment: refreshnewEquipment,
//       },
//     });
//   };

//   const onRefresh = async () => {
//     setRefreshing(true);
//     try {
//       const workFlowRes = await getModifiedWoByDate(sono);
//       await insertOrReplaceBulkObjects(workFlowRes);

//       await getWoResponse();
//     } catch (error) {
//     } finally {
//       setRefreshing(false);
//     }
//   };
//   const equipmentUpdate = equipId => {
//     const updatedWorkflows = workflows.map(item => {
//       const filteredEquipments = item?.Equipments?.filter(
//         it => it?.equipment_id !== equipId,
//       );
//       return {
//         ...item,
//         Equipments: filteredEquipments || [],
//       };
//     });
//     setworkflows(updatedWorkflows);
//   };


  
//   // useEffect(() => {
//   //   if (lastItemId.length === 0) return;

//   //   lastItemId.forEach((item, index) => {
//   //     setTimeout(() => {
//   //       const parsedSono = /^\d+$/.test(sono) ? Number(sono) : String(sono);
//   //       const parsedWorkOrderId = /^\d+$/.test(item?.workOrder_id) ? Number(item.workOrder_id) : String(item.workOrder_id);
//   //       if(parsedWorkOrderId === parsedSono) {
//   //         scrollRef.current?.scrollTo({ y: item?.lastScrollPosition, animated: false });
//   //       }
//   //     }, 100);
//   //   });
//   // }, [initialLoading, lastItemId, toggleIconExpand, toggleStep]);

//   // useLayoutEffect(() => {
//   //   if (!scrollRef.current || initialLoading || lastItemId.length === 0) return;
  
//   //   // Find the matching work order
//   //   const matchingItem = lastItemId.find((item) => {
//   //     const parsedSono = /^\d+$/.test(sono) ? Number(sono) : String(sono);
//   //     const parsedWorkOrderId = /^\d+$/.test(item?.workOrder_id) ? Number(item.workOrder_id) : String(item.workOrder_id);
//   //     return parsedWorkOrderId === parsedSono;
//   //   });
//   // console.log(matchingItem, 'matchingItem999t');
//   //   if (matchingItem  && scrollRef.current) {
//   //     // Use requestAnimationFrame to wait for UI updates
//   //     requestAnimationFrame(() => {
//   //       setTimeout(()=>{
//   //         scrollRef.current?.scrollTo({ y: matchingItem.lastScrollPosition, animated: false });
//   //       },50);
//   //     });
//   //   }
//   // }, [initialLoading, lastItemId, sono, toggleIconExpand, toggleStep]);


//   // const handleScroll = useCallback((position) => {
//   //   setLastItemId((prev) => {
//   //     const workOrderID = /^\d+$/.test(sono) ? Number(sono) : sono;
  
//   //     // Check if the work order ID already exists with the same scroll position
//   //     const existingItem = prev.find((item) => item.workOrder_id === workOrderID);
//   //     if (existingItem?.lastScrollPosition === position) return prev; // Prevent duplicate updates
  
//   //     // Remove previous instance and add updated scroll position
//   //     const filteredList = prev.filter((item) => item.workOrder_id !== workOrderID);
//   //     const filteredData = filteredList.filter((item) => item.workOrder_id === workOrderID && item.lastScrollPosition === position);
//   //     return [...filteredData, { workOrder_id: workOrderID, lastScrollPosition: position }];
//   //   });
//   // }, [initialLoading, toggleIconExpand, toggleStep]);  // Removed `lastItemId` to avoid unnecessary re-renders
  
  
// const [expandedSections, setExpandedSections] = useState({});
// console.log(workflows, 'lastItemId999t')

// const toggleSection = (id) => {
//   setExpandedSections((prev) => ({
//     ...prev,
//     [id]: !prev[id], // Toggle state
//   }));
// };

// const sections =  workflows.map((workflow) => ({
//   title: workflow?.workflow_name,
//   data: expandedSections[workflow?.work_order_workflow_id] ?  [workflow] : [], // Show steps only if expanded
//   id: workflow?.work_order_workflow_id,
//   workFlowData: workflow,
// }));


//   return (
//     // <ScrollView
//     //   showsVerticalScrollIndicator={true}
//     //   keyboardShouldPersistTaps="always"
//     //   style={WorkFlowStyles.mainView}
//     //   refreshControl={
//     //     <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//     //   }>
//     <View style={{flex: 1}} onLayout={handleLayout}>
//     <View style={styles.container}>
//       <SectionList
//         sections={sections}
//         keyExtractor={(item, index) => item + index}
//         renderItem={({ item:it ,index}) =>{
//           console.log(it,"mainData999999")
//             return (
//               <View
//               style={{
//                 justifyContent: 'center',
//                 alignItems: 'center',
//                 width: '100%',

//                 paddingHorizontal: 5,
//               }}>
//               {it?.Workflows_steps?.sort(
//                 (a, b) => a.line_number - b.line_number,
//               ).map(item => {
//                 const hasChildren = item?.children?.length > 0;

//                 return (
//                   <View
//                     key={item?.name}
//                     style={{
//                       paddingHorizontal: 5,
//                       width: '100%',
//                       borderWidth:
//                         item.type === ContentTypes.CREATESERIES
//                           ? 3
//                           : 0,
//                       borderColor:
//                         item.type === ContentTypes.CREATESERIES
//                           ? '#d9d9d9'
//                           : '',
//                       borderRadius: 10,
//                     }}>
//                     {/* Parent Workflow Step */}
//                     <TouchableOpacity
//                       onPress={
//                         hasChildren
//                           ? () =>
//                               toggleStep(
//                                 it?.work_order_workflow_id,
//                                 hasChildren,
//                               )
//                           : null
//                       }
//                       disabled={!hasChildren}>
//                       <WorkFlowSteps
//                         item={
//                           showInstructions
//                             ? {
//                                 ...item,
//                                 step_instructions: undefined,
//                               }
//                             : item
//                         }
//                         route={route}
//                         forwardworkflowfun={forwardworkflowfun}
//                         customerNum={customerNum}
//                         onChange={handleWorkflowData}
//                         handleCheckbox={handleCheckbox}
//                         navigation={navigation}
//                         workorder_workflow_step_notes={
//                           item?.notes
//                             ?.workorder_workflow_step_notes
//                         }
//                         itemEquipmets={it?.Equipments}
//                         sono={sono}
//                         jobStatus={jobStatus}
//                         it={it}
//                         replaceWorkflowStep={replaceWorkflowStep}
//                         forciblyCompletesFalse={
//                           forciblyCompletesFalse
//                         }
//                         wWfId={it?.work_order_workflow_id}
//                         areAllCompeted={workflow =>
//                           areAllCompeted(workflow, index)
//                         }
//                         updateSoftCheck={value =>
//                           updateSoftCheck(index, value)
//                         }
//                       />
//                     </TouchableOpacity>
//                     {/* Children Series Steps (Expanded/Collapsed) */}
//                     {hasChildren &&
//                       expandedSteps[
//                         item?.work_order_workflow_id
//                       ] && (
//                         <View>
//                           {item?.children.map(childItem => (
//                             <View
//                               key={childItem?.name}
//                               style={{
//                                 width: '100%',
//                                 alignItems: 'flex-end',
//                                 alignSelf: 'flex-end',
//                               }}>
//                               <ChildrenSerisSteps
//                                 item={
//                                   showInstructions
//                                     ? {
//                                         ...childItem,
//                                         step_instructions:
//                                           undefined,
//                                       }
//                                     : childItem
//                                 }
//                                 route={route}
//                                 forwardworkflowfun={
//                                   forwardworkflowfun
//                                 }
//                                 customerNum={customerNum}
//                                 onChange={handleWorkflowData}
//                                 handleCheckbox={handleCheckbox}
//                                 navigation={navigation}
//                                 workorder_workflow_step_notes={
//                                   childItem?.notes
//                                     ?.workorder_workflow_step_notes
//                                 }
//                                 itemEquipmets={it?.Equipments}
//                                 sono={sono}
//                                 jobStatus={jobStatus}
//                                 it={it}
//                                 replaceWorkflowStep={
//                                   replaceWorkflowStep
//                                 }
//                                 forciblyCompletesFalse={
//                                   forciblyCompletesFalse
//                                 }
//                                 wWfId={it?.work_order_workflow_id}
//                               />
//                               <View
//                                 style={WorkFlowStyles.labelGap}
//                               />
//                             </View>
//                           ))}
//                         </View>
//                       )}
//                     <View style={WorkFlowStyles.labelGap} />
//                   </View>
//                 );
//               })}
//             </View>
//             )
//           }}
//         renderSectionHeader={({ section:it ,index}) =>{
//           return initialLoading ?
//           (
//             <View style={WorkFlowStyles.loaderStyle}>
//               <Loader />
//             </View>
//           ) 
//           :
//           (
            
//             <View style={{ backgroundColor: 'rgba(220, 220, 220, 0.9)',
//                       marginHorizontal:5,
//                       borderBottomLeftRadius:5,
//                       borderBottomRightRadius:5,
//                       borderTopRightRadius:5,
//                       borderTopLeftRadius:5,
//                       marginBottom:5,
//             }}>
//                     <TouchableOpacity onPress={() => {toggleSection(it?.id);toggleIconExpand(it?.workFlowData)}}>
//                           <View style={WorkFlowStyles.wfnameStyle}>
//                             <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
//                               <View>
//                                 <TouchableOpacity
//                                   onPress={() => {
//                                     setRequiredStepExistModalVisible(true);
//                                     setIsReqWWID(it?.workFlowData?.work_order_workflow_id);
//                                     setIsAllRequiredStepsAreDone(
//                                       areAllRequiredStepsCompleted(it?.workFlowData),
//                                     );
  
//                                     setIsAllNonRequiredStepsAreDone(
//                                       areAllNonRequiredStepsCompleted(it?.workFlowData),
//                                     );
//                                     setWorkflowsCounts(it?.workFlowData?.work_order_workflow_id);
//                                   }}
//                                   disabled={softCheckMap[index]}
//                                   activeOpacity={0.8}>
//                                   <View style={WorkFlowStyles.checkmarkView}>
//                                     {softCheckMap[index] ? (
//                                       <Icon
//                                         name={IconNames.CHECKMARK}
//                                         size={increaseIconSize(
//                                           IconSizes.SMALL,
//                                           iconSize,
//                                         )}
//                                         style={WorkFlowStyles.checkMark}
//                                       />
//                                     ) : (
//                                       <Icon
//                                         name={IconNames.STOP}
//                                         size={increaseIconSize(
//                                           IconSizes.SMALL,
//                                           iconSize,
//                                         )}
//                                         color={Colors.white}
//                                         style={WorkFlowStyles.checkMark}
//                                       />
//                                     )}
//                                   </View>
//                                 </TouchableOpacity>
//                               </View>
//                               <View style={{width: (WINDOWHEIGHT * 30) / 100}}>
//                                 <Text
//                                   numberOfLines={2}
//                                   style={WorkFlowStyles.workflownameView(
//                                     fontSize,
//                                   )}>
//                                   {it?.workFlowData?.workflow_name}:
//                                 </Text>
//                               </View>
//                             </View>
//                             <View
//                               pointerEvents={
//                                 jobStatus === Status.COMPLETED
//                                   ? Status.NONE
//                                   : Status.AUTO
//                               }
//                               style={styles.addquipment}>
//                               {createEqpenable === true && (
//                                 <View style={styles.addequipmentimg}>
//                                   {it?.workFlowData?.Equipments?.length > 0 ? (
//                                     <TouchableOpacity
//                                       onPress={() =>
//                                         handleCreateButton(it?.workFlowData?.Equipments)
//                                       }>
//                                       <Image
//                                         source={require('../../assets/Images/EditEqptimg.png')}
//                                         style={WorkFlowStyles.usericon(iconSize)}
//                                       />
//                                     </TouchableOpacity>
//                                   ) : (
//                                     <TouchableOpacity
//                                       onPress={() =>
//                                         SubNavigation({
//                                           to: ADDEQUIPMENT,
//                                           navigation: navigation,
//                                           params: {
//                                             sono: route.params.sono,
//                                             jobStatus: route.params.jobStatus,
//                                             custNo: route.params.custNo,
//                                             customerName:
//                                               route.params.customerName,
//                                             work_order_workflow_id:
//                                               it?.workFlowData?.work_order_workflow_id,
//                                             workorder_step_id: 0,
//                                             pageName: 'workflows',
//                                             interfacenumber:
//                                               route.params.interfacenumber,
//                                             customerDesc:
//                                               route.params.customerDesc,
//                                             type: 'Add',
//                                           },
//                                         })
//                                       }>
//                                       <Image
//                                         source={require('../../assets/Images/AddEqptimg.png')}
//                                         style={WorkFlowStyles.usericon(iconSize)}
//                                       />
//                                     </TouchableOpacity>
//                                   )}
//                                 </View>
//                               )}
//                               {it?.workFlowData?.isInMemoryBoard || isInMemoryBoard ? (
//                                 <TouchableOpacity
//                                   onPress={() => {
//                                     setMemoryBoardPreview(!MemoryBoardPreview);
//                                     setSelectedItem({...it?.workFlowData, type: 'WORKFLOW'});
//                                   }}>
//                                   <Image
//                                     source={require('../../assets/Images/MBoardBlue.png')}
//                                     style={WorkFlowStyles.usericon(iconSize)}
//                                   />
//                                 </TouchableOpacity>
//                               ) : (
//                                 <TouchableOpacity
//                                   onPress={() => {
//                                     setAddMemoryBoardModalVisible(true);
//                                     setWfId(it?.workFlowData?.work_order_workflow_id);
//                                   }}>
//                                   <Image
//                                     source={MBOARD_ICON}
//                                     style={WorkFlowStyles.usericon(iconSize)}
//                                   />
//                                 </TouchableOpacity>
//                               )}
//                             </View>
//                           </View>
//                         </TouchableOpacity>
//                         <View style={WorkFlowStyles.workorderLabelView}>
//                           <View>
//                             <Text style={WorkFlowStyles.labelText(fontSize)}>
//                               {it?.workFlowData?.workflow_note}
//                             </Text>
//                           </View>
//                           <View
//                             pointerEvents={
//                               jobStatus === Status.COMPLETED
//                                 ? Status.NONE
//                                 : Status.AUTO
//                             }
//                             style={WorkFlowStyles.addTagView}>
//                             <View style={WorkFlowStyles.addTagsecondView}>
//                               <TouchableOpacity
//                                 onPress={() => {
//                                   setColorModalVisible(true);
//                                   setWorkflowId(it?.workFlowData?.workflow_id);
//                                   setServiceId(sono);
//                                   setWorkorderworkflowId(
//                                     it?.workFlowData?.work_order_workflow_id,
//                                   );
//                                 }}>
//                                 <View style={WorkFlowStyles.descTag}>
//                                   <Text
//                                     style={WorkFlowStyles.descTagTxt(fontSize)}>
//                                     Tag
//                                   </Text>
//                                   <Image
//                                     source={require('../../assets/Images/addround.png')}
//                                     style={WorkFlowStyles.tagImg(iconSize)}
//                                   />
//                                 </View>
//                               </TouchableOpacity>
//                             </View>
//                           </View>
//                         </View>
//                         <View
//                           pointerEvents={
//                             jobStatus === Status.COMPLETED
//                               ? Status.NONE
//                               : Status.AUTO
//                           }>
//                           <View style={WorkFlowStyles.tagsView}>
//                             <ScrollView
//                               contentContainerStyle={{flexGrow: 1}}
//                               horizontal={false}
//                               showsVerticalScrollIndicator={false}>
//                               <View
//                                 style={{
//                                   flexDirection: 'row',
//                                   flexWrap: 'wrap',
//                                   padding: 3,
//                                 }}>
//                                 {it?.workFlowData?.tags?.map(it => (
//                                   <TagItems
//                                     key={it.id}
//                                     it={it}
//                                     item={it}
//                                     handlerClick={handlerClick}
//                                     handlerLongClick={handlerLongClick}
//                                     isEquipmentTag={true}
//                                   />
//                                 ))}
//                               </View>
//                             </ScrollView>
//                           </View>
//                         </View>
//               </View>
//           )
//         }}
//         ListFooterComponent={() => workflows?.length > 0 ?(
//           <View
//           pointerEvents={
//             jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
//           }>
//           <TouchableOpacity
//             onPress={() =>
//               setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
//             }>
//             <View style={WorkFlowStyles.cmpltBtnMainView}>
//               <View style={WorkFlowStyles.cmpltBtnSubView}>
//                 <Image
//                   source={require('../../assets/Images/UnFilledDoc.png')}
//                   style={styles.UnFilledDoc(iconSize)}
//                 />
//                 <Text
//                   style={WorkFlowStyles.dropdownStatusTxt(fontSize)}>
//                   {'Update Work Order Status'}
//                 </Text>
//               </View>
//             </View>
//           </TouchableOpacity>

//           <View style={WorkFlowStyles.bottomView} />
//         </View>
//         ):
//         (
//           <View style={WorkFlowStyles.noWorkFlowsView}>
//                 <View style={{marginTop: (WINDOWHEIGHT * 40) / 100}}>
//                   <Text>{Strings.NOWORKFLOWS}</Text>
//                 </View>
//               </View>
//         )
      
//       }
//         stickySectionHeadersEnabled={true} // Makes headers sticky
//       />
//     </View>

//       <View
//         ref={scrollViewRef}
//         showsVerticalScrollIndicator={false}
//         onScroll={handleScroll}
//         onContentSizeChange={handleContentSizeChange}
//         scrollEventThrottle={16}
//         keyboardShouldPersistTaps="always"
//         style={WorkFlowStyles.mainView}
//         refreshControl={
//           <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//         }>
//         {initialLoading ? (
//           <View style={WorkFlowStyles.loaderStyle}>
//             <Loader />
//           </View>
//         ) : (
//           <View>
//             {workflows?.length > 0 ? (
//               <View>
//                 {loading && <OverlayLoader visible={true} />}
//                 {[...workflows]
//                   .sort((a, b) => a.line_number - b.line_number)
//                   .map((it, index) => (
//                     <View
//                       key={it?.workflow_id}
//                       style={
//                         workflows?.length - 1 === index ? Colors.INWHITE : null
//                       }>
//                       <TouchableOpacity onPress={() => toggleIconExpand(it)}>
//                         <View style={WorkFlowStyles.wfnameStyle}>
//                           <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
//                             <View>
//                               <TouchableOpacity
//                                 onPress={() => {
//                                   setRequiredStepExistModalVisible(true);
//                                   setIsReqWWID(it.work_order_workflow_id);
//                                   setIsAllRequiredStepsAreDone(
//                                     areAllRequiredStepsCompleted(it),
//                                   );

//                                   setIsAllNonRequiredStepsAreDone(
//                                     areAllNonRequiredStepsCompleted(it),
//                                   );
//                                   setWorkflowsCounts(it.work_order_workflow_id);
//                                 }}
//                                 disabled={softCheckMap[index]}
//                                 activeOpacity={0.8}>
//                                 <View style={WorkFlowStyles.checkmarkView}>
//                                   {softCheckMap[index] ? (
//                                     <Icon
//                                       name={IconNames.CHECKMARK}
//                                       size={increaseIconSize(
//                                         IconSizes.SMALL,
//                                         iconSize,
//                                       )}
//                                       style={WorkFlowStyles.checkMark}
//                                     />
//                                   ) : (
//                                     <Icon
//                                       name={IconNames.STOP}
//                                       size={increaseIconSize(
//                                         IconSizes.SMALL,
//                                         iconSize,
//                                       )}
//                                       color={Colors.white}
//                                       style={WorkFlowStyles.checkMark}
//                                     />
//                                   )}
//                                 </View>
//                               </TouchableOpacity>
//                             </View>
//                             <View style={{width: (WINDOWHEIGHT * 30) / 100}}>
//                               <Text
//                                 numberOfLines={2}
//                                 style={WorkFlowStyles.workflownameView(
//                                   fontSize,
//                                 )}>
//                                 {it.workflow_name}:
//                               </Text>
//                             </View>
//                           </View>
//                           <View
//                             pointerEvents={
//                               jobStatus === Status.COMPLETED
//                                 ? Status.NONE
//                                 : Status.AUTO
//                             }
//                             style={styles.addquipment}>
//                             {createEqpenable === true && (
//                               <View style={styles.addequipmentimg}>
//                                 {it?.Equipments?.length > 0 ? (
//                                   <TouchableOpacity
//                                     onPress={() =>
//                                       handleCreateButton(it?.Equipments)
//                                     }>
//                                     <Image
//                                       source={require('../../assets/Images/EditEqptimg.png')}
//                                       style={WorkFlowStyles.usericon(iconSize)}
//                                     />
//                                   </TouchableOpacity>
//                                 ) : (
//                                   <TouchableOpacity
//                                     onPress={() =>
//                                       SubNavigation({
//                                         to: ADDEQUIPMENT,
//                                         navigation: navigation,
//                                         params: {
//                                           sono: route.params.sono,
//                                           jobStatus: route.params.jobStatus,
//                                           custNo: route.params.custNo,
//                                           customerName:
//                                             route.params.customerName,
//                                           work_order_workflow_id:
//                                             it?.work_order_workflow_id,
//                                           workorder_step_id: 0,
//                                           pageName: 'workflows',
//                                           interfacenumber:
//                                             route.params.interfacenumber,
//                                           customerDesc:
//                                             route.params.customerDesc,
//                                           type: 'Add',
//                                         },
//                                       })
//                                     }>
//                                     <Image
//                                       source={require('../../assets/Images/AddEqptimg.png')}
//                                       style={WorkFlowStyles.usericon(iconSize)}
//                                     />
//                                   </TouchableOpacity>
//                                 )}
//                               </View>
//                             )}
//                             {it.isInMemoryBoard || isInMemoryBoard ? (
//                               <TouchableOpacity
//                                 onPress={() => {
//                                   setMemoryBoardPreview(!MemoryBoardPreview);
//                                   setSelectedItem({...it, type: 'WORKFLOW'});
//                                 }}>
//                                 <Image
//                                   source={require('../../assets/Images/MBoardBlue.png')}
//                                   style={WorkFlowStyles.usericon(iconSize)}
//                                 />
//                               </TouchableOpacity>
//                             ) : (
//                               <TouchableOpacity
//                                 onPress={() => {
//                                   setAddMemoryBoardModalVisible(true);
//                                   setWfId(it.work_order_workflow_id);
//                                 }}>
//                                 <Image
//                                   source={MBOARD_ICON}
//                                   style={WorkFlowStyles.usericon(iconSize)}
//                                 />
//                               </TouchableOpacity>
//                             )}
//                           </View>
//                         </View>
//                       </TouchableOpacity>
//                       <View style={WorkFlowStyles.workorderLabelView}>
//                         <View>
//                           <Text style={WorkFlowStyles.labelText(fontSize)}>
//                             {it?.workflow_note}
//                           </Text>
//                         </View>
//                         <View
//                           pointerEvents={
//                             jobStatus === Status.COMPLETED
//                               ? Status.NONE
//                               : Status.AUTO
//                           }
//                           style={WorkFlowStyles.addTagView}>
//                           <View style={WorkFlowStyles.addTagsecondView}>
//                             <TouchableOpacity
//                               onPress={() => {
//                                 setColorModalVisible(true);
//                                 setWorkflowId(it?.workflow_id);
//                                 setServiceId(sono);
//                                 setWorkorderworkflowId(
//                                   it?.work_order_workflow_id,
//                                 );
//                               }}>
//                               <View style={WorkFlowStyles.descTag}>
//                                 <Text
//                                   style={WorkFlowStyles.descTagTxt(fontSize)}>
//                                   Tag
//                                 </Text>
//                                 <Image
//                                   source={require('../../assets/Images/addround.png')}
//                                   style={WorkFlowStyles.tagImg(iconSize)}
//                                 />
//                               </View>
//                             </TouchableOpacity>
//                           </View>
//                         </View>
//                       </View>
//                       <View
//                         pointerEvents={
//                           jobStatus === Status.COMPLETED
//                             ? Status.NONE
//                             : Status.AUTO
//                         }>
//                         <View style={WorkFlowStyles.tagsView}>
//                           <ScrollView
//                             contentContainerStyle={{flexGrow: 1}}
//                             horizontal={false}
//                             showsVerticalScrollIndicator={false}>
//                             <View
//                               style={{
//                                 flexDirection: 'row',
//                                 flexWrap: 'wrap',
//                                 padding: 3,
//                               }}>
//                               {it?.tags?.map(it => (
//                                 <TagItems
//                                   key={it.id}
//                                   it={it}
//                                   item={it}
//                                   handlerClick={handlerClick}
//                                   handlerLongClick={handlerLongClick}
//                                   isEquipmentTag={true}
//                                 />
//                               ))}
//                             </View>
//                           </ScrollView>
//                         </View>
//                       </View>

//                       {expandedLabel?.includes(it?.work_order_workflow_id) && (
//                         <View style={WorkFlowStyles.labelStyle}>
//                           <View>
//                             {it?.Equipments?.map((item, eindex) => (
//                               <EquipmentCard
//                                 key={eindex}
//                                 item={item}
//                                 index={eindex}
//                                 navigation={navigation}
//                                 route={route}
//                                 equipmentUpdate={equipmentUpdate}
//                                 referencetype={'workflows'}
//                               />
//                             ))}
//                           </View>

//                           <View
//                             style={{
//                               justifyContent: 'center',
//                               alignItems: 'center',
//                               width: '100%',

//                               paddingHorizontal: 5,
//                             }}>
//                             {it?.Workflows_steps?.sort(
//                               (a, b) => a.line_number - b.line_number,
//                             ).map(item => {
//                               const hasChildren = item?.children?.length > 0;

//                               return (
//                                 <View
//                                   key={item?.name}
//                                   style={{
//                                     paddingHorizontal: 5,
//                                     width: '100%',
//                                     borderWidth:
//                                       item.type === ContentTypes.CREATESERIES
//                                         ? 3
//                                         : 0,
//                                     borderColor:
//                                       item.type === ContentTypes.CREATESERIES
//                                         ? '#d9d9d9'
//                                         : '',
//                                     borderRadius: 10,
//                                   }}>
//                                   {/* Parent Workflow Step */}
//                                   <TouchableOpacity
//                                     onPress={
//                                       hasChildren
//                                         ? () =>
//                                             toggleStep(
//                                               it?.work_order_workflow_id,
//                                               hasChildren,
//                                             )
//                                         : null
//                                     }
//                                     disabled={!hasChildren}>
//                                     <WorkFlowSteps
//                                       item={
//                                         showInstructions
//                                           ? {
//                                               ...item,
//                                               step_instructions: undefined,
//                                             }
//                                           : item
//                                       }
//                                       route={route}
//                                       forwardworkflowfun={forwardworkflowfun}
//                                       customerNum={customerNum}
//                                       onChange={handleWorkflowData}
//                                       handleCheckbox={handleCheckbox}
//                                       navigation={navigation}
//                                       workorder_workflow_step_notes={
//                                         item?.notes
//                                           ?.workorder_workflow_step_notes
//                                       }
//                                       itemEquipmets={it?.Equipments}
//                                       sono={sono}
//                                       jobStatus={jobStatus}
//                                       it={it}
//                                       replaceWorkflowStep={replaceWorkflowStep}
//                                       forciblyCompletesFalse={
//                                         forciblyCompletesFalse
//                                       }
//                                       wWfId={it?.work_order_workflow_id}
//                                       areAllCompeted={workflow =>
//                                         areAllCompeted(workflow, index)
//                                       }
//                                       updateSoftCheck={value =>
//                                         updateSoftCheck(index, value)
//                                       }
//                                     />
//                                   </TouchableOpacity>
//                                   {/* Children Series Steps (Expanded/Collapsed) */}
//                                   {hasChildren &&
//                                     expandedSteps[
//                                       item?.work_order_workflow_id
//                                     ] && (
//                                       <View>
//                                         {item?.children.map(childItem => (
//                                           <View
//                                             key={childItem?.name}
//                                             style={{
//                                               width: '100%',
//                                               alignItems: 'flex-end',
//                                               alignSelf: 'flex-end',
//                                             }}>
//                                             <ChildrenSerisSteps
//                                               item={
//                                                 showInstructions
//                                                   ? {
//                                                       ...childItem,
//                                                       step_instructions:
//                                                         undefined,
//                                                     }
//                                                   : childItem
//                                               }
//                                               route={route}
//                                               forwardworkflowfun={
//                                                 forwardworkflowfun
//                                               }
//                                               customerNum={customerNum}
//                                               onChange={handleWorkflowData}
//                                               handleCheckbox={handleCheckbox}
//                                               navigation={navigation}
//                                               workorder_workflow_step_notes={
//                                                 childItem?.notes
//                                                   ?.workorder_workflow_step_notes
//                                               }
//                                               itemEquipmets={it?.Equipments}
//                                               sono={sono}
//                                               jobStatus={jobStatus}
//                                               it={it}
//                                               replaceWorkflowStep={
//                                                 replaceWorkflowStep
//                                               }
//                                               forciblyCompletesFalse={
//                                                 forciblyCompletesFalse
//                                               }
//                                               wWfId={it?.work_order_workflow_id}
//                                             />
//                                             <View
//                                               style={WorkFlowStyles.labelGap}
//                                             />
//                                           </View>
//                                         ))}
//                                       </View>
//                                     )}
//                                   <View style={WorkFlowStyles.labelGap} />
//                                 </View>
//                               );
//                             })}
//                           </View>
//                         </View>
//                       )}
//                     </View>
//                   ))}
//                 <View
//                   pointerEvents={
//                     jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
//                   }>
//                   <TouchableOpacity
//                     onPress={() =>
//                       setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
//                     }>
//                     <View style={WorkFlowStyles.cmpltBtnMainView}>
//                       <View style={WorkFlowStyles.cmpltBtnSubView}>
//                         <Image
//                           source={require('../../assets/Images/UnFilledDoc.png')}
//                           style={styles.UnFilledDoc(iconSize)}
//                         />
//                         <Text
//                           style={WorkFlowStyles.dropdownStatusTxt(fontSize)}>
//                           {'Update Work Order Status'}
//                         </Text>
//                       </View>
//                     </View>
//                   </TouchableOpacity>

//                   <View style={WorkFlowStyles.bottomView} />
//                 </View>
//               </View>
//             ) : (
//               <View style={WorkFlowStyles.noWorkFlowsView}>
//                 <View style={{marginTop: (WINDOWHEIGHT * 40) / 100}}>
//                   <Text>{Strings.NOWORKFLOWS}</Text>
//                 </View>
//               </View>
//             )}

//             <ColorModal
//               handlecolorModal={() => setColorModalVisible(false)}
//               handleCloseModal={ColorModalVisible}
//               navigation={navigation}
//               serviceId={serviceId}
//               equipmentId={equipmentId}
//               workflowId={workorderworkflowId}
//               onNewTagPush={handleNewTagPush}
//               workorderworkflowId={workorderworkflowId}
//               onNewTagPushWorkFlow={handleNewTagPush}
//               handleClearAction={handleClearAction}
//               uuid={uuid}
//               referenceType={notesTagsTypes.work_order_work_flow}
//               workflowTag={true}
//             />

//             <DeleteTagModal
//               handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
//               handleDeleteTagCloseModal={DeleteTagModalVisible}
//               navigation={navigation}
//               tagname={DeleteTag}
//               onHandleTagDeletePush={handleTagDeletePush}
//               action={'workflow'}
//               tagupdate={value => tagUpdated(value)}
//             />

//             <CompleteWoModal
//               handleCompleteWoModal={() => setCompleteWoModalVisible(false)}
//               handleWoCloseModal={CompleteWoModalVisible}
//               navigation={navigation}
//               completeData={workflowData}
//             />

//             <WorkflowErrorModal
//               handleAddWorkFlowModal={() =>
//                 setRequiredStepsVisibleVisible(false)
//               }
//               handleAddWorkFlowCloseModal={requiredStepsVisible}
//               requiredSteps={requiredSteps}
//             />
//             <TagNameModal
//               handleTagNameModal={() => setTagNameModalVisible(false)}
//               handleTagNameCloseModal={TagNameModalVisible}
//               navigation={navigation}
//               tagfullname={TagFullName}
//             />

//             {RequiredStepExistModalVisible && (
//               <RequiredStepsExistModal
//                 props={() => setRequiredStepExistModalVisible(false)}
//                 props3={RequiredStepExistModalVisible}
//                 viewRemaingOpenStepsFun={viewRemainingOpenSteps}
//                 forciblyCompletes={forciblyCompletes}
//                 isAllRequiredStepsAreDone={isAllRequiredStepsAreDone}
//                 isAllNonRequiredStepsAreDone={isAllNonRequiredStepsAreDone}
//                 getIsReqWWID={getIsReqWWID}
//                 nonRequiredCountWorkflow={nonRequiredCountWorkflow}
//                 requiredCountWorkflow={requiredCountWorkflow}
//               />
//             )}

//             {MemoryBoardPreview && (
//               <MemoryBoardModalPreview
//                 ModalVisible={() => setMemoryBoardPreview(false)}
//                 handleModal={MemoryBoardPreview}
//                 navigation={navigation}
//                 preview={selectedItem}
//                 workflowpreview={true}
//                 removeInMemoryBoard={removeInMemoryBoard}
//                 onRefresh={onRefresh}
//                 mBoardProps={{
//                   sono: route.params.sono,
//                   custNo: customerNum,
//                   customerName: route.params.customerName,
//                 }}
//                 setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
//               />
//             )}
//             <ErrorMsgModal
//               props={() => setErrorMsgVisible(false)}
//               props3={ErrorMsgVisible}
//               message={ErrorMsg}
//             />

//             <WoStatusUpdateModal2
//               modalVisible={workFlowStatusModalVisible}
//               handleModal={() =>
//                 setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
//               }
//               navigation={navigation}
//               params={route?.params}
//               handleWoStatusFun={handleWoStatusFun}
//             />
//             {AddMemoryBoardModalVisible && (
//               <AddMemoryBoardNote
//                 ModalVisible={() => setAddMemoryBoardModalVisible(false)}
//                 handleModal={AddMemoryBoardModalVisible}
//                 navigation={navigation}
//                 mBoardProps={{
//                   sono: route.params.sono,
//                   workflowId: wfId,
//                   custNo: route?.params?.custNo,
//                   customerName: route?.params?.customerName,
//                   customerDesc: route?.params?.woObject?.description,
//                 }}
//                 workflow={true}
//                 savePushInMemoryBoard={savePushInMemoryBoard}
//               />
//             )}

//             {RequiredStepExistAllModalVisible && (
//               <RequiredStepsExistAllModal
//                 props={() => setRequiredStepExistAllModalVisible(false)}
//                 props3={RequiredStepExistAllModalVisible}
//                 viewRemaingOpenStepsFun={viewRemainingOpenSteps}
//                 isAllStepsChecked={isAllStepsChecked}
//                 nonRequiredCount={nonRequiredCount}
//                 requiredCount={requiredCount}
//                 forciblyCompletesAll={forciblyCompletesAll}
//                 wflows={wWflows}
//                 work_order_id={sono}
//                 status={Status.COMPLETED}
//               />
//             )}
//           </View>
//         )}
//       </View>
//       {isScrollable && (
//         <View style={styles.scrollBar}>
//           <Animated.View
//             style={[
//               styles.indicator,
//               {
//                 height: indicatorHeight,
//                 transform: [{translateY}],
//                 opacity: fadeAnim, // Fade in/out
//               },
//             ]}
//           />
//         </View>
//       )}
//     </View>
//   );
// };

// export default WorkFlow;

// const styles = StyleSheet.create({
//   UnFilledDoc: iconSize => ({
//     height: increaseIconSize(17, iconSize),
//     width: increaseIconSize(13, iconSize),
//     marginRight: 5,
//     resizeMode: 'contain',
//   }),
//   addequipmentimg: {paddingRight: 10},
//   addquipment: {marginTop: 2, flexDirection: 'row'},
//   checkbox: {backgroundColor: 'red'},
//   scrollBar: {
//     position: 'absolute',
//     top: 0,
//     right: 2,
//     bottom: 0,
//     width: 5,
//     backgroundColor: 'transparent',
//   },
//   indicator: {
//     width: 5,
//     backgroundColor: Colors.blue7, // Customize the color here
//     borderRadius: 4,
//   },
//   container: {
    
//   },
// });

