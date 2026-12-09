import React, {useEffect, useRef, useState, useCallback} from 'react';
import {
  View,
  Text,
  Pressable,
  Alert,
  StyleSheet,
  Platform,
  Modal,
} from 'react-native';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme, BodySurface, useThemeColors} from '../../theme';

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
  deletePendingTransactionsForWorkflows,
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
  fetchWorkflowChildMap,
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
  getNestedStepIdsOutsideWorkflow,
  deleteAttachmentsBasedOnStepIds,
  deleteNotesBasedOnStepIds,
  deleteWorkOrderStepsByIds,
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
import {addWorkflowSummaryFromUuid} from '../../services/WorkFlowServicesDemo';
import {PARENT_NOT_SYNCED} from '../../services/OfflineIdResolver';
import {processStepInstructionAttachments} from '../../services/AttachmentServices';
import Environment from '../../config/Environment';
import { MathTruncHandler, MathTruncStringHandler } from '../../components/MathTruncHandler';
import ArrowIcon from '../../assets/Images/arrow.svg';
import SaveIcon from '../../assets/Images/save.svg';
import { disableBackButton, enableBackButton } from '../../utils/BackButtonHandler';
import { modal_test_ids, workflows_test_ids } from '../../utils/AutomationTestId';
import useWorkflowAsyncStore from './WorkflowStore/stores/WorkflowAsyncStore';

import CommonSyncIcon from '../workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from '../../components/organisms/DataSyncModal';
import WorkflowErrorAlert from './WorkflowErrorAlert';
import { getWorkOrderAttachments } from '../../sqlDatabase/LocalDbComponents/DbAttachments';
// Attachments are now synced after login - no need for individual sync calls
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import EquipmentSelectionModal from '../equipment/modals/EquipmentSelectionModal';
import { addEquipmentForNewWorkorderWorkflows, updateEquipmentForExistedWorkorderWorkflows } from '../../services/EquipmentServices';
import Notepad from '../../assets/Images/notepad_wf_fill.svg'
import EditPencil from '../../assets/Images/EditPencil.svg'
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import { useLoginDetailsStore } from '../../store/globalStore';
import { SubNavigation } from '../../navigation/SubNavigation';
import FolderMultiSelectDropdown from './WorkFlowModals/FolderMultiSelectDropdown';
import useAddWorkflowSelectionStore from './WorkFlowModals/AddWorkflowSelectionStore';
import EquipmentAddIcon from '../../assets/Images/EquipAdd.svg';
import AddIconSvg from '../../assets/Images/AddIcon.svg';
import EquipmentEditIcon from '../../assets/Images/EqptEdit.svg';
import EquipinfoIcon from '../../assets/Images/EqptInfo.svg';
import EquipInfoModal from '../equipment/modals/EquipInfoModal';
import { moderateScale, responsiveFont, scale } from '../../utils/Responsive';
import { WorkFlowStyles } from './WorkFlowStyles';
import KeyboardDoneOverlay from '../../components/KeyboardDoneOverlay';
import DynamicButton from '../../components/DynamicButton';
import DynamicButtonGroup from '../../components/molecules/DynamicButtonGroup';
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import EditMainIcon from '../../assets/Images/EditPencil.svg';
import { WORK_ORDER_PARENT, workflowReferenceTypes, getActiveWorkflowParent } from './WorkflowParent';
import useWorkflowParentClaim from './useWorkflowParentClaim';
import AiWorkflowMark, { aiWorkflowName } from '../../components/AiTroubleshoot/AiWorkflowMark';
import { getAllowedWorkflowIds, insertWorkFlowlistFn } from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { showGlobalToast } from '../../utils/GlobalToast';
import { ESTIMATE_CHILD_OFFLINE_MESSAGE } from '../../services/EstimateService';
import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { ADD_WORKFLOW_TOUR_ID, ADD_WORKFLOW_WALKTHROUGH_STEPS } from './AddWorkFlowPageWalkthrough';

