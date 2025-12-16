import React, { useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Alert,
} from 'react-native';
import { DetailModalStyles } from './DetailModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  AttachmentDimensions,
  FontsFamily,
  IconNames,
  IconSizes,
  JustifyContentProps,
  LettersSpacing,
  ModalPositions,
  alignProps,
  increaseIconSize,
} from '../../../utils/Values';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { TAGSEARCH, Status, DocumentPickerTabs, ORIGINALWOMASTERFIELDS } from '../../../utils/constants';
import MediaAddModal from './MediaAddModal';

import CustomIcon from '../../../components/atoms/CustomIcon';
import WoStatusUpdateModal from '../../workflow/WorkFlowModals/WoStatusUpdateModal';
import { useFontSize } from '../../../components/FontSizeContext';
import AttachPickerModal from '../../workflow/WorkFlowModals/AttachPickerModal';
import CameraModal from '../../workflow/CameraModal';
import VideoModal from '../../workflow/VideoModal';
import {
  compressImagefun,
  originalImageCompressFun,
} from '../../../components/organisms/CompressFunction';
import { getUserFromStorageAsync } from '../../../services/LocalStorage';
import { storeLocalDeviceAttachments } from '../../../services/LocalDeviceStorage';
import { PostAttachMediaAsync } from '../../../services/WorkFlowService';
const GlobalSearchIcon = '../../../assets/Images/GlobalSearch.png';
import RNFS from 'react-native-fs';
import { Video } from 'react-native-compressor';
import { EventRegister } from 'react-native-event-listeners';
import { Uuid } from '../../../services/Uuid';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { HandleModeChange } from '../../../utils/OrientationChange';
import CryptoJS from 'crypto-js';
import SharingOptionsModal from '../../workorder/workorder/modals/SharingOptionsModal';
import {WorkOrderUseContext} from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import Environment, { secretKeys } from '../../../config/Environment';
import {checkWorkOrderAttachmentExists} from '../../../sqlDatabase/LocalDbComponents/DbAttachments';

import StatusIcon from '../../../assets/Images/Status.svg';
import GreytatusIcon from '../../../assets/Images/GreyStatus.svg';
import ShareIcon from '../../../assets/Images/share.svg';
import GlobalSearchIcons from '../../../assets/Images/global_search.svg';
import AddIcons from '../../../assets/Images/plus.svg';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';

