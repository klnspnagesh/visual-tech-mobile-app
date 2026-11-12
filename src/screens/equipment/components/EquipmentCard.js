import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Dimensions,
  Pressable,
  Linking,
  Alert,
  FlatList,
  useWindowDimensions,
} from 'react-native';
import EquipmentStyles from '../EquipmentStyles';
import NetInfo from '@react-native-community/netinfo';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../../utils/Strings';
import TagItems from '../../workorder/workorder/tags/TagItems';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import ColorModal from '../../workorderdetails/ColorModal';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import CommonEquipObj from '../CommonEquipObj';
import AnchorIcon from '../../../assets/Images/Manuals.svg';
import EditPlusIcon from '../../../assets/Images/EditPlus.svg';
import {
  notesTagsTypes,
  PDF,
  PDFCOMVIEW,
  WINDOWWIDTH,
} from '../../../utils/constants';
import { getEquiptagDetails } from '../../../sqlDatabase/LocalDbComponents/DbTags';
import AddMemoryBoardNote from '../../memoryBoard/AddMemoryBoardNote';
import {
  fetchSingeResultSet,
  findByEquipmentRcentViewExists,
} from '../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import { useFontSize } from '../../../components/FontSizeContext';
import MemoryBoardModalPreview from '../../memoryBoard/MemoryBoardModalPreview';
import db from '../../../sqlDatabase/SqliteMainDb';
import { generateUuidGlobal, Uuid } from '../../../services/Uuid';
import { HandleModeChange } from '../../../utils/OrientationChange';
import EquipmentDeleteModal from '../modals/EquipmentDeleteModal';
import {
  equipmentDelete,
  getManualCountAsync,
} from '../../../services/EquipmentServices';
import { WoListImageScreen } from '../../workorder/modals/wolistimagemodal/WoListImageScreen';
import { showGlobalToast } from '../../../utils/GlobalToast';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { DeleteAttachmnetById, getAttachmentByWoId, getAttachmentsByReferenceIdAndType } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import {theme} from '../../../theme';
import { alignProps, equipmentDeleteProp, FlexProps, scaleIconBox, JustifyContentProps } from '../../../utils/Values';
import { SubNavigation } from '../../../navigation/SubNavigation';

import MemoryBoardIcon from '../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
import { MathTruncHandler, idVariants } from '../../../components/MathTruncHandler';
import EquipinfoIcon from '../../../assets/Images/EqptInfo.svg';
import EquipPieIcon from '../../../assets/Images/Chart_Filled.svg'
import EquipInfoModal from '../modals/EquipInfoModal'; 
import Colors from '../../../utils/Colors';
import { deleteTagAsync, deleteTagByIdLocal } from '../../../services/WorkOrderService';
import { deleteEquipmentByIdLocal, getWoWfIdsByEquipmentId } from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { isTablet } from 'react-native-device-info';
import { EventRegister } from 'react-native-event-listeners';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { getWorkflowStepsForEquipment } from '../../workflow/components/utils/WFDbUtils/woFlowDbUtils';
import { getFileCategory, isAudio, isImage, isInAppPreviewFile, isPdf, isVideo, isViewableDocument } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import DynamicTagRow from '../../../components/DynamicTagRow';
import useLabourStore from '../../../components/TopDetailLabour/LabourStore';
import { deleteWorkflowEquipFun, uncheckCreateEquipmentStep } from '../workflows/workflowEquipUtils';
import Environment from '../../../config/Environment';
import { getFilePreviewErrorMessage, openDocumentAttachment, openFilePreview } from '../../../components/molecules/AttachmentUtils';
import AttachmentThumbnail from '../../../components/molecules/AttachmentThumbnail';
import { FlashList } from '@shopify/flash-list';
import { getToken } from '../../../store/globalStore';
import { scale } from '../../../utils/Responsive';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import { WoDetailsStyles } from '../../workorderdetails/WoDetailsStyles';
import useEquipmentAttachmentStore from '../library/EquipmentAttachmentStore';
import useEquipmentCardStore from './EquipmentCardStore';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
import { getRolePermission } from '../../../utils/rolePermissions';
import { useWalkthroughTarget } from '../../../components/organisms/walkthrough/walkthroughRegistry';
import { gateStepAction } from '../../workflow/components/utils/CompletionUtils/wfCompleteEvaluation';

const EMPTY_TAGS = [];

