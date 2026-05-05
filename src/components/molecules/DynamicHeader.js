import React, {useState,useEffect, useMemo, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  Platform,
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
import {checkWorkOrderAttachmentExists, insertAttachment, insertAttachmentLink, insertOrUpdateAttachment, updateAttachment} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import {WorkOrderUseContext} from '../../screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import ArrowIcon from '../../assets/Images/arrow.svg';
import useIsConnected from '../atoms/useIsConnected';
import AddIcon from '../../assets/Images/plus.svg';
import GalleryAddIcon from '../../assets/Images/GalleryAdd.svg';
import { generateUuidGlobal } from '../../services/Uuid';
import { workflows_test_ids, work_order_test_ids } from '../../utils/AutomationTestId';
import { getWoName } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import CommonSyncIcon from '../../screens/workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from '../organisms/DataSyncModal';
import useLabourStore from '../TopDetailLabour/LabourStore';
import { useAuthStore } from '../../store/globalStore';
import Environment from '../../config/Environment';
import { getAttachmentSasUrlByPathUrl, postVideoAttachByUrl, postVideoAttachForBlob, uploadLargeVideoToAzure } from '../../services/AttachServices';
import { shallow, useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';
import { moderateScale, scale } from '../../utils/Responsive';
import useWorkOrderDetailsStore from '../../screens/workorderdetails/WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';
import { WoDetailsStyles } from '../../screens/workorderdetails/WoDetailsStyles';
import { VideoUploadProgressModal } from './VideoUploadProgressModal';
import ReactNativeBlobUtil from 'react-native-blob-util';
import PartsCancelDiscardModal from '../../screens/Parts/modal/PartsCancelDiscardModal';

const formatSpeed = (bps) => {
  if (!bps || bps <= 0) return null;
  if (bps >= 1024 * 1024) return `${(bps / (1024 * 1024)).toFixed(1)} MB/s`;
  if (bps >= 1024)        return `${Math.round(bps / 1024)} KB/s`;
  return '< 1 KB/s';
};

const DynamicHeader = ({
  route,
  navigation,
  title,
  assignmentId,
  customerNameField,
  isReadOnly,
  onReadOnlyPress,
}) => {
  const {handleAttachmentTable} = WorkOrderUseContext();
  const {fontSize, iconSize} = useFontSize();
  const woStatus = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId]?.status,
    shallow
  );
  const labourStatus = useLabourStore(state => state.labourStatus);
    const laburStatusHalt = labourStatus?.currentLabourStatus?.toLowerCase() == 'suspend' ||  labourStatus?.currentLabourStatus?.toLowerCase() == 'done';
  const showHideFields = useWorkOrderDetailsStore(state => state.showHideFields);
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
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [isVideoUploading, setIsVideoUploading] = useState(false);
  const [workOrderName, setWorkOrderName] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const recordingTimeoutRef = useRef(null);
  const isRecordingRef = useRef(false);
  const { RegistrycartCounter,handleBulkDataCartCounter} = useTabData();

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

 
  const orientation = HandleModeChange();

  const handleNewStatusPush = newStatus => {
    const updateWorkOrderFields = useWorkOrderListStore.getState().updateWorkOrderField;

    updateWorkOrderFields(assignmentId, 'status', newStatus?.data?.status);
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
   getStatusData(woStatus);
  }, [woStatus]);

  useEffect(() => {
    const listener = EventRegister.addEventListener(
      'Wo status change',
      (updatedStatus) => {
        getStatusData(updatedStatus);
      }
    );
    return () => {
      EventRegister.removeEventListener(listener);
    };
  }, [route]);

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

  
  const resetLoadingStates = () => {
    setIsVideoUploading(false);
    setUploadProgress(0);
    setUploadSpeed(0);
  };

  const handleMediaCaptured = async (video, type) => {

    // Declared outside try so finally can delete them even on failure
    let originalUri;
    let uploadUri;

    try {
      if (type !== 'video') return;

      // Close the camera modal first so its native layer is removed on iOS
      // before the progress modal tries to render on top.
      setvideoModalVisible(false);
      setVideoSwitch(false);

      setIsVideoUploading(true);
      setUploadProgress(0);

      // ── 1. Resolve file path + size check ───────────────────────────────
      let fileSizeMB;
      try {
        originalUri = decodeURIComponent(video.path);
        const stat = await RNFS.stat(originalUri);
        fileSizeMB = stat.size / (1024 * 1024);
      } catch (e) {
        console.error('[Step 1] Failed to stat video file:', e);
        throw new Error(`Could not read video file: ${e.message}`);
      }

      if (fileSizeMB > 1000) {
        Alert.alert('Video too large', 'Please record shorter video (max ~1.00GB).');
        resetLoadingStates();
        return;
      }

      // ── 2. Compression (runs for any video > 5 MB) ───────────────────────
      uploadUri = originalUri;
      if (fileSizeMB > 80) {
        try {
          uploadUri = await Video.compress(originalUri, {
            compressionMethod: 'auto',
            quality: 'low',
          });
          await RNFS.stat(uploadUri.startsWith('file://') ? uploadUri.slice(7) : uploadUri);

        } catch (e) {
          console.error('[Step 2] Video compression failed:', e);
          throw new Error(`Video compression failed: ${e.message}`);
        }
      }

      // ── 3. Generate filename ─────────────────────────────────────────────
      const uuid = await generateUuidGlobal();
      const woOrRefId = route.sono || route?.wonum || route?.custItem;
      const fileName = `${woOrRefId}_${uuid}_video.mp4`;

      // ── 4. Get SAS upload URL ────────────────────────────────────────────
      let upload_url, blob_url, filename;
      try {
        const responseData = await postVideoAttachByUrl(fileName, uuid);
        ({ upload_url, blob_url, filename } = responseData);
        if (!upload_url) throw new Error('No upload URL returned from server');
      } catch (e) {
        console.error('[Step 4] Failed to get SAS upload URL:', e);
        throw new Error(`Failed to get upload URL: ${e.message}`);
      }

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

      // ── 6. Register in backend (90 → 96%) ───────────────────────────────
      setUploadProgress(90);
      const attachmentData = {
        file_type: 'video/mp4',
        filename: filename,
        work_order_id: Number(woOrRefId),
        reference_id: Number(woOrRefId),
        reference_type: route?.custItem ? 10 : 100,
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
      } catch (e) {
        console.error('[Step 6] Failed to register attachment in backend:', e);
        throw new Error(`Failed to save attachment record: ${e.message}`);
      } finally {
        clearInterval(registerTicker);
      }
      setUploadProgress(100);

      if (!res?.success) {
        throw new Error(res?.message || 'Failed to save attachment record');
      }

      if (res?.success) {
        const attachmentRecord      = res?.data?.attachment;
        const attachmentlinkRecords = res?.data?.attachment_link;

        // ── 7. Duplicate check ─────────────────────────────────────────────
        try {
          const ifFileExists = await checkWorkOrderAttachmentExists(
            attachmentRecord.reference_id,
            attachmentRecord.file_name,
          );
          if (ifFileExists) {
            Alert.alert('File Already Exists!');
            resetLoadingStates();
            return;
          }
        } catch (e) {
          console.warn('[Step 7] Duplicate check failed (continuing):', e);
        }

        // ── 8. Get SAS read URL (96 → 100%) ───────────────────────────────
        let sasUrl = null;
        try {
          sasUrl = await getAttachmentSasUrlByPathUrl(
            attachmentRecord?.path_url,
            attachmentRecord?.attachment_id,
          );
        } catch (e) {
          console.warn('[Step 8] Failed to get SAS read URL:', e);
        }

        // ── 9. Save locally + emit event ──────────────────────────────────
        EventRegister.emit('EventListener for Library add', {
          ...attachmentRecord,
          file_path: attachmentRecord?.path_url,
          original_file_path: sasUrl,
          id: attachmentRecord?.attachment_id,
        });

        try {
          await insertAttachment(
            attachmentRecord,
            attachmentRecord?.path_url,
            sasUrl,
          );
        } catch (e) {
          console.error('[Step 9] insertAttachment failed:', e);
        }

        if (Array.isArray(attachmentlinkRecords)) {
          for (const attachLink of attachmentlinkRecords) {
            try {
              await insertAttachmentLink(attachLink);
            } catch (e) {
              console.error('[Step 9] insertAttachmentLink failed:', e);
            }
          }
        }

        if (attachmentRecord?.reference_type === notesTagsTypes.work_order_step || attachmentRecord?.reference_type === notesTagsTypes.work_order) {
          const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
          getWoStatsBasedOnId(attachmentRecord?.work_order_id, { attachment: true });
        }
      }

    } catch (error) {
      console.error('Video upload failed:', error);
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
    stopRecordingHandler()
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
    if (inpObj?.type?.includes('video/')) {
     await handleMediaCaptured(inpObj, 'video');
      return true;
    }
    const newObj = {
      ...inpObj,
      created_by: localinpObj?.technician,
      modified_by: localinpObj?.technician,
      created_date: '',
      modified_date: '',
    };
    const tempInpObj = { ...inpObj, local_id: Date.now().toString() };
    EventRegister.emit('EventListener for Library add', tempInpObj);

    const res = await PostAttachMediaAsync(inpObj, handleAttachmentTable);
    if (res.success) {
      const serverImgObj = res?.data?.attachment?.attachResponses;
      const serverObj = {
        ...inpObj,
        id: serverImgObj?.attachment_id,
        local_id: tempInpObj.local_id,  // replace UUID id with real server attachment_id
      };
      EventRegister.emit('EventListener for Library add', serverObj);
    }
    setSelectedDocPickerModalVisible(false);
    setCustAttachmentsModal(false);
    return true;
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
  const headerNumber = (!interfaceNumber || interfaceNumber == '0') ? route?.sono : interfaceNumber;
  return {
    onPress: onPressHandler,
    labelPrefix:` ${ route?.woName ? route?.woName : "Work Order" ?? route?.customerName}`,
    labelSuffix: `#${headerNumber}`,
  };
};


const config = getTitleConfig();

  const navigateToEditWorkOrderHandler = () => {
    if (isReadOnly) { onReadOnlyPress?.(); return; }
    SubNavigation({
      to: 'CreateWorkOrderUi',
      params: { ...route, type: 'Edit', from_screen: WORK_ORDER_DETAILS, uuid_id: route?.sono, woName: route?.woName || '', assignmentId },
      navigation: navigation,
    });
  };

  const navigateToAddWorkflowScreen = () => {
    if (isReadOnly) { onReadOnlyPress?.(); return; }
    SubNavigation({
      to: ADD_WORKFLOW_PAGE,
      params: route,
      navigation: navigation,
    });
  };

const navigateToCustomerScreen = () => {
              navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                screen: 'INFO_CUSTOMER',
                custItem: route?.custNo || route?.custId,
                wonum: route?.sono,
                interfacenumber: route?.interfacenumber,
                custName: route?.customerName,
                woName: route?.woName ?? '',
                assignmentId: assignmentId,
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
            testID={work_order_test_ids.work_order_edit}
            accessible={true}
            accessibilityLabel={work_order_test_ids.work_order_edit}
             onPress={navigateToEditWorkOrderHandler}
             >
              <Icon name={IconNames.PENCIL} size={increaseIconSize(IconSizes.LARGE, iconSize)}
               />
            </Pressable>
          </View>
        );

      case Strings.MEDIACENTER2:
        return (
          <View style={styles.buttonContainerStyle}>
            <Pressable
             hitSlop={{ top: 10, bottom: 10, left: 10, right: 0 }}
             testID={work_order_test_ids.work_order_header_attachment_add_icon}
             accessible={true}
             accessibilityLabel={work_order_test_ids.work_order_header_attachment_add_icon}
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
                testID={workflows_test_ids.add_workflows_button}
                accessible={true}
                accessibilityLabel={workflows_test_ids.add_workflows_button}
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
  const hasChange = Object.values(RegistrycartCounter || {}).some(
    item => item?.isChange === true
  );

  if (hasChange) {
 setMessageModalVisible(true);
  } else {
    navigation.dispatch(StackActions.popToTop());
  }
};
  const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}


  const handleDiscard = () => {
    setMessageModalVisible(false);
     handleBulkDataCartCounter({ type: 'RESET_CART' });
    navigation.goBack();
  };

    const handleCancel = () =>{
    setMessageModalVisible(false);
  }


  return (
    <>
    <View>
      <View style={styles.threeViews(orientation)}>
        <View style={styles.backButtonView}>
            <Pressable
              testID={work_order_test_ids.work_order_details}
              accessible={true}
              accessibilityLabel={work_order_test_ids.work_order_details}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={backNavigationHandler}
              style={({ pressed }) => [
                {
                  opacity: pressed ? 0.5 : 1,   // 🔥 opacity effect
                }
              ]}
            >
              {/* {title !== Strings.REGISTRY && ( */}
                <ArrowIcon width={28} height={28} />
              {/* )} */}
            </Pressable>
            {!isConnected && <CommonSyncIcon
              SyncErrorMsgModal={handleSyncPress}
            />}   
        </View>
         
        <View style={styles.titileView} pointerEvents={laburStatusHalt ? 'none' : 'auto'}> 
         
   {config && (
  <Pressable
    testID={work_order_test_ids.work_order_name_on_header}
    accessible={true}
    accessibilityLabel={work_order_test_ids.work_order_name_on_header}
    onPress={config.onPress}
    style={styles.mainNameView}
  >
    <View
      style={styles.prefixView}
    >
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={[
          styles.titleColor(fontSize, orientation),
          { flexShrink: 1, maxWidth: '68%' }, // 🔥 prefix constrained
        ]}
      >
        {isLunchTask ? Strings.LUNCH : config.labelPrefix}
      </Text>

      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={[
          styles.titleColor(fontSize, orientation),
          { flexShrink: 1 }
          
        ]}
      >
         {' '}{config.labelSuffix}
      </Text>
    </View>
  </Pressable>
)}

        </View>
        
        {!isLunchTask && <View style={styles.filterMainTop} pointerEvents={laburStatusHalt ? 'none' : 'auto'}>
        <RenderTitleAction/>
          <Pressable
           hitSlop={{ top: 10, bottom: 10, left: 0, right: 10 }}
          onPress={getActionOnHeader}
          testID={workflows_test_ids.workflow_action_header_dots}
          accessible={true}
          accessibilityLabel={workflows_test_ids.workflow_action_header_dots}>
            <Icon
              name={IconNames.ELLIPSISVERTICAL}
              size={increaseIconSize(IconSizes.LARGE, iconSize)}
              style={{color: Colors.black}}
            />
          </Pressable>
        </View>}
      </View>

      <View style={styles.woView}>
        <View style={styles.direction}>
          <Pressable
          hitSlop={{ top: 0, bottom: 10, left: 10, right: 10 }}
          testID={work_order_test_ids.work_order_header_customer_name}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_header_customer_name}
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
              fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
              color: statusData?.color?.length > 0  ? statusData?.color : Colors.STATUS_DEFAULT_COLOR,
            }}>
            {woStatus || statusData?.status}
          </Text>
        </View>
      </View>
      <View style={[styles.bottomLine(orientation,statusData?.color)]} />
      </View>
      {isInSelection && (<SoStatusModal
        props={() => setIsInSelection(false)}
        props3={isInSelection}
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
        isVideoUploading={isVideoUploading}
        uploadProgress={uploadProgress}
        uploadSpeed={uploadSpeed}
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
      <VideoUploadProgressModal
  visible={isVideoUploading}
  progress={uploadProgress}
  speed={uploadSpeed}
/>
 {messageModalVisible &&
             <PartsCancelDiscardModal
            visible={messageModalVisible}
            onDiscard={handleDiscard}
            onCancel={handleCancel}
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
  bottomLine: (orientation, lineColor) => ({
    borderBottomWidth: 2,
    width: '100%',
    borderBottomColor: lineColor?.length > 0 ? lineColor :Colors.STATUS_DEFAULT_COLOR,
  }),

  custName: (orientation, fontSize) => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.LibText,
    flexShrink: 1,
    paddingHorizontal:scale(2)
  }),
  woView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: scale(6),
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    width:'100%'
  },
  titleColor: (fontSize, _orientation) => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,

  }),
  direction: {
    flexDirection: FlexProps.DIRECTIONROW,
    flex: 1,
    minWidth: 0,
  },

  threeViews: orientation => ({
  flexDirection: 'row',
  alignItems: 'center',
  width: '100%',
  justifyContent: 'space-between', // important
}),
  filterMain: (iconSize, flag) => ({
    marginRight: scale(3),
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    width: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    height: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    tintColor: flag && Colors.G979797,
  }),
filterMainTop: {
    minWidth: scale(50),
    paddingRight: scale(4),
    flexDirection: 'row',
  justifyContent: 'flex-end',
  alignItems: 'center',
},

  backButtonView: {
  width: 50,
  paddingLeft: scale(4),
  flexDirection: 'row',
  alignItems: 'center',
},

titileView: {
  position: 'absolute',
  left: 0,
  right: 0,
  alignItems: 'center',
  justifyContent: 'center',
},
  buttonContainerStyle: {
    flexDirection: 'row',
    marginRight: scale(4),
    // backgroundColor:'orange'
  },
  prefixView: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
  },
  mainNameView: {
  maxWidth: '70%',
  alignItems: 'center',
},
});

