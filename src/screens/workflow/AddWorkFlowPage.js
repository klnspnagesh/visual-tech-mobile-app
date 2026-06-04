import React, {useEffect, useRef, useState, useCallback} from 'react';
import {
  View,
  Text,
  Pressable,
  Alert,
  TextInput,
  StyleSheet,
  FlatList,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Modal,
  KeyboardAvoidingViewComponent,
} from 'react-native';
import {KeyboardAvoidingView, KeyboardStickyView} from 'react-native-keyboard-controller';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  SearchDimensions,
} from '../../utils/Values';
import NetInfo from '@react-native-community/netinfo';
import db from '../../sqlDatabase/SqliteMainDb';
import {
  DeleteOfflineCreatedWorkflow,
  DeleteTransactionforWorkFlowDeleteTag,
  deleteWorkFlowAsync,
  insertWorkflowData,
  workflowApiCall,
  WorkFlowlineAdd,
} from '../../services/WorkFlowService';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {
  checkForExistedTransaction,
  insertTransactionFromObject,
  priorityValc,
  UpdateReqBodyInTransactionBasedOnClientId,
  updateWorkOrderWorkflowNoteAndEquipTransactionIfDeleted,
} from '../../sqlDatabase/LocalDbComponents/CommonTransaction';
import DraggableFlatList from 'react-native-draggable-flatlist';
import {
  ADDEQUIPMENT,
  ADD_WORKFLOW_PAGE,
  WINDOWHEIGHT,
  action,
  notesTagsTypes,
  referenceType,
  tableName,
  transactionType,
} from '../../utils/constants';
import { WorkFlowModalStyles } from './WorkFlowModals/WorkFlowModalStyles';
import Colors from '../../utils/Colors';
import DeleteWorkFlowModal from './WorkFlowModals/DeleteWorkFlowModal';
import {
  bulkUpdateUsers,
  deleteRecentViewOnWorkorderWFById,
  deleteWorkorderWorkflowBasedOnId,
  deleteWorkorderWorkflowBasedOnIdTag,
  deleteWorkorderWorkflowsData,
} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import {
  deleteAttachmentsBasedOnWorkOrderWorkflowId,
  deleteNotesBasedOnWorkOrderWorkflowId,
  deleteWorkOrderStepsBasedOnWorkOrderWorkflowId,
  editNotesByWorkOrderWorkflowIdAtWorkflowLevel,
  fetchBasicWorkflowsInfoByServiceOrderId,
  getAttachmentsCountBasedOnWorkOrderWorkflowId,
  getContentNoteBasedOnWOrderWorkflowId,
  getChoiceResultBasedOnWOrderWorkflowId,
  getNoteCountBasedOnWorkOrderWorkflowId,
  updateWorkflowNote,
  getWorkflowEquipmentsOnWorkorderWorkflowId,
  getStepCompleteBasedOnWOrderWorkflowId,
  getMemoryBoardBasedOnWorkOrderWorkflowId,
  getTagBasedOnWorkOrderWorkflowId,
  getWorkflowCompleteOnWorkorderWorkflowId,
} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import WorningCancelDeleteModal from './WorkFlowModals/WorningCancelDeleteModal';
import BulkDeletePreviewModal from './WorkFlowModals/BulkDeletePreviewModal';
import WorningNotSelectedModal from './WorkFlowModals/WorningNotSelectedModal';
import WorkflowSaveLoader from './WorkFlowModals/WorkflowSaveLoader';
import { useFontSize } from '../../components/FontSizeContext';
import WorkflowIsOnWorkOrderModal from './WorkFlowModals/WorkflowIsOnWorkOrderModal';
import AddWorkFlowPageSkeleton from './Skeletons/AddWorkFlowPageSkeleton';
import NotesStyles from '../notes/notesStyles';
import {generateUuidGlobal } from '../../services/Uuid';
import useIsConnected from '../../components/atoms/useIsConnected';
import DeviceInfo from 'react-native-device-info';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { woFlowResponse } from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
} from '../../services/uuidOperations';
import {addWorkflowSummaryFromUuid} from '../../services/WorkFlowServicesDemo';
import Environment from '../../config/Environment';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Search from '../workorder/search/Search';
import { useWorkflowContext } from './WorkflowContext';
import { MathTruncHandler, MathTruncStringHandler } from '../../components/MathTruncHandler';
import ArrowIcon from '../../assets/Images/arrow.svg';
import SaveIcon from '../../assets/Images/save.svg';
import { disableBackButton, enableBackButton } from '../../utils/BackButtonHandler';
import { workflows_test_ids } from '../../utils/AutomationTestId';
import useWorkflowAsyncStore from './WorkflowStore/stores/WorkflowAsyncStore';

