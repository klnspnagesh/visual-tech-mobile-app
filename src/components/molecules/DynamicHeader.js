import React, {useState,useEffect, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FontsValues,
  FontsFamily,
  paddingValues,
  alignProps,
  FlexProps,
  JustifyContentProps,
  IconSizes,
  IconNames,
  AttachmentDimensions,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';

import RNFS from 'react-native-fs';
import RNFetchBlob from 'react-native-blob-util';
import {
  ADD_WORKFLOW_PAGE,
  DYNAMICHEADER,
  WINDOWWIDTH,
  Status,
  notesTagsTypes,
  TOP_CUST_TABS_NAVIGATION,
  DocumentPickerTabs,
  WORK_ORDER_DETAILS,
  TOKEN,
  APIMETHODS,
  CONTENT_TYPE,
  ACCEPT,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';

import SoStatusModal from './SoStatusModal';
import WorkFlowHeaderModal from '../../screens/workflow/WorkFlowModals/WorkFlowHeaderModal';
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
import {StackActions, useIsFocused} from '@react-navigation/native';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomerModal from '../../screens/workorder/modals/customermodal/CustomerModal';
import {EventRegister} from 'react-native-event-listeners';
import {useFontSize} from '../FontSizeContext';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import db from '../../sqlDatabase/SqliteMainDb';
import AttachPickerModal from '../../screens/workflow/WorkFlowModals/AttachPickerModal';
import CameraModal from '../../screens/workflow/CameraModal';
import {
  compressImagefun,
  originalImageCompressFun,
} from '../organisms/CompressFunction';
import VideoModal from '../../screens/workflow/VideoModal';
import {Video} from 'react-native-compressor';
import {PostAttachMediaAsync} from '../../services/WorkFlowService';
import {checkWorkOrderAttachmentExists, insertAttachment, insertOrUpdateAttachment, updateAttachment} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import {WorkOrderUseContext} from '../../screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import ArrowIcon from '../../assets/Images/arrow.svg';
import useIsConnected from '../atoms/useIsConnected';
import AddIcon from '../../assets/Images/plus.svg';
import GalleryAddIcon from '../../assets/Images/GalleryAdd.svg';
import { generateUuidGlobal } from '../../services/Uuid';
import { WorkflowsTestIds, WorkOrderTestIds } from '../../utils/AutomationTestId';
import { getWoName } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import CommonSyncIcon from '../../screens/workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from '../organisms/DataSyncModal';
import useLabourStore from '../TopDetailLabour/LabourStore';
import { useAuthStore } from '../../store/globalStore';
import Environment from '../../config/Environment';
import { getAttachmentSasUrlByPathUrl, postVideoAttachByUrl, postVideoAttachForBlob } from '../../services/AttachServices';
const DynamicHeader = ({
  route,
  navigation,
  title,
  handleWoStatusFun,
  assignmentId,
  customerNameField
}) => {
  const {handleAttachmentTable} = WorkOrderUseContext();
  const {fontSize, iconSize} = useFontSize();
  const {woDetails,setWoDetails,showHideFields} = useTabData();
  const setStatusData = useLabourStore(state => state.setStatusData);
  const statusData = useLabourStore(state => state.statusData);
  const [isInSelection, setIsInSelection] = useState(false);
  const [detailsHeaderModalVisable, setDetailsHeaderModalVisable] = useState(false);
  const [workFlowsHeaderModalVisable, setWorkFlowsHeaderModalVisable] = useState(false);
  const [custAttachmentsModal, setCustAttachmentsModal] = useState('');
  const [CustomerModalVisible, setCustomerModalVisible] = useState(false);
  const [cameraModalVisible, setcameraModalVisible] = useState(false);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] = useState(false);
  const [cameraLoading, setcameraLoading] = useState(false);
  const [cameraSwitch, setcameraSwitch] = useState(false);
  const [RecVideo, setRecVideo] = useState(false);
  const [videoModalVisible, setvideoModalVisible] = useState(false);
  const [videoSwitch, setVideoSwitch] = useState(false);
  const [workOrderName, setWorkOrderName] = useState('');


  
  const HeaderName = () => {
    
  if (!customerNameField?.view) { 
    return route?.woName;
  }
  return route?.customerName ?? route?.woObject?.Customer?.name;
};
  const [detailsFieldsExpand, setDetailsFieldsExpand] = useState(true)
   const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const isLunchTask = useMemo(() => {
    return Boolean(
      route?.woObject?.isTaskLunch ??
      route?.woObject?.Technician?.reference_type ===
      notesTagsTypes.unapplied_time
    );
  }, [route?.woObject]);

 
  const isFocused = useIsFocused();
  const orientation = HandleModeChange();

  const handleNewStatusPush = newStatus => {
    handleWoStatusFun(newStatus);
       saveUserInLocalStorageAsync(newStatus?.data?.status, 'PrevS');
  };

  const getStatusData = newStatus => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM status where status = ?',
        [newStatus],
        async (_, results) => {
          if (results.rows.length > 0) {
            const statusData = [];
            for (let i = 0; i < results.rows.length; i++) {
              statusData.push(results.rows.item(i));
            }
            setStatusData(statusData[0]);
            setWoDetails({...woDetails, status: statusData[0]?.status})
          } else {
            setStatusData({});
          }
        },
        (_, error) => {
          console.error('Error fetching status:', error);
          return true;
        },
      );
    });
  };

  useEffect(() => {
    getStatusData(woDetails?.status || route?.jobStatus);
    fetchWoName(route?.interfacenumber || route?.sono);
    const listener = EventRegister.addEventListener(
      'Wo status change',
      (updatedStatus) => {
        getStatusData(updatedStatus);
      }
    );
    return () => {
      EventRegister.removeEventListener(listener);
    };
  }, [route,woDetails?.status]);

  const getActionOnHeader = () => {
    if (title === Strings.WODETAIL) {
      setDetailsHeaderModalVisable(true);
    }
    else if (title === Strings.WORKFLOW) {
      setWorkFlowsHeaderModalVisable(true);
    }
    else if (title === Strings.MEDIACENTER2 || title === Strings.REGISTRY  ) {
      setDetailsHeaderModalVisable(true);
    }
  };


  const handleCloseDetailHeaderModal = () => {
    setDetailsHeaderModalVisable(false);
  };

  const handleCloseWorkflowModal = () => {
    setWorkFlowsHeaderModalVisable(false);
  };

  const expandAllWorkflowsHandle = async () => {
    EventRegister.emit('EXPANDED_ALL_WORKFLOWS', true);
  };

  const expandAllWorkOrderDetailsHandle = async () => {
    EventRegister.emit('EXPANDED_ALL_WORKORDER_DETAILS', detailsFieldsExpand);
    setDetailsFieldsExpand(!detailsFieldsExpand)
  };
    const expandAllMediaHandle = async () => {
    EventRegister.emit('EXPANDED_ALL_MEDIA', true);
  };


  const handleAttachModal = () => {
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
    setCustAttachmentsModal(!custAttachmentsModal);
  };

  const handleTakeaPhoto = () => {
    setcameraModalVisible(!cameraModalVisible);
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
    setCustAttachmentsModal(!custAttachmentsModal);
  };

  const handleTakeaVideo = () => {
    setvideoModalVisible(!videoModalVisible);
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
    setCustAttachmentsModal(!custAttachmentsModal);
  };

  const takePicture = async photo => {
    if (photo) {
      try {
        const uri = photo.path;
        const base64Compressed = await compressImagefun(uri);
        const base64Original = await originalImageCompressFun(uri);
        const reqBody = {
          ...photo,
          base64: base64Original?.base64_original,
          base64Compressed: base64Compressed?.base64,
          uri: photo.path,
        };
        const res = await PostAttachmentMedia(
          reqBody,
          DocumentPickerTabs.IMAGE,
        );
        setcameraModalVisible(false);
      } catch (error) {}
    }
  };

  const isConnected = useIsConnected();
  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };
  const switchVideoFun = () => {
    setVideoSwitch(!videoSwitch);
  };

  const handleStartRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        setRecVideo(true);
        await cameraRef.current.startRecording({
          flash: 'off',
          onRecordingError: stopRecordingHandler,
          onRecordingFinished: video => {
            handleMediaCaptured(video, 'video');
            stopRecordingHandler()
          },
        });
      } catch (error) {
        stopRecordingHandler()
      }
    }
  };

  const stopRecordingHandler = () => {
    setRecVideo(false)
  }

  // const handleMediaCaptured = async (video, type) => {
  //   if (type === 'video') {
  //     try {
  //       const uri = video.path;
  //       const fileInfo = await RNFS.stat(uri);
  //       const fileSizeInBytes = fileInfo.size;
  //       const maxFileSize = 20 * 1024 * 1024;
  //       if (fileSizeInBytes > maxFileSize) {
  //         Alert.alert(
  //           'File Size Exceeded',
  //           'Video file size exceeds the limit. Please record a shorter video.',
  //           [{text: 'OK', onPress:stopRecordingHandler}],
  //         );
  //         return;
  //       }

  //       const base64Original = await RNFS.readFile(uri, 'base64');
  //       const compressedUri = await Video.compress(uri, {
  //         compressionMethod: 'manual',
  //       });
  //       const base64Compressed = await RNFS.readFile(compressedUri, 'base64');

  //       const data = {
  //         base64Original: base64Original,
  //         base64Compressed: base64Compressed,
  //         base64: base64Original,
  //         uri: uri,
  //       };

  //       await PostAttachmentMedia(data, DocumentPickerTabs.VIDEO);
  //     } catch (error) {}
  //   }
  // };



