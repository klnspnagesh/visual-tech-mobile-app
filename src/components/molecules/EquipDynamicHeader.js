import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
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
  CREATEEQUIPMENT,
  DocumentPickerTabs,
  EQUIPMENT,
  Status,
  TOP_TABS_NAVIGATION,
  WINDOWWIDTH,
  WORK_FLOW,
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
import {Uuid} from '../../services/Uuid';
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
import {checkWorkOrderAttachmentExists} from '../../sqlDatabase/LocalDbComponents/DbAttachments';

import BlackIcon from '../../assets/Images/EditPencil.svg';
import ArrowIcon from '../../assets/Images/arrow.svg';
import AddIcon from '../../assets/Images/plus.svg';
import { MathTruncHandler } from '../MathTruncHandler';

const EquipDynamicHeader = ({
  route,
  navigation,
  title,
  scrName,
  libraryProp,
  navigateToDuplicateScreen,
}) => {
  const {saveFlagForTabRender} = useTabData();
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
        refreshnewEquipment: refreshnewEquipment,

        type: 'Edit',
      },
    });
  };

  const handleStartRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        setRecVideo(true);
        await cameraRef.current.startRecording({
          flash: 'off',
          onRecordingError: _error => {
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
            [{text: 'OK', onPress: () => setRecVideo(false)}],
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
      } catch (error) {}
    }
  };

  const stopRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        await cameraRef.current.stopRecording();
        setRecVideo(false);
      } catch (error) {}
    }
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
    const params = route?.route?.params || route?.params;
    let pageName = params?.pageName;

    if (route?.from_screen === 'workorder details') {
      pageName = 'workorder';
    }
    if (route?.params?.from_screen === 'File Room') {
      pageName = '';
    }
    if (!pageName) {
      navigation.goBack();
      return;
    }
    const nestedParams = route?.params?.route || route?.params || route || {};
    const custItem =
      route?.params?.custItem || route?.params?.custNo || route?.custNo;

    switch (pageName) {
      case 'workorder':
        if (Object.keys(nestedParams).length > 0) {
          SubNavigation({
            to: TOP_TABS_NAVIGATION,
            screen: Strings.DETAILS,
            params: {
              ...nestedParams,
              woObject: custItem,
              custNo:
                route?.params?.custItem ||
                route?.params?.custNo ||
                route?.custNo,
              customerName:
                route?.params?.customerName ||
                route?.params?.custName ||
                route?.customerName ||
                route?.custName
            },
            navigation,
          });
          route?.params?.screen === 'Work Orders' && saveFlagForTabRender(true);
        } else {
          navigation.goBack();
          route?.params?.screen === 'Work Orders' && saveFlagForTabRender(true);
        }
        break;

      case 'workflows':
        SubNavigation({
          to: TOP_TABS_NAVIGATION,
          params: {
            ...nestedParams,
            screen: WORK_FLOW,
          },
          navigation,
        });
        break;

      case 'Customer':
        navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
          screen: Strings.TITLECUSTEQUIPMENTS,
          custItem: params?.custNo || params?.custItem,
          wonum: params?.route?.wonum || nestedParams?.sono,
          status: params?.route?.status || nestedParams?.jobStatus,
          interfacenumber:
            params?.route?.interfacenumber || nestedParams?.interfacenumber,
          custName: params?.route?.custName || nestedParams?.customerName,
          pageName: 'Customer',
          from_screen: route?.params?.from_screen,
        });
        break;

      case 'equipment':
        SubNavigation({
          to: EQUIPMENT,
          params: {
            woId: route?.params?.sono,
            custId: route?.params?.custNo || route?.params?.custItem,
            sono: route?.params?.sono,
            interfacenumber: route?.params?.interfacenumber,
            jobStatus: route?.params?.status || route?.params?.jobStatus,
            custNo: route?.params?.custNo || route?.params?.custItem,
            customerName: route?.params?.custName,
            equipmentId: '',
            pageName: 'equipment',
            from_screen: route?.params?.from_screen,
          },
          navigation: navigation,
        });
        break;

      default:
        navigation.goBack();
    }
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
    EventRegister.emit('EventListener for Equipment Library add', inpObj);
    setSelectedDocPickerModalVisible(false);
    await PostAttachMediaAsync(inpObj);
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
      setcameraLoading(false);
      const res = await PostAttachMediaAsync(inpObj);
      if (res.success) {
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
        setcameraModalVisible(false);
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
            <TouchableOpacity onPress={handleBackButton}   testID='EquipIcon'>
              <ArrowIcon width={28} height={28} />
            </TouchableOpacity>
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
                  {route?.params?.equipmentName
                    ? route?.params?.equipmentName
                    : 'Equipment'}{' '}
                </Text>
              </View>

              <View style={{marginTop: 1}}>
                <View>
                  {route?.params?.equipObj?.unit_reference && (
                    <Text
                      numberOfLines={1}
                      style={{
                        fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                        fontWeight: 'bold',
                      }}>
                      ({route?.params?.equipObj?.unit_reference})
                    </Text>
                  )}
                </View>
              </View>
            </View>
          </View>
          <View style={styles.cameraIcon}>
            <View>
              {route?.pageName === 'equipmentList' ||
              route?.pageName === 'equipment' ? (
                <View style={styles.Addbutton}>
                  <TouchableOpacity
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
                  </TouchableOpacity>
                </View>
              ) : (
                route?.params?.status !== 'Completed' &&
                scrName && (
                  <TouchableOpacity testID='EqptEdit'
                    onPress={handleCreateButton}
                    style={styles.rightIcon}>
                    <BlackIcon width={iconSizeValue} height={iconSizeValue} />
                  </TouchableOpacity>
                )
              )}
            </View>
            <View style={{justifyContent: 'center', alignItems: 'center'}}>
              {libraryProp && (
                <TouchableOpacity onPress={handleAttachModal} testID='EqptLibrary'>
                  <AddIcon width={iconSizeValue} height={iconSizeValue} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        <View style={styles.eqinfoDetails}>
          <TouchableOpacity
            onPress={() => {
              const params = route.params ? route?.params : route;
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
          </TouchableOpacity>
        </View>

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
          reference_type={notesTagsTypes.equipment}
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
        handleVideoModal={() => setvideoModalVisible(false)}
        handleVideoCloseModal={videoModalVisible}
        switchCameraFun={switchVideoFun}
        takeVideo={handleStartRecording}
        stopRecording={stopRecording}
        RecVideo={RecVideo}
        cameraFlip={videoSwitch}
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
    justifyContent: 'space-between',
  },
  titleView: {
    width: '80%',
    alignItems: 'center',
    // backgroundColor: 'red',
  },
  cameraIcon: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: (WINDOWWIDTH * 10) / 100,
    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor: 'violet',
    // alignSelf: 'flex-end',
    // justifyContent: 'flex-end',
  },
  eqinfoDetailsText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.blue,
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
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  headerDetails: {
    marginTop: 40,
  },
  threeViews: _orientation => ({
    width: '100%',

    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // paddingHorizontal: 5,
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
    marginTop: 2,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: 'contain',
  }),
  backButtonView: {
    width: (WINDOWWIDTH * 10) / 100,
    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor: 'orange',
  },
});
