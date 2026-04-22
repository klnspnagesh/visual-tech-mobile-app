import React, {useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import RNFS from 'react-native-fs';
import {
  FontsValues,
  FontsFamily,
  FlexProps,
  JustifyContentProps,
  increaseFontSize,
  alignProps,
} from '../../utils/Values';
import {HandleModeChange} from '../../utils/OrientationChange';
import {
  CREATEEQUIPMENT,
  TOP_TABS_NAVIGATION,
  notesTagsTypes,
  DocumentPickerTabs,
  ADDEQUIPMENT,
  NOTES,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  APIMETHODS,
} from '../../utils/constants';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import db from '../../sqlDatabase/SqliteMainDb';
import {useFontSize} from '../FontSizeContext';
import {EventRegister} from 'react-native-event-listeners';
import {useIsFocused} from '@react-navigation/native';
import {PostAttachMediaAsync} from '../../services/WorkFlowService';
import AttachPickerModal from '../../screens/workflow/WorkFlowModals/AttachPickerModal';
import VideoModal from '../../screens/workflow/VideoModal';
import CameraModal from '../../screens/workflow/CameraModal';
import {
  compressImagefun,
  originalImageCompressFun,
} from '../organisms/CompressFunction';
import {Video} from 'react-native-compressor';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {checkWorkOrderAttachmentExists, insertAttachment, insertAttachmentLink} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import useIsConnected from '../atoms/useIsConnected';
import {getCustomerEquipmentCount} from '../../services/EquipmentServices';
import ArrowIcon from '../../assets/Images/arrow.svg';
import AddIcon from '../../assets/Images/AddIcon.svg';
import GalleryAddIcon from '../../assets/Images/GalleryAdd.svg';
import EditPencilIcon from '../../assets/Images/EditPencil.svg';
import { generateUuidGlobal } from '../../services/Uuid';
import { CustomerTestIds } from '../../utils/AutomationTestId';
import { useWindowDimensions } from 'react-native';
import CustomIcon from '../atoms/CustomIcon';
import CommonSyncIcon from '../../screens/workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from '../organisms/DataSyncModal';
import { getAttachmentSasUrlByPathUrl, postVideoAttachByUrl, postVideoAttachForBlob, uploadLargeVideoToAzure } from '../../services/AttachServices';
import {VideoUploadProgressModal} from './VideoUploadProgressModal';
import { scale } from '../../utils/Responsive';
import ReactNativeBlobUtil from 'react-native-blob-util';

const formatSpeed = (bps) => {
  if (!bps || bps <= 0) return null;
  if (bps >= 1024 * 1024) return `${(bps / (1024 * 1024)).toFixed(1)} MB/s`;
  if (bps >= 1024)        return `${Math.round(bps / 1024)} KB/s`;
  return '< 1 KB/s';
};

const CustDynamicHeader = ({route, navigation, title}) => {
  const [customerTotalData, setcustomerTotalData] = useState([]);
  const [RecVideo, setRecVideo] = useState(false);
  const [videoSwitch, setVideoSwitch] = useState(false);
 const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [collapsableValue, setcollapsableValue] = useState(true);
  const [detailsHeaderModalVisable, setDetailsHeaderModalVisable] =
    useState(false);
  const [cameraLoading, setcameraLoading] = useState(false);
  const isFocused = useIsFocused();
  const [cameraModalVisible, setcameraModalVisible] = useState(false);
  const [videoModalVisible, setvideoModalVisible] = useState(false);
  const orientation = HandleModeChange();
  const {fontSize, iconSize} = useFontSize();
  const [cameraSwitch, setcameraSwitch] = useState(false);
  const [custEquipCount, setCustEquipCount] = useState(0);
  const [libraryExpanded, setLibraryExpanded] = useState(true);
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const [isVideoUploading, setIsVideoUploading] = useState(false);
  const isConnected = useIsConnected();
  const { width, height } = useWindowDimensions();
  const isTablet = Math.min(width, height) >= 600;   // 7" and above
  const recordingTimeoutRef = useRef(null);
  const isRecordingRef = useRef(false);
 
 
  const handleIconPress = () => {
    SubNavigation({
      to: 'CustomerEditScreen',
      params: {custNo: route?.custItem, ...route},
      navigation: navigation,
    });
  };
 
 
  const handleStartRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        setRecVideo(true);

        // ⏱ Auto stop after 180 seconds (180000 ms)
        recordingTimeoutRef.current = setTimeout(() => {
          if (cameraRef.current) {
            cameraRef.current.stopRecording();
            Alert.alert('Recording stopped', 'Max 3 minutes reached');
          }
        }, 180000);
        isRecordingRef.current = true;

        await cameraRef.current.startRecording({
          flash: 'off',
          videoCodec: 'h265',
          onRecordingError: (err) => {
            clearTimeout(recordingTimeoutRef.current);
            stopRecordingHandler();
          },
          onRecordingFinished: video => {
            clearTimeout(recordingTimeoutRef.current); // ✅ important
            handleMediaCaptured(video, 'video');
            stopRecordingHandler();
          },
        });

      } catch (error) {
        clearTimeout(recordingTimeoutRef.current);
        stopRecordingHandler();
      }
    }
  };
 
  const stopRecordingHandler = () => {
    setRecVideo(false)
  }
 
