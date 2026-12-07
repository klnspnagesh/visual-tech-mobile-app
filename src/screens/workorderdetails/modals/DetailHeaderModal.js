import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  Alert,
  Pressable,
  Platform,
  ActivityIndicator,
} from 'react-native';
import Colors from '../../../utils/Colors';
import { DetailModalStyles } from './DetailModalStyles';
import {
  ModalPositions,
} from '../../../utils/Values';
import { DocumentPickerTabs, ORIGINALWOMASTERFIELDS, PDFCOMVIEW } from '../../../utils/constants';
import { SubNavigation } from '../../../navigation/SubNavigation';
import {
  MASTER_FORM_FLAGS,
  generateWorkOrderSummaryPdf,
  loadDivisionMasterForm,
} from '../WorkorderContainer/DetailSection/WorkOrderSummaryPdf';
import MediaAddModal from './MediaAddModal';

import WoStatusUpdateModal from '../../workflow/WorkFlowModals/WoStatusUpdateModal';
import { useFontSize } from '../../../components/FontSizeContext';
import AttachPickerModal from '../../workflow/WorkFlowModals/AttachPickerModal';
import CameraModal from '../../workflow/CameraModal';
import VideoModal from '../../workflow/VideoModal';
import { storeLocalDeviceAttachments } from '../../../services/LocalDeviceStorage';
import { uploadMediaToBlob, uploadVideoToBlob } from '../../../services/AttachmentServices';

import RNFS from 'react-native-fs';
import { Video } from 'react-native-compressor';
import { EventRegister } from 'react-native-event-listeners';
import { Uuid } from '../../../services/Uuid';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { HandleModeChange } from '../../../utils/OrientationChange';
import CryptoJS from 'crypto-js';
import SharingOptionsModal from '../../workorder/workorder/modals/SharingOptionsModal';



import Environment from '../../../config/Environment';
import { getSharePin } from '../../login/pinStore';
import {checkWorkOrderAttachmentExists} from '../../../sqlDatabase/LocalDbComponents/DbAttachments';

import StatusIcon from '../../../assets/Images/Status.svg';
import GreytatusIcon from '../../../assets/Images/GreyStatus.svg';
import ShareIcon from '../../../assets/Images/share.svg';
import ViewFormIcon from '../../../assets/Images/View_Form_Icon.svg';
import { useAuthStore, useLoginDetailsStore } from '../../../store/globalStore';
import Strings from '../../../utils/Strings';
import { work_order_test_ids } from '../../../utils/AutomationTestId';
import { getRolePermission } from '../../../utils/rolePermissions';
import { renameText } from '../../../Hooks/usePageNames';
import PageTutorialsMenuRow, { useTutorialsMenuAction } from '../../../components/organisms/walkthrough/PageTutorialsMenuRow';


