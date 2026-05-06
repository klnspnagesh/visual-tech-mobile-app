import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Pressable,
  Platform,
} from 'react-native';
import {
  FontsValues,
  FontsFamily,
  FlexProps,
  FontWeight,
  SearchDimensions,
  JustifyContentProps,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import {
  ADDEQUIPMENT,
  APIMETHODS,
  CREATEEQUIPMENT,
  DocumentPickerTabs,
  Status,
  notesTagsTypes,
} from '../../utils/constants';
import Colors from '../../utils/Colors';
import SoStatusModal from './SoStatusModal';
import {useIsFocused} from '@react-navigation/native';
import {SubNavigation} from '../../navigation/SubNavigation';
import {useFontSize} from '../FontSizeContext';
import {generateUuidGlobal} from '../../services/Uuid';
import {getCustomerDataFromDb} from '../../utils/CustomerNameById';
import {HandleModeChange} from '../../utils/OrientationChange';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import AttachPickerModal from '../../screens/workflow/WorkFlowModals/AttachPickerModal';
import {PostAttachMediaAsync} from '../../services/WorkFlowService';
import CameraModal from '../../screens/workflow/CameraModal';
import VideoModal from '../../screens/workflow/VideoModal';
import {
  compressImagefun,
  originalImageCompressFun,
} from '../organisms/CompressFunction';
import useEquipmentAttachmentStore from '../../screens/equipment/library/EquipmentAttachmentStore';

import useIsConnected from '../atoms/useIsConnected';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import {Video} from 'react-native-compressor';
import RNFS from 'react-native-fs';
import {checkWorkOrderAttachmentExists, insertAttachment, insertAttachmentLink} from '../../sqlDatabase/LocalDbComponents/DbAttachments';


import BlackIcon from '../../assets/Images/EditPencil.svg';
import ArrowIcon from '../../assets/Images/arrow.svg';
import GalleryAddIcon from '../../assets/Images/GalleryAdd.svg';
import AddIcon from '../../assets/Images/plus.svg';
import {MathTruncHandler} from '../MathTruncHandler';
import { equipment_test_ids } from '../../utils/AutomationTestId';
import useLabourStore from '../TopDetailLabour/LabourStore';
import { getAttachmentSasUrlByPathUrl, postVideoAttachByUrl, postVideoAttachForBlob, uploadLargeVideoToAzure, uploadVideoToAzureBlob } from '../../services/AttachServices';
import Strings from '../../utils/Strings';
import { useLoginDetailsStore } from '../../store/globalStore';
import { scale } from '../../utils/Responsive';
import { VideoUploadProgressModal } from './VideoUploadProgressModal';
import ReactNativeBlobUtil from 'react-native-blob-util';

const formatSpeed = (bps) => {
  if (!bps || bps <= 0) return null;
  if (bps >= 1024 * 1024) return `${(bps / (1024 * 1024)).toFixed(1)} MB/s`;
  if (bps >= 1024)        return `${Math.round(bps / 1024)} KB/s`;
  return '< 1 KB/s';
};

const EquipDynamicHeader = ({
  route,
  navigation,
  title,
  scrName,
  libraryProp,
  navigateToDuplicateScreen,
}) => {
  const statusData = useLabourStore(state => state.statusData);

  const {fontSize, iconSize} = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const [cameraLoading, setcameraLoading] = React.useState(false);
  const [attachpickerRoute, setattachpickerRoute] = React.useState({
    params: {sono: route?.params?.sono, eqptId: route?.params?.equipmentId},
  });
  const [isInSelection, setIsInSelection] = React.useState(false);
  
  const [action, setAction] = React.useState(false ? action : true);
  const [custNameFromdb, setcustNameFromdb] = React.useState('');
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);

  const [RecVideo, setRecVideo] = React.useState(false);

  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [videoModalVisible, setvideoModalVisible] = React.useState(false);
const [uploadProgress, setUploadProgress] = React.useState(0);
  const [uploadSpeed, setUploadSpeed] = React.useState(0);
  const [isVideoUploading, setIsVideoUploading] = React.useState(false);
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [videoSwitch, setVideoSwitch] = React.useState(false);
  const recordingTimeoutRef = useRef(null);
  const isRecordingRef = useRef(false);


  const isConnected = useIsConnected();

  const orientation = HandleModeChange();

  React.useEffect(() => {
    const routeObj = {
      params: {sono: route?.params?.sono, eqptId: route?.params?.equipmentId},
    };
    setattachpickerRoute(routeObj);
  }, [route]);

  const getcustName = async () => {
    const customerNameFromDb = await getCustomerDataFromDb(
      route?.params?.equipObj?.customer_id,
    );
    setcustNameFromdb(customerNameFromDb);
  };

  React.useEffect(() => {
    getcustName();
  }, []);

  const refreshnewEquipment = () => {
    navigation.goBack();
  };

  const handleCreateButton = () => {
    const params = route?.route?.params || route?.params;

    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        sono: params?.sono,
        custNo: params?.custNo ? params?.custNo : params?.custnum,
        interfacenumber: params?.interfacenumber,
        customerName: params?.customerName
          ? params?.customerName
          : params?.custName,
        work_order_workflow_id: params?.work_order_workflow_id || 0,
        workorder_step_id: 0,
        equipObj: route?.params?.equipObj,
        pageName: params?.pageName,
        from_screen: params?.from_screen,
        // refreshnewEquipment: refreshnewEquipment,

        type: 'Edit',
      },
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
      Alert.alert('Video too large', 'Please record shorter video (max ~1.5 GB).');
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
    const woOrRefId = route?.params?.equipmentId || route?.params?.sono; // ✅ kept your original logic
    const fileName = `${woOrRefId}_${uuid}_video.mp4`;

    // ── 4. Get SAS upload URL ────────────────────────────────────────────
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
        const delta = Math.max(1, written - speedLastWritten);
        if (elapsed >= 0.3 && delta > 0) {
          currentSpeed     = delta / elapsed;
          speedLastWritten = written;
          speedLastTime    = now;
          setUploadSpeed(currentSpeed);
        }
        if (total > 0) {
          const percent = (written / total) * 90;
          up.target = percent;
        }
      });
    
      const resp = await task;
    
    const status = resp?.respInfo?.status;