const handleMediaCaptured = async (video, type) => {
  if (type !== 'video') return;

  setcameraLoading(true);
  setIsVideoUploading(true);
  setUploadProgress(0);

  // ── helper to reset ALL loading states in one place ──────────────────────
  const resetLoadingStates = () => {
    setcameraLoading(false);
    setIsVideoUploading(false);
    setUploadProgress(0);
    setUploadSpeed(0);
  };

  // Declared outside try so finally can delete them even on failure
  let originalUri;
  let uploadUri;

  try {
    originalUri = decodeURIComponent(video.path);

    // ── 1. Size check ────────────────────────────────────────────────────
    const stat = await RNFS.stat(originalUri);
    const fileSizeMB = stat.size / (1024 * 1024);

    if (fileSizeMB > 1500) {
      Alert.alert('Video too large', 'Please record a shorter video (max ~1.5 GB).');
      resetLoadingStates();
      return;
    }

    // ── 2. Optional compression ──────────────────────────────────────────
    uploadUri = originalUri;
    if (fileSizeMB > 80) {
      uploadUri = await Video.compress(originalUri, {
        compressionMethod: 'auto',
      });
    }

    // ── 3. Generate filename ─────────────────────────────────────────────
    const uuid = await generateUuidGlobal();
    const woOrRefId = route?.custItem;
    const fileName = `${woOrRefId}_${uuid}_video.mp4`;

    // ── 4. Duplicate check ───────────────────────────────────────────────
    const alreadyExists = await checkWorkOrderAttachmentExists(woOrRefId, fileName);
    if (alreadyExists) {
      Alert.alert('File Already Exists!');
      resetLoadingStates(); // ✅ explicit reset
      return;
    }

    // ── 5. Get SAS upload URL ────────────────────────────────────────────
    const responseData = await postVideoAttachByUrl(fileName, uuid);
    const { upload_url, blob_url, filename } = responseData;

    if (!upload_url) throw new Error('No upload URL returned from server');

     // ── 5. Direct upload to Azure (0 → 90%) ─────────────────────────────
    const up = { current: 0, target: 0 };
    let speedLastWritten = 0;
    let speedLastTime    = Date.now();
    let currentSpeed     = 0;

    const uploadSmoother = setInterval(() => {
      if (up.current < up.target) {
        const step = Math.min(3, Math.max(0.5, (up.target - up.current) * 0.15));
        up.current = Math.min(up.current + step, up.target);

        // prevent early 100
        setUploadProgress(Math.min(99, Math.round(up.current)));
        setUploadSpeed(currentSpeed);
      }
    }, 80);
    
    try {
      const filePath = uploadUri.startsWith('file://')
        ? uploadUri.replace('file://', '')
        : uploadUri;
    
      const task = ReactNativeBlobUtil.fetch(
        'PUT',
        upload_url,
        {
          'Content-Type': 'application/octet-stream',
          'x-ms-blob-type': 'BlockBlob',
        },
        ReactNativeBlobUtil.wrap(filePath),
      );
    
      // 🔥 REAL PROGRESS (mapped to 0–90) + live speed
      task.uploadProgress((written, total) => {
        const now     = Date.now();
        const elapsed = (now - speedLastTime) / 1000;
        const delta   = written - speedLastWritten;
        if (elapsed >= 1 && delta > 0) {
          currentSpeed     = delta / elapsed;
          speedLastWritten = written;
          speedLastTime    = now;
        }
        if (total > 0) {
          const percent = (written / total) * 90;
          up.target = percent;
        }
      });
    
      const resp = await task;
    
      if (resp?.respInfo?.status !== 201) {
        const text = typeof resp?.text === 'function'
          ? await resp.text()
          : '';
        throw new Error(`Upload failed [${resp?.respInfo?.status}]: ${text}`);
      }
    
      // ensure progress reaches 90 smoothly
      up.target = 90;
    
    } catch (e) {
      console.error('[Step 5] Upload failed:', e);
      throw new Error(`Video upload to storage failed: ${e.message}`);
    } finally {
      clearInterval(uploadSmoother);
    }
    // ── 7. Register in backend (90 → 96%) ───────────────────────────────
    setUploadProgress(90);
    const attachmentData = {
      file_type: 'video/mp4',
      filename: filename,
      work_order_id: 0,
      reference_id: route?.custItem,
      reference_type: notesTagsTypes.customer,
      uuid_uuid: uuid,
      created_date: `${new Date()}`,
      attachment_id: 0,
      path_url: blob_url,
      device_local_db_id: '2',
      action: APIMETHODS.POST,
    };

    // Slowly creep 90 → 95 so the bar doesn't freeze while API call runs
    let fakeP = 90;
    const registerTicker = setInterval(() => {
      fakeP = Math.min(fakeP + Math.max(0.2, (99 - fakeP) * 0.15), 99);
      setUploadProgress(Math.round(fakeP));
    }, 500);

    let res;
    try {
      res = await postVideoAttachForBlob(attachmentData, uuid);
    } finally {
      clearInterval(registerTicker);
    }

    if (!res?.success) {
      throw new Error(`Failed to register attachment: ${JSON.stringify(res)}`);
    }
    setUploadProgress(100);

    // ── 8. Get SAS read URL & save locally (96 → 100%) ──────────────────
    const attachmentRecord = res?.data?.attachment;
    const attachmentlinkRecords = res?.data?.attachment_link;

    let sasUrl = null;
    try {
      sasUrl = await getAttachmentSasUrlByPathUrl(
        attachmentRecord?.path_url,
        attachmentRecord?.attachment_id,
      );
    } catch (e) {
      console.warn('Failed to get SAS read URL:', e);
    }

    await insertAttachment(attachmentRecord, attachmentRecord?.path_url, sasUrl);

    if (Array.isArray(attachmentlinkRecords)) {
      for (const attachLink of attachmentlinkRecords) {
        await insertAttachmentLink(attachLink);
      }
    }

    EventRegister.emit('EventListener for Customer Library add', {
      ...attachmentRecord,
      file_path: attachmentRecord?.path_url,
      original_file_path: sasUrl,
      attachment_type: attachmentRecord?.file_type,
      id: attachmentRecord.attachment_id,
      uuid_uuid: attachmentRecord?.uuid_uuid ?? uuid,
    });

    // ── 9. Success cleanup ───────────────────────────────────────────────
    setvideoModalVisible(false);
    setVideoSwitch(false);

  } catch (error) {
    console.error('❌ Video upload failed:', error.message, error);
    Alert.alert('Upload failed', error.message || 'Please try again.');
  } finally {
    // Always clean up local temp files — even on failure
    if (originalUri) await RNFS.unlink(originalUri).catch(() => {});
    if (uploadUri && uploadUri !== originalUri) await RNFS.unlink(uploadUri).catch(() => {});
    resetLoadingStates();
  }
};
 
  const stopRecording = (cameraRef) => {
    if (!isRecordingRef.current) return;
    if (recordingTimeoutRef.current) {
      clearTimeout(recordingTimeoutRef.current);
    }
    cameraRef?.current?.stopRecording();
    isRecordingRef.current = false;
    setvideoModalVisible(false);
        setDetailsHeaderModalVisable(false);
  setVideoSwitch(false);
    stopRecordingHandler()
  };
  const refreshnewEquipment = () => {
    navigation.goBack();
  };
  const custData = () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer WHERE customer_id=?',
        [Number(route?.custItem)],
        async (_, results) => {
          if (results.rows.length > 0) {
            const customerAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              customerAllData.push(results.rows.item(i));
            }
            setcustomerTotalData(customerAllData);
          } else {}
        },
        (_, _error) => { },
      );
    });
  };
  const getCustomerEquipmentList = async () => {
    const count = await getCustomerEquipmentCount(route?.custItem);
    setCustEquipCount(count);
  };
  useEffect(() => {
    custData();
    getCustomerEquipmentList();
  }, [route]);
 
  useEffect(() => {
    setDetailsHeaderModalVisable(false);
  }, [isFocused]);
 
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
    _localfileattachmentscompressed,
    _localfileattachmentsoriginal,
    _conpanyId,
  ) => {
    try {
      setcameraModalVisible(false);
      setvideoModalVisible(false);
      setcameraSwitch(false);
      setcameraLoading(false);
      setVideoSwitch(false);
      EventRegister.emit('EventListener for Customer Library add', inpObj);
 
      const res = await PostAttachMediaAsync(inpObj);
     
      if (res.success) {
         const serverImgObj = res?.data?.attachment?.attachResponses;
       const serverObj = { 
        ...inpObj, 
        id: serverImgObj?.attachment_id  // replace UUID id with real server attachment_id
      };
 EventRegister.emit('EventListener for Customer Library add', serverObj);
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
      filename: route?.custItem + '_' + imageObj.fileName,
      content: imageObj.base64,
      work_order_id: 0,
      reference_id: route?.custItem,
      reference_type: notesTagsTypes.customer,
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
 
      const attachmentData = {
        ...inpObj,
        thumbnail: `data:${inpObj.file_type};base64,${data.base64Compressed}`,
        'thumbnail-name': inpObj.filename,
        // thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content}`,
        attachment_name: inpObj.filename,
        file_path: localfileattachmentscompressed,
        original_file_path: localfileattachmentsoriginal,
        attachment_type: inpObj?.file_type,
      };
 
      handlenoteImageFun(
        attachmentData,
        localfileattachmentscompressed,
        localfileattachmentsoriginal,
        conpanyId,
      );
    }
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
        await PostAttachmentMedia(reqBody, DocumentPickerTabs.IMAGE);
 
        setcameraModalVisible(false);
      } catch (error) {}
    }
  };
 
  const handleimgChange = async (
    img,
    inpObj,
    selectedStep,
    localinpObj,
    companyId,
  ) => {
    if (inpObj?.type?.includes('video/')) {
      await handleMediaCaptured(inpObj, 'video');
      return;
    }
    EventRegister.emit('EventListener for Customer Library add', inpObj);
    setDetailsHeaderModalVisable(false);
    const res = await PostAttachMediaAsync({...inpObj, work_order_id: 0});
    const serverImgObj = res?.data?.attachment?.attachResponses;
       const serverObj = { 
        ...inpObj, 
        id: serverImgObj?.attachment_id  // replace UUID id with real server attachment_id
      };
 EventRegister.emit('EventListener for Customer Library add', serverObj);
  };
 
  const handleTakeaPhoto = () => {
    if(Platform.OS === "ios") {
        setTimeout(()=>{
          setcameraModalVisible(!cameraModalVisible);
        },1)
    } else {
    setcameraModalVisible(!cameraModalVisible);
    }
    setDetailsHeaderModalVisable(!detailsHeaderModalVisable);
  };
 
  const handleTakeaVideo = () => {
    if(Platform.OS === "ios") {
        setTimeout(()=>{
          setvideoModalVisible(!videoModalVisible);
        },1)
    } else {
      setvideoModalVisible(!videoModalVisible);
    }
    setDetailsHeaderModalVisable(!detailsHeaderModalVisable);
  };