const DetailHeaderModal = ({
  handleWorkFlowHeaderModal,
  handleWorkflowHeaderCloseModal,
  navigation,
  route,
  handleNewStatusPush,
  reference_id,
  reference_type,
  wonum,
  attachmentPicker,
  status,
  showHideFields,
  assignmentId,
  onGoToWorkflow,
}) => {
  let orientation = HandleModeChange();

  const { fontSize } = useFontSize();

  const iconSizeValue = 22;
  const [cameraLoading, setcameraLoading] = React.useState(false);
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [workFlowStatusModalVisible, setWorkFlowStatusModalVisible] =
    React.useState(false);
  const [addMediaModalVisible, setaddMediaModalVisible] = React.useState(false);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [custAttachmentsModal, setCustAttachmentsModal] = React.useState('');
  const [attachpickerRoute, setattachpickerRoute] = React.useState({
    params: { sono: route.sono, custNo: route.custNo },
  });
  const [shareURL, setShareURL] = React.useState('');
  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [RecVideo, setRecVideo] = React.useState(false);
  const [videoModalVisible, setvideoModalVisible] = React.useState(false);
  const [videoSwitch, setVideoSwitch] = React.useState(false);
  const [sharingModal, setSharingModal] = React.useState(false);
  // iOS only: a Modal can't be presented while this menu's Modal is still dismissing,
  // so on iOS the share modal opens from this menu's onDismiss instead.
  const openShareOnDismissRef = useRef(false);
  const [isGeneratingWorkOrderSummary, setIsGeneratingWorkOrderSummary] = React.useState(false);
  const [hasSummaryForm, setHasSummaryForm] = React.useState(false);
  const isOfflineSyncing = useAuthStore(state => state.isOfflineSyncing);
  const isSummaryDisabled = isGeneratingWorkOrderSummary || isOfflineSyncing;

  useEffect(() => {
    if (!handleWorkflowHeaderCloseModal) {
      return undefined;
    }
    let active = true;
    loadDivisionMasterForm(MASTER_FORM_FLAGS.WORK_ORDER)
      .then(form => active && setHasSummaryForm(!!form))
      .catch(() => active && setHasSummaryForm(false));
    return () => {
      active = false;
    };
  }, [handleWorkflowHeaderCloseModal]);
  const statusPreference =
        showHideFields?.find(item => item?.master_field == ORIGINALWOMASTERFIELDS.WOSTATUS);
  const canChangeWorkOrderStatus = getRolePermission('workOrders.details.statusChange');
  const uuid_id = Uuid();
  const isConnected = useIsConnected();

  useEffect(() => {
    setCustAttachmentsModal(attachmentPicker);
  }, [attachmentPicker]);

  // Convert route into item
  const item = {
    id: route?.sono,
    Customer: { id: route?.custNo },
    assignId:assignmentId
  };

  const handleUpdateStatus = () => {
    if (!canChangeWorkOrderStatus) return;
    setWorkFlowStatusModalVisible(true);
    handleWorkFlowHeaderModal();
  };

  const handleTakeaPhoto = () => {
    setSelectedDocPickerModalVisible(false);
    setCustAttachmentsModal(false);
    setTimeout(() => setcameraModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
  };

  const handleTakeaVideo = () => {
    setSelectedDocPickerModalVisible(false);
    setCustAttachmentsModal(false);
    setTimeout(() => setvideoModalVisible(true), Platform.OS === 'ios' ? 300 : 0);
  };

  const handleStartRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        setRecVideo(true);
        await cameraRef.current.startRecording({
          flash: 'off',
          onRecordingError: () => {
            setRecVideo(false);
          },
          onRecordingFinished: video => {
            handleMediaCaptured(video, 'video');
            setRecVideo(false);
          },
        });
      } catch (error) {
        setRecVideo(false);
      }
    }
  };

  const handleMediaCaptured = async (video, type) => {
    if (type === 'video') {
      try {
        const uri = video.path;
        const fileInfo = await RNFS.stat(uri);
        const fileSizeInBytes = fileInfo.size;


  //   const formData = new FormData();
  // formData.append("file", {
  //   uri,
  //   type: "video/mp4", // adjust if needed
  //   name: filename,
  // });

        const maxFileSize = 20 * 1024 * 1024;
        if (fileSizeInBytes > maxFileSize) {
          Alert.alert(
            'File Size Exceeded',
            'Video file size exceeds the limit. Please record a shorter video.',
            [{ text: 'OK', onPress: () => setRecVideo(false) }],
          );
          return;
        }

        const base64Original = await RNFS.readFile(uri, 'base64');
        const compressedUri = await Video.compress(uri, {
          compressionMethod: 'manual',
        });
        const base64Compressed = await RNFS.readFile(compressedUri, 'base64');

        const data = {
          base64Original: base64Original,
          base64Compressed: base64Compressed,
          base64: base64Original,
          uri: uri,
        };



        await PostAttachmentMedia(data, DocumentPickerTabs.VIDEO);
      } catch (error) { }
    }
  };

  const stopRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        await cameraRef.current.stopRecording();
        setRecVideo(false);
        setvideoModalVisible(false);
        setSelectedDocPickerModalVisible(false);
      } catch (error) { }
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
    _ctx,
    inpObj,
    _localfileattachmentscompressed,
    _localfileattachmentsoriginal,
    _conpanyId,
  ) => {
    try {
      setcameraModalVisible(false);
      setvideoModalVisible(false);
      setcameraSwitch(false);
      setVideoSwitch(false);
      setcameraLoading(false);
      handleWorkFlowHeaderModal();
      // Emit early, before upload
      const tempInpObj = { ...inpObj, local_id: Date.now().toString() };

      // Emit immediately so UI updates fast
      setTimeout(() => {
        EventRegister.emit('EventListener for Library add', tempInpObj);
      }, 0);

      const result = await uploadVideoToBlob(
        inpObj.original_file_path || inpObj.file_path,
        {
          reference_id:   inpObj.reference_id,
          reference_type: inpObj.reference_type,
          work_order_id:  inpObj.work_order_id,
          uuid_uuid:      inpObj.uuid_uuid,
        },
      );

      // Build final object with real attachment_id
      const finalInpObj = {
        ...inpObj,
        id: result?.attachmentRecord?.attachment_id,
        local_id: tempInpObj.local_id,
      };

      // Emit again so UI can update that item
      EventRegister.emit('EventListener for Library add', finalInpObj);

      return !!result?.attachmentRecord;
    } catch (error) {
      EventRegister.emit('EventListener for Library add', { local_id: tempInpObj.local_id, _remove: true });
      return false;
    }
  };
  const PostAttachmentMedia = async (data, type) => {
    if (!data?.uri) {
      return;
    }

    const conpanyId = useLoginDetailsStore.getState()?.[Strings.COMPANYID];
    const fileName = data?.uri ? data?.uri.split('/').pop() : '';
    const mimeType = data.uri.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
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
      created_date: `${new Date()}`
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
  const takePicture = async photos => {
    const photoArray = Array.isArray(photos) ? photos : (photos ? [photos] : []);
    if (!photoArray.length) return;
    setcameraModalVisible(false);
    for (let i = 0; i < photoArray.length; i++) {
      try {
        const result = await uploadMediaToBlob(
          photoArray[i].path,
          {
            reference_id: route.sono ?? route?.custItem,
            reference_type: route?.custItem ? 10 : 100,
            work_order_id: route.sono ?? route?.wonum,
          },
          () => {},
        );
        if (result?.attachmentRecord) {
          const { attachmentRecord, sasUrl, localPath } = result;
          const local_id = Date.now().toString();
          EventRegister.emit('EventListener for Library add', {
            ...attachmentRecord,
            file_path: attachmentRecord?.path_url,
            original_file_path: localPath || sasUrl,
            id: attachmentRecord?.attachment_id,
            local_id,
          });
        }
      } catch (photoError) {
        console.error(`[takePicture] photo ${i + 1} upload failed:`, photoError);
      }
    }
  };

  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };
  const switchVideoFun = () => {
    setVideoSwitch(!videoSwitch);
  };
  const handleimgChange = async (
    _img,
    inpObj,
    _selectedStep,
    _localinpObj,
    _companyId,
  ) => {
    const local_id = Date.now().toString();
    EventRegister.emit('EventListener for Library add', { ...inpObj, local_id });

    if (inpObj?.type?.includes('video/')) {
      try {
        const result = await uploadVideoToBlob(
          inpObj.file_path || inpObj.uri,
          {
            reference_id:   inpObj.reference_id,
            reference_type: inpObj.reference_type,
            work_order_id:  inpObj.work_order_id,
            uuid_uuid:      inpObj.uuid_uuid,
          },
        );
        if (result?.attachmentRecord) {
          EventRegister.emit('EventListener for Library add', {
            ...inpObj, local_id, id: result.attachmentRecord.attachment_id,
          });
        }
      } catch (error) {
        EventRegister.emit('EventListener for Library add', { local_id, _remove: true });
        Alert.alert('Upload failed', error.message || 'Please try again.');
      } finally {
        setSelectedDocPickerModalVisible(false);
        setCustAttachmentsModal(false);
        handleWorkFlowHeaderModal();
      }
      return;
    }

    try {
      const result = await uploadMediaToBlob(
        inpObj.file_path || inpObj.uri,
        {
          reference_id: inpObj.reference_id,
          reference_type: inpObj.reference_type,
          work_order_id: inpObj.work_order_id,
          uuid_uuid: inpObj.uuid_uuid,
        },
        () => {},
      );
      if (result?.attachmentRecord) {
        const { attachmentRecord, sasUrl, localPath } = result;
        EventRegister.emit('EventListener for Library add', {
          ...attachmentRecord,
          file_path: attachmentRecord?.path_url,
          original_file_path: localPath || sasUrl,
          id: attachmentRecord?.attachment_id,
          local_id,
        });
      }
    } catch (error) {
      EventRegister.emit('EventListener for Library add', { local_id, _remove: true });
      Alert.alert('Upload failed', error.message || 'Please try again.');
    } finally {
      setSelectedDocPickerModalVisible(false);
      setCustAttachmentsModal(false);
      handleWorkFlowHeaderModal();
    }
  };
  //
  React.useEffect(() => {
    let routeObj = { params: { sono: route.sono, custNo: route.custNo } };
    setattachpickerRoute(routeObj);
  }, [route]);

  const handleSharePress = async item => {
  await shareOptionModalFun(item);
  handleWorkFlowHeaderModal();
};

  const handleGenerateWorkOrderSummary = async () => {
    if (isGeneratingWorkOrderSummary) return;
    setIsGeneratingWorkOrderSummary(true);
    try {
      const result = await generateWorkOrderSummaryPdf({ sono: route.sono });
      if (!result?.success) {
        Alert.alert('Error', result?.reason || renameText('Failed to generate the work order summary PDF.'));
        return;
      }
      handleWorkFlowHeaderModal();
      SubNavigation({
        to: PDFCOMVIEW,
        navigation,
        params: {
          fileName: result.data.name,
          filePath: result.data.path,
          workorder: route.sono,
          title: renameText('Work Order Summary'),
          action: 'view',
        },
      });
      if (result.stale) {
        Alert.alert(Strings.SUMMARY_STALE_TITLE, Strings.SUMMARY_STALE_MESSAGE);
      }
    } finally {
      setIsGeneratingWorkOrderSummary(false);
    }
  };

  const shareOptionModalFun = async item => {
    const User = useLoginDetailsStore.getState()?.[Strings.EMPID]
    const Password = useLoginDetailsStore.getState()?.[Strings.PSWD]
    const Company = useLoginDetailsStore.getState()?.[Strings.COMPANYID];
    const enableTrainingValue = useLoginDetailsStore.getState()?.enabled_training;

    const secretKeyforPin = getSharePin();
    if (!secretKeyforPin) {
      console.error('Secret key missing');
      return;
    }
   const encryptedPin = CryptoJS.AES.encrypt(
    Password,
    secretKeyforPin
  ).toString();
  const encryptedUserName = CryptoJS.AES.encrypt(User, secretKeyforPin).toString();

  const encodedPass = encryptedPin.replace(/\//g, "_").replace(/\+/g, "-");
  const encodedUserName = encryptedUserName.replace(/\//g, "_").replace(/\+/g, "-");

  const enabledTraining =
    enableTrainingValue === true || enableTrainingValue === "true" ? 1 : 0;

  const woidAndAssign = encodeURIComponent(
    `woid=${item?.id}&assign_id=${item?.assignId}`);


  const Url =
    Environment.shareUrl +
    `#/WoDetails/${woidAndAssign}/${item?.Customer?.id}/${encodedUserName}/${encodedPass}/${Company}/1/${enabledTraining}`;

   setShareURL(Url);
   if (Platform.OS === 'ios') {
     openShareOnDismissRef.current = true;
   } else {
     setSharingModal(!sharingModal);
   }
};

  // Tutorials: closes this menu and opens the screen's tour (on iOS once this
  // menu has dismissed, like Share).
  const tutorials = useTutorialsMenuAction(handleWorkFlowHeaderModal);

  const handleHeaderModalDismiss = () => {
    tutorials.onMenuDismiss();
    if (openShareOnDismissRef.current) {
      openShareOnDismissRef.current = false;
      setSharingModal(true);
    }
  };
return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        supportedOrientations={['portrait', 'landscape']}
        onDismiss={handleHeaderModalDismiss}
        visible={handleWorkflowHeaderCloseModal}>
        <Pressable
          testID={work_order_test_ids.work_order_header_modal_backdrop}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_header_modal_backdrop}
          onPress={handleWorkFlowHeaderModal}
          style={DetailModalStyles.wfHeadermodalfirst}>
          <View style={DetailModalStyles.wfHeadercenteredView(orientation)}>
            <TouchableWithoutFeedback
              style={DetailModalStyles.wfHeadermodalView}>
              <View style={DetailModalStyles.wfHeadermodalView}>
                {statusPreference?.view && canChangeWorkOrderStatus && (
                  status?.complete_status == 1 ? (
                    <View style={DetailModalStyles.headerModal}>
                      <GreytatusIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                      <Text style={DetailModalStyles.sharetxtcomplete(fontSize)}>
                        Update Status
                      </Text>
                    </View>
                  ) : (
                    <Pressable
                      testID={work_order_test_ids.work_order_header_update_status}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.work_order_header_update_status}
                      onPress={handleUpdateStatus}>
                      <View style={DetailModalStyles.headerModal}>
                        <StatusIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                        <Text style={DetailModalStyles.sharetxt(fontSize)}>
                          Update Status
                        </Text>
                      </View>
                    </Pressable>
                  )
                )}

                <Pressable
                 testID={work_order_test_ids.work_order_header_share}
                 accessible={true}
                 accessibilityLabel={work_order_test_ids.work_order_header_share}
                 onPress={() => handleSharePress(item)}
                    style={DetailModalStyles.headerModal}>
                    <ShareIcon width={iconSizeValue} height={iconSizeValue} />
                    <Text style={DetailModalStyles.sharetxt(fontSize)}>
                      Share
                    </Text>
                  </Pressable>

                {hasSummaryForm && (
                <Pressable
                 testID={work_order_test_ids.work_order_header_summary}
                 accessible={true}
                 accessibilityLabel={work_order_test_ids.work_order_header_summary}
                 onPress={handleGenerateWorkOrderSummary}
                 disabled={isSummaryDisabled}
                 accessibilityState={{ disabled: isSummaryDisabled }}
                    style={[DetailModalStyles.headerModal, isOfflineSyncing && { opacity: 0.5 }]}>
                    {isGeneratingWorkOrderSummary
                      ? <ActivityIndicator size="small" color={Colors.blue7} />
                      : <ViewFormIcon width={iconSizeValue} height={iconSizeValue} />}
                    <Text style={DetailModalStyles.sharetxt(fontSize)}>
                      Summary
                    </Text>
                  </Pressable>
                )}

                <PageTutorialsMenuRow
                  rowStyle={DetailModalStyles.headerModal}
                  textStyle={DetailModalStyles.sharetxt(fontSize)}
                  iconSize={iconSizeValue}
                  onPress={tutorials.onPress}
                />
                {/* <Pressable
                  onPress={() => {
                    SubNavigation({
                      to: TAGSEARCH,
                      params: { route, ...{ isSearch: isSearch } },
                      navigation: navigation,
                    });
                    handleWorkFlowHeaderModal();
                  }}>
                  <View style={DetailModalStyles.headerModal}>
                    <GlobalSearchIcons
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                    <Text style={DetailModalStyles.sharetxt(fontSize)}>
                      Search
                    </Text>
                  </View>
                </Pressable> */}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
        <CameraModal
          handleCameraModal={() => {
            setcameraModalVisible(false);
            setSelectedDocPickerModalVisible(false);
          }} // Handle camera modal close
          handleCameraCloseModal={cameraModalVisible} // Directly passing visibility state here
          takePicture={takePicture}
          switchCameraFun={switchCameraFun}
          cameraFlip={cameraSwitch}
          setcameraSwitch={setcameraSwitch}
          loading={cameraLoading}
          setloading={setcameraLoading}
        />
        <VideoModal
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
        />
        {selectedDocPickerModalVisible && (<AttachPickerModal
          handleAttachPickerModal={() => {
            setSelectedDocPickerModalVisible(false);
            setCustAttachmentsModal(false);
          }}
          handleAttachPickerCloseModal={selectedDocPickerModalVisible}
          navigation={navigation}
          route={attachpickerRoute}
          selectedStep={''}
          handleimg={handleimgChange}
          handleNextPageNavigation={handleTakeaPhoto}
          handleVideoPageNavigation={handleTakeaVideo}
          reference_id={reference_id}
          reference_type={reference_type}
          wonum={wonum}
          attachmentPicker={custAttachmentsModal}
        />)}
        <MediaAddModal
          mediamodalVisible={addMediaModalVisible}
          handleCloseModal={() => setaddMediaModalVisible(false)}
          navigation={navigation}
        />
      </Modal>
      {workFlowStatusModalVisible && <WoStatusUpdateModal
        modalVisible={workFlowStatusModalVisible}
        handleModal={() => setWorkFlowStatusModalVisible(false)}
        navigation={navigation}
        status={status?.status}
        sono={route?.sono}
        assignmentId={assignmentId}
        handleNewStatusPush={handleNewStatusPush}
        handleWorkFlowHeaderModal={handleWorkFlowHeaderModal}
        onGoToWorkflow={onGoToWorkflow}
      />}
      <SharingOptionsModal
        visible={sharingModal}
        close={() => setSharingModal(false)}
        url={shareURL}
        item={item}
      />
    </View>
  );
};
export default DetailHeaderModal;


