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
import {EventRegister} from 'react-native-event-listeners';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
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
import { EquipmentTestIds } from '../../utils/AutomationTestId';
import useLabourStore from '../TopDetailLabour/LabourStore';
import { getAttachmentSasUrlByPathUrl, postVideoAttachByUrl, postVideoAttachForBlob, uploadVideoToAzureBlob } from '../../services/AttachServices';
import Strings from '../../utils/Strings';
import { scale } from '../../utils/Responsive';

const EquipDynamicHeader = ({
  route,
  navigation,
  title,
  scrName,
  libraryProp,
  navigateToDuplicateScreen,
}) => {
  const statusData = useLabourStore(state => state.statusData);
   const {setWorkorderAttachments} = useTabData();
  const {fontSize, iconSize} = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const [cameraLoading, setcameraLoading] = React.useState(false);
  const [attachpickerRoute, setattachpickerRoute] = React.useState({
    params: {sono: route?.params?.sono, eqptId: route?.params?.equipmentId},
  });
  const [isInSelection, setIsInSelection] = React.useState(false);
  const [prevStatus, setPrevStatus] = React.useState(
    route?.jobStatus ? route?.jobStatus : route?.params?.status,
  );
  const [action, setAction] = React.useState(false ? action : true);
  const [custNameFromdb, setcustNameFromdb] = React.useState('');
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);

  const [RecVideo, setRecVideo] = React.useState(false);

  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [videoModalVisible, setvideoModalVisible] = React.useState(false);

  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [videoSwitch, setVideoSwitch] = React.useState(false);
  const recordingTimeoutRef = useRef(null);
  const isRecordingRef = useRef(false);

  const isFocused = useIsFocused();

  const handleNewStatusPush = newStatus => {
    setPrevStatus(newStatus);
  };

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

  React.useEffect(() => {
    prevStatus === Status.TO_DO ? setAction(true) : setAction(false);
    setPrevStatus(route?.jobStatus ? route?.jobStatus : route?.params?.status);
  }, [prevStatus, isFocused, title, route?.jobStatus, route?.params?.status]);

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
        jobStatus: params?.jobStatus ? params?.jobStatus : params?.status,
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
    if (type !== 'video') return; // keep image flow as-is if needed
    setcameraLoading(true);
    try {
      const originalUri = decodeURIComponent(video.path);

      // Quick size check (optional – you can raise limit a lot now)
      const stat = await RNFS.stat(originalUri);
      const fileSizeMB = stat.size / (1024 * 1024);
      if (fileSizeMB > 1500) { // e.g. 1.5 GB – adjust as you like
        Alert.alert('Video too large', 'Please record shorter video (max ~1.5 GB).');
        setcameraLoading(false);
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
      const woOrRefId = route?.params?.equipmentId || route?.params?.sono;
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
        filename: filename,
        work_order_id: route?.params?.sono,
        reference_id: route?.params?.equipmentId,
        reference_type: notesTagsTypes.equipment,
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
         const attachmentlinkRecords = res?.data?.attachment_link;
        const ifFileExists = await checkWorkOrderAttachmentExists(
          attachmentRecord.reference_id,
          attachmentRecord.file_name,
        );
        if (ifFileExists) {
          Alert.alert('File Already Exsits!');
          return;
        } else {
          let sasUrl = null;
          try {
            sasUrl = await getAttachmentSasUrlByPathUrl(attachmentRecord?.path_url, attachmentRecord?.attachment_id);
          } catch (e) {
            console.warn(e, 'Failed to get SAS URL....');
          }
          setvideoModalVisible(false);
          setcameraLoading(false);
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
          EventRegister.emit('EventListener for Equipment Library add', {
            ...attachmentRecord,
          file_path: attachmentRecord?.path_url,
          original_file_path: sasUrl,
          });
        }

      }


      // Success
      Alert.alert('Success', 'Video uploaded!');
      // clean up local files if wanted
      await RNFS.unlink(originalUri).catch(() => { });
      if (uploadUri !== originalUri) await RNFS.unlink(uploadUri).catch(() => { });

    } catch (error) {
      console.error('Video upload failed:', error);
      Alert.alert('Upload failed', 'Please try again.');
    } finally {
      setcameraLoading(false);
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
    EventRegister.emit('EventListener for Equipment Library add', inpObj);
    setSelectedDocPickerModalVisible(false);
    const res = await PostAttachMediaAsync(inpObj);
     if(res.success){
        const serverImgObj = res?.data?.attachment?.attachResponses;
               const serverObj = { 
                ...inpObj, 
                id: serverImgObj?.attachment_id  // replace UUID id with real server attachment_id
              };         
        EventRegister.emit('EventListener for Equipment Library add', serverObj);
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
      EventRegister.emit('EventListener for Equipment Library add', inpObj);
      setcameraSwitch(false);
      setcameraLoading(false);
      const res = await PostAttachMediaAsync(inpObj);
      if (res.success) {
          const serverImgObj = res?.data?.attachment?.attachResponses;
               const serverObj = { 
                ...inpObj, 
                id: serverImgObj?.attachment_id  // replace UUID id with real server attachment_id
              };
         EventRegister.emit('EventListener for Equipment Library add', serverObj);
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
            <Pressable testID='EquipIcon' onPress={handleBackButton}>
              <ArrowIcon width={28} height={28} />
            </Pressable>
          </View>
          <View style={styles.titleView}>
            <View
              style={{
                flexDirection: 'row',
                width: '80%',
                justifyContent: 'center',
                alignItems: 'center',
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
                    style={{
                      fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                      fontWeight: 'bold',
                    }}>
                    ({String(route?.params?.equipObj?.unit_reference)})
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
                            jobStatus: route?.jobStatus,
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
                            jobStatus: route?.jobStatus,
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
                  <Pressable testID={EquipmentTestIds.equipmentEdit}
                    onPress={handleCreateButton}
                    style={styles.rightIcon}>
                    <BlackIcon width={iconSizeValue} height={iconSizeValue} />
                  </Pressable>
                )
              )}
            </View>
            <View style={{justifyContent: 'center', alignItems: 'center'}}>
              {libraryProp && (
                <Pressable testID={EquipmentTestIds.equipHeaderAttachAddIcon} onPress={handleAttachModal}>
                  <GalleryAddIcon width={iconSizeValue} height={iconSizeValue} />
                </Pressable>
              )}
            </View>
          </View>
        </View>

        <View style={styles.eqinfoDetails}>
          <Pressable
            testId={EquipmentTestIds.equipHeaderCustName}
            onPress={() => {
              let params = route.params ? route?.params : route;
              // params = params.custNo ? params : params?.params;
              navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                screen: 'INFO_CUSTOMER',
                custItem: params?.custNo || params?.custId || params?.custItem,
                wonum: params?.sono,
                status: params?.jobStatus,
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
        status={route?.jobStatus}
        navigation={navigation}
        sono={route?.sono}
        handleNewStatusPush={handleNewStatusPush}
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
});