const toggleLibraryExpand = () => {
  setLibraryExpanded(prev => {
    const newValue = !prev;
    EventRegister.emit('EXPANDED_LIBRARY', newValue);
    return newValue;
  });
};
const expandAllCustomersHandle = () => {
  setcollapsableValue(prev => {
    const newValue = !prev;
    EventRegister.emit('EXPANDED_ALL_CUSTOMERS', newValue);
    return newValue;
  });
};
 
 
  const getActionOnHeader = async () => {
    if (title === 'Library') {
      setDetailsHeaderModalVisable(true);
      // setAttachmentPicker(!attachmentPicker);
    }
  };
 
  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };
 
  const switchVideoFun = () => {
    setVideoSwitch(!videoSwitch);
  };
 
 
  const handleBackPress = () => {
    const {
      from_screen,
      woName,
      wonum,
      interfacenumber,
      custItem,
      custName,
      customerDesc,
      status,
      params,
      assignmentId
    } = route || {};
 
    const fromScreen = from_screen || params?.from_screen || '';
 
    switch (fromScreen) {
      case Strings.WORKORDERLIST:
        navigation.goBack();
        return;
 
      case Strings.FILEROOM:
        navigation.navigate('BottomtabsNavigation', {
          screen: Strings.MEDIACENTER,
        });
        return;
 
      case 'equipment':
        navigation.goBack();
        return;
      case 'Notes':
        SubNavigation({
          to: NOTES,
          params: {
            sono: wonum,
            custNo: custItem,
            customerName: custName,
            action: Strings.WORKORDERNOTE,
            navFalsey: true,
            isDetailsNotes: true,
            interface_number: interfacenumber || wonum,
            on_Press: Strings.WONOTES,
            assignmentId: assignmentId,
          },
          navigation: navigation,
        });
        return;
      default:
        SubNavigation({
          to: TOP_TABS_NAVIGATION,
          screen: Strings.DETAILS,
          params: {
            sono: wonum,
            interfacenumber,
            custNo: custItem,
            customerName: custName,
            customerDesc,
            woObject: custItem,
            woName: params?.woName || woName || '',
            assignmentId: assignmentId,
          },
          navigation,
        });
        return;
    }
  };
 
 
 
 
  const handleItemPress = useCallback(() => {
    if (title === 'Library') {
      toggleLibraryExpand();
    } else {
      expandAllCustomersHandle();
    }
  }, [title, toggleLibraryExpand, expandAllCustomersHandle]);
 
 