import CustomIcon from '../../components/atoms/CustomIcon';
import CommonSyncIcon from '../workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from '../../components/organisms/DataSyncModal';
import WorkflowErrorAlert from './WorkflowErrorAlert';
import CustomTextInputField from '../../components/CustomTextInputField';
import KeyboardDoneOverlay, { hideKeyboardDone, showKeyboardDone } from '../../components/KeyboardDoneOverlay';
import { getWorkOrderAttachments } from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import EquipmentSelectionModal from '../equipment/modals/EquipmentSelectionModal';
import { addEquipmentForNewWorkorderWorkflows, updateEquipmentForExistedWorkorderWorkflows } from '../../services/EquipmentServices';
import Notepad from '../../assets/Images/notepad_wf_fill.svg'
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import { useLoginDetailsStore } from '../../store/globalStore';
import { SubNavigation } from '../../navigation/SubNavigation';
const AddWorkFlowPage = ({ route, navigation, EslintIssues }) => {
  const {
    setWorkorderAttachments
  } = useTabData();

  const batchUpdateWorkflows = useWorkflowAsyncStore(state => state.batchUpdateWorkflows);
  const {fontSize, iconSize} = useFontSize();
  
  const {sono} = route?.params;
  const assignmentId = route?.params?.assignmentId || route?.params?.woObject?.assignmentId || '';
  const [specificWorkFlow, setspecificWorkFlow] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredWorkflows, setFilteredWorkflows] = useState([]);
  const [internetConnection, setinternetConnection] = useState(false);
  const [selectedWorkflows, setselectedWorkFlow] = useState([]);
  const [delworkflowId, setdelWorkflowId] = useState('');
  const [delworkordWrkflowId, setworkordWrkflowId] = useState('');
  const [deleteobj, setdeleteobj] = useState('');
  const [DeleteWorkFlowModalVisible, SetDeleteWorkFlowModalVisible] = useState(false);
  const [previousSelecetedWorkflows, setPreviousSelecetedWorkflows] = useState([]);
  const [newdragarray, setnewdragarray] = useState([]);
  const [willBeRemovedWorkflows, setWillBeRemovedWorkflows] = useState([]);
  const [allSelectedWorkflows, setAllSelectedWorkflows] = useState([]);
  const [isModalVisible, setModalVisible] = useState(false);
  const [isModalVisible2, setModalVisible2] = useState(false);
  const [workflowIsOnWorkOrderModalVisible, setWorkflowIsOnWorkOrderModalVisible] = useState(false);
  const [optinalSelected, setOptinalSelected] = useState(null);
  const [isAddedExist, setisAddedExist] = useState(false);
  const [optDelete, setOptDelete] = useState(null);
  const [spinnerSave, setSpinnerSave] = useState(false);
  const [indicatorLoad, setIndicatorLoad] = useState(false);
  const [trigger, setTrigger] = useState(false);
  const [preNotesEdit, setPreNotesEdit] = useState({});
  const [isArrowDown, setIsArrowDown] = useState(false);
   const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const [workflowErrorsModal , setWorkflowErrorsModal] = useState(false)
  const [workflowErrorData , setWorkFlowErrorData] = useState([])
  const [unSelectingItem, setUnSelectingItem] = useState(false);
  const [openNoteModal, setOpenNoteModal] = useState(false);
  const [equipSelectModal, setEquipSelectModal] = useState(false);
  const [equipmentSelected, setEquipmentSelected] = useState(false);
  const [specificNoteWorkflow, setSpecificNoteWorkflow] = useState({});
  const [bulkDeleteModalVisible, setBulkDeleteModalVisible] = useState(false);
  const [bulkDeleteWorkflows, setBulkDeleteWorkflows] = useState([]);
  const specificEquipWorkflowRef = useRef({});
  const bulkDeleteItemRef = useRef(null);
  const bulkDeleteWorkflowsRef = useRef([]);
  const combinedWorkflowsRef = useRef([]);
  const scrollToBottomRef = useRef(null);
  const isAnyInputFocused = useRef(false);
  const dragOccurredRef = useRef(false);
  const isConnected = useIsConnected();
  const {handleScrollVerticalPostion} = useWorkflowContext();
  

  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });

  useEffect(() => {
    setIndicatorLoad(true);
    const fetchData = async () => {
      const basicInfo = await fetchBasicWorkflowsInfoByServiceOrderId(sono);

      const prev = await getNotesAndAttachmentsInfo(basicInfo);

      setPreviousSelecetedWorkflows(prev);
      combinedWorkflowsRef.current = [...combinedWorkflowsRef.current, ...prev];
      
    };

    fetchData();
    setIndicatorLoad(false);
  }, [sono]);


  useEffect(() => {
    if (trigger) {
      generateUuid();
    }
    setTrigger(false);
  }, [trigger]);

  const generateUuid = async () => {

    let id = await DeviceInfo.getUniqueId();
    if (Platform.OS === 'ios') {
      id = id.replace(/-/g, '');
    }

    const now = new Date();
    const parts = [
      now.getMilliseconds().toString().padStart(3, '0'),
      now.getSeconds().toString().padStart(2, '0'),
      now.getDate().toString().padStart(2, '0'),
      (now.getMonth() + 1).toString().padStart(2, '0'),
      now.getFullYear().toString().slice(-2),
      now.getHours().toString().padStart(2, '0'),
      now.getMinutes().toString().padStart(2, '0'),
    ];

    const timestamp = parts.join('');
    let combined = (timestamp + id).replace(/-/g, '');

    // Ensure exactly 32 characters
    if (combined.length > 32) {
      combined = combined.slice(0, 32);
    } else if (combined.length < 32) {
      const randomDigit = Math.floor(Math.random() * 10);
      combined = combined.padEnd(32, `${randomDigit}`);
    }
    return combined;
  };

  async function getNotesAndAttachmentsInfo(previousSeleceted) {
    return await Promise.all(
      previousSeleceted.map(async item => {
        const { label, work_order_workflow_id, note, workflow_id, selected_equipment, response_workflow_id } = item;
        const [
          notesCount,
          attachmentsCount,
          contentNoteValue,
          choiceResultValue,
          equipmentResultValue,
          stepCompleteValue,
          memoryBoardValue,
          tagValue,
          workflowCompleteValue,
        ] = await Promise.all([
          getNoteCountBasedOnWorkOrderWorkflowId(work_order_workflow_id),
          getAttachmentsCountBasedOnWorkOrderWorkflowId(work_order_workflow_id),
          getContentNoteBasedOnWOrderWorkflowId(work_order_workflow_id),
          getChoiceResultBasedOnWOrderWorkflowId(work_order_workflow_id),
          getWorkflowEquipmentsOnWorkorderWorkflowId(work_order_workflow_id),
          getStepCompleteBasedOnWOrderWorkflowId(work_order_workflow_id),
          getMemoryBoardBasedOnWorkOrderWorkflowId(work_order_workflow_id),
          getTagBasedOnWorkOrderWorkflowId(work_order_workflow_id),
          getWorkflowCompleteOnWorkorderWorkflowId(work_order_workflow_id),
        ]);
        const isAttachContent =
          notesCount > 0 ||
          attachmentsCount > 0 ||
          contentNoteValue ||
          choiceResultValue ||
          stepCompleteValue ||
          memoryBoardValue > 0 ||
          tagValue > 0 ||
          (equipmentResultValue != null &&
            Number(equipmentResultValue) !== 0) ||
          workflowCompleteValue;

        return {
          label,
          work_order_workflow_id,
          note,
          workflow_id,
          isAttachContent,
          equipmentResultValue,
          selected_equipment,
          response_workflow_id,
        };
      }),
    );
  }

  useEffect(() => {
    const fetchData = async () => {
      setisAddedExist(
        previousSelecetedWorkflows.length === 0 &&
        selectedWorkflows.length === 0,
      );

      if (
        !(
          previousSelecetedWorkflows.length === 0 &&
          selectedWorkflows.length === 0
        )
      ) {
        setAllSelectedWorkflows(
          previousSelecetedWorkflows.concat(selectedWorkflows),
        );
      }
      isAddedExist && setAllSelectedWorkflows([]);
    };

    fetchData();
  }, [isAddedExist, previousSelecetedWorkflows, selectedWorkflows]);


  const localdbaddWorkFlows = async () => {
    try {
      setIndicatorLoad(true);
      const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
      db.transaction(function (tx) {
        tx.executeSql(
          'SELECT *, TRIM(workflow_name) AS workflow_name FROM work_Flows WHERE sponsor_id= ? ORDER BY TRIM(workflow_name) COLLATE NOCASE ASC',
          [loggedInSponsor],
          (_, results) => {
            const rows = results.rows;
            const data = [];

            for (let i = 0; i < rows.length; i++) {
              data.push(rows.item(i));
            }
            setspecificWorkFlow(data);
            setFilteredWorkflows(data);
          },
          (tx, error) => {
            return false;
          },
        );
      });
    } catch (error) {
    } finally {
      setIndicatorLoad(false);
    }
  };

  const DeleteWorkFlows = useCallback(async () => {
    if (internetConnection) {
      await deleteWorkFlowAsync(delworkflowId, delworkordWrkflowId, sono);
    }
    const res = await deleteWorkorderWorkflowsData(delworkordWrkflowId);

    if (res) {
      Alert.alert(Strings.DELETESUCCESS);
      SetDeleteWorkFlowModalVisible(false);
    }
  }, [delworkflowId, delworkordWrkflowId, internetConnection, sono]);

  const getSpecificWorkFlows = useCallback(async () => {
    setIndicatorLoad(true);
    const res = await localdbaddWorkFlows();
    const filteredSet = new Set(res.data.workflow);
    setspecificWorkFlow(Array.from(filteredSet));
    setFilteredWorkflows(Array.from(filteredSet));
    setIndicatorLoad(false);
  }, []);

  useEffect(() => {
    getSpecificWorkFlows();
  }, [getSpecificWorkFlows]);



  const handleLineNumberUpdate = async (newdragarray) => {
    if (Array.isArray(newdragarray) && newdragarray.length > 0) {
      const mappedlineArr = newdragarray.map((it, index) => ({
        wo_workflow_id: parseInt(it.work_order_workflow_id),
        line_number: index + 1,
      }));

      const inputObj = {
        wo_workflow_id_and_line_number_array: mappedlineArr,
      };
      const uuid = await generateUuidGlobal();
      await WorkFlowlineAdd(inputObj, uuid);
    }
  };

  const handleScrollStorage = async position => {
    const savedState = await getUserFromStorageAsync(
      'WORKFLOW_SCROLL_POSITIONS',
    );
    let handleHeaderData;

    if (savedState) {
      if (Object.hasOwn(savedState, sono)) {
        handleHeaderData = {
          ...savedState,
          [sono]: {
            ...savedState?.[sono],
            scrollPostion: position,
          },
        };
      } else {
        handleHeaderData = {
          ...savedState,
          [sono]: {
            scrollPostion: position,
          },
        };
      }
    } else {
      handleHeaderData = { [sono]: { scrollPostion: position } };
    }
    await saveUserInLocalStorageAsync(
      handleHeaderData,
      'WORKFLOW_SCROLL_POSITIONS',
    );
    handleScrollVerticalPostion(position);
  };

  const PostWorkFlows = async () => {
    try {
    let  hasErrors = [];
      await handleScrollStorage(0);
      const user = useLoginDetailsStore.getState()?.[Strings.EMPID];

      // 1️⃣ Collect workflow IDs to remove
      const removeIds = willBeRemovedWorkflows?.map(
        (w) => MathTruncStringHandler(w.work_order_workflow_id)
      );

      // 2️⃣ Handle removal operations (DB cleanup / sync)
      // const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const removalPromises = willBeRemovedWorkflows.map(async (workflow, index) => {
        const uuidNO = await generateUuidGlobal();
        await forEachRemoveWorkflows(workflow, uuidNO);
      });
      await Promise.all(removalPromises);

      // 3️⃣ Prepare selected workflows for posting
      // const workFlowArr = selectedWorkflows.map((option) => ({
      //   workflow: option.workflow_id,
      //   note: option.workflow_name,
      //   label: option.workflow_name,
      // }));

      // 4️⃣ Post workflows (online/offline logic)
  try {
    // 4️⃣ Post workflows
    let newWorkflowIds = [];
    let workflowResponse = null;
    if (isConnected) {
      const result = await insertData(selectedWorkflows, sono, user);
      newWorkflowIds = result?.newWorkflowIds || [];
       hasErrors = result?.hasErrors || false;
       workflowResponse = result?.response || null;
    } else {
      const result = await insertDataOffline(selectedWorkflows, sono, user);
      newWorkflowIds = result?.newWorkflowIds || [];
      workflowResponse = result?.response || null;
    }
    if (newWorkflowIds.length > 0 || removeIds.length > 0) {
      const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
        getWoStatsBasedOnId(MathTruncStringHandler(sono), {
        workflow: true,
        ...(removeIds.length > 0 && { attachment: true }),
      });
    }
    // 5️⃣ Batch update
    await batchUpdateWorkflows({ sono, newWorkflowIds, preNotesEdit, combinedLineData: newdragarray, removeIds, assignmentId });
    if(selectedWorkflows?.length > 0){
      await addEquipmentForNewWorkorderWorkflows(combinedWorkflowsRef.current, workflowResponse, sono, assignmentId);
    }
    await updateEquipmentForExistedWorkorderWorkflows(combinedWorkflowsRef.current, sono, assignmentId, route?.params?.custNo);
    handleLineNumberUpdate(newdragarray);
  } catch (error) {
    console.error("❌ Error inside PostWorkFlows main block:>>>>>>", error);
  }

      setSpinnerSave(false);
    } catch (error) {
      console.error("Error in PostWorkFlows:", error);
      setSpinnerSave(false);
    }
  };


  const insertData = async (
    selOptions,
    wono,
    _user,
  ) => {
    const techcode = useLoginDetailsStore.getState()?.[Strings.EMPID];
    const filteredLines = combinedWorkflowsRef.current
      .filter(item => item.work_order_workflow_id && item.line_number)
      .map(item => ({
        work_order_workflow_id: item.work_order_workflow_id,
        line_number: item.line_number,
      }));

    bulkUpdateUsers(filteredLines);
    return new Promise(async (resolve, reject) => {
      try {
        const requestUrl =
          Environment.ninePackUrl +
          '/workorder_workflow/addWorkflowSumamryUuid';
        let request_body = {
          device_local_db_id: 2,
          device_id: 12,
          action: 'post',
          uuid: await generateUuidGlobal(),
          reference_type: notesTagsTypes.work_order_work_flow,
          data: {
            workorder_id: MathTruncHandler(wono),
            workflows: [],
            line_numbers: [],
          },
        };
        for (const lines of filteredLines) {
          const lines_object = {
            work_order_workflow_id: lines.work_order_workflow_id,
            line_number: lines?.line_number,
          };
          request_body.data.line_numbers.push(lines_object);
        }

        // Add workflows
        for (const data of selOptions) {
          const workflow_object = {
            workflow: data.workflow_id,
            label: data.workflow_name,
            note: data.note ?? '',
            line_number: data.line_number,
          };
          request_body.data.workflows.push(workflow_object);
        }
          let hasErrors = false;
          let response
        if (request_body?.data?.workflows.length > 0) {
          request_body.device_local_db_id = 0;
          let newWorkflowIds = [];
          
          if (isConnected) {
            response = await workflowApiCall(
              request_body,
              request_body?.uuid,
              isConnected,
            );
            hasErrors = response?.workflow?.workflowErrors?.length > 0;
            newWorkflowIds = response?.workflow?.workflowData.map(
              wf => wf.WoWorkflow?.work_order_workflow_id,
            );
            resolve({ newWorkflowIds, hasErrors, response });
            if (response?.success) {
                const result = await insertWorkflowData( 
                  response?.workflow?.workflowData,
                  response?.workflow?.workflowData,
                );
                // resolve({ result, newWorkflowIds });
              } else {
              reject('Workflow API failed');
            }
          } else {
            const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
              const result = await addWorkflowSummaryFromUuid(
                request_body,
                { id: techcode, sponsor: loggedInSponsor },
                wono,
                selOptions,
              );

            newWorkflowIds = result?.workflowData?.map(
              wf => wf.WoWorkflow?.work_order_workflow_id,
            );
            resolve({ result, newWorkflowIds });
          }
        } else {
          resolve({ result: null, newWorkflowIds: [] });
        }
        if (hasErrors) {
          setSpinnerSave(false)
          setWorkFlowErrorData(response?.workflow);
          setWorkflowErrorsModal(true);
          return
        } else {
          navigation.goBack();
          setSpinnerSave(false);
        }
      } catch (error) {
        console.error(error, 'pjiu40yijegrgye4>>>>>>>')
        reject(error);
      }
    });
  };

  const insertDataOffline = async (
    selOptions,
    wono,
    _user,
  ) => {
    try{
    const techcode = useLoginDetailsStore.getState()?.[Strings.EMPID];
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const filteredLines = combinedWorkflowsRef.current
      .filter(item => (item.work_order_workflow_id || item?.uuid_id) && item.line_number)
      .map(item => ({
        work_order_workflow_id: item?.work_order_workflow_id || item?.uuid_id,
        line_number: item.line_number,
      }));

    bulkUpdateUsers(filteredLines);

    for (let i = 0; i < combinedWorkflowsRef.current?.length; i++) {
      const wflowId =
        combinedWorkflowsRef.current[i]?.work_order_workflow_id ||
        combinedWorkflowsRef.current[i]?.uuid_id;

      const transaction = await checkForExistedTransaction(wflowId);
      if (transaction !== null) {
        const transaction_data = {
          ...transaction,
          data: {
            ...transaction?.data,
            line_numbers: transaction?.data?.line_numbers
              ?.filter(item => item?.work_order_workflow_id === wflowId)
              ?.map(item => ({
                ...item,
                line_number: combinedWorkflowsRef.current[i]?.line_number,
              })),
            workflows: transaction?.data?.workflows?.map((wf, idx) => {
              if (idx === 0) {
                return {
                  ...wf,
                  line_number: combinedWorkflowsRef.current[i]?.line_number,
                };
              }
              return wf; // keep other workflows unchanged
            }),
          },
        };

        await UpdateReqBodyInTransactionBasedOnClientId(wflowId,JSON.stringify(transaction_data));
      }else{
        // empty
      }
    }

    return new Promise(async (resolve, reject) => {
      try {
        let newWorkflowIds = [];
        let result = {};
        const requestUrl =
          Environment.ninePackUrl +
          '/workorder_workflow/addWorkflowSumamryUuid';
        for (const data of selOptions) {
          let request_body = {
            device_local_db_id: 2,
            device_id: referenceType?.device_id,
            action: action?.POST,
            uuid: await generateUuidGlobal(), // or use data?.uuid_id if needed
            reference_type: referenceType?.WORK_FLOW,
            data: {
              workorder_id: wono,
              workflows: [],
              line_numbers: [],
            },
          };
          // Add line numbers for the current workflow
          for (const lines of filteredLines) {
            const lines_object = {
              work_order_workflow_id: lines.work_order_workflow_id,
              line_number: lines?.line_number,
            };

            request_body.data.line_numbers.push(lines_object);
          }

          // Add the current workflow to request_body
          const workflow_object = {
            workflow: data?.workflow_id,
            label: data?.workflow_name,
            note: data?.note,
            line_number: data?.line_number,
          };
          request_body.data.workflows.push(workflow_object);
          let transData;

          const transaction_object = {
            table_name: tableName?.work_order_workflow,
            transaction_type: transactionType.TYPE_ADD,
            server_sync: false,
            client_id: data?.uuid_id,
            request_uri: requestUrl,
            transaction_data: JSON.stringify(request_body),
            priority: priorityValc(transactionType.TYPE_ADD),
          }
          const transactionResultId = await insertTransactionFromObject(transaction_object, null);
          request_body = {
            ...request_body,
            transaction_id: transactionResultId,
          };
          
          try {
             result = await addWorkflowSummaryFromUuid(
              request_body,
              { id: techcode, sponsor: sponsor_id },
              sono,
              selOptions,
            );
            const woWfIds = result?.workflowData?.map((i)=> i?.work_order_workflow_id)
            newWorkflowIds = [...newWorkflowIds, ...woWfIds]
          } catch (err) {
            reject(err);
          }
        }
        navigation.goBack();
        setSpinnerSave(false);
        resolve({newWorkflowIds, response: result});
      } catch (error) {
        reject(error);
      }
    });
  }catch(err){
  }
  };

  const forEachRemoveWorkflows = useCallback(
    async (rec, uuidNo) => {
      try {
        const {
          workflow_id: rawWorkflowId,
          work_order_workflow_id: rawWorkOrderWorkflowId,
          equipmentResultValue,
        } = rec || {};

        if (!rawWorkflowId || !rawWorkOrderWorkflowId) {
          return;
        }

        const workflow_id = MathTruncStringHandler(rawWorkflowId);
        const work_order_workflow_id = MathTruncStringHandler(rawWorkOrderWorkflowId);

        deleteWorkFlowAsync(
          workflow_id,
          work_order_workflow_id,
          sono,
          uuidNo,
          isConnected,
        );

         DeleteOfflineCreatedWorkflow(
          workflow_id,
          sono,
          work_order_workflow_id,
        );

         DeleteTransactionforWorkFlowDeleteTag(work_order_workflow_id);

         updateWorkOrderWorkflowNoteAndEquipTransactionIfDeleted(work_order_workflow_id);

        // Attachments and notes rely on a subquery against work_order_workflow_step,
        // so they must complete before steps are deleted.
        await Promise.all([
          deleteAttachmentsBasedOnWorkOrderWorkflowId(
            work_order_workflow_id,
            notesTagsTypes.work_order_step,
          ),
          deleteNotesBasedOnWorkOrderWorkflowId(
            work_order_workflow_id,
            notesTagsTypes.work_order_step,
          ),
        ]).catch(_error => { });

        await Promise.all([
          deleteWorkOrderStepsBasedOnWorkOrderWorkflowId(
            work_order_workflow_id,
          ),
          deleteWorkorderWorkflowBasedOnId(
            work_order_workflow_id,
            equipmentResultValue,
            sono,
          ),
          deleteWorkorderWorkflowBasedOnIdTag(work_order_workflow_id),
          deleteRecentViewOnWorkorderWFById(work_order_workflow_id)
        ]).catch(_error => { });
      } catch (error) {
        // Optionally handle/log the error here
      } finally {
        const attachmentsList = await getWorkOrderAttachments(sono,notesTagsTypes.work_order);
        setWorkorderAttachments(attachmentsList);
      }
    },
    [internetConnection, sono],
  );

  const handleButtonClick = async () => {
    const dragOccurred = dragOccurredRef.current;
    const foundRecords = combinedWorkflowsRef.current?.filter(
      workflow =>
        workflow.type === 'selected' ||
        preNotesEdit.hasOwnProperty(
          workflow.work_order_workflow_id?.toString(),
        ),
    );
    setModalVisible2(
      !dragOccurred &&
      selectedWorkflows.length === 0 &&
      willBeRemovedWorkflows.length === 0 &&
      foundRecords?.length === 0 &&
      !equipmentSelected
    );

    if (
      dragOccurred ||
      selectedWorkflows.length !== 0 ||
      willBeRemovedWorkflows.length !== 0 ||
      foundRecords?.length !== 0 ||
      equipmentSelected
    ) {
      setSpinnerSave(true);
      if (foundRecords?.length !== 0) {
        performActionIfRecordsFound();
      }
      await PostWorkFlows();
    }
    dragOccurredRef.current = false;
    return;
  };

  const performActionIfRecordsFound = () => {
    const foundRecords = combinedWorkflowsRef.current?.filter(
      workflow =>
        workflow.type === 'selected' ||
        preNotesEdit.hasOwnProperty(
          workflow.work_order_workflow_id?.toString(),
        ),
    );
    if (foundRecords?.length > 0) {
      foundRecords.forEach(workflow => {
        const noteValue = getNotes(workflow?.work_order_workflow_id);
        if (noteValue !== null && noteValue !== undefined) {
          try {
            editNotesByWorkOrderWorkflowIdAtWorkflowLevel(
              workflow.work_order_workflow_id,
              noteValue,
              route?.params?.sono,
            );
            updateWorkflowNote(
              route?.params?.sono,
              workflow.work_order_workflow_id,
              noteValue,
              true //hasWoWfId
            );
          } catch (error) { }
        } else {
          /* empty */
        }
      });
    }
  };


  const handleDeleteWorkflow = async it => {
    setdeleteobj(it);
    setdelWorkflowId(it.workflow_id);
    setworkordWrkflowId(it.work_order_workflow_id);
    SetDeleteWorkFlowModalVisible(true, deleteobj);
  };

  EslintIssues && handleDeleteWorkflow;

  const handleOptionSelect = async opt => {
    const option = {
      ...opt,
      uuid_id: await generateUuidGlobal(),
      type: 'selected',
      line_number: combinedWorkflowsRef.current.length + 1,
    };
    
    combinedWorkflowsRef.current.push(option);

    combinedWorkflowsRef.current = combinedWorkflowsRef.current.map(
      (workflow, index) => ({
        ...workflow,
        line_number: index + 1,
      }),
    );
    setselectedWorkFlow(prevSelectedWorkflows => [
      ...prevSelectedWorkflows,
      option,
    ]);

    
    setWorkflowIsOnWorkOrderModalVisible(false);
  };

  const handleSearchQueryChange = query => {
    setSearchQuery(query);
    const trimmedQuery = query.trim().toLowerCase();
    const filteredOptions = trimmedQuery
      ? specificWorkFlow.filter(option =>
        option?.workflow_name?.toLowerCase().includes(trimmedQuery),
      )
      : specificWorkFlow;
    setFilteredWorkflows(filteredOptions);
  };

  function filterWorkflowById(workflowList, _targetId, uuid_id, combinedList) {
    // Filter the workflowList based on uuid_id
    const filterLock = workflowList.filter(
      workflow => workflow.uuid_id !== uuid_id,
    );

    // Filter the combinedList based on uuid_id
    const target = combinedList.filter(
      workflow => workflow.uuid_id !== uuid_id,
    );
    // Update the selectedWorkFlow state with the filtered workflowList
    setselectedWorkFlow(filterLock);

    // Update combinedWorkflowsRef with the filtered combinedList
    combinedWorkflowsRef.current = target;
    setUnSelectingItem(true);
    
  }
  const takeAction = useCallback(
    action => {
      if (action === 'DELETE') {
        removeWorkflows(optDelete, combinedWorkflowsRef.current);
      }
      setModalVisible(false);
    },
    [optDelete, removeWorkflows],
  );

  const worningBeforeDeleteWorkflow = useCallback(opt => {
    setOptDelete(opt);
    setModalVisible(true);
  }, []);

  const getRecursiveWorkflowsToDelete = useCallback(item => {
    const all = combinedWorkflowsRef.current;
    const result = [item];
    const visited = new Set([parseInt(item.work_order_workflow_id, 10)]);
    const queue = [parseInt(item.work_order_workflow_id, 10)];
    while (queue.length > 0) {
      const currentId = queue.shift();
      all.forEach(wf => {
        const respId = parseInt(wf.response_workflow_id, 10);
        const wfId = parseInt(wf.work_order_workflow_id, 10);
        if (respId && respId === currentId && !visited.has(wfId)) {
          visited.add(wfId);
          result.push(wf);
          queue.push(wfId);
        }
      });
    }
    return result;
  }, []);

  const confirmBulkDelete = useCallback(() => {
    const workflowsToDelete = bulkDeleteWorkflowsRef.current;
    setBulkDeleteModalVisible(false);
    bulkDeleteItemRef.current = null;
    bulkDeleteWorkflowsRef.current = [];
    if (!workflowsToDelete.length) return;

    const idsToRemove = new Set(
      workflowsToDelete.map(wf => MathTruncHandler(wf.work_order_workflow_id)),
    );

    const remaining = combinedWorkflowsRef.current
      .filter(wf => !idsToRemove.has(MathTruncHandler(wf.work_order_workflow_id)))
      .map((wf, index) => ({ ...wf, line_number: index + 1 }));

    combinedWorkflowsRef.current = remaining;
    setPreviousSelecetedWorkflows(remaining);
    setUnSelectingItem(true);
    setWillBeRemovedWorkflows(prev => [...prev, ...workflowsToDelete]);
  }, []);

  const removeWorkflows = useCallback((rec, combined) => {
    // Filter out the workflow to be removed
    const deletedWFArr = combined
      .filter(
        item =>
          MathTruncHandler(item?.work_order_workflow_id) !==
          MathTruncHandler(rec?.work_order_workflow_id),
      )
      .map((item, index) => ({
        ...item,
        line_number: index + 1,
      }));
    // Find the removed workflows
    const removedWorkflowsArr = combinedWorkflowsRef.current.filter(
      item =>
        MathTruncHandler(item?.work_order_workflow_id) ===
        MathTruncHandler(rec?.work_order_workflow_id),
    );

    // Update the combinedWorkflowsRef
    combinedWorkflowsRef.current = deletedWFArr;
    setPreviousSelecetedWorkflows(deletedWFArr);
    
    setUnSelectingItem(true);
    // Update any other states if necessary
    setWillBeRemovedWorkflows(prev => [...prev, ...removedWorkflowsArr]);
  }, []);
  const addNoteToWorkflow2 = (_workflowId, note, flag, uuidid) => {
    combinedWorkflowsRef.current = combinedWorkflowsRef.current.map(
      (workflow, index) => ({
        ...workflow,
        line_number: index + 1,
        ...(workflow.uuid_id === uuidid && {
          [flag ? 'notes' : 'note']: note,
        }),
      }),
    );
    const updater = flag ? setPreviousSelecetedWorkflows : setselectedWorkFlow;
    updater(prevWorkflows => {
      return prevWorkflows.map(workflow => {
        if (workflow.uuid_id === uuidid) {
          return {
            ...workflow,
            [flag ? 'notes' : 'note']: note,
          };
        }
        return workflow;
      });
    });
    editNotesByWorkOrderWorkflowIdAtWorkflowLevel(_workflowId, note, sono);
    updateWorkflowNote(sono, _workflowId, note);
  };

  

  async function updateNotes(workOrderWorkflowId, newNotes) {
    setPreNotesEdit(prev => ({
      ...prev,
      [workOrderWorkflowId]: newNotes,
    }));
  }
  function getNotes(workOrderWorkflowId) {
    return preNotesEdit[workOrderWorkflowId];
  }

  function updateNotesByWorkflowId(workOrderWorkflowId, newNotes) {
    updateNotes(workOrderWorkflowId, newNotes);
    combinedWorkflowsRef.current = combinedWorkflowsRef.current.map(
      (workflow, index) => ({
        ...workflow,
        line_number: index + 1,
        ...(MathTruncHandler(workflow.work_order_workflow_id) ===
          MathTruncHandler(workOrderWorkflowId) && {
          note: newNotes,
        }),
      }),
    );

    setPreviousSelecetedWorkflows(prevWorkflows =>
      prevWorkflows.map(workflow =>
        MathTruncHandler(workflow.work_order_workflow_id) ===
          MathTruncHandler(workOrderWorkflowId)
          ? { ...workflow, note: newNotes }
          : workflow,
      ),
    );
  }

  const renderWoAddItem = ({ item }) => (
    <Pressable
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      onPress={async () => {
        if (existById(item?.workflow_id)) {
          setOptinalSelected(item);
          setWorkflowIsOnWorkOrderModalVisible(
            !workflowIsOnWorkOrderModalVisible,
          );
          setTrigger(!trigger);
        } else {
          handleOptionSelect(item);
          setTrigger(!trigger);
        }
      }}
      key={item.workflow_name}
      style={WorkFlowModalStyles.checkboxContainer}>
      <View style={styles.addIconView}>
        <Icon
          name={'add'}
          size={increaseIconSize(IconSizes.SMALL, iconSize)}
          color={Colors.black}
          style={WorkFlowModalStyles.tickmark}
        />
      </View>
      <View style={WorkFlowModalStyles.nameandcheckBoxView}>
        <Text style={styles.optionworkflowName(fontSize)}>
          {item?.workflow_name}
        </Text>
      </View>
    </Pressable>
  );

  const renderItem = ({ item, drag, isActive }) => {
    const hasWorkOrderId = !!item?.work_order_workflow_id;
    const isAttached = item?.isAttachContent;

    const onDelete = () => {
      if (hasWorkOrderId) {
        const recursive = getRecursiveWorkflowsToDelete(item);
        if (recursive.length > 1) {
          bulkDeleteItemRef.current = item;
          bulkDeleteWorkflowsRef.current = recursive;
          setBulkDeleteWorkflows(recursive);
          setBulkDeleteModalVisible(true);
        } else {
          return !isAttached
            ? removeWorkflows(item, combinedWorkflowsRef?.current)
            : worningBeforeDeleteWorkflow(item);
        }
      } else {
        return filterWorkflowById(
          selectedWorkflows,
          item?.workflow_id,
          item?.uuid_id,
          combinedWorkflowsRef.current
        );
      }
    };

    const equipDropdownPress = () => {
      specificEquipWorkflowRef.current = item || {};
      SubNavigation({
        to: ADDEQUIPMENT,
        navigation: navigation,
        params: {
          sono: 0,
          custNo: route?.params?.custNo,
          customerName: route?.params?.customerName,
          work_order_workflow_id: 0,
          workorder_step_id: 0,
          pageName: ADD_WORKFLOW_PAGE,
          type: 'Add',
          assignmentId: 0,
          handleEquipSelectionInAddWorkflow: handleEquipSelection
        },
      });
    }

    const openAddEditNoteModal = () => {
      setSpecificNoteWorkflow(item);
      setOpenNoteModal(true);
    }

    const handleRemoveEquipment = () => {
      try {
        const updatedItem = { ...item, selected_equipment: {} }
        const existedWorkflows = combinedWorkflowsRef.current;
        const updated = existedWorkflows?.map(wf => {
          const isMatch = wf?.uuid_id
            ? wf.uuid_id === item?.uuid_id
            : wf?.work_order_workflow_id ===
            item?.work_order_workflow_id;
          return isMatch
            ? updatedItem
            : wf
        });
        // item.selected_equipment = {};
        combinedWorkflowsRef.current = updated;
        setEquipmentSelected(false);
        setTimeout(() => setEquipmentSelected(true), 0);
      } catch (err) {
      }
    }

    const onNoteChange = newNote => {
      if (hasWorkOrderId) {
        updateNotesByWorkflowId(item.work_order_workflow_id, newNote);
      } else {
        addNoteToWorkflow2(item?.workflow_id, newNote, false, item?.uuid_id);
      }
    };

    const removeNote = () => {
      handleAddEditNote('', item);
    }

    const labelText = hasWorkOrderId ? item?.label : item?.workflow_name;
    const iconColor = hasWorkOrderId ? (isAttached ? '#C5C5C5' : 'black') : 'black';
    const trashIconStyle = hasWorkOrderId ? styles.trashblur : styles.trashnoblur;
    const labelStyle = hasWorkOrderId
      ? styles.labeltxt(isAttached, fontSize)
      : styles.selectedopts(fontSize);

    return (
      <Pressable
        onLongPress={drag}
        disabled={isActive}
        style={{ backgroundColor: isActive ? 'gray' : 'white' }}
      >
        <View style={styles.selectedWorkflowCard}>
          <View style={styles.mapSelectedworkflows}>
            <View style={styles.findByIdView}>
              <Pressable
                accessible={true}
                accessibilityLabel={'workflowDelete'}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                onPress={onDelete}
              >
                <Icon
                  name="trash"
                  size={increaseIconSize(IconSizes.SMALL, iconSize)}
                  color={iconColor}
                  style={trashIconStyle}
                />
              </Pressable>
              {/* <View> */}
                <Text key={labelText} style={labelStyle}>
                  {labelText}
                </Text>
              {/* </View> */}
            </View>
            <View style={styles.inputNoteNoblur}>
              {/* <CustomTextInputField 
           multiline={true}
            placeholder={item?.note ? item?.note : 'Input Note'}
            placeholderTextColor={!hasWorkOrderId ? Colors.TXTINPT : undefined}
            value={item?.note}
            onChangeText={onNoteChange}
            onFocus={()=> {isAnyInputFocused.current = true;
                if (Platform.OS === 'ios') {
                  showKeyboardDone();
                }
            }}
            onBlur={()=> hideKeyboardDone()}
          /> */}
              {/* <TextInput
            style={{
              marginLeft: 16,
              marginRight: 10,
              borderRadius: 7,
              borderWidth: 0.5,
              // height: Math.max(
              //   40,
              //   5 + inputHeights[item?.workflow_id] || 40,
              // ),
              padding: 10,
              justifyContent: 'center',
              // marginBottom: hasWorkOrderId ? 5 : 0,
              color: hasWorkOrderId ? Colors.black : undefined,
            }}
            multiline={true}
            placeholder={item?.note ? item?.note : 'Input Note'}
            placeholderTextColor={!hasWorkOrderId ? Colors.TXTINPT : undefined}
            value={item?.note}
            onChangeText={onNoteChange}
            onFocus={()=> {isAnyInputFocused.current = true;
                if (Platform.OS === 'ios') {
                  showKeyboardDone();
                }
            }}
            onBlur={()=> hideKeyboardDone()}
          />  */}
              <View style={styles.dropdownContainer}>
                <Pressable
                  style={{ flex: 1 }}
                  onPress={equipDropdownPress}
                >
                  <TextInput
                    style={styles.inputSearchStyle(fontSize)}
                    placeholder={'Select Equipment'}
                    placeholderTextColor={Colors.black}
                    value={Object.keys(item?.selected_equipment || {})?.length > 0
                      ? `${item?.selected_equipment?.equipment_type}/${item?.selected_equipment?.manufacturer_code}`
                      : ''
                    }
                    editable={false}
                    pointerEvents="none"
                  />
                </Pressable>
                {Object.keys(item?.selected_equipment || {})?.length > 0 && (
                  <Pressable
                    onPress={() => handleRemoveEquipment()}
                    // disabled={true}
                    style={{ alignItems: 'flex-end', padding: 8 }}>
                    <Icon
                      name={'trash'}
                      color={Colors.black2}
                      size={increaseFontSize(IconSizes.VERYSMALL, iconSize)}
                    />
                  </Pressable>
                )}
                {/* <Pressable
                      // onPress={dropDownHandler}
                      disabled={true}
                      style={{ marginRight: 4 }}>
                      <Icon
                        name={Strings.ARROWDOWN}
                        color={Colors.black2}
                        size={increaseFontSize(IconSizes.VERYSMALL, iconSize)}
                      />
                    </Pressable> */}

              </View>
                <View style={{width: 22,height: 22}}>
              {!item?.note && (
                  <Pressable onPress={openAddEditNoteModal}>
                    <Notepad
                      width={22}
                      height={22}
                    />
                  </Pressable>
              )}
                </View>
            </View>
          </View>
          {item?.note && (
            <View style={styles.entireNoteView}>

              <Text style={styles.noteText(fontSize)}>
                {item?.note}
              </Text>

              <View style={styles.editNoteIcons}>
                <Pressable onPress={openAddEditNoteModal}>
                  <Icon
                    name="pencil"
                    size={increaseIconSize(IconSizes.SMALL, iconSize)}
                  />
                </Pressable>
                <Pressable onPress={removeNote}>
                  <Icon
                    name="trash"
                    size={increaseIconSize(IconSizes.SMALL, iconSize)}
                  />
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Pressable>
    );
  };


  const onDragEnd = ({ data }) => {
    const updatedData = data.map((item, index) => ({
      ...item,
      line_number: index + 1,
    }));
    const newSelectedWorkflows = updatedData.filter(
      item => item.type === 'selected',
    );
    setselectedWorkFlow(newSelectedWorkflows);
    combinedWorkflowsRef.current = updatedData;
    setnewdragarray(updatedData);

    dragOccurredRef.current = true;
    
  };

  const existById = workflowId => {
    return combinedWorkflowsRef.current.some(
      workflow => workflow.workflow_id === workflowId,
    );
  };
  

  const handleEndReached = () => {
    setIsArrowDown(true);
  };

  const handleScroll = event => {
    const currentOffset = event.nativeEvent.contentOffset.y;
    const isScrollingUp = currentOffset > previousOffset;
    isArrowDown && setIsArrowDown(isScrollingUp);
    previousOffset = currentOffset;
  };

  let previousOffset = 0;
 const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}
const handleBackButton = () => {
  if (spinnerSave) {
    disableBackButton(navigation);
  } else {
    enableBackButton(navigation);
    navigation.goBack();
  }
}
const HandleWrkflwErrClose = () => {
  navigation.goBack();
  setWorkflowErrorsModal(false)
}

  const handleEquipSelection = (item) => {
    const existedWorkflows = combinedWorkflowsRef.current;
    const updated = existedWorkflows?.map(wf => {
      const isMatch = wf?.uuid_id
        ? wf.uuid_id === specificEquipWorkflowRef?.current?.uuid_id
        : wf?.work_order_workflow_id ===
        specificEquipWorkflowRef?.current?.work_order_workflow_id;
      return isMatch
        ? {
          ...wf,
          selected_equipment: item
        }
        : wf
    });
    // setselectedWorkFlow(updated)
    specificEquipWorkflowRef.current = {};
    combinedWorkflowsRef.current = updated;
    setEquipmentSelected(false);
    setTimeout(() => setEquipmentSelected(true), 0);
  };

  const closeEquipSelectionModal = () => {
    setEquipSelectModal(false);
  };

  const closeAddEditNoteModal = () => {
    setSpecificNoteWorkflow({});
   setOpenNoteModal(false);
  }

  const handleAddEditNote = (newNote, item) => {
    const hasWorkOrderId = item?.work_order_workflow_id;
    if (hasWorkOrderId) {
      updateNotesByWorkflowId(item.work_order_workflow_id, newNote);
    } else {
      addNoteToWorkflow2(item?.workflow_id, newNote, false, item?.uuid_id);
    }
    setOpenNoteModal(false);
  };

  return (
    <View style={styles.mainView}>
  <KeyboardAvoidingView style={{ flex: 1 }} behavior={'padding'} keyboardVerticalOffset={10} >
      {!indicatorLoad ? (
        <View style={{ flex: 1, }}>
              <View style={styles.subView}>
                {/* LEFT ICONS */}
                <View style={styles.leftIcons}>
                  <Pressable
                    testID={workflows_test_ids.add_workflows_button}
                    accessible={true}
                    accessibilityLabel={workflows_test_ids.add_workflows_button}
                    disabled={spinnerSave}
                    onPress={handleBackButton}
                  >
                    <View style={{ opacity: spinnerSave ? 0.2 : 1 }}>
                      <ArrowIcon width={26} height={26} />
                    </View>
                  </Pressable>

                  {!isConnected && <CommonSyncIcon
                    SyncErrorMsgModal={handleSyncPress}
                  />}   
                </View>

                 
            <View style={styles.addworkflowView}>
              <Text style={styles.addworkflowtext(fontSize)}>Add Workflow</Text>
            </View>
            {!spinnerSave ? (
              <View style={{ width: 25, marginRight: 3 }}>
                {specificWorkFlow?.length > 0 && (
                  <Pressable testID={workflows_test_ids.workflow_save} accessible={true} accessibilityLabel={workflows_test_ids.workflow_save} onPress={handleButtonClick}>
                    <SaveIcon width={26} height={26} />
                  </Pressable>
                )}
              </View>
            ) : (
              <View style={{ width: 28 }}>
                <WorkflowSaveLoader />
              </View>
            )}
          </View>
          <View
            style={[NotesStyles.bottomLine, { borderBottomColor: Colors.blue7 }]}
          />
          {specificWorkFlow?.length > 0 && (
            <View>
              <View style={styles.contentView}>
                <Text style={styles.contentText1(fontSize)}>
                  Please select which work you would like to see. The workflow
                  will display below.
                </Text>
              </View>
              <View>
                <Search
                  onChangeText={handleSearchQueryChange}
                  placeholder={Strings.SEARCH}
                  value={searchQuery}
                  borderWidth={1}
                  borderColor={Colors.gray4}
                  elevation={5}
                  width={SearchDimensions.WIDTH98}
                  height={SearchDimensions.HEIGHT}
                  backgroundColor={Colors.white}
                  inputStyle={{
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    fontSize: 15,
                    height: 42,
                    // marginLeft: 5,
                  }}
                  borderBottomWidth={4}
                  borderBottomColor={Colors.shadowColor}
                  isIconVisible={true}
                />
              </View>
            </View>
          )}
          <View style={{flex:1}}>
            
                     {/* FlatList Section */}
  <View style={{ flex: combinedWorkflowsRef.current.length > 0 ? 0.5 : 1 }}>
    <FlatList
      data={filteredWorkflows}
      renderItem={renderWoAddItem}
      keyExtractor={(item, index) => item?.workflow_id?.toString() || index.toString()}
      onEndReached={handleEndReached}
      onEndReachedThreshold={0.5}
      onScroll={handleScroll}
      style={{marginBottom:8}}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled={true}
      ListEmptyComponent={() => (
        <Text style={{ textAlign: 'center', padding: 20 }}>
          {specificWorkFlow?.length > 0 && filteredWorkflows.length === 0 ? Strings.NOWORKFLOWSMATCH : Strings.NOWORKFLOW }
        </Text>
      )}
    />
  </View>
                 
  {combinedWorkflowsRef?.current?.length > 0 && (
    <View style={{flex:0.5}}>
        <View style={styles.workflowName}>
      <View style={styles.workflowNameSub}>
        <Text style={styles.workflownametxt(fontSize)}>
          Workflow Name:
        </Text>
      </View>
      <View style={styles.noteTitle}>
        <Text style={styles.workflownametxt(fontSize)}>
          Equipment:
        </Text>
      </View>
        </View>
      <DraggableFlatList
        ref={scrollToBottomRef}
        data={combinedWorkflowsRef.current}
        renderItem={renderItem}
        keyExtractor={(item, _index) =>
          item.work_order_workflow_id
            ? item.work_order_workflow_id.toString()
            : item?.uuid_id.toString()
        }        
        onDragEnd={onDragEnd}
        keyboardShouldPersistTaps="handled"
        // automaticallyAdjustKeyboardInsets={true}
        style={{marginBottom:30}}
        // contentContainerStyle={{paddingBottom: 0 }}
        onContentSizeChange={(contentWidth, contentHeight) => {
            if(unSelectingItem){
              setUnSelectingItem(false);
              isAnyInputFocused.current = false;
              return;
            } else if (isAnyInputFocused.current) {
              return;
            }
            scrollToBottomRef?.current?.scrollToOffset({
            offset: contentHeight + WINDOWHEIGHT * 0.06,
            animated: true,
            });
        }}
      />
      </View>
  )}
              
            </View>
          
        </View>
      ) : (
        <View style={styles.displayMoreWf}>
          <AddWorkFlowPageSkeleton />
        </View>
      )}
      </KeyboardAvoidingView>
      <KeyboardDoneOverlay/>
      {spinnerSave && (<Modal
      visible={spinnerSave}     
      transparent
            >
              <View></View>
               </Modal>)}
      <DeleteWorkFlowModal
        handleDeleteWorkFlowModal={() => SetDeleteWorkFlowModalVisible(false)}
        handleDeleteWorkflowCloseModal={DeleteWorkFlowModalVisible}
        DeleteWorkFlowsFun={DeleteWorkFlows}
        navigation={navigation}
        workflow={delworkflowId}
        delobject={deleteobj}
        route={route}
      />
     
      <WorningCancelDeleteModal
        isVisible={isModalVisible}
        onClose={() => {
          setModalVisible(!isModalVisible);
          setSpinnerSave(false);
        }}
        navigation={navigation}
        takeAction={takeAction}
      />
      <WorningNotSelectedModal
        isVisible={isModalVisible2}
        onClose={() => {
          setModalVisible2(false);
          setSpinnerSave(false);
        }}
        navigation={navigation}
      />
    
      <WorkflowIsOnWorkOrderModal
        isVisible={workflowIsOnWorkOrderModalVisible}
        onClose={() => {
          setWorkflowIsOnWorkOrderModalVisible(false);
          setSpinnerSave(false);
        }}
        navigation={navigation}
        optinalSelected={optinalSelected}
        handleOptionSelect={handleOptionSelect}
      />
      {spinnerSave && !isModalVisible2 && (<Modal
        visible={spinnerSave}
        transparent
      >
        <View></View>
      </Modal>)}
       {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={closeSyncErrorModal}
        handleModal={DataSyncModalVisible}
      />}
     { workflowErrorsModal &&  <WorkflowErrorAlert 
      visible ={workflowErrorsModal}
      title = {"Workflows Couldnot Found"}
      message = {workflowErrorData}
       onClose = {HandleWrkflwErrClose}
      />}
      {equipSelectModal && <EquipmentSelectionModal
        visible={equipSelectModal}
        onClose={closeEquipSelectionModal}
        customerId={route?.params?.custNo}
        handleEquipSelection={handleEquipSelection}
      />}
      <BulkDeletePreviewModal
        visible={bulkDeleteModalVisible}
        workflows={bulkDeleteWorkflows}
        onCancel={() => {
          setBulkDeleteModalVisible(false);
          bulkDeleteItemRef.current = null;
        }}
        onConfirm={confirmBulkDelete}
      />
      {openNoteModal && (<AddEditNoteNewModal
        NoteModalVisible={openNoteModal}
        handleNoteModal={closeAddEditNoteModal}
        isAddWorkflowNotes={true}
        handleinstantNotePush={(text)=>handleAddEditNote(text,specificNoteWorkflow)}
        item={{
          note: specificNoteWorkflow?.note
        }}
        isEdited={Boolean(specificNoteWorkflow?.note)}
      />)}
    </View>
  );
};