const DetailHeaderModal = ({
  handleWorkFlowHeaderModal,
  handleWorkflowHeaderCloseModal,
  navigation,
  route,
  isFocused,
  isSearch,
  handleNewStatusPush,
  title,
  reference_id,
  reference_type,
  wonum,
  attachmentPicker,
  status,
  showHideFields,
}) => {
  let orientation = HandleModeChange();
  const { handleAttachmentTable } = WorkOrderUseContext();
  const { fontSize, iconSize } = useFontSize();

  const iconSizeValue = increaseIconSize(22, iconSize);
  const [CustomerModalVisible, setCustomerModalVisible] = React.useState(false);
  const [custName, setCustName] = React.useState('');
  const [custId, setCustId] = React.useState('');
  const [custDesc, setCustDesc] = React.useState('');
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
  const [contentState, setContentState] = React.useState(
    item?.attachment_list?.length > 0 ? true : false,
  );
  const statusPreference =
        showHideFields?.find(item => item?.master_field == ORIGINALWOMASTERFIELDS.WOSTATUS);
  const uuid_id = Uuid();
  const isConnected = useIsConnected();

  useEffect(() => {
    setCustAttachmentsModal(attachmentPicker);
  }, [attachmentPicker]);

  // Convert route into item
  const item = {
    id: route?.sono,
    Customer: { id: route?.custNo },
  };

  const handleUpdateStatus = () => {
    setWorkFlowStatusModalVisible(true);
    handleWorkFlowHeaderModal();
  };

  const handleAttachModal = () => {
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
    setCustAttachmentsModal(!custAttachmentsModal);
  };
  const handleAddMediaModal = () => {
    setaddMediaModalVisible();
    handleWorkFlowHeaderModal();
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

  const handleStartRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        setRecVideo(true);
        await cameraRef.current.startRecording({
          flash: 'off',
          onRecordingError: error => {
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
    { },
    inpObj,
    localfileattachmentscompressed,
    localfileattachmentsoriginal,
    conpanyId,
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

      const res = await PostAttachMediaAsync(inpObj, handleAttachmentTable);

      // Build final object with real attachment_id
      const finalInpObj = {
        ...inpObj,
        id: res?.data?.attachment?.attachResponses?.attachment_id,
        local_id: tempInpObj.local_id,
      };

      // Emit again so UI can update that item
      EventRegister.emit('EventListener for Library add', finalInpObj);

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
        // setcameraModalVisible(false);
        // setSelectedDocPickerModalVisible(false);
      } catch (error) { }
    }
  };

  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };
  const switchVideoFun = () => {
    setVideoSwitch(!videoSwitch);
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
    handleWorkFlowHeaderModal();
  };
  //
  React.useEffect(() => {
    let routeObj = { params: { sono: route.sono, custNo: route.custNo } };
    setattachpickerRoute(routeObj);
  }, [route]);

  const shareOptionModalFun = async item => {
    const User = await getUserFromStorageAsync('EmpID');
    const Password = await getUserFromStorageAsync('pswd');
    const Company = await getUserFromStorageAsync('companyId');
    const enableTrainingValue = await getUserFromStorageAsync('enabled_training');


    const secretKeyforPin = secretKeys.secretPin;
    const encryptedPin = CryptoJS.AES.encrypt(
      Password,
      secretKeyforPin,
    ).toString();

    const encryptedUserName = CryptoJS.AES.encrypt(
      User,
      secretKeyforPin,
    ).toString();

    const encodedPass = encryptedPin.replace(/\//g, '_').replace(/\+/g, '-');
    const encodedUserName = encryptedUserName.replace(/\//g, '_').replace(/\+/g, '-');


     const enabledTraining =
     enableTrainingValue === true || enableTrainingValue === 'true' ? 1 : 0;

    const Url =
      Environment.shareUrl +
      `#/WoDetails/${item?.id}/${item?.Customer?.id}/${encodedUserName}/${encodedPass}/${Company}/1/${enabledTraining}`;
    http: setShareURL(Url);
    setSharingModal(!sharingModal);
  };
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        supportedOrientations={['portrait', 'landscape']}
        visible={handleWorkflowHeaderCloseModal}>
        <TouchableOpacity
          onPress={handleWorkFlowHeaderModal}
          style={DetailModalStyles.wfHeadermodalfirst}>
          <View style={DetailModalStyles.wfHeadercenteredView(orientation)}>
            <TouchableWithoutFeedback
              style={DetailModalStyles.wfHeadermodalView}>
              <View style={DetailModalStyles.wfHeadermodalView}>
                {statusPreference?.view && (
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
                    <TouchableOpacity onPress={handleUpdateStatus}>
                      <View style={DetailModalStyles.headerModal}>
                        <StatusIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                        <Text style={DetailModalStyles.sharetxt(fontSize)}>
                          Update Status
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )
                )}

                <View style={DetailModalStyles.headerModal}>
                  <TouchableOpacity
                    onPress={() => {
                      shareOptionModalFun(item);
                      handleWorkFlowHeaderModal();
                    }}
                    style={DetailModalStyles.headerModal}>
                    <ShareIcon width={iconSizeValue} height={iconSizeValue} />
                    <Text style={DetailModalStyles.sharetxt(fontSize)}>
                      Share
                    </Text>
                  </TouchableOpacity>
                </View>
                {/* {title === 'Media Center' ? (
                  <View style={DetailModalStyles.headerModal}>
                    {route?.jobStatus === Status.COMPLETED ? (
                      <View>
                        <View style={DetailModalStyles.headerModal}>
                          <Icon
                            name={IconNames.Add}
                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                            style={DetailModalStyles.addCompletedIcon}
                          />
                          <Text
                            style={DetailModalStyles.sharecompletedtxt(
                              fontSize,
                            )}>
                            Add Media
                          </Text>
                        </View>
                      </View>
                    ) : (
                      <TouchableOpacity
                        onPress={handleAttachModal}
                        style={DetailModalStyles.headerModal}>
                        <AddIcons
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />

                        <Text style={DetailModalStyles.sharetxt(fontSize)}>
                          Add Media
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : title === 'Library' ? (
                  <TouchableOpacity
                    onPress={handleAttachModal}
                    style={DetailModalStyles.headerModal}>
                    <AddIcons width={iconSizeValue} height={iconSizeValue} />
                    <Text style={DetailModalStyles.sharetxt(fontSize)}>
                      Add Media
                    </Text>
                  </TouchableOpacity>
                ) : (
                  ''
                )} */}
                <TouchableOpacity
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
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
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
      <WoStatusUpdateModal
        modalVisible={workFlowStatusModalVisible}
        handleModal={() => setWorkFlowStatusModalVisible(false)}
        navigation={navigation}
        status={status?.status}
        sono={route?.sono}
        handleNewStatusPush={handleNewStatusPush}
        handleWorkFlowHeaderModal={handleWorkFlowHeaderModal}
      />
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

const styles = StyleSheet.create({
  updateImage: iconSize => ({
    marginLeft: 3,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  updateImagecomplete: iconSize => ({
    marginLeft: 3,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: AttachmentDimensions.RESIZEMODE,
    tintColor: '#979797',
  }),
  iconStyle: {
    width: '10%',
    justifyContent: JustifyContentProps.FLEXEND,
  },
  headerTextStyle: (textColor, textSize) => ({
    color: textColor,
    fontSize: textSize,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: LettersSpacing.NORMAL,
  }),
  headerVTStyle: {
    width: '85%',
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.FLEXEND,
  },
  settingsIcon: iconSize => ({
    marginLeft: 7,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
});