const renderNameView = useCallback(
  (item) => {
    const containerWidth =
      orientation === Varaitions.LANDSCAPE
        ? WINDOWWIDTH
        : WINDOWWIDTH *80/100;
        
 
    return (
      <View style={[styles.nameView, { width: containerWidth}]}>
        <View style={styles.nameSubView}>
          {/* NAME */}
          <Text
            numberOfLines={orientation === Varaitions.LANDSCAPE ? undefined : 1}
            ellipsizeMode="tail"
            style={styles.title1(fontSize, orientation)}
          >
            {item?.name}
          </Text>

          {item?.interface_number ? (
            <Text numberOfLines={1} style={styles.title2(fontSize)}>
              {'  '}#{item?.interface_number}
            </Text>
          ) : null}
        </View>
      </View>
    );
  },
  [orientation, fontSize, isTablet]
);
 
 
 
 
 
  const handleAddEquipmentPress = () => {
    if (custEquipCount > 0) {
      SubNavigation({
        to: ADDEQUIPMENT,
        navigation: navigation,
        params: {
          sono: 0,
          custNo: route?.custItem,
          customerName: route?.custName,
          interfacenumber: route?.interfacenumber,
          customerDesc: route?.customerDesc,
          work_order_workflow_id: 0,
          workorder_step_id: 0,
          pageName: 'Customer',
          creation_type: 'Duplicate',
          route: route,
          from_screen: route?.from_screen,
        },
      });
    } else {
      SubNavigation({
        to: CREATEEQUIPMENT,
        navigation: navigation,
        params: {
          equipment_id: 0,
          sono: 0,
          custNo: route?.custItem,
          customerName: route?.custName,
          interfacenumber: route?.interfacenumber,
          customerDesc: route?.customerDesc,
          work_order_workflow_id: 0,
          workorder_step_id: 0,
          type: 'Add',
          refreshnewEquipment: refreshnewEquipment,
          pageName: 'Customer',
          route: route,
          from_screen: route?.from_screen,
        },
      });
    }
  };
 
 
  const GetHeaderAction = ({
    title,
    routeStatus,
  }) => {
    if (routeStatus === 'COMPL') return null;
 
    switch (title) {
      case Strings.TITLECUSTINFO:
        return (
          <Pressable testID={CustomerTestIds.custInfoEdit} onPress={handleIconPress}>
            <EditPencilIcon width={24} height={24}  style={{marginRight:scale(4)}}/>
          </Pressable>
        );
 
      case 'Library':
        return (
          <Pressable testID="CustLibAdd" onPress={getActionOnHeader}>
            <GalleryAddIcon width={24} height={24}  style={{marginRight:scale(4)}}/>
          </Pressable>
        );
 
      case Strings.TITLECUSTSETTINGS:
        return (
        <View style={styles.custSettingsView}></View>
        );
 
      case Strings.TITLECUSTEQUIPMENTS:
        return (
          <Pressable testID="CustEqptAdd" onPress={handleAddEquipmentPress}>
            <AddIcon width={24} height={24}  style={{marginRight:scale(4)}}/>
          </Pressable>
        );
 
      default:
        return null;
    }
  };
   const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}
  return (
    <>
      <View style={styles.subView}>
 
        {/* LEFT SECTION */}
        <View style={styles.leftSection}>
          <Pressable style={styles.backButtonView} onPress={handleBackPress}>
            <ArrowIcon width={26} height={26} />
          </Pressable>

          {!isConnected && (
            <CommonSyncIcon SyncErrorMsgModal={handleSyncPress} />
          )}
        </View>  

        {/* CENTER TITLE */}
        <View style={styles.centerContainer}>
          {customerTotalData?.map((item, index) => {
            const content = renderNameView(item);
            const isEquipmentOrSettings =
              title === Strings.TITLECUSTEQUIPMENTS ||
              title === Strings.TITLECUSTSETTINGS;

            return (
              <Pressable
                key={index}
                disabled={isEquipmentOrSettings}
                onPress={() => handleItemPress(item)}
              >
                {content}
              </Pressable>
            );
          })}
        </View>

 
        <View style={styles.iconsView}>
          <GetHeaderAction
            title={title}
            routeStatus={route?.status}
          />
        </View>
 
</View>
 
        <View style={styles.borderLine} />
 
        {detailsHeaderModalVisable && (<AttachPickerModal
          handleAttachPickerModal={() => setDetailsHeaderModalVisable(false)}
          handleAttachPickerCloseModal={detailsHeaderModalVisable}
          navigation={navigation}
          route={{
            ...route,
            sono: route?.wonum,
            wonum: undefined,
          }}
          selectedStep={''}
          handleimg={handleimgChange}
          handleNextPageNavigation={handleTakeaPhoto}
          handleVideoPageNavigation={handleTakeaVideo}
          reference_id={route?.custItem}
          reference_type={notesTagsTypes.customer}
          isVideoUploading={isVideoUploading}
          uploadProgress={uploadProgress}
          uploadSpeed={uploadSpeed}
        />)}
 
        <CameraModal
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
        />
        <VideoModal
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
        />
          {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={closeSyncErrorModal}
        handleModal={DataSyncModalVisible}
      />}
      <VideoUploadProgressModal
  visible={isVideoUploading}
  progress={uploadProgress}
  speed={uploadSpeed}
/>

    </>
  );
};
export default CustDynamicHeader;
 