const handleMediaCaptured = async (video, type) => {
  if (type !== 'video') return; // keep image flow as-is if needed
   setcameraLoading(true);
  try {
    const originalUri = video.path;

    // Quick size check (optional – you can raise limit a lot now)
    const stat = await RNFS.stat(originalUri);
    const fileSizeMB = stat.size / (1024 * 1024);
    if (fileSizeMB > 1500) { // e.g. 1.5 GB – adjust as you like
      Alert.alert('Video too large', 'Please record shorter video (max ~1.5 GB).');
      return;
    }

    // Optional: compress only if very large (test without!)
    let uploadUri = originalUri;
    let shouldCompress = fileSizeMB > 80; // example threshold

    if (shouldCompress) {
      uploadUri = await Video.compress(originalUri, {
        compressionMethod: 'auto', // or 'manual' + bitrate: 2000 * 1000
      });
    }

    // Generate unique filename (match your backend convention)
    const uuid = await generateUuidGlobal(); // your helper
    const woOrRefId = route.sono || route?.wonum || route?.custItem;
    const fileName = `${woOrRefId}_${uuid}_video.mp4`; // adjust pattern
    // Step 1: Get SAS from your backend
    const responseData = await postVideoAttachByUrl(fileName);

    const { upload_url, blob_url, filename } = responseData;

    const finalBlobUrl = await uploadVideoToAzureBlob({
      videoUri: uploadUri,
      sasBlobUrl: upload_url,       // ← this is the full blob SAS URL
      blobName: filename,           // or extract from upload_url if needed
    });


    // Step 3: Notify backend / save locally (replaces old base64 POST)
    const attachmentData = {
      file_type: 'video/mp4',
      filename:  filename,
      work_order_id: Number(woOrRefId),
      reference_id: Number(woOrRefId),
      reference_type: route?.custItem ? 10 : 100,
      uuid_uuid: uuid,
      created_date: `${new Date()}`,
      attachment_id: 0,
      path_url: blob_url,  
      device_local_db_id: "2",
      action: APIMETHODS.POST,
    };
    const res = await postVideoAttachForBlob(attachmentData);
    // Call your old endpoint but without content/base64
    // OR better: create new endpoint like /api/Attachment/RegisterAfterUpload

    if (res?.success) {
      const attachmentRecord = res?.data?.attachment;
      const ifFileExists = await checkWorkOrderAttachmentExists(
        attachmentRecord.reference_id,
        attachmentRecord.file_name,
      );
      if (ifFileExists) {
        Alert.alert('File Already Exsits!');
        return;
      } else {
        const localfileattachmentscompressed = await storeLocalDeviceAttachments(
          attachmentRecord.file_name,
          attachmentRecord.thumbnail_content,
        );
        setvideoModalVisible(false);
        setcameraLoading(false);
        setVideoSwitch(false);
        EventRegister.emit('EventListener for Library add', {
          ...attachmentRecord,
          file_path: localfileattachmentscompressed,
          original_file_path: attachmentRecord?.path_url,
          id: attachmentRecord?.attachment_id,
        });
       await insertAttachment(
        attachmentRecord,
        localfileattachmentscompressed,
        attachmentRecord?.path_url
      );
      }
      // let sasUrl = null;

      // try {
      //   sasUrl = await getAttachmentSasUrlByPathUrl(attachmentRecord?.path_url);
      // } catch (e) {
      //   console.warn(e, 'Failed to get SAS URL....');
      // }


        
    }


    // Success
    Alert.alert('Success', 'Video uploaded!');
    // clean up local files if wanted
    await RNFS.unlink(originalUri).catch(() => {});
    if (uploadUri !== originalUri) await RNFS.unlink(uploadUri).catch(() => {});

  } catch (error) {
    console.error('Video upload failed:', error);
    Alert.alert('Upload failed', 'Please try again.');
  } finally {

  }
};




