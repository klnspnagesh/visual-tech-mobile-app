import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  StyleSheet,
  RefreshControl,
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
  // getWorkFlowsAsync,
} from '../../services/WorkFlowService';
import {
  ADDEQUIPMENT,
  ContentTypes,
  CREATEEQUIPMENT,
  EquipmentWorkFlows_Values,
  notesTagsTypes,
  Status,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../utils/constants';
import WorkFlowSteps from './WorkFlowSteps';
import Loader from '../../utils/Loader';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import DeleteWorkFlowModal from './WorkFlowModals/DeleteWorkFlowModal';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
/** required for offline sync */
// import woresponse from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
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
  woresponseNonComplited,
} from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import {
  checkStepCompletion,
  countByServiceOrderId,
  fetchBasicWorkflowIds,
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
import TagModal from '../workorderdetails/TagModal';
import {WorkOrderUseContext} from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {
  fetchSingeResultSet,
  findByRecordeRcentViewExists,
} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import MemoryBoardModalPreview from '../memoryBoard/MemoryBoardModalPreview';
import db from '../../sqlDatabase/SqliteMainDb';
import TagItems from '../workorder/workorder/tags/TagItems';
import {
  generateUuidGlobal,
  generateUuiduuidv4,
  useUuid,
  Uuid,
} from '../../services/Uuid';
import ChildrenSerisSteps from './ChildrenSerisSteps';
import OverlayLoader from '../../utils/OverlayLoader';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../components/atoms/useIsConnected';
import {getModifiedWoByDate} from '../../services/AuthService';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
// const USER_ICON = require('../../assets/Images/filledEqpt.png');
const MBOARD_ICON = require('../../assets/Images/MBoardimg.png');

const WorkFlow = ({
  route,
  navigation,
  title,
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
  // const [workflows, setworkflows] = React.useState([]);
  const {
    setExpandedLabel,
    expandedLabel,
    workflows,
    setworkflows,
    getFlagForTabRender,
    resetFlagForTabRender,
  } = useTabData();

  const [wWflows, setWWflowsMain] = React.useState([]);
  // const [expandedLabel, setExpandedLabel] = React.useState([]);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [initialLoading, setInitialLoading] = useState(workflows.length === 0);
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
  const [rerender, setRerender] = React.useState(false); // State for triggering re-render
  const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] =
    React.useState(false);
  // const [getIsReqIt, setIsReqIt] = React.useState(false);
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
  const [isAllStepsComplited, setisAllStepsComplited] = React.useState(false);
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

  // const uuid = Uuid();
  // NetInfo.fetch().then(state => {
  //   setinternetConnection(!state.isConnected);
  // });

  NetInfo.fetch().then(state => {
    if (state.isConnected === false) {
      setinternetConnection(state.isConnected);
    }
  });

  const uuid = useUuid();

  const [expandedSteps, setExpandedSteps] = React.useState({}); // Keeps track of expanded steps

  const toggleStep = (work_order_workflow_id, hasChildren) => {
    if (hasChildren) {
      setExpandedSteps(prevState => ({
        ...prevState,
        [work_order_workflow_id]: !prevState[work_order_workflow_id], // Toggle the state only if there are children
      }));
    }
  };

  useEffect(() => {
    // Alert.alert('workflows');
    if (workFlowModal === true) {
      setCompleteWoFun();
      handleWorkFlowModalClose();
    }
  }, [workFlowModal, handleWorkFlowModalClose, setCompleteWoFun]);

  const tagUpdated = value => {
    let tagId = value?.id ? value?.id : value?.tag_id;
    const updatedWorkflows = workflows.map(workflow => {
      const updatedTags = workflow.tags.filter(tag => tag.id !== tagId);
      return {...workflow, tags: updatedTags};
    });
    setworkflows(updatedWorkflows);
    setWorkorderworkflowId('');
  };

  // const tagUpdated = value => {
  //   tagUpdatedFun(value);
  //   setWorkorderworkflowId('');
  // };
  const completeNonRequiredwoStep = async item => {
    try {
      await new Promise(async (resolve, reject) => {
        if (internetConnection) {
          await UpdateWorkorderstep({
            workorder_step_id: item?.workorder_step_id,
            workorder_id: sono,
            workorder_workflow_id: item?.work_order_workflow_id,
            // content_note: item?.type === 'dropdown' ? '' : addInput,
            // choice_result: item?.type === 'dropdown' ? addInput : '',
          });
        }
        // 'UPDATE work_order_workflow_step set content_note= ? , choice_result=? WHERE work_order_workflow_step_id = ?',
        db.transaction(tx => {
          tx.executeSql(
            'UPDATE work_order_workflow_step  WHERE work_order_workflow_step_id = ?',
            [item?.workorder_step_id],
            (_tx, res2) => {
              tx.executeSql(
                'SELECT * from work_order_workflow_step',
                [],
                (_tx2, res) => {
                  for (let i = 0; i < res.rows.length; i++) {}
                  resolve();
                },
                error => {
                  reject(error);
                },
              );
            },
            error => {
              reject(error);
            },
          );
        });

        // if (NonRequiredStepRules(item))
        //   {
        // updateStepComplete(item?.workorder_step_id, false);
        try {
          const uuidNo = await generateUuiduuidv4(); // Generate UUID inside setTimeout
          await updateStepComplete(item?.workorder_step_id, false, uuidNo);
        } catch (error) {
          console.error('Error in updateStepComplete:', error);
        }
        item.step_complete = 1;
        // setSoftRelaodCheck(!softRelaodCheck);
        // }
        // else {
        //   updateStepComplete(item?.workorder_step_id, true);
        //   item.step_complete = 0;
        //   setSoftRelaodCheck(!softRelaodCheck);
        // }
      });
    } catch (error) {}
  };

  EsLintIssues && rerender;
  // const handleCheckbox = item => {
  //   let AttachContentRules = [];
  //   if (
  //     item.note_required === 1 &&
  //     item.notes.workorder_workflow_step_notes.length === 0
  //   ) {
  //     setErrorMsgVisible(!ErrorMsgVisible);
  //     AttachContentRules.push(EquipmentWorkFlows_Values.Note_Required);
  //   }
  //   if (item.image_required === 1 && item.attachment_list.length === 0) {
  //     setErrorMsgVisible(!ErrorMsgVisible);
  //     AttachContentRules.push(EquipmentWorkFlows_Values.Attachment_Required);
  //   }
  //   if (
  //     item.type === EquipmentWorkFlows_Values.Add_Input_Field &&
  //     item.content_note === ''
  //   ) {
  //     setErrorMsgVisible(!ErrorMsgVisible);
  //     AttachContentRules.push(EquipmentWorkFlows_Values.Value_Required);
  //   } else if (
  //     item.type === EquipmentWorkFlows_Values.Create_Equipment &&
  //     item.content_note === ''
  //   ) {
  //     setErrorMsgVisible(!ErrorMsgVisible);
  //     AttachContentRules.push(EquipmentWorkFlows_Values.Value_Required);
  //   } else if (
  //     item.type === EquipmentWorkFlows_Values.Create_Drop_Down &&
  //     (item.choice_result === '' || item.choice_result === null)
  //   ) {
  //     setErrorMsgVisible(!ErrorMsgVisible);
  //     AttachContentRules.push(EquipmentWorkFlows_Values.Choice_Required);
  //   } else if (
  //     item.type === EquipmentWorkFlows_Values.YesNo_Selection &&
  //     !item.choice_result
  //   ) {
  //     setErrorMsgVisible(!ErrorMsgVisible);
  //     AttachContentRules.push(EquipmentWorkFlows_Values.Choice_Required);
  //   }
  //   // else if (
  //   //   item.type === EquipmentWorkFlows_Values.Attach_Content &&
  //   //   item.attachment_list.length === 0
  //   // ) {
  //   //   setErrorMsgVisible(!ErrorMsgVisible);
  //   //   AttachContentRules.push(EquipmentWorkFlows_Values.Attach_Content);
  //   // }
  //   else if (
  //     item.type === ContentTypes.CREATESERIES &&
  //     item?.children.length > 0
  //   ) {
  //     const incompleteChildren = item?.children?.filter(
  //       child => child.step_complete !== 1,
  //     );

  //     if (incompleteChildren.length > 0) {
  //       setErrorMsgVisible(!ErrorMsgVisible);

  //       // Generate a bullet list of incomplete steps
  //       const incompleteSteps = incompleteChildren
  //         .map(child => `* ${child.name}.`)
  //         .join('\n');

  //       AttachContentRules.push(
  //         `Series Steps are incomplete:\n${incompleteSteps}`,
  //       );
  //     }
  //   }

  //   setErrorMsg(AttachContentRules);
  // };

  const handleCheckbox = item => {
    let AttachContentRules = [];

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
          item.content_note === null)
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
        item.content_note === ''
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
      } else if (
        item.type === ContentTypes.CREATESERIES &&
        item?.children.length > 0
      ) {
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
      if (AttachContentRules?.length === 0) {
        completeNonRequiredwoStep(item);
      }
    }
    setErrorMsg(AttachContentRules);
  };
  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
    setWorkorderworkflowId('');
  };
  // const handleNewTagPush = tag => {
  //   handleNewTagPushFun(tag, workorderworkflowId);
  //   setWorkorderworkflowId('');
  // };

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
        setExpandedLabel(LocalExpandedLabel || []); // Set to an empty array if LocalExpandedLabel is undefined or null
      } catch (error) {}
    }
    if (workflows?.length === 0) {
      fetchData();
    }
  }, []);

  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          // note.view_type !== viewType ||
          // note.reference_id !== referenceId ||
          // note.reference_type !== referenceType ||
          note.recent_view_id !== recentViewId || note.work_order_id !== woId,
      );
    });
  };

  // const toggleIconExpand = async item => {
  //   // Avoid unnecessary state changes or local storage updates if not needed
  //   const isExpanded = expandedLabel?.includes(item.work_order_workflow_id);

  //   if (isExpanded) {
  //     setExpandedLabel(prevState =>
  //       prevState.filter(it => it !== item.work_order_workflow_id),
  //     );
  //   } else {
  //     setExpandedLabel(prevState => [
  //       ...prevState,
  //       item.work_order_workflow_id,
  //     ]);
  //   }

  //   // Only save to localStorage if data actually changed
  //   const newExpandedLabel = isExpanded
  //     ? expandedLabel?.filter(it => it !== item.work_order_workflow_id)
  //     : [...expandedLabel, item.work_order_workflow_id];

  //   await saveUserInLocalStorageAsync(
  //     newExpandedLabel,
  //     EquipmentWorkFlows_Values.ExpandedLabel,
  //   );
  // };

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

      setLoading(false);
      setInitialLoading(false);

      if (response?.length > 0) {
        response[0].forEach((workflow, index) => {
          const result = areAllCompeted(workflow, index);
          updateSoftCheck(index, result);
        });
      }
    } catch (error) {
      console.error('Error in getWoResponse:', error);
      setLoading(false);
      setInitialLoading(false);
    }
  }, [sono]);

  useEffect(() => {
    if (workflowStepNoteDeleteUpdate) {
      getWoResponse();
      handleworkflowStepNoteDeleteUpdate();
    }
  }, [workflowStepNoteDeleteUpdate]);

  const triggerApiIfNeeded = useCallback(() => {
    checkMemoryBoard();
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');

    // const getWorkFlows = React.useCallback(async () => {
    //   getWorkFlowsAsync(sono)
    //     .then(woresult => {
    //       setworkflows(woresult?.data?.workorder_workflow);
    //       setLoading(false);
    //     })
    //     .catch(error => {});
    // }, [sono]);

    if (softRefersh) {
      getWoResponse();
    }
  }, [softRefersh, getWoResponse]);

  const checkAndUpdateData = useCallback(async () => {
    if (loading) return;

    const parsedReturnFlag = await getFlagForTabRender();

    if (workflows?.length === 0 || parsedReturnFlag) {
      if (workflows?.length === 0) {
        setInitialLoading(true);
      } else {
        setInitialLoading(false);
      }
      triggerApiIfNeeded();
    } else {
      workflows.forEach((workflow, index) => {
        const result = areAllCompeted(workflow, index);
        updateSoftCheck(index, result);
      });
    }

    if (parsedReturnFlag) {
      setLoading(true);
      resetFlagForTabRender();
    }
  }, [workflows, loading, triggerApiIfNeeded]);

  const getEnabledvalues = async () => {
    const create_equipment = await getUserFromStorageAsync('create_equipment');
    setCreateEqpenable(create_equipment);
  };
  useFocusEffect(
    useCallback(() => {
      getEnabledvalues();
      checkAndUpdateData();
    }, [loading]),
  );
  // useEffect(() => {
  //   const isInitialLoading = loading && workflows.length === 0;
  //   setInitialLoading(isInitialLoading);
  // }, [loading, workflows.length]);

  // useFocusEffect(
  //   React.useCallback(() => {
  //     checkMemoryBoard();
  //     setServiceId('');
  //     setEquipmentId('');
  //     setWorkflowId('');

  //     softRefersh && getWoResponse();
  //     return () => {};
  //     // getWorkFlows();
  //     // route?.params?.isRefresh ? getWoResponse() : getWoResponse();
  //     // eslint-disable-next-line react-hooks/exhaustive-deps
  //   }, [getWoResponse, softRefersh]),
  // );

  const checkMemoryBoard = async () => {
    workflows.map(async (it, index) => {
      const flag = await findByRecordeRcentViewExists(
        10,
        it.work_order_workflow_id,
        notesTagsTypes.work_order_work_flow,
        sono,
      );

      // getMemoryBoardworkflowInfo(it);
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
                let memoryNoteData = [];
                for (let i = 0; i < results.rows.length; i++) {
                  memoryNoteData.push(results.rows.item(i));
                }
                const filteredData = memoryNoteData;
                // const filteredData = memoryNoteData.filter(
                //   // item => item.reference_type !== 100,
                //   item => item.reference_type,
                // );

                let res = await fetchSingeResultSet(filteredData);

                // setSingeEntity(res);
                setmemoryBoardNote(res);
              } else {
                // Handle case when there are no results
              }
            },
            (_, error) => {
              // Handle SQL error
            },
          );
        });
      });
    };
    getMemoryBoardworkflowInfo();
  }, [workflows]); // Add dependencies to ensure effect runs when these change

  function chunkArray(arr, size) {
    const chunkedArr = [];
    let index = 0;
    while (index < arr.length) {
      const chunk = arr.slice(index, index + size);
      chunkedArr.push(chunk);
      index += size;
    }
    return chunkedArr;
  }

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
    let getRequiredCount = await getRequiredCompletedWorkflowStepsCount(
      sono,
      false,
      true,
    );
    setRequiredCount(getRequiredCount);
    if (getRequiredCount === 0) {
      let getNonRequiredCount = await getRequiredCompletedWorkflowStepsCount(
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
      let getRequiredCount = await getRequiredNonCompletedWorkflowStepsCount(
        sono,
        wwfid,
        false,
        true,
      );
      setRequiredCountWorkflow(getRequiredCount);
      if (getRequiredCount === 0) {
        let getNonRequiredCount =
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
      newStatus => {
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
        setInitialLoading(true);
        setShowInstructions(!showInstructions);
        const timer = setTimeout(() => {
          setInitialLoading(false);
        }, 3000); // 3 seconds
        // setShowInstructions(!showInstructions);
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
      // setLoading(true);
      setInitialLoading(true);
      try {
        if (type === 'single') {
          const workflowRes = await getIncompleteStepsByWorkOrderAndWorkflow(
            sono,
            id,
            false,
            val,
          );

          setWorkflowIds(extractIds(workflowRes));

          setworkflows(workflowRes[0]);
          setSoftRefersh(false);
        } else if (type === 'all') {
          const WwflowsRes = [];
          const woresult = await woresponse(sono);

          for (const workflow of woresult[0]) {
            let workflowRes = await getIncompleteStepsByWorkOrderAndWorkflow(
              sono,
              workflow.work_order_workflow_id,
              false,
              val,
            );

            WwflowsRes.push(workflowRes[0]);
          }

          const updateWorkflows = WwflowsRes.flat();
          setworkflows(updateWorkflows);
          setSoftRefersh(false);
        } else if (type === 'header' && val === true) {
          // await woresponse(sono)
          //   .then(woresult => {
          //     setworkflows(woresult[0]);
          //   })
          //   .catch(error => {});
          //
          // checkAndUpdateData();
          await getWoResponse();
          setSoftRefersh(false);
        } else if (type === 'header' && val === false) {
          await woresponseNonComplited(sono, false)
            .then(woresult => {
              setworkflows(woresult[0]);
            })
            .catch(error => {});
          setSoftRefersh(false);
        } else {
        }
      } catch (error) {
        console.log(error, 'oiewerror');
      }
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
    let ids = [];
    list.forEach(item => {
      if (item.hasOwnProperty('work_order_workflow_id')) {
        ids.push(item.work_order_workflow_id);
      }
    });
    return ids;
  }

  // React.useEffect(() => {
  //   const fetchData = async () => {
  //     let ids = await fetchBasicWorkflowIds(sono);
  //     // Process response data if needed\
  //     setWorkflowIds(extractIds(ids));
  //   };

  //   fetchData();
  // }, [sono]);

  function areAllRequiredStepsCompleted(workflow) {
    // workflow.Workflows_steps.map(step => {});
    // Alert.alert('Workflow Level ChecBox');
    return workflow.Workflows_steps.every(
      step =>
        !step.step_required ||
        checkStepRules({item: step, isConnected: isConnected}),
    );
  }

  // const forwardworkflowfun = workflow => {
  //   frwdworkflowfun(workflow);
  // };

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

  const updateSoftCheck = (index, value) => {
    setSoftCheckMap(prevState => ({...prevState, [index]: value}));
  };

  const areAllCompeted = (workflow, index) => {
    if (softRefersh) {
      const softCheckValue =
        workflow.Workflows_steps.filter(step => step?.step_complete === 1)
          .length === workflow.Workflows_steps.length;
      updateSoftCheck(index, softCheckValue);
      return softCheckValue;
    } else {
      updateSoftCheck(index, false);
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
    let softRelaod = areAllRequiredStepsCompleted(workflow);
    setRerender(softRelaod);
  }

  // const forciblyCompletes = key => {
  //   forciblyCompletesFun(key);
  //   setIsforciblyCompletesPrevious(prevState => ({
  //     ...prevState,
  //     [key]: true,
  //   }));
  //   setSoftRefersh(true);
  // };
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

  // React.useEffect(() => {
  //   workflows.forEach(async workflow => {
  //     try {
  //       await getWorkOrderStepsBasedOnWorkflowId(
  //         workflow.work_order_workflow_id,
  //       )
  //         .then(
  //           flag => flag && forciblyCompletes(workflow.work_order_workflow_id),
  //         )
  //         .catch(console.error);
  //     } catch (error) {}
  //   });
  // }, [workflows]);

  // const forciblyCompletesAll = async (wflows, work_order_id, status) => {
  //   let res;
  //   setRequiredStepExistAllModalVisible(false);
  //   wflows.forEach(async workflow => {
  //     if (internetConnection) {
  //       updateAllStepCompleteAsOne(workflow.work_order_workflow_id);
  //     } else {
  //       updateAllStepCompleteAsOne(workflow.work_order_workflow_id);
  //       try {
  //         await workflowUpDateStep(workflow.work_order_workflow_id, 0, 1);
  //       } catch (error) {}
  //     }

  //     getWorkOrderStepsBasedOnWorkflowId(workflow.work_order_workflow_id)
  //       .then(
  //         flag => flag && forciblyCompletes(workflow.work_order_workflow_id),
  //       )
  //       .catch();
  //   });

  //   if (internetConnection) {
  //     await updateOfflineStatus(work_order_id, status);
  //     res = {
  //       success: true,
  //       data: {wrk_ord_nbr: work_order_id, status: status},
  //       reason: '',
  //     };
  //   } else {
  //     res = await wostatusasync(work_order_id, status);
  //     updateOfflineStatus(work_order_id, status);
  //   }
  //   if (res?.success) {
  //     saveUserInLocalStorageAsync(true, 'GOBACKHOME');
  //     saveUserInLocalStorageAsync(status, 'PrevS');
  //     handleWoStatusFun(res);
  //   }
  // };

  const forciblyCompletesAll = async (wflows, work_order_id, status) => {
    let res;
    setRequiredStepExistAllModalVisible(false);

    // Use a for...of loop for proper handling of async operations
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
      } catch (error) {
        console.error(
          `Error processing workflow ${workflow.work_order_workflow_id}:`,
          error,
        );
      }
    }

    try {
      if (internetConnection) {
        // Call wostatusasync in online mode
        res = await wostatusasync(work_order_id, status);

        await updateOfflineStatus(work_order_id, status); // Ensure offline status is updated too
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
    } catch (error) {
      console.error(
        `Error updating work order ${work_order_id} status:`,
        error,
      );
    }
  };

  const savePushInMemoryBoard = workflowIdToUpdate => {
    const updatedWorkflows = workflows.map(workflow => {
      if (
        Math.trunc(workflow.work_order_workflow_id) ===
        Math.trunc(workflowIdToUpdate)
      ) {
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

  // const refreshnewEquipment = equipment => {
  //   refreshnewEquipmentFun(equipment);
  // };

  const fetchWOEquipmentDetails = () => {
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            'SELECT * FROM equipment',
            [],
            async (_, res) => {
              const equipments = [];
              for (let i = 0; i < res.rows.length; i++) {
                equipments.push(res.rows.item(i));
              }

              resolve(equipments);
            },
            (_, error) => {
              reject(error);
            },
          );
        },
        error => {
          reject(error);
        },
        () => {
          // Transaction completed successfully if needed
        },
      );
    });
  };

  const handleCreateButton = item => {
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        sono: Math.trunc(route?.params?.sono),
        jobStatus: route?.params?.jobStatus,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        pageName: 'workflows',
        interfacenumber: route.params.interfacenumber,
        customerDesc: route.params.customerDesc,
        work_order_workflow_id: Math.trunc(item?.work_order_workflow_id) || 0,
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
      const LoginDate = await getUserFromStorageAsync(
        Strings.FORMATTEDLOGINDATE,
      );
      const TechId = await getUserFromStorageAsync(Strings.TECH_ID);

      const workFlowRes = await getModifiedWoByDate(sono);
      await insertOrReplaceBulkObjects(workFlowRes);

      const res = await getWoResponse();
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  };
  console.log('workflows', workflows);
  return (
    <ScrollView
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
                          <View>
                            <TouchableOpacity
                              onPress={() => {
                                setRequiredStepExistModalVisible(true);
                                // setIsReqIt(areAllRequiredStepsCompleted(it));
                                setIsReqWWID(it.work_order_workflow_id);
                                setIsAllRequiredStepsAreDone(
                                  areAllRequiredStepsCompleted(it),
                                );

                                setIsAllNonRequiredStepsAreDone(
                                  areAllNonRequiredStepsCompleted(it),
                                );
                                setWorkflowsCounts(it.work_order_workflow_id);
                              }}
                              // onPress={() => handleCheckbox(item)}
                              // disabled={areAllRequiredStepsCompleted(it)}
                              disabled={softCheckMap[index]}
                              activeOpacity={0.8}>
                              <View style={WorkFlowStyles.checkmarkView}>
                                {softCheckMap[index] ? (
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
                          <View style={{width: (WINDOWHEIGHT * 30) / 100}}>
                            <Text
                              numberOfLines={2}
                              style={WorkFlowStyles.workflownameView(fontSize)}>
                              {it.workflow_name}:
                            </Text>
                          </View>
                          {/* <View>
                          <Text style={WorkFlowStyles.stepsCount}>
                            ({it.work_order_steps?.length})
                          </Text>
                        </View> */}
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
                                    handleCreateButton(it?.Equipments)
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
                                        sono: Math.trunc(route?.params?.sono),
                                        jobStatus: route.params.jobStatus,
                                        custNo: route.params.custNo,
                                        customerName: route.params.customerName,
                                        work_order_workflow_id: Math.trunc(
                                          it?.work_order_workflow_id,
                                        ),
                                        workorder_step_id: 0,
                                        pageName: 'workflows',
                                        interfacenumber:
                                          route.params.interfacenumber,
                                        customerDesc: route.params.customerDesc,
                                        type: 'Add',
                                        // screenName: 'workflows',
                                        // refreshnewEquipment: refreshnewEquipment,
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
                          {/* <Icon
                          name={
                            !expandedLabel.includes(
                              it.work_order_workflow_id,
                            ) === false
                              ? Strings.ARROWUP
                              : Strings.ARROWDOWN
                          }
                          size={IconSizes.LARGE}
                          color={Colors.shadow}
                          style={WorkFlowStyles.iconStyle}
                        /> */}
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
                              <Text style={WorkFlowStyles.descTagTxt(fontSize)}>
                                Tag
                              </Text>
                              <Image
                                source={require('../../assets/Images/addround.png')}
                                style={WorkFlowStyles.tagImg(iconSize)}
                              />
                            </View>
                          </TouchableOpacity>
                        </View>

                        {/* <View>
                        <TouchableOpacity
                          onPress={() => handleDeleteWorkflow(it)}>
                          <Icon
                            name={IconNames.TRASH}
                            size={IconSizes.SEMISMALL}
                            color={Colors.red}
                          />
                        </TouchableOpacity>
                      </View> */}
                      </View>
                    </View>
                    <View
                      pointerEvents={
                        jobStatus === Status.COMPLETED
                          ? Status.NONE
                          : Status.AUTO
                      }>
                      <View style={WorkFlowStyles.tagsView}>
                        {/* {it?.tags?.slice(0, 4).map(tagnames => (
                        <TouchableOpacity
                          onLongPress={() => {
                            handlerLongClick(tagnames);
                            setWorkorderworkflowId(it?.work_order_workflow_id);
                          }}
                          onPress={() => handlerClick(tagnames)}>
                          <View
                            style={WoDetailsStyles.tagNameView}
                            key={tagnames?.id}>
                            <Text
                              style={[
                                WoDetailsStyles.tagnameColorStyle(fontSize),
                                {backgroundColor: tagnames.color},
                              ]}>
                              {tagnames.name && tagnames.name.length > 8
                                ? tagnames.name.substring(0, 8)
                                : tagnames.name || Strings.TAGEMPTY}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      ))} */}
                        {/* {it?.tags?.length > 4 &&
                        !tagViewExpanded[it?.workflow_id] && (
                          <TouchableOpacity onPress={() => toggleExpands(it)}>
                            <Image
                              source={require('../../assets/Images/elipsehorizontal.png')}
                              style={WoDetailsStyles.threedots(iconSize)}
                            />
                          </TouchableOpacity>
                        )} */}

                        <ScrollView
                          contentContainerStyle={{flexGrow: 1}}
                          horizontal={false} // Allows vertical scrolling
                          showsVerticalScrollIndicator={false} // Hide the scroll indicator
                        >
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

                      {/* {tagViewExpanded[it.workflow_id] && it.tags.length > 4 && (
                      <View style={WorkFlowStyles.tagsexpand}>
                        {chunkArray(it.tags.slice(4), 4).map(
                          (chunk, rowIndex) => (
                            <View
                              key={rowIndex}
                              style={WoDetailsStyles.detailsTags}>
                              {chunk.map(tg => (
                                <TouchableOpacity
                                  onLongPress={() => {
                                    handlerLongClick(tg);
                                    setWorkorderworkflowId(
                                      it?.work_order_workflow_id,
                                    );
                                  }}
                                  onPress={() => handlerClick(tg)}>
                                  <View
                                    style={WoDetailsStyles.tagNameView}
                                    key={tg.id}>
                                    <Text
                                      style={[
                                        WoDetailsStyles.tagnameColorStyle(
                                          fontSize,
                                        ),
                                        {backgroundColor: tg.color},
                                      ]}>
                                      {tg.name && tg.name.length > 8
                                        ? tg.name.substring(0, 8)
                                        : tg.name || Strings.TAGEMPTY}
                                    </Text>
                                  </View>
                                </TouchableOpacity>
                              ))}
                              {rowIndex ===
                                chunkArray(it.tags.slice(4), 4).length - 1 && (
                                <TouchableOpacity
                                  onPress={() => toggleExpands(it)}>
                                  <Icon
                                    name={Strings.CHEVRONUPOUTLINE}
                                    size={increaseIconSize(
                                      IconSizes.MEDIUM,
                                      iconSize,
                                    )}
                                    color={Colors.black2}
                                    style={WoDetailsStyles.chevronUpIcon}
                                  />
                                </TouchableOpacity>
                              )}
                            </View>
                          ),
                        )}
                      </View>
                    )} */}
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
                              route={route}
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
                          {it?.Workflows_steps?.map(item => {
                            const hasChildren = item?.children?.length > 0; // Check if there are children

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
                                  marginBottom: 5,
                                }}>
                                {/* Parent Workflow Step */}
                                <TouchableOpacity
                                  // onPress={() =>
                                  //   toggleStep(item?.name, hasChildren)
                                  // }
                                  onPress={
                                    hasChildren
                                      ? () =>
                                          toggleStep(
                                            it?.work_order_workflow_id,
                                            hasChildren,
                                          )
                                      : null
                                  }
                                  disabled={!hasChildren}>
                                  <WorkFlowSteps
                                    // item={item}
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
                                    jobStatus={jobStatus}
                                    it={it}
                                    replaceWorkflowStep={replaceWorkflowStep}
                                    forciblyCompletesFalse={
                                      forciblyCompletesFalse
                                    }
                                    wWfId={it?.work_order_workflow_id}
                                    areAllCompeted={workflow =>
                                      areAllCompeted(workflow, index)
                                    } // Pass index to the function
                                    updateSoftCheck={value =>
                                      updateSoftCheck(index, value)
                                    } // Callback to update state
                                  />
                                </TouchableOpacity>
                                {/* Children Series Steps (Expanded/Collapsed) */}
                                {hasChildren &&
                                  expandedSteps[
                                    item?.work_order_workflow_id
                                  ] && (
                                    <View>
                                      {item?.children.map(childItem => (
                                        <View
                                          key={childItem?.name}
                                          style={{
                                            width: '100%',
                                            alignItems: 'flex-end',
                                            alignSelf: 'flex-end',
                                          }}>
                                          <ChildrenSerisSteps
                                            // item={childItem}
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
                                            wWfId={it?.work_order_workflow_id}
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
                {/* <TouchableOpacity onPress={setCompleteWoFun}>
                  <View style={WorkFlowStyles.cmpltBtnMainView}>
                    <View style={WorkFlowStyles.cmpltBtnSubView}>
                      <Image
                        source={require('../../assets/Images/UnFilledDoc.png')}
                        style={{
                          height: 17,
                          width: 13,
                          marginRight: 5,
                          resizeMode: 'contain',
                        }}
                      />
                      <Text style={WorkFlowStyles.dropdownStatusTxt}>
                        {'Update Work Order Status'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity> */}
                <TouchableOpacity
                  onPress={() =>
                    setWorkFlowStatusModalVisible(!workFlowStatusModalVisible)
                  }>
                  <View style={WorkFlowStyles.cmpltBtnMainView}>
                    <View style={WorkFlowStyles.cmpltBtnSubView}>
                      <Image
                        source={require('../../assets/Images/UnFilledDoc.png')}
                        style={styles.UnFilledDoc(iconSize)}
                      />
                      <Text style={WorkFlowStyles.dropdownStatusTxt(fontSize)}>
                        {'Update Work Order Status'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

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

          {/* <TagModal
            handlecolorModal={() => setColorModalVisible(!ColorModalVisible)}
            ColorModalVisible={ColorModalVisible}
          /> */}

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
              // removeItem={removeItem}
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
});
