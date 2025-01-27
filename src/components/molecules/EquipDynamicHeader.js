import React, {useEffect, useState} from 'react';
import {
  // SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
} from 'react-native';
import {getStatusColor} from '../../utils/StatusColors';
import {
  FontsValues,
  FontsFamily,
  FlexProps,
  FontWeight,
  SearchDimensions,
  JustifyContentProps,
  AttachmentDimensions,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import {
  CREATEEQUIPMENT,
  ENTERPIN,
  DocumentPickerTabs,
  Status,
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  WORK_FLOW,
  equipement_type,
  equipmentHeader_values,
  notesTagsTypes,
} from '../../utils/constants';
import Colors from '../../utils/Colors';
import SoStatusModal from './SoStatusModal';
import WorkFlowHeaderModal from '../../screens/workflow/WorkFlowModals/WorkFlowHeaderModal';
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
import WorkFlowFilterModal from '../../screens/workflow/WorkFlowModals/WoStatusUpdateModal';
import LibraryFilterModal from '../../screens/library/modals/LibraryFilterModal';
import {useIsFocused} from '@react-navigation/native';
import {SubNavigation} from '../../navigation/SubNavigation';
import {useFontSize} from '../FontSizeContext';
import Strings from '../../utils/Strings';
import {SafeAreaView} from 'react-native-safe-area-context';
import db from '../../sqlDatabase/SqliteMainDb';
import {Uuid} from '../../services/Uuid';
import {getCustomerDataFromDb} from '../../utils/CustomerNameById';
import {HandleModeChange} from '../../utils/OrientationChange';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import {hasUserSetPinCode} from '@haskkor/react-native-pincode';
import AttachPickerModal from '../../screens/workflow/WorkFlowModals/AttachPickerModal';
import {PostAttachMediaAsync} from '../../services/WorkFlowService';
import CameraModal from '../../screens/workflow/CameraModal';
import VideoModal from '../../screens/workflow/VideoModal';
import {compressImagefun} from '../organisms/CompressFunction';
import {RNCamera} from 'react-native-camera';
import {EventRegister} from 'react-native-event-listeners';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import useIsConnected from '../atoms/useIsConnected';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import {Video} from 'react-native-compressor';
import RNFS from 'react-native-fs';

const EquipDynamicHeader = ({
  route,
  navigation,
  title,
  onSave,
  scrName,
  libraryProp,
}) => {
  const {saveFlagForTabRender} = useTabData();
  const {fontSize, iconSize} = useFontSize();

  const [attachpickerRoute, setattachpickerRoute] = React.useState({
    params: {sono: route?.params?.id, eqptId: route?.params?.equipmentId},
  });
  const [isInSelection, setIsInSelection] = React.useState(false);
  const [prevStatus, setPrevStatus] = React.useState(
    route?.jobStatus ? route?.jobStatus : route?.params?.status,
  );
  const [action, setAction] = React.useState(false ? action : true);
  const [detailsHeaderModalVisable, setDetailsHeaderModalVisable] =
    React.useState(false);
  const [workFlowsHeaderModalVisable, setWorkFlowsHeaderModalVisable] =
    React.useState(false);
  const [libraryHeaderModalVisable, setLibraryHeaderModalVisable] =
    React.useState(false);
  const [filterHeaderModalVisable, setFilterHeaderModalVisable] =
    React.useState(false);
  const [custNameFromdb, setcustNameFromdb] = React.useState('');
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);

  const [RecVideo, setRecVideo] = React.useState(false);

  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [videoModalVisible, setvideoModalVisible] = React.useState(false);

  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [videoSwitch, setVideoSwitch] = React.useState(false);

  const isFocused = useIsFocused();

  const handleNewStatusPush = newStatus => {
    setPrevStatus(newStatus);
  };

  const uuid_id = Uuid();
  const isConnected = useIsConnected();
  const getEquipType = value => {
    return equipement_type?.find(item => item.equipment_type_id === value)
      ?.equipment_type_name;
  };
  let orientation = HandleModeChange();
  const getColor = () => {
    return getStatusColor(prevStatus);
  };

  React.useEffect(() => {
    let routeObj = {
      params: {sono: route?.params?.id, eqptId: route?.params?.equipmentId},
    };
    setattachpickerRoute(routeObj);
  }, [route]);

  const handlePinManager = async () => {
    const hasPinApp = await hasUserSetPinCode();
    if (hasPinApp) {
      SubNavigation({
        to: ENTERPIN,
        params: Strings.PINMANAGER,
        navigation: navigation,
      });
    }
  };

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

  const refreshnewEquipment = equipement => {
    navigation.goBack();
  };

  const handleCreateButton = () => {
    const params = route?.route ? route?.route?.params : route?.params;
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        sono: params?.sono,
        jobStatus: params?.jobStatus ? params?.jobStatus : params?.status,
        custNo: params?.custNo ? params?.custNo : params?.custnum,
        // custNo: params?.custNo,
        interfacenumber: params?.interfacenumber,
        customerName: params?.customerName
          ? params?.customerName
          : params?.custName,
        work_order_workflow_id: 0,
        workorder_step_id: 0,
        equipObj: route?.params?.equipObj,
        pageName: params?.pageName,
        // refreshnewEquipment: refreshnewEquipment,

        type: 'Edit',
      },
    });
  };

  const Submit = async camera => {
    if (camera) {
      try {
        setRecVideo(!RecVideo);
        const options = {
          maxFileSize: 20 * 1024 * 1024,
          quality: RNCamera.Constants.VideoQuality['480p'],
        };
        const {uri} = await camera.current.recordAsync(options);

        const fileInfo = await RNFS.stat(uri);
        const fileSizeInBytes = fileInfo.size;

        if (fileSizeInBytes > options.maxFileSize) {
          Alert.alert(
            'File Size Exceeded',
            'Video file size exceeds the limit. Please record a shorter video.',
            [{text: 'OK', onPress: () => setRecVideo(false)}],
          );
          return;
        }

        const base64Original = await RNFS.readFile(uri, 'base64');
        const compressedUri = await Video.compress(uri, {
          compressionMethod: 'manual',
          // maxSize: 1080,
        });

        const base64Compressed = await RNFS.readFile(compressedUri, 'base64');

        const data = {
          base64Original: base64Original,
          base64Compressed: base64Compressed,
          base64: base64Original,
          uri: uri,
        };

        const res = await PostAttachmentMedia(data, DocumentPickerTabs.VIDEO);

        // if (res) {
        //   setvideoModalVisible(false);
        // }
        //Commented code required
        // VESDK.openEditor(uri)
        //   .then(async result => {
        //     try {
        //       setPhotoObj(result);
        //       setvideoModalVisible(false);
        //     } catch (error) {
        //       setPhotoObj({});
        //       setVideoObj({});
        //       setcameraModalVisible(false);
        //     }
        //   })
        //   .catch(error => {});
      } catch (error) {}
    }
  };
  const Stop = camera => {
    setRecVideo(!RecVideo);
    camera.current.stopRecording();
  };

  // const handleBackButton = () => {
  //   const params = route?.route ? route?.route?.params : route?.params;

  //   if (params?.pageName) {
  //     if (params?.pageName === 'workorder') {
  //       saveFlagForTabRender(true);
  //       SubNavigation({
  //         to: TOP_TABS_NAVIGATION,
  //         screen: Strings.DETAILS,
  //         params: {
  //           sono: route?.params?.route?.params?.sono,
  //           interfacenumber: route?.params?.route?.params?.interfacenumber,
  //           custNo: route?.params?.route?.params?.custNo,
  //           customerName: route?.params?.route?.params?.customerName,
  //           customerDesc: route?.params?.route?.params?.customerDesc,
  //           jobStatus: route?.params?.route?.params?.jobStatus,
  //           // cookies: params?.cookies,
  //           // attachment: route?.params?.custItem?.attachments,
  //           // woObject: route?.params?.custItem,
  //         },
  //         navigation: navigation,
  //       });
  //     } else if (route?.params?.pageName === 'workflows') {
  //       saveFlagForTabRender(true);
  //       SubNavigation({
  //         to: TOP_TABS_NAVIGATION,
  //         params: {
  //           sono: route?.params?.route?.params?.sono,
  //           interfacenumber: route?.params?.route?.params?.interfacenumber,
  //           custNo: route?.params?.route?.params?.custNo,
  //           customerName: route?.params?.route?.params?.customerName,
  //           customerDesc: route?.params?.route?.params?.customerDesc,
  //           jobStatus: route?.params?.route?.params?.jobStatus,
  //           screen: WORK_FLOW,
  //           // cookies: params?.cookies,
  //           // attachment: route?.params?.custItem?.attachments,
  //           // woObject: route?.params?.custItem,
  //         },
  //         navigation: navigation,
  //       });
  //     }
  //   } else {
  //     navigation.goBack();
  //   }
  // };

  const handleBackButton = () => {
    const params = route?.route ? route?.route?.params : route?.params;
    if (params?.pageName) {
      if (params?.pageName === 'workorder') {
        saveFlagForTabRender(true);
        SubNavigation({
          to: TOP_TABS_NAVIGATION,
          screen: Strings.DETAILS,
          params: {
            sono: route?.params?.route?.params?.sono,
            interfacenumber: route?.params?.route?.params?.interfacenumber,
            custNo: route?.params?.route?.params?.custNo,
            customerName: route?.params?.route?.params?.customerName,
            customerDesc: route?.params?.route?.params?.customerDesc,
            jobStatus: route?.params?.route?.params?.jobStatus,
            // cookies: params?.cookies,
            // attachment: route?.params?.custItem?.attachments,
            woObject: route?.params?.custItem,
          },
          navigation: navigation,
        });
        // SubNavigation({
        //   to: TOP_TABS_NAVIGATION,
        //   screen: Strings.DETAILS,
        //   params: {
        //     sono: route?.params?.route?.params?.sono,
        //     interfacenumber: route?.params?.route?.params?.interfacenumber,
        //     custNo: route?.params?.route?.params?.custNo,
        //     customerName: route?.params?.route?.params?.customerName,
        //     customerDesc: route?.params?.route?.params?.customerDesc,
        //     jobStatus: route?.params?.route?.params?.jobStatus,
        //     // cookies: params?.cookies,
        //     // attachment: route?.params?.custItem?.attachments,
        //     // woObject: route?.params?.custItem,
        //   },
        //   navigation: navigation,
        // });
      } else if (route?.params?.pageName === 'workflows') {
        saveFlagForTabRender(true);
        SubNavigation({
          to: TOP_TABS_NAVIGATION,
          params: {
            sono: route?.params?.route?.params?.sono,
            interfacenumber: route?.params?.route?.params?.interfacenumber,
            custNo: route?.params?.route?.params?.custNo,
            customerName: route?.params?.route?.params?.customerName,
            customerDesc: route?.params?.route?.params?.customerDesc,
            jobStatus: route?.params?.route?.params?.jobStatus,
            screen: WORK_FLOW,
            // cookies: params?.cookies,
            // attachment: route?.params?.custItem?.attachments,
            // woObject: route?.params?.custItem,
          },
          navigation: navigation,
        });
      } else if (params?.pageName === 'Customer') {
        navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
          screen: Strings.TITLECUSTEQUIPMENTS,
          custItem: params?.route?.custItem
            ? params?.route?.custNo
              ? params?.route?.custNo
              : params?.route?.custItem
            : route?.params?.route?.params?.custNo,
          wonum: params?.route?.wonum
            ? params?.route?.wonum
            : route?.params?.route?.params?.sono,
          status: params?.route?.status
            ? params?.route?.status
            : route?.params?.route?.params?.jobStatus,
          interfacenumber: params?.route?.interfacenumber
            ? params?.route?.interfacenumber
            : route?.params?.route?.params?.interfacenumber,
          custName: params?.route?.custName
            ? params?.route?.custName
            : route?.params?.route?.params?.customerName,
          pageName: 'Customer',
          // setCustName(route?.Customer?.name),
          //    setCustDesc(route?.Customer?.description)
          //    setcustPhone(route?.Customer?.phone)
          //   setLatitude(route?.Customer?.latitude || '38.8951')
          //    setLongitude(route?.Customer?.longitude || '-77.0364')
          // params: {
          //   ...props,
          // },
        });
        // navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
        //   screen: Strings.TITLECUSTEQUIPMENTS,
        //   custItem: params?.route?.custItem
        //     ? params?.route?.custItem
        //     : route?.params?.route?.params?.custNo,
        //   wonum: params?.route?.wonum
        //     ? params?.route?.wonum
        //     : route?.params?.route?.params?.sono,
        //   status: params?.route?.status
        //     ? params?.route?.status
        //     : route?.params?.route?.params?.jobStatus,
        //   interfacenumber: params?.route?.interfacenumber
        //     ? params?.route?.interfacenumber
        //     : route?.params?.route?.params?.interfacenumber,
        //   custName: params?.route?.custName
        //     ? params?.route?.custName
        //     : route?.params?.route?.params?.customerName,
        //   pageName: 'Customer',

        //   // setCustName(route?.Customer?.name),
        //   //    setCustDesc(route?.Customer?.description)
        //   //    setcustPhone(route?.Customer?.phone)
        //   //   setLatitude(route?.Customer?.latitude || '38.8951')
        //   //    setLongitude(route?.Customer?.longitude || '-77.0364')
        //   // params: {
        //   //   ...props,
        //   // },
        // }
        // );
      } else {
        navigation.goBack();
      }
    } else {
      navigation.goBack();
    }
  };

  const handleAttachModal = () => {
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };

  const handleTakeaPhoto = () => {
    setcameraModalVisible(!cameraModalVisible);
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };

  const handleTakeaVideo = () => {
    setvideoModalVisible(!videoModalVisible);
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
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
    EventRegister.emit('EventListener for Equipment Library add', inpObj);
    setSelectedDocPickerModalVisible(false);
    // handleWorkFlowHeaderModal();
    // await insertattachmentlistFn(
    //   selectedStep,
    //   newObj,
    //   localinpObj.file_path,
    //   localinpObj.compressed_uri,
    //   companyId,
    // );
    await PostAttachMediaAsync(inpObj);
  };

  const handlenoteImageFun = async (
    img,
    // item,
    localfileattachmentscompressed,
    localfileattachmentsoriginal,
    conpanyId,
  ) => {
    // const res = await getWorkOrderAttachments(route.sono);
    // // item?.attachment_list?.push(img);
    // setWorkOrderAttachments(item?.attachment_list);
    // item.resallowAttachment = true;
    // setContentState(true);

    executeInBackground(
      {},
      img,
      localfileattachmentscompressed,
      localfileattachmentsoriginal,
      conpanyId,
    );

    // setcameraModalVisible(false);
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
      // handleWorkFlowHeaderModal();
      EventRegister.emit('EventListener for Equipment Library add', inpObj);
      // let localAttachFun = await insertattachmentlistFn(
      //   {},
      //   inpObj,
      //   localfileattachmentscompressed,
      //   localfileattachmentsoriginal,
      //   conpanyId,
      // );

      const res = await PostAttachMediaAsync(inpObj);

      // if (checkStepRules(item)) {
      //   updateStepComplete(item?.workorder_step_id, false);
      //   item.step_complete = 1;
      // }

      if (res.success) {
        // setcameraModalVisible(false);
        // setvideoModalVisible(false);
        // handleWorkFlowHeaderModal();

        // Inside attachmentData called base64forpathUrl base64forOriginalpathUrl for offline
        // const base64forpathUrl = await ReadFilesFromLocalStorage(
        //   localAttachFun.path_url,
        // );
        // const base64forOriginalpathUrl = await ReadFilesFromLocalStorage(
        //   localAttachFun.original_path_url,
        // );

        return true;
      } else {
        return false;
      }
    } catch (error) {
      return false;
    }
  };

  const takePicture = async function (camera) {
    // setLoading(true);

    // const options = {quality: 0.1, base64: true};
    const options = {quality: 0.1, base64: true, fixOrientation: true};
    const data = await camera.takePictureAsync(options);

    // const metaDataaa = await RNFetchBlob.fs.stat(data.uri);
    //  let metaDataaa = await getImageMetaData(data.uri);

    const base64Compressed = await compressImagefun(data.uri);

    const reqBody = {
      ...data,
      base64Original: data.base64,
      base64Compressed: base64Compressed?.base64,
      uri: data.uri,
    };

    const res = await PostAttachmentMedia(reqBody, DocumentPickerTabs.IMAGE);

    setcameraModalVisible(false);
  };

  const PostAttachmentMedia = async (data, type) => {
    // const user = await getUserFromStorageAsync(Strings.EMPID);

    const conpanyId = await getUserFromStorageAsync('companyId');
    const fileName = data.uri.split('/').pop();
    const mimeType = data.uri.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
    const imageObj = {
      base64: data.base64,
      fileType: type === DocumentPickerTabs.IMAGE ? mimeType : 'video/mp4',
      fileName: fileName,
    };

    const inpObj = {
      file_type: imageObj.fileType,
      // filename: uuid_id + '_' + imageObj.fileName,
      filename: route?.params?.equipmentId + '_' + imageObj.fileName,
      content: imageObj.base64,
      // work_order_id: route?.params?.id,
      work_order_id: route?.params?.sono,
      reference_id: route?.params?.equipmentId,
      reference_type: notesTagsTypes.equipment,
      uuid_uuid: uuid_id,
      isConnected: isConnected,
      id: uuid_id,
    };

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
      thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content}`,
      attachment_name: inpObj.filename,
      file_path: localfileattachmentscompressed,
      original_file_path: localfileattachmentsoriginal,
    };

    handlenoteImageFun(
      attachmentData,
      // item,
      localfileattachmentscompressed,
      localfileattachmentsoriginal,
      conpanyId,
    );
    // Execute in background
  };

  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };
  const switchVideoFun = () => {
    setVideoSwitch(!videoSwitch);
  };

  return (
    <SafeAreaView style={{width: '100%'}}>
      <View style={{width: '100%'}}>
        <View style={styles.threeViews(orientation)}>
          <View style={styles.backButtonView}>
            <TouchableOpacity onPress={handleBackButton}>
              <Image
                source={require('../../assets/Images/BackArrow.png')}
                style={styles.backButtonIcon(iconSize)}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.titleView}>
            <Text style={styles.titleColor(fontSize)}>
              {route?.params?.equipmentName
                ? route?.params?.equipmentName
                : 'Equipment'}
            </Text>
          </View>

          <View style={styles.cameraIcon}>
            <View>
              {route?.params?.status !== 'Completed' && scrName && (
                <TouchableOpacity
                  onPress={handleCreateButton}
                  style={styles.rightIcon}>
                  <Image
                    source={require('../../assets/Images/EditIcon.png')}
                    style={styles.editIconStyle(iconSize)}
                  />
                </TouchableOpacity>
              )}
            </View>
            <View>
              {libraryProp && (
                <TouchableOpacity onPress={handleAttachModal}>
                  {/* <Text>hiii</Text> */}
                  <Image
                    source={require('../../assets/Images/image_add_overlay.png')}
                    style={{
                      width: 20,
                      height: 20,
                      resizeMode: 'contain',
                    }}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        <View style={styles.eqinfoDetails}>
          <Text numberOfLines={1} style={styles.eqinfoDetailsText(fontSize)}>
            {route?.customerName ||
              route?.params?.route?.customerName ||
              route?.custName ||
              custNameFromdb?.name ||
              route?.params?.custName}
          </Text>
        </View>

        {/* <View style={[styles.bottomLine, {borderBottomColor: getColor()}]} /> */}
        <View style={[styles.bottomLine]} />
        <WorkFlowHeaderModal
          handleWorkFlowHeaderModal={() =>
            setWorkFlowsHeaderModalVisable(false)
          }
          handleWorkflowHeaderCloseModal={workFlowsHeaderModalVisable}
          navigation={navigation}
          route={route}
        />
        <DetailHeaderModal
          handleWorkFlowHeaderModal={() => setDetailsHeaderModalVisable(false)}
          handleWorkflowHeaderCloseModal={detailsHeaderModalVisable}
          navigation={navigation}
          route={route}
          isFocused={isFocused}
        />
        <WorkFlowFilterModal
          modalVisible={filterHeaderModalVisable}
          handleModal={() => setFilterHeaderModalVisable(false)}
          navigation={navigation}
        />
        <LibraryFilterModal
          ModalVisible={() => setLibraryHeaderModalVisable(false)}
          handleModal={libraryHeaderModalVisable}
          navigation={navigation}
        />
      </View>
      <View style={styles.eqinfoDetails}>
        <Text numberOfLines={1} style={styles.eqinfoDetailsText(fontSize)}>
          {route?.customerName ||
            route?.params?.route?.customerName ||
            route?.custName ||
            custNameFromdb?.name ||
            route?.params?.custName}
        </Text>
      </View>
      {/* <View style={[styles.bottomLine, {borderBottomColor: getColor()}]} /> */}
      <View style={[styles.bottomLine]} />
      <WorkFlowHeaderModal
        handleWorkFlowHeaderModal={() => setWorkFlowsHeaderModalVisable(false)}
        handleWorkflowHeaderCloseModal={workFlowsHeaderModalVisable}
        navigation={navigation}
        route={route}
      />
      <DetailHeaderModal
        handleWorkFlowHeaderModal={() => setDetailsHeaderModalVisable(false)}
        handleWorkflowHeaderCloseModal={detailsHeaderModalVisable}
        navigation={navigation}
        route={route}
        isFocused={isFocused}
      />
      <WorkFlowFilterModal
        modalVisible={filterHeaderModalVisable}
        handleModal={() => setFilterHeaderModalVisable(false)}
        navigation={navigation}
      />
      <LibraryFilterModal
        ModalVisible={() => setLibraryHeaderModalVisable(false)}
        handleModal={libraryHeaderModalVisable}
        navigation={navigation}
      />
      <SoStatusModal
        props={() => setIsInSelection(false)}
        props3={isInSelection}
        status={route?.jobStatus}
        navigation={navigation}
        sono={route?.sono}
        handleNewStatusPush={handleNewStatusPush}
      />

      <AttachPickerModal
        handleAttachPickerModal={() => setSelectedDocPickerModalVisible(false)}
        handleAttachPickerCloseModal={selectedDocPickerModalVisible}
        navigation={navigation}
        route={attachpickerRoute}
        selectedStep={route?.params}
        handleimg={handleimgChange}
        handleNextPageNavigation={handleTakeaPhoto}
        handleVideoPageNavigation={handleTakeaVideo}
      />

      <CameraModal
        handleCameraModal={() => setcameraModalVisible(false)}
        handleCameraCloseModal={cameraModalVisible}
        navigation={navigation}
        route={route}
        takePicture={takePicture}
        switchCameraFun={switchCameraFun}
        cameraFlip={cameraSwitch}
      />
      <VideoModal
        handleVideoModal={() => setvideoModalVisible(false)}
        handleVideoCloseModal={videoModalVisible}
        navigation={navigation}
        route={route}
        takeVideo={RecVideo === true ? Stop : Submit}
        RecVideo={RecVideo}
        switchCameraFun={switchVideoFun}
        cameraFlip={videoSwitch}
      />
    </SafeAreaView>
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
    justifyContent: 'space-between',
  },
  titleView: {
    width: '85%',
    alignItems: 'center',
  },
  cameraIcon: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '10%',
    alignSelf: 'flex-end',
    justifyContent: 'flex-end',
  },
  eqinfoDetailsText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.INBLACK,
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
    // width: (WINDOWWIDTH * 60) / 100,
  }),
  backButtonIcon: iconSize => ({
    marginTop: 2,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  headerDetails: {
    marginTop: 40,
  },
  threeViews: orientation => ({
    // height:
    //   orientation === Varaitions.LANDSCAPE
    //     ? (WINDOWWIDTH * 70) / 100
    //     : (WINDOWHEIGHT * 80) / 100,
    width: '100%',

    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // alignItems: 'center',
    // alignSelf: 'center',
    paddingHorizontal: 5,
    marginTop: 1,
    // backgroundColor: 'red',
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
    marginTop: 2,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: 'contain',
  }),
  backButtonView: {
    width: '5%',
  },
});