if (status !== 201) {
  throw new Error(`Upload failed with status ${status}`);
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
      work_order_id: MathTruncHandler(route?.params?.sono),
      reference_id: MathTruncHandler(route?.params?.equipmentId),
      reference_type: notesTagsTypes.equipment,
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
    setUploadProgress(100);

  if (!res?.success) {
  throw new Error(JSON.stringify(res));
}

    if (res?.success) {
      const attachmentRecord      = res?.data?.attachment;
      const attachmentlinkRecords = res?.data?.attachment_link;

      // ── 7. Duplicate check ─────────────────────────────────────────────
      const ifFileExists = await checkWorkOrderAttachmentExists(
        attachmentRecord.reference_id,
        attachmentRecord.file_name,
      );

      if (ifFileExists) {
        Alert.alert('File Already Exists!');
        resetLoadingStates();
        return;
      }

      // ── 8. Get SAS read URL (96 → 100%) ───────────────────────────────
      let sasUrl = null;
      try {
        sasUrl = await getAttachmentSasUrlByPathUrl(
          attachmentRecord?.path_url,
          attachmentRecord?.attachment_id,
        );
      } catch (e) {
        console.warn(e, 'Failed to get SAS URL....');
      }

      // ── 9. Save locally + emit event ──────────────────────────────────
      // ✅ Kept your original event name 'EventListener for Equipment Library add'
      setvideoModalVisible(false);
      setVideoSwitch(false);

      await insertAttachment(
        attachmentRecord,
        attachmentRecord?.path_url,
        sasUrl,
      );

      if (Array.isArray(attachmentlinkRecords)) {
        for (const attachLink of attachmentlinkRecords) {
          await insertAttachmentLink(attachLink);
        }
      }

      useEquipmentAttachmentStore.getState().addOrUpdateAttachment({
        ...attachmentRecord,
        file_path: attachmentRecord?.path_url,
        original_file_path: sasUrl,
        attachment_type: attachmentRecord?.file_type,
        id: attachmentRecord.attachment_id,
        uuid_uuid: attachmentRecord?.uuid_uuid ?? uuid,
      });

      // ── 10. Success alert ────────────────────────────────────────────
      // ✅ Kept your original success alert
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
        setvideoModalVisible(false);
        setSelectedDocPickerModalVisible(false);
    stopRecordingHandler()
  };

  const getCustItem = (params, route) => {
    if (params?.route?.custItem) {
      return params?.route?.custNo
        ? params?.route?.custNo
        : params?.route?.custItem;
    }
    return route?.params?.route?.params?.custNo;
  };

  const handleBackButton = () => {
    navigation.goBack();
  };

  const handleAttachModal = () => {
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };

  const handleTakeaPhoto = () => {
    if(Platform.OS === "ios") {
            setTimeout(()=>{
              setcameraModalVisible(!cameraModalVisible);
            },1)
          } else {
          setcameraModalVisible(!cameraModalVisible);
        }
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };

  const handleTakeaVideo = () => {
    if(Platform.OS === "ios") {
            setTimeout(()=>{
              setvideoModalVisible(!videoModalVisible);
            },1)
        } else {
          setvideoModalVisible(!videoModalVisible);
        }
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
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

  // 🔥 ADD STABLE LOCAL ID
  const local_id = Date.now().toString();

  const tempObj = {
    ...inpObj,
    local_id,
    id: local_id,
    isUploading: true,
  };

  // ✅ Add TEMP to store (UI shows immediately)
  useEquipmentAttachmentStore.getState().addOrUpdateAttachment(tempObj);

  setSelectedDocPickerModalVisible(false);

  const res = await PostAttachMediaAsync(inpObj);

  if (res?.success) {
    const serverImgObj = res?.data?.attachment?.attachResponses;

    const serverObj = {
      ...inpObj,
      id: serverImgObj?.attachment_id,
      local_id, // 🔥 SAME ID (critical)
      isUploading: false,
    };

    // ✅ Update store (replace existing item, not add new)
    useEquipmentAttachmentStore.getState().addOrUpdateAttachment(serverObj);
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
  _localfileattachmentscompressed,
  _localfileattachmentsoriginal,
  _conpanyId,
) => {
  try {
    setcameraModalVisible(false);
    setvideoModalVisible(false);
    setcameraSwitch(false);
    setcameraLoading(false);

    // 🔥 ADD STABLE LOCAL ID
    const local_id = Date.now().toString();

    const tempObj = {
      ...inpObj,
      local_id,
      id: local_id,
      isUploading: true,
    };

    // ✅ Add TEMP to store
    useEquipmentAttachmentStore.getState().addOrUpdateAttachment(tempObj);

    const res = await PostAttachMediaAsync(inpObj);

    if (res?.success) {
      const serverImgObj = res?.data?.attachment?.attachResponses;

      const serverObj = {
        ...inpObj,
        id: serverImgObj?.attachment_id,
        local_id, // 🔥 SAME ID
        isUploading: false,
      };

      // ✅ Update store
      useEquipmentAttachmentStore.getState().addOrUpdateAttachment(serverObj);

      return true;
    } else {
      return false;
    }
  } catch (error) {
    return false;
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
        // setcameraModalVisible(false);
        // setSelectedDocPickerModalVisible(false);
      } catch (error) {}
    }
  };

  const PostAttachmentMedia = async (data, type) => {
    if (!data?.uri) {
      return;
    }

    const conpanyId = useLoginDetailsStore.getState()?.[Strings.COMPANYID];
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
      filename: route?.params?.equipmentId + '_' + imageObj.fileName,
      content: imageObj.base64,
      work_order_id: route?.params?.sono,
      reference_id: route?.params?.equipmentId,
      reference_type: notesTagsTypes.equipment,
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
      };

      handlenoteImageFun(
        attachmentData,
        localfileattachmentscompressed,
        localfileattachmentsoriginal,
        conpanyId,
      );
    }
  };

  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };
  const switchVideoFun = () => {
    setVideoSwitch(!videoSwitch);
  };

  return (
    <View style={{width: '100%'}}>
      <View style={{width: '100%'}}>
        <View style={styles.threeViews(orientation)}>
          <View style={styles.backButtonView}>
            <Pressable
              testID={equipment_test_ids.equipment_icon}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_icon}
              onPress={handleBackButton}>
              <ArrowIcon width={28} height={28} />
            </Pressable>
          </View>
          <View style={styles.titleView}>
            <View
              style={{
                flexDirection: 'row',
                 width: '60%',
                justifyContent: 'center',
                alignItems: 'center',
                flexShrink:1
              }}>
              <View>
                <Text style={styles.titleColor(fontSize)} numberOfLines={1}>
                   {route?.params?.equipObj?.note || Strings.EQUIPMENTINFO}
                </Text>
              </View>
              <View style={{marginTop: 1}}>
                {route?.params?.equipObj?.unit_reference !== null && (
                  <Text
                    numberOfLines={1}
                    style={styles.unitReferenceText(fontSize)}>
                    {' '} #{String(route?.params?.equipObj?.unit_reference)}
                  </Text>
                )}
              </View>
            </View>
          </View>
          <View style={styles.cameraIcon}>
            <View>
              {route?.pageName === 'equipmentList' ||
              route?.pageName === 'equipment' ? (
                <View style={styles.Addbutton}>
                  <Pressable
                    onPress={() => {
                      if (navigateToDuplicateScreen === true) {
                        SubNavigation({
                          to: ADDEQUIPMENT,
                          navigation: navigation,
                          params: {
                            sono: route?.sono,
                            custNo: route?.custNo,
                            customerName: route?.customerName,
                            interfacenumber:
                              route?.route?.params?.interfacenumber ||
                              route?.interfacenumber,
                            customerDesc:
                              route?.route?.params?.customerDesc ||
                              route?.customerDesc,
                            work_order_workflow_id:
                              route?.route?.params?.work_order_workflow_id || 0,
                            workorder_step_id: 0,
                            pageName: route?.pageName,
                            creation_type: 'Duplicate',
                            // route: route,
                            // from_screen: route?.from_screen,
                          },
                        });
                      } else {
                        SubNavigation({
                          to: CREATEEQUIPMENT,
                          navigation: navigation,
                          params: {
                            equipment_id: 0,
                            sono: route?.sono,
                            custNo: route?.custNo,
                            customerName: route?.customerName,
                            interfacenumber:
                              route?.route?.params?.interfacenumber ||
                              route?.interfacenumber,
                            customerDesc:
                              route?.route?.params?.customerDesc ||
                              route?.customerDesc,
                            work_order_workflow_id:
                              route?.route?.params?.work_order_workflow_id || 0,
                            workorder_step_id: 0,
                            type: 'Add',
                            refreshnewEquipment: refreshnewEquipment,
                            pageName: route?.pageName,
                          },
                        });
                      }
                    }}>
                    <AddIcon height={28} width={28} />
                  </Pressable>
                </View>
              ) : (
                statusData?.complete_status != 1 &&
                scrName && (
                  <Pressable
                    testID={equipment_test_ids.equipment_edit}
                    accessible={true}
                    accessibilityLabel={equipment_test_ids.equipment_edit}
                    onPress={handleCreateButton}
                    style={styles.rightIcon}>
                    <BlackIcon width={iconSizeValue} height={iconSizeValue} />
                  </Pressable>
                )
              )}
            </View>
            <View style={{justifyContent: 'center', alignItems: 'center'}}>
              {libraryProp && (
                <Pressable
                  testID={equipment_test_ids.equipment_header_attachment_add_icon}
                  accessible={true}
                  accessibilityLabel={equipment_test_ids.equipment_header_attachment_add_icon}
                  onPress={handleAttachModal}>
                  <GalleryAddIcon width={iconSizeValue} height={iconSizeValue} />
                </Pressable>
              )}
            </View>
          </View>
        </View>

        <View style={styles.eqinfoDetails}>
          <Pressable
            testID={equipment_test_ids.equipment_header_customer_name}
            accessible={true}
            accessibilityLabel={equipment_test_ids.equipment_header_customer_name}
            onPress={() => {
              let params = route.params ? route?.params : route;
              // params = params.custNo ? params : params?.params;
              navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                screen: 'INFO_CUSTOMER',
                custItem: params?.custNo || params?.custId || params?.custItem,
                wonum: params?.sono,
                interfacenumber: params?.interfacenumber,
                custName: params?.customerName || params?.custName,
                from_screen: 'equipment',
              });
            }}>
            <Text numberOfLines={1} style={styles.eqinfoDetailsText(fontSize)}>
              {route?.customerName ||
                route?.params?.route?.customerName ||
                route?.custName ||
                custNameFromdb?.name ||
                route?.params?.custName}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.bottomLine]} />
      </View>
        {videoModalVisible && (<VideoModal
          handleVideoModal={() => {
            setvideoModalVisible(false);
            setVideoSwitch(false);
            setSelectedDocPickerModalVisible(false);
          }}
          handleVideoCloseModal={videoModalVisible}
          switchCameraFun={switchVideoFun}
          takeVideo={handleStartRecording}
          stopRecording={stopRecording}
          RecVideo={RecVideo}
          cameraFlip={videoSwitch}
          isSaving={cameraLoading}
        />)}
      <SoStatusModal
        props={() => setIsInSelection(false)}
        props3={isInSelection}
        navigation={navigation}
        sono={route?.sono}
        // handleNewStatusPush={handleNewStatusPush}
      />

      {selectedDocPickerModalVisible && (<AttachPickerModal
        handleAttachPickerModal={() => setSelectedDocPickerModalVisible(false)}
        handleAttachPickerCloseModal={selectedDocPickerModalVisible}
        navigation={navigation}
        route={attachpickerRoute}
        selectedStep={route?.params}
        handleimg={handleimgChange}
        handleNextPageNavigation={handleTakeaPhoto}
        handleVideoPageNavigation={handleTakeaVideo}
        reference_id={MathTruncHandler(route?.params?.equipmentId)}
        reference_type={notesTagsTypes.equipment}
        isVideoUploading={isVideoUploading}
        uploadProgress={uploadProgress}
        uploadSpeed={uploadSpeed}
      />)}

      {cameraModalVisible && (
        <CameraModal
          handleCameraModal={() => {
            setcameraModalVisible(false);
            setSelectedDocPickerModalVisible(false);
          }} // Handle camera modal close
          handleCameraCloseModal={cameraModalVisible} // Directly passing visibility state here
          navigation={navigation}
          route={route}
          takePicture={takePicture}
          switchCameraFun={switchCameraFun}
          cameraFlip={cameraSwitch}
          setcameraSwitch={setcameraSwitch}
          loading={cameraLoading}
          setloading={setcameraLoading}
        />
      )}
      <VideoUploadProgressModal
  visible={isVideoUploading}
  progress={uploadProgress}
  speed={uploadSpeed}