async function uploadVideoToAzureBlob({
  videoUri,
  sasBlobUrl,
}) {
  let filePath = videoUri.replace('file://', '');
  const MAX_RETRIES = 3;
 
  try {
    // Step 2: Upload video directly to Azure
    const resp = await RNFetchBlob.fetch(
      "PUT",
      sasBlobUrl,
      {
        "x-ms-blob-type": "BlockBlob",
        "Content-Type": "video/mp4"
      },
      RNFetchBlob.wrap(filePath)
    );
 
    // Optional: log more detail on failure
    if (resp.respInfo.status !== 201) {
      console.warn('Chunk failed response:', resp.respInfo, await resp.text?.());
      throw new Error(`Chunk ${idx} failed with ${resp.respInfo.status}`);
    }

  } catch (err) {
    console.error(`Chunk ${idx} error (retry ${retry}):`, err);
    if (retry < MAX_RETRIES) {
      const delay = 1000 * Math.pow(2, retry);
      await new Promise(r => setTimeout(r, delay));
    }
    throw err;
  }
};






  const stopRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        await cameraRef.current.stopRecording();        
        stopRecordingHandler()
      } catch (error) {}
    }
  };

  const handlenoteImageFun = async (
    img,
    localfileattachmentscompressed,
    localfileattachmentsoriginal,
    conpanyId,
  ) => {
    executeInBackground(
      {},
      img,
      localfileattachmentscompressed,
      localfileattachmentsoriginal,
      conpanyId,
    );
  };

  const executeInBackground = async (
    {},
    inpObj,
    localfileattachmentscompressed,
    localfileattachmentsoriginal,
    conpanyId,
  ) => {
    try {
      setcameraModalVisible(false);
      setvideoModalVisible(false);
      setcameraLoading(false);
      setVideoSwitch(false);
      const tempInpObj = {...inpObj, local_id: Date.now().toString()};

      // Emit immediately so UI updates fast
      setTimeout(() => {
        EventRegister.emit('EventListener for Library add', tempInpObj);
      }, 0);

      const res = await PostAttachMediaAsync(inpObj, handleAttachmentTable);

      // Build final object with real attachment_id
      const finalInpObj = {
        ...inpObj,
        id: res?.data?.attachment?.attachResponses?.attachment_id,
        local_id: tempInpObj.local_id,
      };

      // Emit again so UI can update that item
      EventRegister.emit('EventListener for Library add', finalInpObj);

      // handleWorkFlowHeaderModal();
      if (res.success) {
        return true;
      } else {
        return false;
      }
    } catch (error) {
      return false;
    }
  };

  const PostAttachmentMedia = async (data, type) => {
    if (!data?.uri) {
      return;
    }
    const conpanyId = await getUserFromStorageAsync('companyId');
    const fileName = data?.uri ? data?.uri.split('/').pop() : '';
    const mimeType = data.uri.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
    const uuid_id = await generateUuidGlobal();
    const imageObj = {
      base64: data.base64,
      fileType: type === DocumentPickerTabs.IMAGE ? mimeType : 'video/mp4',
      fileName: fileName,
    };

    const inpObj = {
      file_type: imageObj.fileType,
      filename:
        (route.sono ? route.sono : route?.custItem) + '_' + imageObj.fileName,
      content: imageObj.base64,
      work_order_id: route.sono ? route.sono : route?.wonum,
      reference_id: route.sono ? route.sono : route?.custItem,
      reference_type: route?.custItem ? 10 : 100,
      uuid_uuid: uuid_id,
      isConnected: isConnected,
      id: uuid_id,
      created_date:`${new Date()}`
    };
    const ifFileExists = await checkWorkOrderAttachmentExists(
      inpObj.reference_id,
      inpObj.filename,
    );
    if (ifFileExists) {
      Alert.alert('File Already Exsits!');
      return;
    } else {
      const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
        'original_' + inpObj.filename,
        inpObj.content,
      );
      const localfileattachmentscompressed = await storeLocalDeviceAttachments(
        inpObj.filename,
        data.base64Compressed,
      );
      let attachmentData = {
        ...inpObj,
        thumbnail: `data:${inpObj.file_type};base64,${data.base64Compressed}`,
        'thumbnail-name': inpObj.filename,
        // thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content}`,
        attachment_name: inpObj.filename,
        file_path: localfileattachmentscompressed,
        original_file_path: localfileattachmentsoriginal,
      };

      handlenoteImageFun(
        attachmentData,
        localfileattachmentscompressed,
        localfileattachmentsoriginal,
        conpanyId,
      );
    }
    // Execute in background
  };

  const handleimgChange = async (
    img,
    inpObj,
    selectedStep,
    localinpObj,
    companyId,
  ) => {
    const newObj = {
      ...inpObj,
      created_by: localinpObj?.technician,
      modified_by: localinpObj?.technician,
      created_date: '',
      modified_date: '',
    };
    PostAttachMediaAsync(inpObj, handleAttachmentTable);
    EventRegister.emit('EventListener for Library add', inpObj);
    setSelectedDocPickerModalVisible(false);
    setCustAttachmentsModal(false);
    // handleWorkFlowHeaderModal();
  };