// Registers a selected-workflow row as a page tour target. Each row needs its
// own hook (a tour ref holds one element), so the wrapper is a component; it is
// a plain block child of the list cell, so the row lays out as before. Every
// row gets it (registering nothing unless it is the first) so the tree stays
// the same as rows move.
const SelectedRowTourTarget = ({ isFirst, children }) => {
  const tourRef = useWalkthroughTarget(isFirst ? ADD_WORKFLOW_TOUR_ID : null, 'row');
  return <View ref={tourRef} collapsable={false}>{children}</View>;
};
const AddWorkFlowPage = ({ route, navigation, EslintIssues }) => {
  const {
    setWorkorderAttachments
  } = useTabData();

  const batchUpdateWorkflows = useWorkflowAsyncStore(state => state.batchUpdateWorkflows);
  const {
    combinedWorkflows,
    willBeRemovedWorkflows,
    preNotesEdit,
    init: initWorkflowStore,
    applyFolderChanges: storeApplyFolderChanges,
    removeByUuids: storeRemoveByUuids,
    removeByWoWfIds: storeRemoveByWoWfIds,
    updateNote: storeUpdateNote,
    updateNoteByUuid: storeUpdateNoteByUuid,
    updateEquipment: storeUpdateEquipment,
    reorder: storeReorder,
    clear: storeClear,
    getFolderCounts,
    getSelectedWorkflows,
  } = useAddWorkflowSelectionStore();
  const {fontSize} = useFontSize();
  // The page and its cards are the tenant's body colour, as web
  // (--bodycolor); BodySurface repaints the text and icons on it.
  const themeColors = useThemeColors();
  
  const {sono} = route?.params;
  // Work order (default) or estimate (opened from an estimate's Workflows tab): this page
  // owns the active parent while focused, as WorkFlow.js does (WorkflowParent.js)
  const workflowParent = useWorkflowParentClaim(route?.params?.parent ?? WORK_ORDER_PARENT);
  const isEstimate = workflowParent.kind === 'estimate';
  const assignmentId = route?.params?.assignmentId || route?.params?.woObject?.assignmentId || '';
  const [specificWorkFlow, setspecificWorkFlow] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredWorkflows, setFilteredWorkflows] = useState([]);
  const [internetConnection, setinternetConnection] = useState(false);
  const [delworkflowId, setdelWorkflowId] = useState('');
  const [delworkordWrkflowId, setworkordWrkflowId] = useState('');
  const [deleteobj, setdeleteobj] = useState('');
  const [DeleteWorkFlowModalVisible, SetDeleteWorkFlowModalVisible] = useState(false);
  const [isModalVisible, setModalVisible] = useState(false);
  const [isModalVisible2, setModalVisible2] = useState(false);
  const [workflowIsOnWorkOrderModalVisible, setWorkflowIsOnWorkOrderModalVisible] = useState(false);
  const [optinalSelected, setOptinalSelected] = useState(null);
  const [optDelete, setOptDelete] = useState(null);
  const [spinnerSave, setSpinnerSave] = useState(false);
  const [isFolderDropdownOpen, setIsFolderDropdownOpen] = useState(false);
  const [indicatorLoad, setIndicatorLoad] = useState(false);
  const [trigger, setTrigger] = useState(false);
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const [workflowErrorsModal, setWorkflowErrorsModal] = useState(false);
  const [workflowErrorData, setWorkFlowErrorData] = useState([]);
  const [unSelectingItem, setUnSelectingItem] = useState(false);
  const [openNoteModal, setOpenNoteModal] = useState(false);
  const [equipSelectModal, setEquipSelectModal] = useState(false);
  const [equipmentSelected, setEquipmentSelected] = useState(false);
  const [specificNoteWorkflow, setSpecificNoteWorkflow] = useState({});
  const [bulkDeleteModalVisible, setBulkDeleteModalVisible] = useState(false);
  const [bulkDeleteWorkflows, setBulkDeleteWorkflows] = useState([]);
  const [eqptInfoModalVisible, setEqptInfoModalVisible] = useState(false);
  const [selectedEquipInfo, setSelectedEquipInfo] = useState(null);
  const [shouldAutoOpenDropdown, setShouldAutoOpenDropdown] = useState(false);
  const [collapsedItems, setCollapsedItems] = useState({});
  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const dropdownCountsInitialized = useRef(false);
  const specificEquipWorkflowRef = useRef({});
  const bulkDeleteItemRef = useRef(null);
  const bulkDeleteWorkflowsRef = useRef([]);
  const folderDropdownRef = useRef(null);
  const scrollToBottomRef = useRef(null);
  const isAnyInputFocused = useRef(false);
  const dragOccurredRef = useRef(false);
  const isConnected = useIsConnected();
  const backTourRef = useWalkthroughTarget(ADD_WORKFLOW_TOUR_ID, 'back');
  const addTourRef = useWalkthroughTarget(ADD_WORKFLOW_TOUR_ID, 'add');
  const searchTourRef = useWalkthroughTarget(ADD_WORKFLOW_TOUR_ID, 'search');
  const selectedTourRef = useWalkthroughTarget(ADD_WORKFLOW_TOUR_ID, 'selected');
  

  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });

  useEffect(() => {
    setIndicatorLoad(true);
    const fetchData = async () => {
      const basicInfo = await fetchBasicWorkflowsInfoByServiceOrderId(sono);

      // Build childId→parentId map from step choice_result so WFs with a null
      // response_workflow_id (created before the DB fix) still resolve correctly.
      const childMap = await fetchWorkflowChildMap(sono);
      const patchedInfo = basicInfo.map(wf => {
        const respId = wf.response_workflow_id;
        const needsPatch = !respId || respId === 'null' || String(respId) === '0' || Number(respId) < 1;
        if (needsPatch) {
          const parentId = childMap[String(wf.work_order_workflow_id)];
          if (parentId) return { ...wf, response_workflow_id: parentId };
        }
        return wf;
      });

      const prev = await getNotesAndAttachmentsInfo(patchedInfo);

      initWorkflowStore(prev);

      if (prev.length === 0) {
        setShouldAutoOpenDropdown(true);
      }
    };

    fetchData();
    setIndicatorLoad(false);
  }, [sono]);

  useEffect(() => () => storeClear(), []);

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
          workflowCompleteValue;

        return {
          label,
          work_order_workflow_id,
          note,
          workflow_id,
          isAttachContent,
          equipmentResultValue,
          selected_equipment,
          initialSelectedEquipId: selected_equipment?.equipment_id ?? null,
          response_workflow_id,
        };
      }),
    );
  }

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
            // Narrowed to the user's team workflows when the role asks for it (null = all).
            getAllowedWorkflowIds()
              .catch(() => null)
              .then(allowedIds => {
                const visible = allowedIds
                  ? data.filter(wf => allowedIds.has(Number(wf.workflow_id)))
                  : data;
                setspecificWorkFlow(visible);
                setFilteredWorkflows(visible);
              });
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
    await localdbaddWorkFlows();
  }, []);

  useEffect(() => {
    getSpecificWorkFlows();
  }, [getSpecificWorkFlows]);

  useEffect(() => {
    if (shouldAutoOpenDropdown && specificWorkFlow.length > 0) {
      folderDropdownRef.current?.openDropdown();
      setShouldAutoOpenDropdown(false);
    }
  }, [shouldAutoOpenDropdown, specificWorkFlow.length]);

  useEffect(() => {
    if (dropdownCountsInitialized.current || combinedWorkflows.length === 0) return;
    dropdownCountsInitialized.current = true;
    folderDropdownRef.current?.initializeCounts(getFolderCounts());
  }, [combinedWorkflows]);

  const handleLineNumberUpdate = async (newdragarray) => {
    if (Array.isArray(newdragarray) && newdragarray.length > 0) {
      const mappedlineArr = newdragarray
        .map((it, index) => ({
          wo_workflow_id: Number(it.work_order_workflow_id),
          uuid_id: it.uuid_id,
          raw_id: it.work_order_workflow_id,
          line_number: index + 1,
        }))
        .filter(row =>
          Number.isSafeInteger(row.wo_workflow_id) &&
          row.wo_workflow_id > 0 &&
          String(row.raw_id) !== String(row.uuid_id),
        )
        .map(({ wo_workflow_id, line_number }) => ({ wo_workflow_id, line_number }));
      if (mappedlineArr.length === 0) return;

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
  };

  const PostWorkFlows = async (overrideSelectedWorkflows = null) => {
    // Estimate changes are saved online only (the offline path below queues work order uploads)
    if (isEstimate && !isConnected) {
      showGlobalToast(ESTIMATE_CHILD_OFFLINE_MESSAGE);
      setSpinnerSave(false);
      return;
    }
    const workflowsToPost = overrideSelectedWorkflows ?? getSelectedWorkflows();
    const workflowsSnapshot = useAddWorkflowSelectionStore.getState().combinedWorkflows;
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
    let postedOnline = false;
    if (isConnected) {
      try {
        const result = await insertData(workflowsToPost, sono, user);
        newWorkflowIds = result?.newWorkflowIds || [];
        hasErrors = result?.hasErrors || false;
        workflowResponse = result?.response || null;
        postedOnline = true;
      } catch (error) {
        if (error?.code !== PARENT_NOT_SYNCED) {
          throw error;
        }
      }
    }
    if (!postedOnline) {
      const result = await insertDataOffline(workflowsToPost, sono, user);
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
    await batchUpdateWorkflows({ sono, newWorkflowIds, preNotesEdit, combinedLineData: workflowsSnapshot, removeIds, assignmentId });
    if(workflowsToPost?.length > 0){
      await addEquipmentForNewWorkorderWorkflows(workflowsSnapshot, workflowResponse, sono, assignmentId);
    }
    await updateEquipmentForExistedWorkorderWorkflows(workflowsSnapshot, sono, assignmentId, route?.params?.custNo);
    if (dragOccurredRef.current) handleLineNumberUpdate(workflowsSnapshot);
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
    const latestWorkflows = useAddWorkflowSelectionStore.getState().combinedWorkflows;
    const filteredLines = latestWorkflows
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
          reference_type: workflowReferenceTypes().workflow,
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
            newWorkflowIds = response?.workflow?.workflowData?.map(
              wf => wf.WoWorkflow?.work_order_workflow_id,
            );
            if (response?.success) {
                const result = await insertWorkflowData(
                  response?.workflow?.workflowData,
                  response?.workflow?.workflowData,
                );
                // Download attachments before resolving so batchUpdateWorkflows
                // reads them from SQLite and populates the store automatically.
                try {
                  const newStepIds = [];
                  for (const wf of (response?.workflow?.workflowData ?? [])) {
                    for (const step of (wf?.Steps ?? [])) {
                      const stepId = step?.workflow_step_id;
                      if (stepId) {
                        newStepIds.push({ workflow_step_id: stepId });
                      }
                    }
                  }
                  if (newStepIds.length > 0) {
                    await processStepInstructionAttachments(newStepIds);
                  }
                } catch {}
                resolve({ newWorkflowIds, hasErrors, response });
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
    const offlineWorkflows = useAddWorkflowSelectionStore.getState().combinedWorkflows;
    const filteredLines = offlineWorkflows
      .filter(item => (item.work_order_workflow_id || item?.uuid_id) && item.line_number)
      .map(item => ({
        work_order_workflow_id: item?.work_order_workflow_id || item?.uuid_id,
        line_number: item.line_number,
      }));

    bulkUpdateUsers(filteredLines);

    for (let i = 0; i < offlineWorkflows.length; i++) {
      const wflowId =
        offlineWorkflows[i]?.work_order_workflow_id ||
        offlineWorkflows[i]?.uuid_id;

      const transaction = await checkForExistedTransaction(wflowId);
      if (transaction !== null) {
        const transaction_data = {
          ...transaction,
          data: {
            ...transaction?.data,
            // The queued add carries its own position on workflows[0]. Its own offline id in
            // line_numbers made the server reject the whole add (it doesn't exist there yet).
            line_numbers: [],
            workflows: transaction?.data?.workflows?.map((wf, idx) => {
              if (idx === 0) {
                return {
                  ...wf,
                  line_number: offlineWorkflows[i]?.line_number,
                };
              }
              return wf;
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
        // Workflows added here aren't on the server yet, so their offline ids can't go in
        // line_numbers (the server rejects the whole add); their position is on workflows[].
        const addingIds = new Set(selOptions.map(option => String(option?.uuid_id)));
        const queuedLines = filteredLines.filter(
          line => !addingIds.has(String(line.work_order_workflow_id)),
        );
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
          for (const lines of queuedLines) {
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
            newWorkflowIds = [...newWorkflowIds, ...(woWfIds ?? [])]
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


        const nestedStepIds = await getNestedStepIdsOutsideWorkflow(
          work_order_workflow_id,
        ).catch(_error => []);

        await deletePendingTransactionsForWorkflows([work_order_workflow_id], nestedStepIds);

        // Attachments and notes rely on a subquery against work_order_workflow_step,
        // so they must complete before steps are deleted.
        await Promise.all([
          deleteAttachmentsBasedOnWorkOrderWorkflowId(
            work_order_workflow_id,
            workflowReferenceTypes().step,
          ),
          deleteNotesBasedOnWorkOrderWorkflowId(
            work_order_workflow_id,
            workflowReferenceTypes().step,
            sono
          ),
          ...(nestedStepIds.length > 0
            ? [
                deleteAttachmentsBasedOnStepIds(nestedStepIds, workflowReferenceTypes().step),
                deleteNotesBasedOnStepIds(nestedStepIds, workflowReferenceTypes().step, sono),
              ]
            : []),
        ]).catch(_error => { });

        await Promise.all([
          deleteWorkOrderStepsBasedOnWorkOrderWorkflowId(
            work_order_workflow_id,
          ),
          deleteWorkOrderStepsByIds(nestedStepIds),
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
        const attachmentsList = await getWorkOrderAttachments(sono,workflowReferenceTypes().parent);
        setWorkorderAttachments(attachmentsList);
      }
    },
    [internetConnection, sono],
  );

  const handleButtonClick = async () => {
    const dragOccurred = dragOccurredRef.current;
    const foundRecords = combinedWorkflows?.filter(
      workflow =>
        workflow.type === 'selected' ||
        Object.hasOwn(preNotesEdit, workflow.work_order_workflow_id?.toString() ?? ''),
    );
    const selectedWorkflows = getSelectedWorkflows();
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
    const foundRecords = combinedWorkflows?.filter(
      workflow =>
        workflow.type === 'selected' ||
        Object.hasOwn(preNotesEdit, workflow.work_order_workflow_id?.toString() ?? ''),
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
      line_number: 0,
    };
    useAddWorkflowSelectionStore.getState().addWorkflows([option]);
    setWorkflowIsOnWorkOrderModalVisible(false);
  };

  const handleFolderSave = async (selectedItems) => {
    const workflowItems = (selectedItems ?? []).filter(item => item.id?.startsWith('wf_'));
    if (workflowItems.length === 0) {
      setModalVisible2(true);
      return;
    }
    const toAdd = [];
    const uuidsToRemove = new Set();
    const woWfIdsToRemove = new Set();
    let batchSeq = 0;
    const current = useAddWorkflowSelectionStore.getState().combinedWorkflows;

    for (const item of workflowItems) {
      const workflowId = parseInt(item.id.replace('wf_', ''), 10);
      let workflow = specificWorkFlow.find(wf => wf.workflow_id === workflowId);
      // Listed by the server but not yet in this device's own list (an
      // AI-generated workflow is never pushed there): added from the list's
      // entry, and kept locally so later lookups of it find it.
      // When the list is team-restricted the dropdown only offers allowed workflows,
      // so an id missing from the (already filtered) local list is not added.
      if (!workflow && item.name && !(await getAllowedWorkflowIds())) {
        workflow = {
          workflow_id: workflowId,
          workflow_name: item.name,
          sponsor_id: useLoginDetailsStore.getState()?.[Strings.SPONSOR],
          note: '',
        };
        insertWorkFlowlistFn([workflow]);
      }
      if (!workflow) continue;

      const existingItems = current.filter(wf => wf.workflow_id === workflowId);
      const alreadyInList = existingItems.length;
      const desiredCount = item.count || 1;
      const numToAdd = Math.max(0, desiredCount - alreadyInList);
      const numToRemove = Math.max(0, alreadyInList - desiredCount);

      if (numToRemove > 0) {
        const newlySelected = existingItems.filter(wf => !wf.work_order_workflow_id);
        const prevSaved = existingItems.filter(wf => wf.work_order_workflow_id);
        const numFromNew = Math.min(numToRemove, newlySelected.length);
        newlySelected.slice(0, numFromNew).forEach(wf => { if (wf.uuid_id) uuidsToRemove.add(wf.uuid_id); });
        prevSaved.slice(0, numToRemove - numFromNew).forEach(wf => woWfIdsToRemove.add(String(wf.work_order_workflow_id)));
      }

      for (let i = 0; i < numToAdd; i++) {
        const baseUuid = await generateUuidGlobal();
        const seq = batchSeq++;
        const uuid_id = seq === 0 ? baseUuid : baseUuid.slice(0, 28) + String(seq).padStart(4, '0');
        toAdd.push({ ...workflow, uuid_id, type: 'selected', line_number: 0 });
      }
    }

    const hasChanges = toAdd.length > 0 || uuidsToRemove.size > 0 || woWfIdsToRemove.size > 0;
    if (!hasChanges) return;

    storeApplyFolderChanges({ toAdd, uuidsToRemove, woWfIdsToRemove });

    if (uuidsToRemove.size > 0 || woWfIdsToRemove.size > 0) {
      setUnSelectingItem(true);
    }
  };

  const handleDropdownItemDeleted = useCallback((id, count) => {
    const workflowId = parseInt(id.replace('wf_', ''), 10);
    const all = useAddWorkflowSelectionStore.getState().combinedWorkflows;
    const matching = all.filter(wf => wf.workflow_id === workflowId);
    const newlySelected = matching.filter(wf => !wf.work_order_workflow_id);
    const prevSaved = matching.filter(wf => wf.work_order_workflow_id);
    const numToRemove = Math.min(count, matching.length);
    const numFromNew = Math.min(numToRemove, newlySelected.length);
    const uuidsToRemove = new Set(newlySelected.slice(0, numFromNew).map(wf => wf.uuid_id));
    const woWfIdsToRemove = new Set(prevSaved.slice(0, numToRemove - numFromNew).map(wf => String(wf.work_order_workflow_id)));
    if (uuidsToRemove.size === 0 && woWfIdsToRemove.size === 0) return;
    storeApplyFolderChanges({ toAdd: [], uuidsToRemove, woWfIdsToRemove });
    setUnSelectingItem(true);
  }, [storeApplyFolderChanges]);

  function filterWorkflowById(targetId, uuid_id) {
    storeRemoveByUuids(new Set([uuid_id]));
    folderDropdownRef.current?.removeItem('wf_' + targetId);
    setUnSelectingItem(true);
  }

  const takeAction = useCallback(
    action => {
      if (action === 'DELETE') {
        removeWorkflows(optDelete);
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
    const all = combinedWorkflows;
    const result = [item];
    const startId = String(item.work_order_workflow_id);
    const visited = new Set([startId]);
    const queue = [startId];
    while (queue.length > 0) {
      const currentId = queue.shift();
      all.forEach(wf => {
        const respId = wf.response_workflow_id;
        const wfId = String(wf.work_order_workflow_id);
        if (respId && String(respId) !== '0' && String(respId) !== 'null' && String(respId) === currentId && !visited.has(wfId)) {
          visited.add(wfId);
          result.push(wf);
          queue.push(wfId);
        }
      });
    }
    return result;
  }, [combinedWorkflows]);

  const confirmBulkDelete = useCallback(() => {
    const workflowsToDelete = bulkDeleteWorkflowsRef.current;
    setBulkDeleteModalVisible(false);
    bulkDeleteItemRef.current = null;
    bulkDeleteWorkflowsRef.current = [];
    if (!workflowsToDelete.length) return;
    const woWfIdSet = new Set(
      workflowsToDelete.map(wf => String(wf.work_order_workflow_id)),
    );
    storeRemoveByWoWfIds(woWfIdSet);
    // Sync the folder dropdown counts for every deleted WF (parent + automation children)
    workflowsToDelete.forEach(wf => {
      folderDropdownRef.current?.removeItem('wf_' + wf.workflow_id);
    });
    setUnSelectingItem(true);
  }, [storeRemoveByWoWfIds]);

  const removeWorkflows = useCallback((rec) => {
    storeRemoveByWoWfIds(new Set([String(rec.work_order_workflow_id)]));
    folderDropdownRef.current?.removeItem('wf_' + rec.workflow_id);
    setUnSelectingItem(true);
  }, [storeRemoveByWoWfIds]);
  const addNoteToWorkflow2 = (_workflowId, note, _flag, uuidid) => {
    storeUpdateNoteByUuid(uuidid, note);
    editNotesByWorkOrderWorkflowIdAtWorkflowLevel(_workflowId, note, sono);
    updateWorkflowNote(sono, _workflowId, note);
  };

  function getNotes(workOrderWorkflowId) {
    return useAddWorkflowSelectionStore.getState().preNotesEdit[String(workOrderWorkflowId)];
  }

  function updateNotesByWorkflowId(workOrderWorkflowId, newNotes) {
    storeUpdateNote(workOrderWorkflowId, newNotes);
  }

  const renderItem = ({ item, drag, isActive }) => {
    const itemKey = item?.work_order_workflow_id || item?.uuid_id;
    const isCollapsed = collapsedItems[itemKey] || false;
    const toggleCollapsed = () =>
      setCollapsedItems(prev => ({ ...prev, [itemKey]: !prev[itemKey] }));

    const hasWorkOrderId = !!item?.work_order_workflow_id;
    const isAttached =
      item?.isAttachContent ||
      // !!item?.note ||
      Object.keys(item?.selected_equipment || {}).length > 0;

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
            ? removeWorkflows(item)
            : worningBeforeDeleteWorkflow(item);
        }
      } else {
        return filterWorkflowById(item?.workflow_id, item?.uuid_id);
      }
    };

    const equipDropdownPress = () => {
      specificEquipWorkflowRef.current = item || {};
      SubNavigation({
        to: ADDEQUIPMENT,
        navigation: navigation,
        params: {
          parent: getActiveWorkflowParent(), // work order or estimate workflow (WorkflowParent.js)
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
      storeUpdateEquipment(item, {});
      setEquipmentSelected(true);
    }

    const onNoteChange = newNote => {
      if (hasWorkOrderId) {
        updateNotesByWorkflowId(item.work_order_workflow_id, newNote);
      } else {
        addNoteToWorkflow2(item?.workflow_id, newNote, false, item?.uuid_id);
      }
    };

    const labelText = hasWorkOrderId ? item?.label : item?.workflow_name;
    const iconColor = isAttached ? '#C5C5C5' : 'black';
    const trashIconStyle = hasWorkOrderId ? styles.trashblur : styles.trashnoblur;
    const labelStyle = hasWorkOrderId || isAttached
      ? styles.labeltxt(isAttached, fontSize)
      : styles.selectedopts(fontSize);

    const firstWorkflow = combinedWorkflows?.[0];
    const isFirstRow = itemKey === (firstWorkflow?.work_order_workflow_id || firstWorkflow?.uuid_id);

    return (
      <SelectedRowTourTarget isFirst={isFirstRow}>
      <Pressable
        testID={workflows_test_ids.workflow_row_drag(itemKey)}
        onLongPress={drag}
        disabled={isActive}
        style={{ backgroundColor: isActive ? 'gray' : themeColors.body }}
        // style={{ backgroundColor: isActive ? 'gray' : 'white' }}
      >
        <View style={styles.selectedWorkflowCard}>
          <View style={styles.mapSelectedworkflows}>
            <Pressable
              testID={workflows_test_ids.workflow_toggle_collapsed(itemKey)}
              accessible={true}
              accessibilityLabel={workflows_test_ids.workflow_toggle_collapsed(itemKey)}
              style={styles.findByIdView} onPress={toggleCollapsed} onLongPress={drag}>
              <Pressable
                testID={workflows_test_ids.workflow_row_delete(itemKey)}
                accessible={true}
                accessibilityLabel={workflows_test_ids.workflow_row_delete(itemKey)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                onPress={onDelete}
              >
                <Icon
                  name="trash"
                  size={theme.iconSize.sm}
                  // color={iconColor}
                  style={trashIconStyle}
                />
              </Pressable>
                <Text key={labelText} style={[labelStyle, {flex: 1}]}>
                  {aiWorkflowName(labelText) ?? labelText}
                  {/* An AI-generated workflow, marked as on the Workflows tab. */}
                  {aiWorkflowName(labelText) != null ? (
                    <AiWorkflowMark inline testID={workflows_test_ids.workflow_row_ai_mark(itemKey)} />
                  ) : null}
                </Text>
            </Pressable>
            <View style={styles.inputNoteNoblur}>

               <View style={{width: 22, height: 22}}>
                {Object?.keys(item?.selected_equipment || {}).length === 0 ? (
                  <Pressable onPress={equipDropdownPress}
                   testID={workflows_test_ids.workflow_add_equipment(itemKey)}
                   accessible={true}
                   accessibilityLabel={workflows_test_ids.workflow_add_equipment(itemKey)}>
                    <EquipmentAddIcon width={theme.iconSize.px22} height={theme.iconSize.px22} />
                  </Pressable>
                ) : (
                  <Pressable onPress={equipDropdownPress}
                   testID={workflows_test_ids.workflow_edit_equipment(itemKey)}
                   accessible={true}
                   accessibilityLabel={workflows_test_ids.workflow_edit_equipment(itemKey)}>
                    <EquipmentEditIcon width={theme.iconSize.px22} height={theme.iconSize.px22} />
                  </Pressable>
                )}
               </View>
                <View style={{width: 22,height: 22}}>
              {item?.note ? (
                  <Pressable onPress={openAddEditNoteModal}
                  testID = {workflows_test_ids.workflow_note_edit(itemKey)}
                  accessible={true}
                  accessibilityLabel={workflows_test_ids.workflow_note_edit(itemKey)}>
                    <EditPencil width={theme.iconSize.px22} height={theme.iconSize.px22} />
                  </Pressable>
              ) : (
                  <Pressable onPress={openAddEditNoteModal}
                   testID = {workflows_test_ids.workflow_note_add(itemKey)}
                   accessible={true}
                   accessibilityLabel={workflows_test_ids.workflow_note_add(itemKey)}>
                    <Notepad width={theme.iconSize.px22} height={theme.iconSize.px22} />
                  </Pressable>
              )}
                </View>
            </View>
          </View>
          {!isCollapsed && item?.note && (
            <View style={styles.workflowNoteMainView}>
            <View style={{padding:scale(4),paddingLeft: scale(6), flex:3}}>
              <Text style={WorkFlowStyles.labelText(fontSize)}>
                {item?.note}
              </Text>
            </View>
            <View style={styles.workflowNoteDeleteView}>
             <Pressable
                testID={workflows_test_ids.workflow_note_delete(itemKey)}
                accessible={true}
                accessibilityLabel={workflows_test_ids.workflow_note_delete(itemKey)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                onPress={() => onNoteChange('')}
              >
                <Icon
                  name="trash"
                  size={theme.iconSize.sm}
                  style={trashIconStyle}
                />
              </Pressable>
            </View>
            </View>
          )}
      {!isCollapsed && Object.keys(item?.selected_equipment || {}).length > 0 && (
        <View style={[styles.equipCardContainer, { backgroundColor: themeColors.body }]}>
          <View style={styles.equipCardInfo}>
            <Text style={styles.equipCardTitle(fontSize)}>
              {item?.selected_equipment?.equipment_type}
              {item?.selected_equipment?.manufacturer_code
                ? ` / ${item?.selected_equipment?.manufacturer_code}`
                : ''}
            </Text>
            {(item?.selected_equipment?.serial_number || item?.selected_equipment?.model_number) && (
              <View>
                       {item?.selected_equipment?.model_number ? (
                  <Text style={styles.equipCardDetail(fontSize)}>
                    Model: {item?.selected_equipment?.model_number}
                  </Text>
                ) : null}
                {item?.selected_equipment?.serial_number ? (
                  <Text style={styles.equipCardDetail(fontSize)}>
                    Serial No: {item?.selected_equipment?.serial_number}
                  </Text>
                ) : null}
         
              </View>
            )}
          </View>

          <Pressable style={styles.equipCardRemove} 
          onPress={() => {
            setSelectedEquipInfo(item?.selected_equipment);
            setEqptInfoModalVisible(true);
          }}
            testID = {workflows_test_ids.workflow_equip_Info(itemKey)}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_equip_Info(itemKey)}>
            <EquipinfoIcon width={theme.iconSize.px23} height={theme.iconSize.px23} />
          </Pressable>

          <Pressable style={styles.equipCardRemove} 
           onPress={handleRemoveEquipment}
           testID = {workflows_test_ids.workflow_remove_eqpt(itemKey)}
           accessible={true}
           accessibilityLabel={workflows_test_ids.workflow_remove_eqpt(itemKey)}>
            <Icon name="trash" size={theme.iconSize.px23} color={Colors.black2} />
          </Pressable>
        </View>
      )}
      
        </View>
      </Pressable>
      </SelectedRowTourTarget>
    );
  };

  const onDragEnd = ({ data }) => {
    storeReorder(data);
    dragOccurredRef.current = true;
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
    return;
  }
  if (folderDropdownRef.current?.hasUnsavedChanges()) {
    setDiscardModalVisible(true);
    return;
  }
  enableBackButton(navigation);
  navigation.goBack();
}
const HandleWrkflwErrClose = () => {
  navigation.goBack();
  setWorkflowErrorsModal(false)
}

  const handleEquipSelection = (item) => {
    storeUpdateEquipment(specificEquipWorkflowRef.current, item);
    specificEquipWorkflowRef.current = {};
    setEquipmentSelected(true);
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
    <View style={[styles.mainView, { backgroundColor: themeColors.body }]}>
  <BodySurface>
  <KeyboardAvoidingView style={{ flex: 1 }} behavior={'padding'} keyboardVerticalOffset={10} >
      {!indicatorLoad ? (
        <View style={{ flex: 1, }}>
              <View style={styles.subView}>
                {/* LEFT ICONS */}
                <View style={styles.leftIcons}>
                  <Pressable
                    ref={backTourRef}
                    testID={workflows_test_ids.add_workflows_button}
                    accessible={true}
                    accessibilityLabel={workflows_test_ids.add_workflows_button}
                    disabled={spinnerSave}
                    onPress={handleBackButton}
                  >
                    {/* collapsable={false}: at opacity 1 Android flattens this
                        View away; pressing Save (opacity 0.2) un-flattens it and
                        Fabric crashes moving the SVG in ("View already has a
                        parent"). Keeping it a real view avoids the move. */}
                    <View collapsable={false} style={{ opacity: spinnerSave ? 0.2 : 1 }}>
                      <ArrowIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
                    </View>
                  </Pressable>

                  {!isConnected && <CommonSyncIcon
                    SyncErrorMsgModal={handleSyncPress}
                  />}   
                </View>

                 
            <View style={styles.addworkflowView}>
              <Text style={styles.addworkflowtext(fontSize)} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>Add Workflow</Text>
            </View>
            {!spinnerSave ? (
              <View ref={addTourRef} collapsable={false} style={{ width: 25, marginRight: 3 }}>
                {specificWorkFlow?.length > 0 && (
                  isFolderDropdownOpen ? (
                    <Pressable
                      testID={workflows_test_ids.workflow_add}
                      accessible={true}
                      accessibilityLabel={workflows_test_ids.workflow_add}
                      onPress={() => folderDropdownRef.current?.saveSelection()}
                    >
                      <AddIconSvg width={theme.iconSize.px26} height={theme.iconSize.px26} />
                    </Pressable>
                  ) : (
                    <Pressable testID={workflows_test_ids.workflow_save} accessible={true} accessibilityLabel={workflows_test_ids.workflow_save} onPress={handleButtonClick}>
                      <SaveIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
                    </Pressable>
                  )
                )}
              </View>
            ) : (
              <View style={{ width: 28 }}>
                <WorkflowSaveLoader />
              </View>
            )}
          </View>
          <View
            // The header underline is the tertiary colour, as web.
            style={[NotesStyles.bottomLine, { borderBottomColor: themeColors.tertiary }]}
          />
          {specificWorkFlow?.length > 0 && (
            <View ref={searchTourRef} collapsable={false}>
              <View style={styles.contentView}>
                <Text style={styles.contentText1(fontSize)}>
                  Please select which work you would like to see. The workflow
                  will display below.
                </Text>
              </View>

              <FolderMultiSelectDropdown
                ref={folderDropdownRef}
                onSelectionChange={handleFolderSave}
                onOpenChange={setIsFolderDropdownOpen}
                onCancel={() => {}}
                onItemDeleted={handleDropdownItemDeleted}
              />
            </View>
          )}
          <View style={{flex:1}}>
            
                   
  {/* Hidden while the folder dropdown is open — the list expands to fill the screen instead. */}
  {!isFolderDropdownOpen && combinedWorkflows?.length > 0 && (
    <View style={{flex:1}}>
        <View ref={selectedTourRef} collapsable={false} style={styles.workflowName}>
      <View style={styles.workflowNameSub}>
        <Text style={styles.workflownametxt(fontSize)}>
          Selected Workflows
        </Text>
        <View style={styles.workflowCountBadge}>
          <Text style={styles.workflowCountText(fontSize)}>
            ({combinedWorkflows.length})
          </Text>
        </View>
      </View>
        </View>
      <DraggableFlatList
        ref={scrollToBottomRef}
        data={combinedWorkflows}
        renderItem={renderItem}
        keyExtractor={(item, _index) =>
          item.work_order_workflow_id
            ? item.work_order_workflow_id.toString()
            : item?.uuid_id?.toString()
        }        
        onDragEnd={onDragEnd}
        keyboardShouldPersistTaps="handled"
        // automaticallyAdjustKeyboardInsets={true}
        style={{marginBottom:30}}
        contentContainerStyle={{paddingTop: 6}}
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
  </BodySurface>
      <KeyboardDoneOverlay/>
      <Walkthrough
        tourId={ADD_WORKFLOW_TOUR_ID}
        steps={ADD_WORKFLOW_WALKTHROUGH_STEPS}
        ready={!indicatorLoad && specificWorkFlow?.length > 0}
      />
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
      {eqptInfoModalVisible && (
        <EquipInfoModal
          ModalVisible={() => setEqptInfoModalVisible(false)}
          handleModal={eqptInfoModalVisible}
          handlecloseModal={() => setEqptInfoModalVisible(false)}
          navigation={navigation}
          equipmentData={selectedEquipInfo}
          hideOpenButton
          handleEquipNav={() => {
            setEqptInfoModalVisible(false);
            SubNavigation({
              to: Strings.TOP_EQUIP_TABS_NAVIGATION,
              params: {
                equipmentName: selectedEquipInfo?.equipment_type,
                equipmentId: selectedEquipInfo?.equipment_id,
                equipObj: selectedEquipInfo,
                editable: false,
                pageName: ADD_WORKFLOW_PAGE,
                sono: sono,
                custName: route?.params?.customerName,
                custNo: route?.params?.custNo,
                screen: Strings.EQUIPMENT_INFO,
              },
              navigation: navigation,
            });
          }}
        />
      )}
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
      <Modal
        animationType="fade"
        transparent
        visible={discardModalVisible}
        supportedOrientations={['portrait', 'landscape']}
        onRequestClose={() => setDiscardModalVisible(false)}
      >
        <Pressable
          testID={workflows_test_ids.workflow_discard_overlay}
          accessible={true}
          accessibilityLabel={workflows_test_ids.workflow_discard_overlay}
          style={styles.discardOverlay}
          onPress={() => setDiscardModalVisible(false)}
        >
          <Pressable style={styles.discardCard} onPress={() => {}}>
            <Text style={styles.discardTitle}>Discard Changes</Text>
            <Text style={styles.discardMessage}>
              You have unsaved workflow selections. Going back will discard them.
            </Text>
            <DynamicButtonGroup>
              <DynamicButton
                testID={modal_test_ids.workflow_folder_discard_changes}
                accessible={true}
                accessibilityLabel={modal_test_ids.workflow_folder_discard_changes}
                title={Strings.DISCARD}
                Icon={CloseMainIcon}
                btnSizeValue={18}
                onPress={() => {
                  setDiscardModalVisible(false);
                  folderDropdownRef.current?.discardChanges();
                  enableBackButton(navigation);
                  navigation.goBack();
                }}
              />

              <DynamicButton
                testID={modal_test_ids.workflow_folder_edit_changes}
                accessible={true}
                accessibilityLabel={modal_test_ids.workflow_folder_edit_changes}
                title={Strings.KEEPEDITING}
                Icon={EditMainIcon}
                btnSizeValue={18}
                onPress={() => setDiscardModalVisible(false)}
              />
            </DynamicButtonGroup>
          </Pressable>
        </Pressable>
      </Modal>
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
  workflowNameSub: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: scale(6)},
  workflowName: {flexDirection: 'row', width: '100%', alignSelf: 'center'},
  workflowCountBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  workflowCountText: fontSize => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    marginTop:4
  }),
  previousSelecetedInputBlur: {width: '50%',justifyContent:'center'},
  inputNoteNoblur: {flex: 1, flexDirection: 'row', justifyContent:'flex-end', alignItems: 'center', paddingHorizontal: 4, marginTop: 4, gap: 20},
  findByIdView: {flexDirection: 'row', flex: 2, alignItems:'center'},
  mapSelectedworkflows: {flexDirection: 'row', width: '100%',alignItems: 'center',padding:scale(4), gap: 8},
  labeltxt: (isAttachContent, fontSize) => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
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
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.Icon_black,
    // marginTop: 8,
    marginLeft: 5,
    flex: 1,
  }),
  trashnoblur: {marginTop: 0},
  workflownametxt: fontSize => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.base,
    letterSpacing: 0.5,
    color: Colors.black3,
    marginTop: 1,
  }),
  addIconView: {paddingLeft: 15, paddingRight: 3},
  contentText1: fontSize => ({
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.2,
    paddingHorizontal: 2,
  }),
  contentView: {padding: 5},
  addworkflowtext: fontSize => ({
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.medium,
    color: 'black',
  }),
  addworkflowView: {
    marginTop: 1,
    flexShrink: 1,

    justifyContent: 'center',
    alignItems: 'center',
  },
  subView: {flexDirection: 'row', justifyContent: 'space-between', padding: 5,},
  mainView: {flex: 1, backgroundColor: Colors.white},

  selectedWorkflowCard: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 6,
    marginBottom: scale(4),
    marginHorizontal: scale(4),
    borderColor: Colors.D2D6D3,
  },
  equipCardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 4,
    marginTop: 2,
    marginBottom: 4,
    borderWidth: 0.5,
    borderColor: Colors.D2D6D3,
    borderRadius: 6,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  equipCardInfo: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  equipCardTitle: (fontSize) => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.Icon_black,
  }),
  equipCardDetail: (fontSize) => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  }),
  equipCardRemove: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  discardOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(24),
  },
  discardCard: {
    backgroundColor: Colors.white,
    borderRadius: 10,
    padding: scale(10),
    width: '100%',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  discardTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    color: Colors.black,
    marginBottom: scale(8),
    textAlign: 'left',
  },
  discardMessage: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
    color: Colors.gray1,
    marginBottom: scale(20),
    lineHeight: scale(19),
    textAlign: 'center',
  },
      btn: {
        flex: 1,
        borderRadius: moderateScale(8),
        borderWidth: 1,
        borderColor: Colors.gray4,
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
      },
        btnText: {
    fontSize: theme.fontSize.sm,
    fontFamily:
      theme.fontFamily.medium,
  },
  workflowNoteMainView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flex: 1
  },
  workflowNoteDeleteView: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6
  }
});