const styles = StyleSheet.create({
nameView: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',                // ✅ fill center container
  height: 30,
},
nameSubView: {
  flexDirection: 'row',
  alignItems: 'center',
  width: '100%',
},
title1: (fontSize, orientation) => ({
  color: Colors.black3,
  fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
  fontFamily: FontsFamily.SOFIAPROBOLD,
  flexShrink: orientation === Varaitions.LANDSCAPE ? 0 : 1, 
  flexGrow: orientation === Varaitions.LANDSCAPE ? 1 : 0, 
  minWidth: 0,
}),
 
  title2: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    flexShrink: 1,
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
     flexShrink: 0, 
  }),
  subView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 30,
    width: '100%',
    // alignSelf:'center'
  },
 
  borderLine: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
    // marginVertical: 5,
  },
  backButtonView: {
    alignSelf:'center',
    justifyContent:'center',
    // paddingHorizontal:scale(4),
  },
  iconsView: {
    width: '30%',
    alignItems: 'flex-end',
    justifyContent: 'center',
    // paddingHorizontal:scale(2)
  },
centerContainer: {
  flex: 1,  
  alignItems: 'center',
  justifyContent: 'center',
  height: 30,
},
custSettingsView: {
    height: 24,
    width: 24,
  },
  titleView:{
    // marginRight: 10,
  },
  leftSection: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    width: '30%',
  },
  centerContainer: {
    width: '40%',
    left: 5,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    height: 30,
  },
   mainNameView: {
  maxWidth: '70%',
  alignItems: 'center',
},

  
});
 
 