const getTitleConfig = () => {
  const interfaceNumber = `${route?.interfacenumber ? route?.interfacenumber : route?.sono}`;
  const woName = HeaderName() ?? '';
  let onPressHandler = null;

  switch (title) {
    case Strings.WORKFLOW:
      onPressHandler = expandAllWorkflowsHandle;
      break;
    case Strings.WODETAIL:
      onPressHandler = expandAllWorkOrderDetailsHandle;
      break;
    case Strings.MEDIACENTER2:
      onPressHandler = expandAllMediaHandle;
      break;
    case Strings.REGISTRY:
      onPressHandler = ()=>{};
      break;
    default:
      return null;
  }

  // Build prefix: use woName if available, else fallback
  const rawPrefix =  woName;
  return {
    onPress: onPressHandler,
    labelPrefix:` ${rawPrefix}`,
    labelSuffix: `#${interfaceNumber}`,
  };
};
  const fetchWoName = async (interfaceNumber) => {
    try {
      const result = await getWoName(interfaceNumber);
      if (result) {
        setWorkOrderName(result);
      }
    } catch (error) {}
  };


const config = getTitleConfig();

const navigateToEditWorkOrderHandler = () => {
              SubNavigation({
                to: 'CreateWorkOrderUi',
                params: { ...route, type: 'Edit', from_screen: WORK_ORDER_DETAILS, uuid_id: route?.sono, woName: route?.woName || '', },
                navigation: navigation,
              });
  }