const EquipmentCard = ({
  item,
  woId,
  uId,
  route,
  mBoardProps,
  pageName,
  equipmentUpdate,
  work_order_workflow_id,
  taglistupdate,
  deleteProp,
  // Only the Equipment list screen (screens/equipment/Equipment.js) passes these -
  // other callers of this shared card (Work Order equipment tab, workflow equipment
  // steps) default to unrestricted since equipment.list.* doesn't apply to them.
  canCreateTag = true,
  canDeleteTag = true,
  canDeleteEquipment = true,
  hideActionIcons,
  // Set when the card is rendered inside Equipment Info itself (linked equipment):
  // navigate() would only swap params on the already-open details route, so push a new one.
  pushOnNavigate = false,
  // When given, long-press calls this (e.g. unlink) instead of the remove-equipment flow.
  onLongPress,
  // Page tour whose card steps point at this card; only the work order
  // Equipment screen passes it, so the other callers register nothing.
  walkthroughTourId = null,
}) => {
  const cardTourRef = useWalkthroughTarget(walkthroughTourId, 'card');
  const memoryTourRef = useWalkthroughTarget(walkthroughTourId, 'memory');
  const tagsTourRef = useWalkthroughTarget(walkthroughTourId, 'tags');
  // Applies to every caller of this shared card (unlike the list-scoped props above) -
  // navigating into equipment details is gated the same way regardless of entry point.
  const canViewEquipmentDetails = getRolePermission('equipment.details.view');
  const workorderworkflowid =
    work_order_workflow_id || mBoardProps?.work_order_workflow_id;
  const { fontSize, iconSize } = useFontSize();
  const newBuildRoute = route?.params?.params?.route
    ? route?.params?.params?.route
    : route?.params;
  const eqItem = CommonEquipObj(item);
  const statusData = useLabourStore(state => state.statusData);
  const orientation = HandleModeChange();
  const iconSizeValue = 24;
  const navigation = useNavigation();
  const equipId = String(item?.equipment_id ?? '');
  const storeEntry = useEquipmentCardStore(state => state.byId[equipId]);
  const tagsArr = storeEntry?.tags ?? EMPTY_TAGS;
  const setTagsArr = useCallback(
    tags => useEquipmentCardStore.getState().setTags(equipId, tags),
    [equipId],
  );

  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    useState(false);
  const [DeleteTag, SetDeleteTag] = useState({});
  const [ColorModalVisible, setColorModalVisible] = useState(false);
  const [equipmentId, setEquipmentId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [galleryAttachments, setGalleryAttachments] = useState([]);
  const [MemoryBoardPreview, setMemoryBoardPreview] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [eqptImageModalVisible, seteqptImageModalVisible] =
    useState(false);

  const [cardViewExpanded, setcardViewExpanded] = useState(true);

  const isInMemoryBoard = storeEntry?.isInMemoryBoard ?? false;
  const setIsInMemoryBoard = useCallback(
    flag => useEquipmentCardStore.getState().setIsInMemoryBoard(equipId, flag),
    [equipId],
  );
  const [eqpDeletemodalVisible, setEqpDeleteModalVisible] = useState(false);
  const [eqpDeleteItem, setEqpDeleteItem] = useState({});
  const [selectedEqpImage, setSelectedEqpImage] = useState({});
  const [imageindex, setImageindex] = useState(0);
  const [deleteModal, setDeleteModal] = useState(false);
  const [attachmentItem, setAttachmentItem] = useState({});
  const [equipDeleteProgress, setEquipDeleteProgress] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [EqptinfoModalVisible, setEqptinfoModalVisible] = useState(false);
  const [selectedEquipInfo, setSelectedEquipInfo] = useState(null);
  const [tagsStartY, setTagsStartY] = useState(0);
  const tagsViewRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [showDots, setShowDots] = useState(false);
  const [isItLongPress, setisItLongPress] = React.useState(false);
  const [currentMode,setCurrentMode]= useState('production')

    const getAppModeFromStorage = async () => {
    const appMode = await AsyncStorage.getItem(Strings.APPMODE) ?? "production";
    setCurrentMode(appMode);
  };

  const deleteEquipmentById = useWorkOrderListStore.getState().deleteEquipmentById;
  const clearAttachments = useEquipmentAttachmentStore(state => state.clearAttachments);
 
  React.useEffect(() => {
    getAppModeFromStorage();
  }, []);

    const { width } = useWindowDimensions();

  const [imageContainerWidth, setImageContainerWidth] = useState(0);

  const ITEM_SIZE =
    theme.iconSize.px44 + 7;

  const numColumns = Math.max(
    1,
    Math.floor((imageContainerWidth || width) / ITEM_SIZE)
  );

    const overrideItemLayout = useCallback(
    (layout, item, index, maxColumns) => {
      if (item.type === "header") {
        layout.span = maxColumns;
      } else {
        layout.span = 1;
      }
    },
    []
  );

  const {getFlagForSocketRender,} = useWebSocket();
 const scrollWidth =
    tagsStartY <= 100 - 1
      ? orientation !== 'LANDSCAPE'
        ? WINDOWWIDTH * 0.68
        : isTablet
        ? WINDOWWIDTH * 1.4
        : WINDOWWIDTH * 1.6
      : orientation !== 'LANDSCAPE'
      ? WINDOWWIDTH
      : isTablet
      ? WINDOWWIDTH * 1.6
      : WINDOWWIDTH * 1.9;

  
  const handlerLongClick = tag => {
    if (!canDeleteTag) return;
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };
  const uuid = Uuid();
  const isConnected = useIsConnected();

  const getEquipmentTags = useCallback(async () => {
    const pageName = route?.params?.pageName || route?.pageName;
    const TagsList = await getEquiptagDetails(
      woId || route?.params?.sono,
      item?.equipment_id,
      pageName,
    );

    const renameTagArr = TagsList?.map(item => ({
      color: item?.color,
      equipment_id: item?.equipment_id,
      id: item?.tag_id,
      name: item?.tag_data,
      work_order_id: item?.work_order_id,
      workflow_id: item?.workflow_id,
      workorder_workflow: item?.workorder_workflow_id || 0,
    }));
    setTagsArr(renameTagArr);
  }, [item]);

  useEffect(() => {
    const { fetchFlag, workOrderData } = getFlagForSocketRender();
    if (fetchFlag && workOrderData) {
      const socketData = Array.isArray(workOrderData) ? workOrderData[0] : workOrderData
      // idVariants()[0]: a '.0'-free string on both platforms. MathTruncStringHandler only
      // normalises on iOS, so on Android '39672' (DB) never equalled 39672 (socket).
      const currentWoId = idVariants(woId ?? route?.params?.sono)[0];
      const socketWoId = idVariants(socketData?.objects?.[0]?.work_order_id)[0];

      const currentEqId = idVariants(item?.equipment_id ?? route?.params?.equipment_id)[0];
      const socketEqId = idVariants(socketData?.objects?.[0]?.reference_id)[0];
      // The card's memory board state is per equipment, not per work order (checkMemoryBoard),
      // and a linked card's woId is the screen's sono, not the event's work order.
      const isMemoryBoard = socketData?.tableName === "recent_view";
      if ((!isMemoryBoard && currentWoId !== socketWoId) || currentEqId !== socketEqId) return;
      if (socketData?.tableName === "attachment" && socketData?.objects[0]?.reference_type === notesTagsTypes.equipment) {
        getWoEquipmentAttachments(item);
      }
      if (socketData?.tableName === "tag" && socketData?.objects[0]?.reference_type === notesTagsTypes.equipment) {
        getEquipmentTags();
      }
      if (socketData?.tableName === "recent_view" && socketData?.objects[0]?.reference_type === notesTagsTypes.equipment) {
        checkMemoryBoard();
      }
    }
  }, [getFlagForSocketRender]);

  useFocusEffect(useCallback(() => {
    getEquipmentTags();
    checkMemoryBoard();
    getWoEquipmentAttachments(item)
  }, [item]))

  const tagUpdated = value => {
    const updateTagArr = tagsArr.filter(it => it.id !== value.id);
    setTagsArr(updateTagArr);
    setcardViewExpanded(true);
  };

    const handleNewTagPush = tag => {
    getEquipmentTags();
    setServiceId('');
  };
  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
  };

  const removeItem = (woId, recentViewId) => {
    setIsInMemoryBoard(false);
  };

      const checkMemoryBoard = useCallback( async () => {
      const flag = await findByEquipmentRcentViewExists(
        10,
        item?.equipment_id,
        notesTagsTypes.equipment,
      );
      setIsInMemoryBoard(flag);
    }, [item]);

  // Attachments are matched via attachment_link (reference_id + reference_type), not the
  // attachment's own raw fields — a single attachment can carry several links (e.g. its
  // true home is a workflow step, but it also fans out to this equipment), and filtering
  // on the attachment's own column alone silently missed any attachment reached only
  // through a link. getAttachmentsByReferenceIdAndType is the same shared, link-aware
  // query every other attachment list screen uses (Library.js, WoListAttachments.js,
  // RenderWorkFlowAttachments.jsx) — read-only, doesn't touch insert/delete/socket/store.
  const getWoEquipmentAttachments = async (item) => {
    try {
      const attachments = await getAttachmentsByReferenceIdAndType(
        MathTruncHandler(item?.equipment_id),
        notesTagsTypes.equipment,
      );
      const woEqptAttachments = (attachments || []).filter(
        a => a?.file_type?.toLowerCase?.() !== 'signature'
      );
      setGalleryAttachments(woEqptAttachments);
    } catch (error) {
      setGalleryAttachments([]);
    }
  }

  // Immediately reflect a local photo edit (editTime, updated path) without waiting
  // for the next focus-triggered DB refetch — same mechanism Library.js uses for its
  // own local state. updateAttachmentImage emits this event with editTime set so
  // buildEditedImageSource (in renderAttachmentItem above) can cache-bust past
  // Android's stale native image cache for this unchanged ninepack path/filename.
  useEffect(() => {
    const listener = EventRegister.addEventListener(
      'EventListener for Library add',
      updated => {
        if (!updated) return;
        const updatedId = updated?.attachment_id ?? updated?.id;
        if (updatedId == null) return;
        setGalleryAttachments(prev => {
          const idx = prev.findIndex(a => String(a?.attachment_id ?? a?.id) === String(updatedId));
          if (idx < 0) return prev;
          const next = [...prev];
          next[idx] = { ...next[idx], ...updated };
          return next;
        });
      },
    );
    return () => EventRegister.removeEventListener(listener);
  }, []);

  const deleteAttachmentsEquipment = EquipmentId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `DELETE FROM attachment WHERE reference_id = ?`,
          [EquipmentId],
          (tx, updateResults) => {
            resolve({
              success: true,
            });
          },
          (tx, error) => ({}),
        );
      });
    });
  };
    const deleteAttachmentlinksEquipment = (woorkorderId,attachId) => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `DELETE FROM attachment_link WHERE reference_id = ? and attachment_id = ?`,
          [woorkorderId,attachId],
          (tx, updateResults) => {
            resolve({
              success: true,
            });
          },
          (tx, error) => ({}),
        );
      });
    });
  };
  const getAttachmentsEquipment = EquipmentId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
        getAttachmentByWoId,
          // getAttachmentByWoId now has 6 placeholders — see its definition.
          [
            notesTagsTypes.equipment, EquipmentId,
            EquipmentId, notesTagsTypes.equipment,
            EquipmentId, notesTagsTypes.equipment,
          ],
          (tx, selectResults) => {
            if (selectResults?.rows?.length > 0) {
              let items = [];
              for (let i = 0; i < selectResults?.rows?.length; i++) {
                items.push(
                  selectResults?.rows.item(i)?.id
                    ? selectResults?.rows.item(i)?.id
                    : selectResults?.rows.item(i)?.attachment_id,
                );
              }
              resolve(items);
            } else {
              resolve([]);
            }
          },
          (tx, error) => ({}),
        );
      });
    });
  };
  const getTagsEquipment = EquipmentId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM tag WHERE reference_id = ? 
          AND reference_type = ${notesTagsTypes.equipment}`,
          [EquipmentId],
          (tx, selectResults) => {
            if (selectResults?.rows?.length > 0) {
              let items = [];
              for (let i = 0; i < selectResults?.rows?.length; i++) {
                items.push(selectResults?.rows.item(i));
              }
              resolve(items);
            } else {
              resolve([]);
            }
          },
          (tx, error) => ({}),
        );
      });
    });
  };

  const updateEquipmentRecordInTransactionList = clientId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE Transactions SET server_sync = 1 WHERE client_id = ?',
          [clientId],
          async (tx, result) => {
            if (result.rowsAffected > 0) {
            }
            resolve(result.rowsAffected);
          },
          (tx, error) => {
            reject(error);
          },
        );
      });
    });
  };
  const HandleEqpDelModal = delitem => {
    if (!canDeleteEquipment) return;
    setEqpDeleteModalVisible(true);
    setEqpDeleteItem(delitem);
  };
  const warningBeforeDelete = async () => {
   if(deleteProp !== equipmentDeleteProp?.workflow){
    const item = await getWoWfIdsByEquipmentId(
        String(eqpDeleteItem?.equipment_id),
        eqpDeleteItem?.work_order_id || route?.params?.sono,
      );
    if(item?.woWfNames.length > 0){
      const wfNamesList = item?.woWfNames
        .map((field, index) => `${index + 1}. ${field}${index !== item.woWfNames.length - 1 ? ",\n" : ''}`)
        .join('\n'); // newline between items

      setMessageModalVisible(true);
      setShowMessage(
        <View>
        <Text>
          <Text style={styles.messageModalText(fontSize)}>
            This equipment is tied to the workflow(s) listed below. Are you sure you want to remove it?
          </Text>
          {'\n\n'}
          {wfNamesList}
        </Text>
        </View>
      );
    }else{
      HandleEquipdelete();
    }
   }else{
    HandleEquipdelete();
   }
  };

  const handleWorkflowEquipmentDelete = async ({
    woWfIds,
    eqpDeleteItem,
    route,
  }) => {
    const equipmentId = eqpDeleteItem?.equipment_id;
    const workOrderId =
      eqpDeleteItem?.work_order_id || route?.params?.sono;

    const ids = woWfIds?.ids?.length
      ? woWfIds.ids
      : [null];

    for (const wowfId of ids) {
      await deleteWorkflowEquipFun(
        equipmentId,
        wowfId,
        workOrderId
      );
    }
    deleteEquipmentById(equipmentId, workOrderId);
  };

  const HandleEquipdelete = async () => {
    if (!canDeleteEquipment) return;
    try {
      setEquipDeleteProgress(true);
     if(deleteProp !== equipmentDeleteProp?.workflow){
      // const uuidNo = await generateUuidGlobal();
      const workOrderId =
      eqpDeleteItem?.work_order_id || route?.params?.sono;
      const ids = await getAttachmentsEquipment(
        MathTruncHandler(eqpDeleteItem?.equipment_id),
      );
      if (ids?.length > 0) {
        for (let i = 0; i < ids?.length; i++) {
          await deleteAttachmentlinksEquipment(MathTruncHandler(workOrderId),ids[i]);
        }
      }
      // await deleteAttachmentsEquipment(
      //   MathTruncHandler(eqpDeleteItem?.equipment_id),
      // );
       
      const eqptTagsData = await getTagsEquipment(MathTruncHandler(eqpDeleteItem?.equipment_id));
      if(eqptTagsData?.length > 0){
        for (let i = 0; i < eqptTagsData?.length; i++) {
          const tagId = eqptTagsData[i]?.id ? eqptTagsData[i]?.id : eqptTagsData[i]?.tag_id;
          const uuidNo = await generateUuidGlobal();
          await deleteTagAsync(tagId, isConnected, eqptTagsData[i], uuidNo);
          await deleteTagByIdLocal(MathTruncHandler(tagId));
          await taglistupdate(eqptTagsData[i]);
        }
      }
     }
     const wowfId = deleteProp !== equipmentDeleteProp?.workflow ? 0 : MathTruncHandler(workorderworkflowid)
     //API CALL
      equipmentDelete(
        eqpDeleteItem?.equipment_id,
        eqpDeleteItem?.work_order_id || route?.params?.sono,
        wowfId,
      );
      const workflowSteps = await getWorkflowStepsForEquipment(eqpDeleteItem?.equipment_id, wowfId, eqpDeleteItem?.work_order_id || route?.params?.sono,);
      const woWfIds = await getWoWfIdsByEquipmentId(
        String(eqpDeleteItem?.equipment_id),
        eqpDeleteItem?.work_order_id || route?.params?.sono,
      );
      // Local STATE UPDATE
      if (deleteProp === equipmentDeleteProp?.workflow) {
        await equipmentUpdate(
          String(eqpDeleteItem?.equipment_id),
          wowfId,
          workflowSteps
        );
      } else if (deleteProp === equipmentDeleteProp?.equipment) { 
        equipmentUpdate(
          String(eqpDeleteItem?.equipment_id),
          wowfId,
        );
        await handleWorkflowEquipmentDelete({
          woWfIds,
          eqpDeleteItem,
          route,
        });
      } else {
        await handleWorkflowEquipmentDelete({
          woWfIds,
          eqpDeleteItem,
          route,
        });
      }

      const sono = eqpDeleteItem?.work_order_id || route?.params?.sono;
      await uncheckCreateEquipmentStep(wowfId, sono, route?.params?.assignmentId, workflowSteps);
      // DB DELETE
      await deleteEquipmentByIdLocal(
        String(eqpDeleteItem?.equipment_id),
        wowfId,
        deleteProp === equipmentDeleteProp?.workflow ? [workorderworkflowid] : woWfIds?.ids,
        woId || route?.params?.sono,
        route?.params?.custNo || route?.params?.custItem,
      );
      await updateEquipmentRecordInTransactionList(
        String(eqpDeleteItem?.equipment_id),
      );
      setEquipDeleteProgress(false);
      setEqpDeleteModalVisible(false);
    } catch (error) { }
  };
  const showPdfFun = async data => {
    const path = data?.local_file_path || data?.original_file_path;
    SubNavigation({
      to: PDFCOMVIEW,
      navigation: navigation,
      params: {
        fileName: data?.attachment_name || '',
        filePath: path,
        action: 'view',
      },
    });
  };
  const NavigateToImage = (it, index) => {
    // Must come before the application/ check — .msg/.rtf's mime types match that too.
    if (isInAppPreviewFile(it?.file_type, it?.attachment_name ?? it?.file_name ?? it?.filename)) {
      openFilePreview(navigation, it, (reason) => showGlobalToast(getFilePreviewErrorMessage(reason)));
    } else if (isPdf(it?.file_type)) {
      showPdfFun(it);
      AttachmentCloseModal()
    }
    else if (isViewableDocument(it?.file_type)) {
      openDocumentAttachment(it, (reason) => showGlobalToast(getFilePreviewErrorMessage(reason)));
    }
    else if (!isImage(it?.file_type) && !isVideo(it?.file_type) && !isAudio(it?.file_type)) {
      // Unrecognized file_type (e.g. an extension Android has no mime mapping
      // for, like .bat) — don't route it into the image/video gallery, it isn't one.
      showGlobalToast(Strings.UNSUPPORTED_FILE_TYPE_MSG);
    }
    else {
        navigation.navigate("WoListImageScreen", {
        activeObject:it,
        workOrderAttachments: galleryAttachments,
        Index: index,                         // calculated index
        handleImageIndex: handleImageIndex,
        // HandleAttachmentDeleteModal: HandleAttachmentDeleteModal,
        // AttachmentCloseModal: AttachmentCloseModal,
        // deleteModal: deleteModal,
        // attachmentItem: attachmentItem,
        deleteAttachment: removeAttachment,
        TotalAttachmentsFilter: name =>
          removeAttachment(name, { updateIndex: false }),
        screenName: "WorkOrderList",
          specificStepItem:attachmentItem.reference_id,
         equipmentProps : { equipmentName: item?.equipment_type,
        equipmentId: item?.equipment_id,
        id: uId,
        route: newBuildRoute,
        equipObj: item,
        editable: false,
        pageName:
          route?.params?.pageName === 'equipment'
            ? route?.params?.pageName
            : pageName || route?.pageName,
        from_screen: route?.params?.from_screen,
        sono: woId || route?.params?.sono,
        mBoardProps,
        status: route?.params?.jobStatus
          ? route?.params?.jobStatus
          : route?.params?.status,
        custName: route?.params?.custName
          ? route?.params?.custName
          : route.params.customerName,
        custNo: route?.params?.custNo
          ? route?.params?.custNo
          : route?.params?.custItem,
        interfacenumber: route?.params?.interfacenumber
          ? route?.params?.interfacenumber
          : route?.params?.route?.params?.interfacenumber
            ? route?.params?.route?.params?.interfacenumber
            : route?.params?.interface_number
              ? route?.params?.interface_number
              : null},
        work_order_workflow_id: workorderworkflowid,
      });
    }
  };
  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    const currentAttachment = galleryAttachments[activeIndex];
    const isImageOrVideo =
      currentAttachment?.file_type?.startsWith('image/') ||
      currentAttachment?.file_type?.startsWith('video/');

    const indexToUse = isImageOrVideo ? activeIndex : activeIndex + 1;
    setSelectedEqpImage(galleryAttachments[indexToUse]);
    setGalleryAttachments(galleryAttachments);
  };

  const HandleAttachmentDeleteModal = (item,value) => {
    setisItLongPress(value)
    setDeleteModal(true);
    setAttachmentItem(item);
  };
  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };

const removeAttachment = (attachName, { updateIndex = true } = {}) => {
  if (!attachName) return;

  const normalizedId = attachName.toString();

  const currentIndex = galleryAttachments.findIndex(
    item =>
      String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId
  );

  const updated = galleryAttachments.filter(
    item =>
      !(
        String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId
      )
  );

  // CLOSE MODAL HERE (same as Library)
  setDeleteModal(false);

  // No attachments left → close and go back
  if (updated.length === 0) {
    setGalleryAttachments([]);
    setTimeout(() => navigation.goBack(), 100);
    return;
  }

  const newIndex = currentIndex > 0 ? currentIndex - 1 : 0;

  setGalleryAttachments(updated);

  // Navigate with updated index
  if(!isItLongPress){
  navigation.navigate("WoListImageScreen", {
    activeObject: updated[newIndex],
    workOrderAttachments: updated,
    Index: newIndex,
    handleImageIndex,
    // HandleAttachmentDeleteModal,
    // AttachmentCloseModal,
    // deleteModal: false,            // <-- Make sure modal is closed
    // attachmentItem,
    deleteAttachment: removeAttachment,
    TotalAttachmentsFilter: name =>
      removeAttachment(name, { updateIndex: false }),
    screenName: "WorkOrderList",
    specificStepItem: attachmentItem.reference_id
  });}
};

const handleEquipNav = () => {
    if (!canViewEquipmentDetails) return;
    setEqptinfoModalVisible(false);
    clearAttachments();
           SubNavigation({to:Strings.TOP_EQUIP_TABS_NAVIGATION,
            push: pushOnNavigate,
            params: {
              equipmentName: item?.equipment_type,
              equipmentId: item?.equipment_id,
              id: uId,
              route: newBuildRoute,
              equipObj: item,
              editable: false,
              pageName:
                route?.params?.pageName === 'equipment'
                  ? route?.params?.pageName
                  : pageName || route?.pageName,
              // sono: woId,
              from_screen: route?.params?.from_screen,
              sono: woId || route?.params?.sono,
              mBoardProps,
              custName: route?.params?.custName
                ? route?.params?.custName
                : route.params.customerName,
              custNo: route?.params?.custNo
                ? route?.params?.custNo
                : route?.params?.custItem,
              interfacenumber: route?.params?.interfacenumber
                ? route?.params?.interfacenumber
                : route?.params?.route?.params?.interfacenumber
                  ? route?.params?.route?.params?.interfacenumber
                  : route?.params?.interface_number
                    ? route?.params?.interface_number
                    : null,
              work_order_workflow_id: workorderworkflowid,
              screen: Strings.EQUIPMENT_INFO,
            },
            navigation: navigation,
          });
        }
  const handleManualPress = () => {
    SubNavigation({
      to: Strings.TOP_EQUIP_TABS_NAVIGATION,
      params: {
        equipmentName: item?.equipment_type,
        equipmentId: item?.equipment_id,
        id: uId,
        route: newBuildRoute,
        equipObj: item,
        editable: false,
        pageName:
          route?.params?.pageName === 'equipment'
            ? route?.params?.pageName
            : pageName || route?.pageName,
        from_screen: route?.params?.from_screen,
        sono: woId || route?.params?.sono,
        mBoardProps,
        custName: route?.params?.custName
          ? route?.params?.custName
          : route.params.customerName,
        custNo: route?.params?.custNo
          ? route?.params?.custNo
          : route?.params?.custItem,
        interfacenumber: route?.params?.interfacenumber
          ? route?.params?.interfacenumber
          : route?.params?.route?.params?.interfacenumber
            ? route?.params?.route?.params?.interfacenumber
            : route?.params?.interface_number
              ? route?.params?.interface_number
              : null,
        work_order_workflow_id: workorderworkflowid,
        screen: 'Library',
      },
      navigation: navigation,
    });
  };

  // Opening the equipment is read-only (editable: false), so it is not gated
  // behind the "Reopen Workflow" prompt; only the delete below is.
  const deleteWfEquipmentWithGate = useCallback(async (item) => {
    if ((woId || route?.params?.sono) && route?.params?.assignmentId && workorderworkflowid) {
      await gateStepAction({
        // specificStep: stepData,
        sono: woId || route?.params?.sono,
        assignmentId: route?.params?.assignmentId,
        workflowId: workorderworkflowid,
        onProceed: () => HandleEqpDelModal(item),
      });
    } else {
      HandleEqpDelModal(item);
    }
  }, []);

  

  const closeShowMessageModal = () => {
    setMessageModalVisible(false);
    setShowMessage('');
    setEqpDeleteModalVisible(false)
  }

  const DeleteEquipment = () => {
    setMessageModalVisible(false);
    setShowMessage('');
    HandleEquipdelete();
  }
  const handleEquipInfoPress = () => {
  setSelectedEquipInfo(item);
  setEqptinfoModalVisible(true);
};

  const addTagButton = canCreateTag && !hideActionIcons ? (
    <Pressable
    ref={tagsTourRef}
    testID={equipment_test_ids.equipment_add_tag}
      accessible={true}
      accessibilityLabel={equipment_test_ids.equipment_add_tag}
      onPress={() => {
        setColorModalVisible(true);
        setServiceId(woId || route?.params?.sono);
        setEquipmentId(item?.equipment_id);
      }}
    >
      <View style={styles.addTagView}>
        <Text style={styles.tagText(fontSize)}>Add Tag</Text>
        <Icon
          name={Strings.ADDPLUS}
          size={theme.iconSize.sm}
          color={'black'}
        />
      </View>
    </Pressable>
  ) : null;

const renderAttachmentItem = useCallback(
  ({ item, index }) => {
    if (!item) return null;

    // getFileCategory returns the raw (possibly empty) file_type when it doesn't
    // recognize it — still render the row with the generic file icon rather than
    // hiding the attachment entirely.
    const fileType = getFileCategory(item?.file_type);

    const handlePress = () => {
      NavigateToImage(item, index);
    };

    const handleLongPress = () => {
      HandleAttachmentDeleteModal(item, true);
    };

    return (
      <View style={{paddingVertical:3, paddingHorizontal: 2}}>
        <Pressable
          testID={equipment_test_ids.equipment_card_attachment_item(item?.attachment_id ?? index)}
          accessible={true}
          accessibilityLabel={equipment_test_ids.equipment_card_attachment_item(item?.attachment_id ?? index)}
          onPress={handlePress}
          onLongPress={handleLongPress}
          delayLongPress={300}
        >
          <AttachmentThumbnail
            item={item}
            fileType={fileType}
            style={styles.excelandText(iconSize)}
            resizeMode="cover"
            shadowStyle={styles.imageShadow}
          />
        </Pressable>
      </View>
    );
  },
  [ NavigateToImage, HandleAttachmentDeleteModal]
);

const goToEquipLink = async () => {
  const token = getToken();
  const encoded = btoa(JSON.stringify(token));
  const url = `${Environment.shareUrl}#/EquipmentChart/${item?.equipment_id}/${item?.work_order_id}/${encoded}/2`;
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
    }
  } catch (err) {
    console.error('Error opening link:', err);
  }
};
  return (
    <>
    <View style={EquipmentStyles.equipViewDetails}>
      <Pressable
        ref={cardTourRef}
        testID={pageName === 'Customer' ? equipment_test_ids.cust_equipment_card : equipment_test_ids.equipment_card}
        accessible={true}
        accessibilityLabel={pageName === 'Customer' ? equipment_test_ids.cust_equipment_card : equipment_test_ids.equipment_card}
        // Full width, not sized by its content: a long equipment name would
        // otherwise widen the card past the screen (it is centred, so both
        // edges were cut).
        style={{ paddingHorizontal:scale(6), width: '100%' }}
        onPress={handleEquipNav}
        onLongPress={() => {
          if (onLongPress) {
            onLongPress(item);
            return;
          }
          if (pageName !== 'Customer') {
            deleteWfEquipmentWithGate(item);
          }
        }}
      // }}
      >
        <View
          style={EquipmentStyles.eqCardStyles(orientation)}>
          <View style={EquipmentStyles.eqptMainView}>
            <View
              // Takes whatever the info / memory board icons leave: a fixed
              // 80% pushed those icons - grown with the icon size - off the card.
              style={{
                flexDirection: 'row',
                flexGrow: 1,
                flexShrink: 1,
                flexBasis: 0,
                minWidth: 0,
                marginRight: 4,
              }}>
              <Text
                style={EquipmentStyles.EqHeaderText(fontSize)}
                numberOfLines={1}>
                {eqItem?.name?.equipment_code || eqItem?.equipment_type || Strings.EQUIPMENTINFO}
                {' '}{ eqItem?.note?.length > 0 &&  <Text  style={EquipmentStyles.EqHeaderText(fontSize)} >
                -{' '}{eqItem?.note}
              </Text>}
             </Text>
                
              {/* {eqptmanualCount > 0 && (
                <Pressable onPress={handleManualPress}>
                  <View style={{ paddingHorizontal: 5 }}>
                    <AnchorIcon width={theme.iconSize.px25} height={theme.iconSize.px25} />
                  </View>
                </Pressable>
              )} */}
            </View>
            
            <View
              style={EquipmentStyles.srNoView}
              pointerEvents={
                statusData?.complete_status == 1 ? 'none' : 'auto'
              }>
                {/* <Pressable onPress={goToEquipLink} style ={styles.touchWrapper}>
                   <EquipPieIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      //  style={{marginRight:5}}
                    />
                </Pressable> */}
      
                <View style={EquipmentStyles.memoView}>
                  {currentMode !== 'production' && !hideActionIcons &&
                 <Pressable
                      testID={equipment_test_ids.equipment_info_icon}
                      accessible={true}
                      accessibilityLabel={equipment_test_ids.equipment_info_icon}
                 onPress={handleEquipInfoPress}
                 style ={styles.touchWrapper}>
                    <EquipinfoIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      // style={{marginRight:5}}
                    />
                  </Pressable>
}
             </View>
                     {!hideActionIcons && (isInMemoryBoard ? (
                <View style={EquipmentStyles.memoView}>
                  <Pressable
                    ref={memoryTourRef}
                    testID={equipment_test_ids.equipment_add_to_memory_board_blue}
                    accessible={true}
                    accessibilityLabel={equipment_test_ids.equipment_add_to_memory_board_blue}
                    onPress={() => {
                      setMemoryBoardPreview(!MemoryBoardPreview);
                      setSelectedItem({ ...item, type: 'EQUIPMENT' });
                    }}
                    style ={styles.touchWrapper}>

                    <BlueMemoryBoardIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                 ref={memoryTourRef}
                 testID={equipment_test_ids.equipment_add_to_memory_board}
                 accessible={true}
                 accessibilityLabel={equipment_test_ids.equipment_add_to_memory_board}
                  onPress={() => {
                    setAddMemoryBoardModalVisible(true);
                  }}
                  style ={styles.touchWrapper}>
                  <View style={EquipmentStyles.memoView}>
                    <MemoryBoardIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
            <View style={styles.mainContainter}>
              <Text style={styles.modalSerialText}>
                Model: {item?.model_number}
              </Text>

              <Text style={styles.modalSerialText}>
                Serial No: {item?.serial_number}
              </Text>
            </View>

          {cardViewExpanded === true && (
            <DynamicTagRow
              tags={tagsArr}
              expanded={expanded}
              setExpanded={setExpanded}
              showDots={showDots}
              setShowDots={setShowDots}
              scrollWidth={scrollWidth}
              iconStyle={Workorderstyles.iconHorizontal}
              onLongPressTag={handlerLongClick}
              leadingComponent={addTagButton}
              instanceId={equipId}
            />
          )}
            <View
              style={styles.equipmentImageContainer}
              onLayout={e => setImageContainerWidth(e.nativeEvent.layout.width)}
            >
              <FlashList
                data={galleryAttachments}
                renderItem={renderAttachmentItem}
                // keyExtractor={(item) => item.key.toString()}
                estimatedItemSize={ITEM_SIZE}
                numColumns={numColumns}
                overrideItemLayout={overrideItemLayout}
                removeClippedSubviews
                windowSize={5}
                initialNumToRender={12}
                maxToRenderPerBatch={10}
                updateCellsBatchingPeriod={40}
                contentContainerStyle={{ paddingLeft: 5 }}
              />
            </View>
          <View style={EquipmentStyles.tagsBottomMargin} />

          
        </View>
      </Pressable>
    </View>
    {ColorModalVisible && (<ColorModal
            handlecolorModal={() => setColorModalVisible(false)}
            handleCloseModal={ColorModalVisible}
            navigation={navigation}
            serviceId={serviceId}
            equipmentId={equipmentId}
            workflowId={0}
            onNewTagPush={handleNewTagPush}
            handleClearAction={handleClearAction}
            uuid={uuid}
            equipmentTag={true}
            referenceType={notesTagsTypes.equipment}
            pageName={route?.params?.pageName}
          />)}

          
            <MemoryBoardModalPreview
              ModalVisible={() => setMemoryBoardPreview(false)}
              handleModal={MemoryBoardPreview}
              navigation={navigation}
              preview={selectedItem}
              pageName={
                route?.params?.pageName === 'equipment'
                  ? route?.params?.pageName
                  : pageName
              }
              route={route}
              // eqptType={true}
              removeItem={removeItem}
              mBoardProps={{
                sono: mBoardProps?.sono
                  ? mBoardProps?.sono
                  : route?.params?.sono,
                custNo: mBoardProps?.custNo,
                customerName: mBoardProps?.customerName,
                customerDesc: mBoardProps?.customerDesc,
                WoData: mBoardProps?.WoData,
                interfacenumber: mBoardProps?.interfacenumber,
              }}
              setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
            />
          
          {DeleteTagModalVisible && (<DeleteTagModal
            handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
            handleDeleteTagCloseModal={DeleteTagModalVisible}
            navigation={navigation}
            tagname={DeleteTag}
            tagupdate={value => tagUpdated(value)}
          />)}
      {eqpDeletemodalVisible && (<EquipmentDeleteModal
        HandleEquipdelete={warningBeforeDelete}
        HandleModalClose={() => setEqpDeleteModalVisible(false)}
        DeleteItem={eqpDeleteItem}
        eqpDeletemodalVisible={eqpDeletemodalVisible}
        equipDeleteProgress={equipDeleteProgress}
        handleMessageModal={DeleteEquipment}
        messageModalVisible={messageModalVisible}
        showMessage={showMessage}
        type={'equipmentDelete'}
        closeModal={closeShowMessageModal}
      />)}

          <AddMemoryBoardNote
            ModalVisible={() => setAddMemoryBoardModalVisible(false)}
            handleModal={AddMemoryBoardModalVisible}
            navigation={navigation}
            mBoardProps={{
              sono: woId || route?.params?.sono,
            }}
            equipment={true}
            EQUIPMENTINFO={true}
            EQUIPMENTID={eqItem.equipment_id}
            setIsInMemoryBoardState={() => setIsInMemoryBoard(true)}
          />
           {EqptinfoModalVisible &&
        <EquipInfoModal
          ModalVisible={() => setEqptinfoModalVisible(false)}
          handleModal={EqptinfoModalVisible}
          handlecloseModal={() => setEqptinfoModalVisible(false)}
          navigation={navigation}
          equipmentData={selectedEquipInfo}
          handleEquipNav={handleEquipNav}
        />
      }
          
         {deleteModal && ( <AttachmentDeleteModal
            AttachmentCloseModal={AttachmentCloseModal}
            deleteModal={deleteModal}
            attachmentItem={attachmentItem}
            TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: true })}
            specificStepItem={attachmentItem?.reference_id}
          />)}
          </>
  );
};

