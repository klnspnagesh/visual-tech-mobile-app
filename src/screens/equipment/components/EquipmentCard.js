import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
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
  APPLICATIONSLASH,
  notesTagsTypes,
  PDF,
  TEXTPLAIN,
  TOKEN,
  Varaitions,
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
import FileViewer from 'react-native-file-viewer';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { ReadFilesFromLocalStorage } from '../../../services/LocalDeviceStorage';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { DeleteAttachmnetById, getAttachmentByWoId } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { alignProps, equipmentDeleteProp, FlexProps, FontsFamily, FontsValues, IconSizes, increaseFontSize, increaseIconSize, JustifyContentProps } from '../../../utils/Values';
import { SubNavigation } from '../../../navigation/SubNavigation';

import MemoryBoardIcon from '../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import EquipinfoIcon from '../../../assets/Images/EqptInfo.svg';
import EquipPieIcon from '../../../assets/Images/Chart_Filled.svg'
import EquipInfoModal from '../modals/EquipInfoModal'; 
import Colors from '../../../utils/Colors';
import { deleteTagAsync, deleteTagByIdLocal } from '../../../services/WorkOrderService';
import { deleteEquipmentByIdLocal, getWoWfIdsByEquipmentId } from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { isTablet } from 'react-native-device-info';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { getWorkflowStepsForEquipment } from '../../workflow/components/utils/WFDbUtils/woFlowDbUtils';
import { getFileCategory, isAudio, isDoc, isImage, isPdf, isText, isVideo } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import DynamicTagRow from '../../../components/DynamicTagRow';
import useLabourStore from '../../../components/TopDetailLabour/LabourStore';
import { deleteWorkflowEquipFun } from '../workflows/workflowEquipUtils';
import Environment from '../../../config/Environment';
import { resolveImageSource } from '../../../components/molecules/AttachmentUtils';
import { FlashList } from '@shopify/flash-list';
import { getToken } from '../../../store/globalStore';
import { scale } from '../../../utils/Responsive';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import { WoDetailsStyles } from '../../workorderdetails/WoDetailsStyles';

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
}) => {
  const workorderworkflowid =
    work_order_workflow_id || mBoardProps?.work_order_workflow_id;
  const { fontSize, iconSize } = useFontSize();
  const newBuildRoute = route?.params?.params?.route
    ? route?.params?.params?.route
    : route?.params;
  const eqItem = CommonEquipObj(item);
  const statusData = useLabourStore(state => state.statusData);
  const orientation = HandleModeChange();
  const iconSizeValue = increaseIconSize(24, iconSize);
  const navigation = useNavigation();
  const [tagsArr, setTagsArr] = useState([]);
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

  const [isInMemoryBoard, setIsInMemoryBoard] = useState(false);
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
 
  React.useEffect(() => {
    getAppModeFromStorage();
  }, []);


    const { width } = useWindowDimensions();
  
  const ITEM_SIZE =
    increaseIconSize(IconSizes.SIZE44, iconSize) + 7;
  
  const numColumns = Math.max(
    1,
    Math.floor(width / ITEM_SIZE)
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
    if(fetchFlag && workOrderData) {
        const socketData = Array.isArray(workOrderData) ? workOrderData[0] : workOrderData
     
        if(socketData?.tableName === "attachment" && socketData?.objects[0]?.reference_type === notesTagsTypes.equipment) {
               getWoEquipmentAttachments()
      }
      if(socketData?.tableName === "tag" && socketData?.objects[0]?.reference_type === notesTagsTypes.equipment) {
               getEquipmentTags();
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
    pageName === "equipment"  && getEquipmentTags();
    setServiceId('');
  };
  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
  };



  const removeItem = (woId, recentViewId) => {
    setIsInMemoryBoard(false);
  };


      const checkMemoryBoard = async () => {
      const flag = await findByEquipmentRcentViewExists(
        10,
        item?.equipment_id,
        notesTagsTypes.equipment,
      );
      setIsInMemoryBoard(flag);
    };

  const getWoEquipmentAttachments = async (item) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
    getAttachmentByWoId,
          [MathTruncHandler(item?.equipment_id), notesTagsTypes.equipment],
          async (_, results) => {

            try {
              if (results.rows.length > 0) {
                const woEqptAttachments = await Promise.all(
                  Array.from({ length: results.rows.length }).map(
                    async (_, i) => {
                      const row = results.rows.item(i);

                      const content_type_compressed =
                        await ReadFilesFromLocalStorage(row.path_url);
                      const content_type_original =
                        await ReadFilesFromLocalStorage(row.original_path_url);

                      return {
                        file_path: row.path_url,
                        original_file_path: row.original_path_url,
                        attachment_name: row.file_name,
                        file_type: row.file_type,
                        thumbnail: `data:${row.file_type};base64,${content_type_compressed}`,
                        thumbnail_original: `data:${row.file_type};base64,${content_type_original}`,
                        attachment_id: row.id,
                        reference_type: row.reference_type,
                        reference_id: row.reference_id,
                      };
                    },
                  ),
                );
                setGalleryAttachments(woEqptAttachments);
              } else {
                    setGalleryAttachments([]);
              }
            } catch (error) { }
          },
          (_, _error) => { },
        );
      });
    } catch (error) { }
  }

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
          [EquipmentId, notesTagsTypes.equipment],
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
      // saveFlagForTabRender(true);
      setEquipDeleteProgress(false);
      setEqpDeleteModalVisible(false);
    } catch (error) { }
  };
  const showPdfFun = async data => {
    if (data?.file_type?.includes(PDF)) {
      FileViewer.open(data?.original_file_path)
        .then(() => { })
        .catch(error => { });
    }
  };
  const NavigateToImage = (it, index) => {
    if (it?.file_type?.startsWith(APPLICATIONSLASH)) {
      showPdfFun(it);
      AttachmentCloseModal()
    }  else if (isText(it?.file_type) || isDoc(it?.file_type)) {
          FileViewer.open(it?.path_url || it?.file_path)
            .then(() => { })
            .catch(error => { });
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
    setEqptinfoModalVisible(false)
           SubNavigation({to:Strings.TOP_EQUIP_TABS_NAVIGATION,             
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




const renderAttachmentItem = useCallback(
  ({ item, index }) => {
    if (!item?.file_type) return null;

    const fileType = getFileCategory(item?.file_type);
    if (!fileType) return null;


    const handlePress = () => {
      NavigateToImage(item, index);
    };

    const handleLongPress = () => {
      HandleAttachmentDeleteModal(item, true);
    };

    const imageSource = resolveImageSource(item, fileType);
    return (
      <View style={{paddingVertical:3}}>
        <Pressable
          onPress={handlePress}
          onLongPress={handleLongPress}
          delayLongPress={300}
        >
          <Image
            source={imageSource}
            style={styles.excelandText(iconSize)}
            resizeMode="cover"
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
      <Pressable testID='EqprCard'
        style={{ paddingHorizontal:scale(6), alignSelf: 'center' }}
        onPress={handleEquipNav}
        onLongPress={() => {
          if (pageName !== 'Customer') {
            HandleEqpDelModal(item);
          }
        }}
      // }}
      >
        <View
          style={EquipmentStyles.eqCardStyles(orientation)}>
          <View style={EquipmentStyles.eqptMainView}>
            <View
              style={{
                flexDirection: 'row',
                width: orientation === Varaitions.LANDSCAPE ? '75%' : '55%',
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
                    <AnchorIcon width={25} height={25} />
                  </View>
                </Pressable>
              )} */}
            </View>
            
            <View
              style={EquipmentStyles.srNoView}
              pointerEvents={
                statusData?.complete_status == 1 ? 'none' : 'auto'
              }>
                <Pressable onPress={goToEquipLink} style ={styles.touchWrapper}>
                   <EquipPieIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      //  style={{marginRight:5}}
                    />
                </Pressable>
      
                <View style={EquipmentStyles.memoView}>
                  {currentMode !== 'production' &&
                 <Pressable onPress={handleEquipInfoPress} style ={styles.touchWrapper}>
                    <EquipinfoIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      // style={{marginRight:5}}
                    />
                  </Pressable>
}
             </View>
                     {isInMemoryBoard ? (
                <View style={EquipmentStyles.memoView}>
                  <Pressable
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
              )}
              {/* <Pressable
                onPress={() => {
                  setColorModalVisible(true);
                  setServiceId(woId || route?.params?.sono);
                  setEquipmentId(item?.equipment_id);
                }} >
                <View style={EquipmentStyles.tagImgView}>
                  <Text style={EquipmentStyles.tagImgTxt(fontSize)}>Tag</Text>
                  <EditPlusIcon
                    width={15}
                    height={15}
                    style={{ color: Colors.black, marginLeft: 3 }}
                  />
                </View>
              </Pressable> */}
            </View>
          </View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                flexWrap: 'nowrap', // prevent wrapping to next line
                marginLeft:7
              }}
            >
              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                  flexShrink: 1, // allow shrinking if needed
                }}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                Model: {item?.model_number}
              </Text>

              <View style={{ width: 15 }} /> 

              <Text
                style={{
                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                  textAlign: 'right',
                  flexShrink: 1,
                }}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                Serial No: {item?.serial_number}
              </Text>
              </View>


                   {/* <Pressable
                onPress={() => {
                  setColorModalVisible(true);
                  setServiceId(woId || route?.params?.sono);
                  setEquipmentId(item?.equipment_id);
                }} >
                <View style={EquipmentStyles.tagImgView}>
                  <Text style={EquipmentStyles.tagImgTxt(fontSize)}>Tag</Text>
                  <EditPlusIcon
                    width={15}
                    height={15}
                    style={{ color: Colors.black, marginLeft: 3 }}
                  />
                </View>
              </Pressable> */}




            <View style={WoDetailsStyles.servicedateView}>
              <Pressable
                style={{ marginTop: scale(4) }}
                onPress={() => {
                  setColorModalVisible(true);
                  setServiceId(woId || route?.params?.sono);
                  setEquipmentId(item?.equipment_id);
                }}
              >
                <View
                  style={{
                    flexDirection: FlexProps.DIRECTIONROW,
                    alignItems: alignProps.ITEMSCENTER,
                    justifyContent: JustifyContentProps.CONTENTCENTER,
                    borderRadius: scale(20),
                    flexWrap: 'wrap',
                    backgroundColor: Colors.TXTINPT,
                    padding:scale(4)
                  }}
                >
                  <Text
                    style={{
                      // marginLeft: 3,
                      color: 'black',
                      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                      fontFamily: FontsFamily.SOFIAPRO,
                      textAlign:'center',
                    
                    }}
                  >
                    Add Tag
                  </Text>

                  <Icon
                    name={Strings.ADDPLUS}
                    size={increaseIconSize(IconSizes.SMALL, iconSize)} // LARGE is too big
                    color={'black'}
                  />
                </View>
              </Pressable>
              {/* {tagsById?.length > 0 && (
                            <View
                              ref={tagsViewRef}
                              style={{
                                width: containerWidth,
                                flexDirection: !expanded ? 'row' : 'column'
                              }}
                            >
                              <ScrollView
                                horizontal={expanded ? false : true}
                                showsVerticalScrollIndicator={false}
                                style={{ width: !expanded ? '80%' : 'auto' }}
                              >
                                <View onLayout={(e) => {
                                  const totalWidth = e.nativeEvent.layout.width;
                                  setShowDots(totalWidth > scrollWidth);
                                }}
                                  style={{
                                    flexDirection: 'row',
                                    flexWrap: expanded ? 'wrap' : 'nowrap', // toggle row/column
                                    // marginRight: 15,
                                    // paddingHorizontal: scale(10),
                                    // // paddingVertical: scale(6),
                                  }}
                                >
                                  {tagsById?.map((it) => (
                                    <TagItems
                                      key={it.id}
                                      it={it}
                                      handlerLongClick={handlerLongClick}
                                    />
                                  ))}
              
              
                                </View>
              
                              </ScrollView>
                              {!expanded && showDots && (
                                <Pressable onPress={expandImagesHandler}
                                  hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                                  style={Workorderstyles.iconHorizontal}
                                >
                                  <Icon name="ellipsis-horizontal" size={18} color="#555" />
                                </Pressable>
                              )}
                              {expanded && (
                                <Pressable
                                  hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                                  onPress={collapseImagesHandler}
                                  style={{ alignSelf: 'flex-end', marginTop: 8, marginRight: 10 }}
                                >
                                  <Text style={{ color: '#007AFF', fontWeight: '600' }}>Show Less</Text>
                                </Pressable>
                              )}
                            </View>
                          )} */}
            </View>
          {cardViewExpanded === true && (
            <View>
                <DynamicTagRow
                  tags={tagsArr}
                  expanded={expanded}
                  setExpanded={setExpanded}
                  showDots={showDots}
                  setShowDots={setShowDots}
                  scrollWidth={scrollWidth}
                  iconStyle={Workorderstyles.iconHorizontal}
                  onLongPressTag={handlerLongClick}
                />
            </View>
          )}
            <View style={styles.equipmentImageContainer}>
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
    gap: 3,
  },
    containerStyle: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
  },
      excelandText: iconSize => ({
      height: increaseIconSize(IconSizes.SIZE44, iconSize),
      width: increaseIconSize(IconSizes.SIZE44, iconSize),
      borderRadius: 2,
    }),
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
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  })
});