const navigateToAddWorkflowScreen = () => {
                  SubNavigation({
                    to: ADD_WORKFLOW_PAGE,
                    params: route,
                    navigation: navigation,
                  });
   }

const navigateToCustomerScreen = () => {
              navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                screen: 'INFO_CUSTOMER',
                custItem: route?.custNo || route?.custId,
                wonum: route?.sono,
                status: route?.jobStatus,
                interfacenumber: route?.interfacenumber,
                custName: route?.customerName,
                woName: route?.woName ?? '' 
              });
}

  const RenderTitleAction = () => {

    if (statusData?.complete_status == 1) return <View />;

    switch (title) {
      case Strings.WODETAIL:
        return (
          <View style={styles.buttonContainerStyle}>
            <Pressable      
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 0 }}
            testID={WorkOrderTestIds.WoEdit}
             onPress={navigateToEditWorkOrderHandler}
             >
              <Icon name={IconNames.PENCIL} size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                style={styles.ellipsStyle(iconSize)} />
            </Pressable>
          </View>
        );

      case Strings.MEDIACENTER2:
        return (
          <View style={styles.buttonContainerStyle}>
            <Pressable
             hitSlop={{ top: 10, bottom: 10, left: 10, right: 0 }}
             testID={WorkOrderTestIds.woHeaderAttachmentAddIcon}
              onPress={handleAttachModal}>
              <GalleryAddIcon width={25} height={25} />
            </Pressable>
          </View>
        );
      
      case Strings.WORKFLOW:
        return (
           <View
              pointerEvents={statusData?.complete_status == 1 ? 'none' : 'auto'}
              style={{ opacity: statusData?.complete_status == 1 ? 0.5 : 1 }}>
              <Pressable
                testID={WorkflowsTestIds.addWorkflowsButton}
                onPress={navigateToAddWorkflowScreen}
                style={{ paddingRight: 7 }}>
                <AddIcon
                  width={25}
                  height={25}
                  color={Colors.shadow}
                  style={styles.filterMain(
                    iconSize,
                    statusData?.complete_status == 1
                  )}
                />
              </Pressable>
            </View>
        )

      default:
        return <View />;
    }
  };


 const backNavigationHandler = () => {
   navigation.dispatch(StackActions.popToTop());
  }
  const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}

  return (
    <>
    <View>
      <View style={styles.threeViews(orientation)}>
        <View style={styles.backButtonView}>
            <Pressable
              testID='WoDetails'
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={backNavigationHandler}
              style={({ pressed }) => [
                {
                  opacity: pressed ? 0.5 : 1,   // 🔥 opacity effect
                }
              ]}
            >
            <ArrowIcon width={28} height={28} />
          </Pressable>
            {!isConnected && <CommonSyncIcon
              SyncErrorMsgModal={handleSyncPress}
            />}   
        </View>
         
        <View style={styles.titileView}> 
         
   {config && (
  <Pressable
    testID={WorkOrderTestIds.woNameOnHeader}
    onPress={config.onPress}
    style={styles.mainNameView}   // 🔥 prevents overflow
  >
    <View
      style={styles.prefixView}
    >
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={[
          styles.titleColor(fontSize, orientation),
          { flexShrink: 1, maxWidth: '90%' }, // 🔥 prefix constrained
        ]}
      >
        {isLunchTask ? Strings.LUNCH : config.labelPrefix}
      </Text>

      <Text
        numberOfLines={1}
        style={[
          styles.titleColor(fontSize, orientation),
          { flexShrink: 0 }, // suffix stays visible
        ]}
      >
        {config.labelSuffix}
      </Text>
    </View>
  </Pressable>
)}

        </View>
        
        {!isLunchTask && <View style={styles.filterMainTop}>
        <RenderTitleAction/>
          <Pressable 
           hitSlop={{ top: 10, bottom: 10, left: 0, right: 10 }}
          onPress={getActionOnHeader} 
          testID={WorkflowsTestIds.wfActionHeaderDots}>
            <Icon
              name={IconNames.ELLIPSISVERTICAL}
              size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
              style={{color: Colors.black}}
            />
          </Pressable>
        </View>}
      </View>

      <View style={styles.woView}>
        <View style={styles.direction}>
          <Pressable
          hitSlop={{ top: 0, bottom: 10, left: 10, right: 10 }}
          testID={WorkOrderTestIds.woHeaderCustName}
          onPress={navigateToCustomerScreen}>
            <Text
              numberOfLines={1}
              style={styles.custName(orientation, fontSize)}>
              {route?.customerName || route?.custName}
            </Text>
          </Pressable>
        </View>
        <View>
          <Text
            style={{
              alignSelf: alignProps.FLEXEND,
              marginRight: 1,
              marginTop: 3,
              fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
              color: statusData?.color?.length > 0  ? statusData?.color : Colors.STATUS_DEFAULT_COLOR,
            }}>
            {woDetails?.status || statusData?.status}
          </Text>
        </View>
      </View>
      <View style={[styles.bottomLine(orientation,statusData?.color)]} />
      </View>
      {isInSelection && (<SoStatusModal
        props={() => setIsInSelection(false)}
        props3={isInSelection}
        status={route?.jobStatus}
        navigation={navigation}
        sono={route?.sono}
        handleNewStatusPush={handleNewStatusPush}
      />)}
      {CustomerModalVisible && (<CustomerModal
        closeCustomerModal={() => setCustomerModalVisible(false)}
        custModalVisible={CustomerModalVisible}
        custItem={route?.woObject}
        customerName={route?.customerName}
        custNo={route?.custNo}
        params={DYNAMICHEADER}


        />)}
      <WorkFlowHeaderModal
        handleWorkFlowHeaderModal={handleCloseWorkflowModal}
        handleWorkflowHeaderCloseModal={workFlowsHeaderModalVisable}
        navigation={navigation}
        route={route}
        status={statusData}
        sono={route?.sono}
        title={title}
        handleNewStatusPush={handleNewStatusPush}
        showHideFields={showHideFields}
        assignmentId={assignmentId}
      />
      <DetailHeaderModal
        handleWorkFlowHeaderModal={handleCloseDetailHeaderModal}
        handleWorkflowHeaderCloseModal={detailsHeaderModalVisable}
        navigation={navigation}
        route={route}
        isFocused={isFocused}
        isSearch={Strings.GLOBALSEARCH}
        handleNewStatusPush={handleNewStatusPush}
        title={title}
        reference_type={notesTagsTypes.work_order}
        reference_id={route?.sono}
        status={statusData}
        showHideFields={showHideFields}
        assignmentId={assignmentId}
      />

      {(selectedDocPickerModalVisible || custAttachmentsModal) && (<AttachPickerModal
        handleAttachPickerModal={() => {
          setSelectedDocPickerModalVisible(false),
            setCustAttachmentsModal(false);
        }}
        handleAttachPickerCloseModal={selectedDocPickerModalVisible}
        navigation={navigation}
        route={route}
        selectedStep={''}
        handleimg={handleimgChange}
        handleNextPageNavigation={handleTakeaPhoto}
        handleVideoPageNavigation={handleTakeaVideo}
        reference_id={route?.sono}
        reference_type={notesTagsTypes?.work_order}
        wonum={route?.sono}
        attachmentPicker={custAttachmentsModal}
      />)}

      {cameraModalVisible && (<CameraModal
        handleCameraModal={() => setcameraModalVisible(false)}
        handleCameraCloseModal={cameraModalVisible}
        navigation={navigation}
        route={route}
        takePicture={takePicture}
        switchCameraFun={switchCameraFun}
        cameraFlip={cameraSwitch}
        setcameraSwitch={setcameraSwitch}
        loading={cameraLoading}
        setloading={setcameraLoading}
      />)}
      {videoModalVisible && (<VideoModal
        handleVideoModal={() =>{
          setvideoModalVisible(false);
          setVideoSwitch(false);
        }}
        handleVideoCloseModal={videoModalVisible}
        switchCameraFun={switchVideoFun}
        takeVideo={handleStartRecording}
        stopRecording={stopRecording}
        RecVideo={RecVideo}
        cameraFlip={videoSwitch}
        isSaving={cameraLoading}
      />)}
       {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={closeSyncErrorModal}
        handleModal={DataSyncModalVisible}
      />}
    </>
  );
}
export default React.memo(DynamicHeader);