export default React.memo(EquipmentCard)
const styles = StyleSheet.create({
  equipmentImageContainer: {
    flexDirection: FlexProps.DIRECTIONROW,
    gap: scale(4),
    marginTop:scale(2)
  },
    containerStyle: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(2),
  },
      // A thumbnail, not an icon: it keeps its size. Scaled with the icon
      // setting it outgrew the space the attachment row lays out per tile,
      // and neighbouring thumbnails overlapped.
      excelandText: iconSize => ({
      height: theme.iconSize.px44,
      width: theme.iconSize.px44,
      borderRadius: 2,
    }),
    // White/near-white images are invisible against the card's white background
    // without a shadow.
    imageShadow: {
      backgroundColor: '#fff',
      borderRadius: 2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.35,
      shadowRadius: 2,
      elevation: 4,
    },
    attachmentsWrapper: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: 3,
},
  touchWrapper: {
    paddingHorizontal:scale(4),
    // margin:scale(2),
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageModalText: (fontSize) => ({
    color: Colors.red,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.medium,
  }),
  addTagView: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: scale(20),
    backgroundColor: Colors.TXTINPT,
    padding:scale(2),
    margin: scale(2),
  },
  tagText: (fontSize) => ({
    color: 'black',
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    textAlign: 'center',
    marginLeft: 4,
  }),
  mainContainter:{
    flexDirection: 'column',
    marginLeft: 7,
  },
  modalSerialText:{
      fontFamily: theme.fontFamily.medium,
      flexWrap: 'wrap',
      flexShrink: 1
    }
});
