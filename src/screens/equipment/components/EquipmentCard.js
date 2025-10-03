import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
} from 'react-native';
import EquipmentStyles from '../EquipmentStyles';
import NetInfo from '@react-native-community/netinfo';

import Strings from '../../../utils/Strings';
import TagItems from '../../workorder/workorder/tags/TagItems';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import TagNameModal from '../../workorder/modals/tagdeletemodal/TagNameModal';
import ColorModal from '../../workorderdetails/ColorModal';
import { useNavigation } from '@react-navigation/native';
import CommonEquipObj from '../CommonEquipObj';
import AnchorIcon from '../../../assets/Images/Manuals.svg';
import EditPlusIcon from '../../../assets/Images/EditPlus.svg';
import {
  APPLICATIONSLASH,
  notesTagsTypes,
  PDF,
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
import { WoListImageModal } from '../../workorder/modals/wolistimagemodal/WoListImageModal';
import FileViewer from 'react-native-file-viewer';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { ReadFilesFromLocalStorage } from '../../../services/LocalDeviceStorage';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { DeleteAttachmnetById } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { equipmentDeleteProp, FlexProps, FontsFamily, increaseIconSize } from '../../../utils/Values';
import { SubNavigation } from '../../../navigation/SubNavigation';

import MemoryBoardIcon from '../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import Colors from '../../../utils/Colors';
import { deleteTagAsync, deleteTagByIdLocal } from '../../../services/WorkOrderService';
import { getWoWfIdsByEquipmentId } from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';

const EquipmentCard = ({ 
  item,
  index,
  woId,
  uId,
  route,
  mBoardProps,
  pageName,
  equipmentUpdate,
  referencetype,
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

  const orientation = HandleModeChange();
  const iconSizeValue = increaseIconSize(23, iconSize);
  const navigation = useNavigation();
  const [tagsArr, setTagsArr] = React.useState([]);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [TagFullName, SetTagFullName] = React.useState({});
  const [Wonum, SetWonum] = React.useState('');
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [eqptImageModalVisible, seteqptImageModalVisible] =
    React.useState(false);

  const [cardViewExpanded, setcardViewExpanded] = React.useState(true);
  const [eqptmanualCount, seteqptmanualCount] = React.useState(0);

  const [eqID, setEqID] = useState(null);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [eqpDeletemodalVisible, setEqpDeleteModalVisible] = useState(false);
  const [eqpDeleteItem, setEqpDeleteItem] = useState({});
  const [selectedEqpImage, setSelectedEqpImage] = useState({});
  const [imageindex, setImageindex] = React.useState(0);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [equipDeleteProgress, setEquipDeleteProgress] = React.useState(false);

   const {eqptWoAttachments, seteqptWoAttachments } = useTabData();

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };
  const uuid = Uuid();
  const isConnected = useIsConnected();

  const getEquipmentTags = React.useCallback(async () => {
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

  React.useEffect(() => {
    getEquipmentTags();
  }, [getEquipmentTags]);

  const tagUpdated = value => {
    const updateTagArr = tagsArr.filter(it => it.id !== value.id);
    setTagsArr(updateTagArr);
    setcardViewExpanded(true);
  };
  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
    SetWonum(item);
  };

  const handleNewTagPush = tag => {
    setTagsArr(prevTags => [...prevTags, tag]);
    setServiceId('');
  };
  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
  };

  const getMemoryInfo = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view',
        [],
        async (_, results) => {
          if (results.rows.length > 0) {
            let memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }

            // Filter memoryNoteData to remove items with reference_type equal to 100
            const filteredData = memoryNoteData;

            let res = await fetchSingeResultSet(filteredData);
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
  }, []);

  const manualsCount = async () => {
    const netState = await NetInfo.fetch();
    if (netState.isConnected) {
      const EqptManualCount = await getManualCountAsync(
        item?.manufacturer_code,
        item?.model_number,
      );
      seteqptmanualCount(EqptManualCount?.count);
    } else {
      seteqptmanualCount(0);
    }
  };
  React.useEffect(() => {
    getMemoryInfo();
  }, [getMemoryInfo]);

  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          note.recent_view_id !== recentViewId || note.work_order_id !== woId,
      );
    });
    setIsInMemoryBoard(false);
  };

  React.useEffect(() => {
    const checkMemoryBoard = async () => {
      const flag = await findByEquipmentRcentViewExists(
        10,
        item?.equipment_id,
        notesTagsTypes.equipment,
      );

      setIsInMemoryBoard(flag);
    };
    checkMemoryBoard();
    manualsCount();
  }, [item?.equipment_id, route?.params?.sono]);

  const getWoEquipmentAttachments = React.useCallback(async () => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM attachment WHERE reference_id=? AND reference_type=?',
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
                seteqptWoAttachments(woEqptAttachments);
              }
            } catch (error) { }
          },
          (_, _error) => { },
        );
      });
    } catch (error) { }
  }, [item?.equipment_id]);

  React.useEffect(() => {
    if(eqptWoAttachments?.length == 0){
      getWoEquipmentAttachments();
    }
  }, [getWoEquipmentAttachments]);

  const deleteEquipmentByIdLocal = (equipmentId, workOrderWorkflowId, woWfIds) => {
    return new Promise((resolve, reject) => {
      const workOrderId = woId || route?.params?.sono;
      const custId = route?.params?.custNo || route?.params?.custItem;
      if (!equipmentId || !workOrderId) {
        return reject({
          success: false,
          message: 'Missing equipmentId or workOrderId',
        });
      }

      db.transaction(tx => {
        const isNumeric = /^\d+$/.test(equipmentId);
        if (!isNumeric) {
          tx.executeSql(
            'DELETE FROM equipment WHERE equipment_id = ? AND customer_id = ?',
            [equipmentId, custId],
            (tx, deleteResults) => {
              const equipmentDeleted = deleteResults.rowsAffected > 0;
            },
          );
        }
        
        for(let i=0; i<woWfIds?.length; i++){
          tx.executeSql(
            `UPDATE work_order_workflow
               SET equipment_id = ?
               WHERE work_order_workflow_id = ?`,
            ['', MathTruncHandler(woWfIds[i])],
            () => {
              resolve({
                success: true,
                message: 'workflow updated',
              });
            },
            (tx, error) => {
              console.error('workflow Update failed:', error);
              reject({
                success: false,
                message: 'workflow update failed',
                error,
              });
            },
          );
        }
        if (workOrderWorkflowId) {
          return;
        }

        tx.executeSql(
          'DELETE FROM work_order_equipment WHERE equipment_id = ? AND work_order_id = ?',
          [equipmentId, workOrderId],
          (tx, deleteResults) => {
            const equipmentDeleted = deleteResults.rowsAffected > 0;
            if(equipmentDeleted){
              resolve({
                success: true,
                message: 'Equipment Removed',
              });
            }
          },
          (tx, error) => {
            console.error('Remove failed:', error);
            reject({
              success: false,
              message: 'Failed to remove equipment',
              error,
            });
          },
        );
      });
    });
  };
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
  const getAttachmentsEquipment = EquipmentId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM attachment WHERE reference_id = ?`,
          [EquipmentId],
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
          AND reference_type = ${notesTagsTypes.equipment}
          AND work_order_id = ?`,
          [EquipmentId,route?.params?.sono],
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
  const { saveFlagForTabRender } = useTabData();
  const HandleEqpDelModal = delitem => {
    setEqpDeleteModalVisible(true);
    setEqpDeleteItem(delitem);
  };
  const HandleEquipdelete = async () => {
    try {
      setEquipDeleteProgress(true);
      const uuidNo = await generateUuidGlobal();
      const ids = await getAttachmentsEquipment(
        MathTruncHandler(eqpDeleteItem?.equipment_id),
      );
      if (ids?.length > 0) {
        for (let i = 0; i < ids?.length; i++) {
          await DeleteAttachmnetById(isConnected, uuidNo, ids[i]);
        }
      }
      await deleteAttachmentsEquipment(
        MathTruncHandler(eqpDeleteItem?.equipment_id),
      );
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
      const wfId = deleteProp === equipmentDeleteProp?.workorder ? 0 : MathTruncHandler(workorderworkflowid)
      await equipmentDelete(
        eqpDeleteItem?.equipment_id,
        eqpDeleteItem?.work_order_id || route?.params?.sono,
        wfId,
      );
      const woWfIds = await getWoWfIdsByEquipmentId(
        String(eqpDeleteItem?.equipment_id),
        eqpDeleteItem?.work_order_id || route?.params?.sono,
      );
      await deleteEquipmentByIdLocal(
        String(eqpDeleteItem?.equipment_id),
        wfId,
        deleteProp !== equipmentDeleteProp?.workorder ? [...woWfIds, workorderworkflowid] : woWfIds,
      );
      equipmentUpdate(
        String(eqpDeleteItem?.equipment_id),
        wfId,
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
    } else {
      seteqptImageModalVisible(true);
      setImageindex(index);
      setSelectedEqpImage(it);
      seteqptWoAttachments(eqptWoAttachments);
    }
  };
  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    const currentAttachment = eqptWoAttachments[activeIndex];
    const isImageOrVideo =
      currentAttachment?.file_type?.startsWith('image/') ||
      currentAttachment?.file_type?.startsWith('video/');

    const indexToUse = isImageOrVideo ? activeIndex : activeIndex + 1;
    setSelectedEqpImage(eqptWoAttachments[indexToUse]);
    seteqptWoAttachments(eqptWoAttachments);
  };

  const HandleAttachmentDeleteModal = item => {
    setDeleteModal(true);
    setAttachmentItem(item);
  };
  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };
  const TotalAttachmentsFilter = attachName => {
    if (!attachName) return;
    const normalizedId = attachName?.toString();
    try {
      const currentIndex = eqptWoAttachments.findIndex(
        item =>
          item?.attachment_name?.toString() === normalizedId ||
          item?.filename?.toString() === normalizedId,
      );
      const isLastAttachment = currentIndex === eqptWoAttachments.length - 1;
      const nextIndex = isLastAttachment ? 0 : currentIndex;

      if (isLastAttachment) {
        handleImageIndex(nextIndex);
      }

      const attachments = eqptWoAttachments?.filter(
        item =>
          !(
            item?.attachment_name?.toString() === normalizedId ||
            item?.filename?.toString() === normalizedId
          ),
      );

      if (!attachments.length) {
        seteqptImageModalVisible(false);
      }
      seteqptWoAttachments(attachments);
      seteqptImageModalVisible(false);
    } catch (error) { }
  };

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
              : null,
        work_order_workflow_id: workorderworkflowid,
        screen: 'Library',
      },
      navigation: navigation,
    });
  };
  return (
    <>
    <View style={EquipmentStyles.equipViewDetails}>
      <TouchableOpacity
        style={{ width: '100%', alignItems: 'center' }}
        onPress={() => {
          navigation.navigate(Strings.TOP_EQUIP_TABS_NAVIGATION, {
            screen: Strings.EQUIPMENT_INFO,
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
                    : null,
              work_order_workflow_id: workorderworkflowid,
            },
          });
        }}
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
                width:
                  orientation === Varaitions.LANDSCAPE
                    ? '85%'
                    : (WINDOWWIDTH * 65) / 100,
              }}>
              <Text
                style={EquipmentStyles.EqHeaderText(fontSize)}
                numberOfLines={1}>
                {eqItem?.equipment_type}
                {'  '}
                {eqItem?.manufacturer_code}
              </Text>

              {eqptmanualCount > 0 && (
                <TouchableOpacity onPress={handleManualPress}>
                  <View style={{ paddingHorizontal: 5 }}>
                    <AnchorIcon width={25} height={25} />
                  </View>
                </TouchableOpacity>
              )}
            </View>

            <View
              style={EquipmentStyles.srNoView}
              pointerEvents={
                route?.params?.jobStatus === 'Completed' ? 'none' : 'auto'
              }>
              {isInMemoryBoard ? (
                <View style={EquipmentStyles.memoView}>
                  <TouchableOpacity
                    onPress={() => {
                      setMemoryBoardPreview(!MemoryBoardPreview);
                      setSelectedItem({ ...item, type: 'EQUIPMENT' });
                    }}>

                    <BlueMemoryBoardIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={() => {
                    setAddMemoryBoardModalVisible(true);
                    setEqID(item?.equipment_id);
                  }}>
                  <View style={EquipmentStyles.memoView}>

                    <MemoryBoardIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </View>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                onPress={() => {
                  setColorModalVisible(true);
                  setServiceId(woId || route?.params?.sono);
                  setEquipmentId(item?.equipment_id);
                }}>
                <View style={EquipmentStyles.tagImgView}>
                  <Text style={EquipmentStyles.tagImgTxt(fontSize)}>Tag</Text>
                  <EditPlusIcon
                    width={15}
                    height={15}
                    style={{ color: Colors.black, marginLeft: 3 }}
                  />
                </View>
              </TouchableOpacity>
            </View>
          </View>
          <View
            style={{
              width: '100%',
              justifyContent:"space-evenly",
              flexDirection: 'row',
              flexWrap: 'wrap',
            }}>
              <Text style={{ fontFamily: FontsFamily.SOFIAPROMEDIUM }}>
                Model: {item?.model_number}
              </Text>
              <Text
                style={{
                  textAlign: 'right',
                  alignSelf: 'stretch',
                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                }}>
                Serial No: {item?.serial_number}
              </Text>
          </View>
          {cardViewExpanded === true && (
            <View>
              <ScrollView
                contentContainerStyle={{ flexGrow: 1 }}
                horizontal={false}
                keyboardShouldPersistTaps={"handled"}
                showsVerticalScrollIndicator={false}>
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    padding: 3,
                  }}>
                  {tagsArr?.map(it => (
                    <TagItems
                      key={it.id}
                      it={it}
                      item={item}
                      handlerClick={handlerClick}
                      handlerLongClick={handlerLongClick}
                    />
                  ))}
                </View>
              </ScrollView>
            </View>
          )}
          <View style={styles.equipmentImageContainer}>
            {eqptWoAttachments?.length > 0 && (
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  // gap: 8,
                }}>

                {eqptWoAttachments.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => NavigateToImage(item, index)}
                    onLongPress={() => HandleAttachmentDeleteModal(item)}

                  >


                    <View style={{ margin: 2, flex: 1 }}>
                      {item.file_type?.includes('image/') ? (
                        <Image
                          source={{
                            uri: item?.thumbnail_content
                              ? `data:${item?.file_type};base64,${item?.thumbnail_content}`
                              : `file://${item?.file_path}`,
                          }}
                          style={{
                            width: 45,
                            height: 45,
                            borderRadius: 3,

                          }}
                          resizeMode="cover"
                        />
                      ) : item.file_type?.includes('video/') ? (
                        <Image
                          source={require('../../../assets/Images/videoimage.png')}
                          style={{
                            width: 45,
                            height: 45,
                            // resizeMode: 'cover',
                            //  marginLeft:3
                          }}
                        />
                      ) : (
                        <Image
                          source={require('../../../assets/Images/pdfimg.jpg')}
                          style={{
                            width: 45,
                            height: 45,
                            // resizeMode: 'cover',
                          }}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
          <View style={EquipmentStyles.tagsBottomMargin} />

          
        </View>
      </TouchableOpacity>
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

          {MemoryBoardPreview && (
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
          )}
          {DeleteTagModalVisible && (<DeleteTagModal
            handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
            handleDeleteTagCloseModal={DeleteTagModalVisible}
            navigation={navigation}
            tagname={DeleteTag}
            tagupdate={value => tagUpdated(value)}
          />)}
         {eqpDeletemodalVisible && ( <EquipmentDeleteModal
            HandleEquipdelete={HandleEquipdelete}
            HandleModalClose={() => setEqpDeleteModalVisible(false)}
            DeleteItem={eqpDeleteItem}
            eqpDeletemodalVisible={eqpDeletemodalVisible}
            equipDeleteProgress={equipDeleteProgress}
          />)}
          {TagNameModalVisible && (<TagNameModal
            handleTagNameModal={() => setTagNameModalVisible(false)}
            handleTagNameCloseModal={TagNameModalVisible}
            navigation={navigation}
            tagfullname={TagFullName}
            workordernum={Wonum}
          />)}

          {AddMemoryBoardModalVisible && (<AddMemoryBoardNote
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
          />)}

          {eqptImageModalVisible && (<WoListImageModal
            ImageModal={() => seteqptImageModalVisible(false)}
            handleImage={eqptImageModalVisible}
            activeObject={selectedEqpImage}
            workOrderAttachments={eqptWoAttachments}
            SetActiveObject={setSelectedEqpImage}
            Index={imageindex}
            handleImageIndex={handleImageIndex}
            AttachmentCloseModal={AttachmentCloseModal}
            deleteModal={deleteModal}
            attachmentItem={attachmentItem}
            TotalAttachmentsFilter={TotalAttachmentsFilter}
            specificStepItem={attachmentItem?.reference_id}
            HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
          />)}
         {deleteModal && ( <AttachmentDeleteModal
            AttachmentCloseModal={AttachmentCloseModal}
            deleteModal={deleteModal}
            attachmentItem={attachmentItem}
            TotalAttachmentsFilter={TotalAttachmentsFilter}
            specificStepItem={attachmentItem?.reference_id}
          />)}
          </>
  );
};

export default EquipmentCard;

const styles = StyleSheet.create({
  equipmentImageContainer: {
    flexDirection: FlexProps.DIRECTIONROW,
    gap: 3,
  },
});