const styles = StyleSheet.create({
  ellipsStyle: iconSize => ({
    color: Colors.black,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  bottomLine: (orientation,lineColor) => ({
    borderBottomWidth: 2,
    width:
    '100%',
    borderBottomColor: lineColor?.length > 0 ? lineColor :Colors.STATUS_DEFAULT_COLOR,
  }),

  custName: (orientation, fontSize) => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.LibText,
  }),
  woView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: paddingValues.PADDING_10,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    width:'100%'
  },
  titleColor: (fontSize, _orientation) => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  direction: {flexDirection: FlexProps.DIRECTIONROW,width:'78%'},

threeViews: orientation => ({
  flexDirection: 'row',
  alignItems: 'center',
  width: '100%',
  paddingHorizontal: 5,
}),
  filterMain: (iconSize, flag) => ({
    marginRight: 3,
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    width: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    height: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    tintColor: flag && Colors.G979797,
  }),
filterMainTop: {
  width: 60,            // 🔒 fixed
  minWidth: 60,
  maxWidth: 60,
  flexDirection: 'row',
  justifyContent: 'flex-end',
  alignItems: 'center',
},

backButtonView: {
  width: 60,            // 🔒 fixed
  minWidth: 60,
  maxWidth: 60,
  flexDirection: 'row',
  alignItems: 'center',
},

titileView: {
  flex: 1,
  minWidth: 0,
  overflow: 'hidden',
  justifyContent: 'center',
  alignItems:'center',
  // paddingHorizontal:4
},

  buttonContainerStyle: {   
      flexDirection: 'row',
       marginRight: 10,
    },
  prefixView : {
     flexDirection: 'row',
        alignItems: 'center',
        maxWidth: '100%',
  },
  mainNameView : {
    maxWidth:'100%'
  }
});