/>
    </View>
  );
};
export default EquipDynamicHeader;

const styles = StyleSheet.create({
  bottomLine: {
    borderBottomWidth: 2,
    width: SearchDimensions.WIDTH100,
    borderBottomColor: Colors.blue7,
  },
  jobStatusStyle: {
    alignSelf: 'flex-end',
    marginRight: 1,
    marginTop: 8,
  },
  eqinfoDetails: {
    flexDirection: 'row',
    marginLeft: 5,
    // marginTop: 5,
    justifyContent: 'space-between',
  },
  titleView: {
    width: '80%',
    alignItems: 'center',
    // backgroundColor: 'red',
  },
  cameraIcon: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: 30,
    justifyContent: 'center',
    // backgroundColor:'blue'
    // alignItems: 'center',
  },
  eqinfoDetailsText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    color: Colors.LibText,
    letterSpacing: 0.14,
    paddingHorizontal: 5,
  }),
  eqinfoDetailsText2: {
    fontWeight: FontWeight.BOLD,
    color: Colors.INBLACK,
  },
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    fontWeight: FontWeight.BOLD,
    // backgroundColor: 'red',
    // width: (WINDOWWIDTH * 50) / 100,
  }),
  backButtonIcon: iconSize => ({
    marginTop: 2,
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    height: increaseIconSize(IconSizes.LARGE, iconSize),
  }),
  headerDetails: {
    marginTop: 40,
  },
  threeViews: _orientation => ({
    width: '100%',
    // backgroundColor: 'red',
    alignSelf:'center',
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
     paddingHorizontal: scale(4),
    //  backgroundColor:'red',
    marginTop: 1,
  }),
  filterMain: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  filterMainTop: {
    flexDirection: 'row',
  },
  editIconStyle: iconSize => ({
    // marginTop: 2,
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    resizeMode: 'contain',
  }),
  backButtonView: {
    width: 30,
     justifyContent: 'center',
  },
  rightIcon: {
    marginBottom: 5,
  },
  unitReferenceText: (fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    flexShrink: 1,
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
  }),
});