export default AddWorkFlowPage;

const styles = StyleSheet.create({
  displayMoreWf: {
    backgroundColor: Colors.searchbgColor,
    borderRadius: 4,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteTitle: {width: '45%'},
  workflowNameSub: {width: '55%'},
  workflowName: {flexDirection: 'row', width: '100%', alignSelf: 'center'},
  previousSelecetedInputBlur: {width: '50%',justifyContent:'center'},
  inputNoteNoblur: {flex: 1, flexDirection: 'row', justifyContent:'center',alignItems: 'center', paddingHorizontal: 4, marginTop: 4, },
  findByIdView: {flexDirection: 'row', flex: 1.2, alignItems:'center'},
  mapSelectedworkflows: {flexDirection: 'row', width: '100%',marginBottom:10,alignItems: 'center',},
  labeltxt: (isAttachContent, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    // letterSpacing: 0.5,
    position: 'relative',
    color: isAttachContent ? '#C5C5C5' : Colors.Icon_black,
    // marginTop: 8,
    marginLeft: 5,
    flex: 1, 
    // marginBottom: 10,
  }),
  leftIcons: {
  flexDirection: 'row',
  alignItems: 'center',
  marginLeft: 5,
},

  trashblur: {marginTop: 0},
  selectedopts: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    letterSpacing: 0.5,
    color: Colors.Icon_black,
    // marginTop: 8,
    marginLeft: 5,
    flex: 1,
  }),
  trashnoblur: {marginTop: 0},
  workflownametxt: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: 0.5,
    color: Colors.black3,
    marginLeft: 18,
    marginTop: 1,
  }),
  optionworkflowName: fontSize => ({
    width: '95%',
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.5,
    color: Colors.black3,
    marginTop: 1,
  }),
  addIconView: {paddingLeft: 15, paddingRight: 3},
  contentText1: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.2,
    paddingHorizontal: 2,
  }),
  contentView: {padding: 5},
  addworkflowtext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: 'black',
  }),
  addworkflowView: {
    marginTop: 1,

    justifyContent: 'center',
    alignItems: 'center',
  },
  subView: {flexDirection: 'row', justifyContent: 'space-between', padding: 5,},
  mainView: {flex: 1, backgroundColor: Colors.white},
  dropdownContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginRight: 8,
    borderWidth: 1,
    borderColor: Colors.D2D6D3,
    borderRadius: 8,
    backgroundColor: Colors.white,
    height: 40,
    // marginLeft: 4,
  },
  inputSearchStyle: (fontSize, handleDropdown, isLabelRequired) => ({
    flex: 1,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
  textAlign: 'center',       // ← add this
    textAlignVertical: 'center',
    maxHeight: 40,
}),
  entireNoteView: {
    position: 'relative',
    marginLeft: 8,
    padding: 4,
    paddingRight: 56
  },
  noteText: (fontSize) => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
  }),
  editNoteIcons: {
    position: 'absolute',
    right: 4,
    top: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectedWorkflowCard: {
    flex: 1,
    paddingHorizontal: 5,
    borderWidth: 0.5,
    borderRadius: 4,
    marginBottom: 2,
    padding: 2,
    borderColor: Colors.D2D6D3,
    marginHorizontal: 2
  },
      
});
