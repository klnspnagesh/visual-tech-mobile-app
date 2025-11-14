import React, {useState,useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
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
  SearchDimensions,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';

import RNFS from 'react-native-fs';

import {
  ADD_WORKFLOW_PAGE,
  DYNAMICHEADER,
  WINDOWWIDTH,
  Status,
  Varaitions,
  notesTagsTypes,
  TOP_CUST_TABS_NAVIGATION,
  DocumentPickerTabs,
  WORK_ORDER_DETAILS,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';

import SoStatusModal from './SoStatusModal';
import WorkFlowHeaderModal from '../../screens/workflow/WorkFlowModals/WorkFlowHeaderModal';
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
import {useIsFocused} from '@react-navigation/native';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomerModal from '../../screens/workorder/modals/customermodal/CustomerModal';
import {EventRegister} from 'react-native-event-listeners';
import {useFontSize} from '../FontSizeContext';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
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
import {checkWorkOrderAttachmentExists} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import {WorkOrderUseContext} from '../../screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import ArrowIcon from '../../assets/Images/arrow.svg';
import useIsConnected from '../atoms/useIsConnected';

import AddIcon from '../../assets/Images/plus.svg';
import GalleryAddIcon from '../../assets/Images/GalleryAdd.svg';
import { generateUuidGlobal } from '../../services/Uuid';
import { WorkflowsTestIds, WorkOrderTestIds } from '../../utils/AutomationTestId';

const DynamicHeader = React.memo(({
  route,
  navigation,
  title,
  handleWoStatusFun,
  EsLintIssue,
  attachmentPicker,
}) => {
  const {handleAttachmentTable} = WorkOrderUseContext();
  const {fontSize, iconSize} = useFontSize();

  const [isInSelection, setIsInSelection] = useState(false);
  const [prevStatus, setPrevStatus] = useState(route?.jobStatus);
  const [action, setAction] = useState(false);
  const [detailsHeaderModalVisable, setDetailsHeaderModalVisable] = useState(false);
  const [workFlowsHeaderModalVisable, setWorkFlowsHeaderModalVisable] = useState(false);
  const [custAttachmentsModal, setCustAttachmentsModal] = useState('');
  const [filterIconVisable, setFilterIconVisable] = useState(false);
  const [CustomerModalVisible, setCustomerModalVisible] = useState(false);
  const [cameraModalVisible, setcameraModalVisible] = useState(false);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] = useState(false);
  const [statusData, setStatusData] = useState('');
  const [cameraLoading, setcameraLoading] = useState(false);
  const [cameraSwitch, setcameraSwitch] = useState(false);
  const [RecVideo, setRecVideo] = useState(false);
  const [videoModalVisible, setvideoModalVisible] = useState(false);
  const [videoSwitch, setVideoSwitch] = useState(false);

  const {resetState} = useTabData();
  


  const isFocused = useIsFocused();
  const orientation = HandleModeChange();

  const handleNewStatusPush = newStatus => {
    setPrevStatus(newStatus.data.status);
    handleWoStatusFun(newStatus);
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
            setStatusData(statusData[0]?.color);
          } else {
            setStatusData('');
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
    getStatusData(route?.jobStatus);
  }, [route?.jobStatus]);

  const getActionOnHeader = () => {
    if (title === Strings.WODETAIL) {
      setDetailsHeaderModalVisable(true);
    }
    if (title === Strings.WOWORKFLOW) {
      setWorkFlowsHeaderModalVisable(true);
    }
    if (title === Strings.MEDIACENTER2) {
      setDetailsHeaderModalVisable(true);
    }
  };

  useEffect(() => {
 

    if (title === Strings.WOWORKFLOW) {
      setFilterIconVisable(true);
      saveUserInLocalStorageAsync(route?.jobStatus, 'PrevS');
    }
    if (title === Strings.MEDIACENTER2) {
      setFilterIconVisable(false);
    }
    if (title === Strings.WODETAIL) {
      setFilterIconVisable(false);
      setDetailsHeaderModalVisable(false);
    }
  }, [prevStatus, isFocused, title, route?.jobStatus]);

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
    EventRegister.emit('EXPANDED_ALL_WORKORDER_DETAILS', true);
  };
    const expandAllMediaHandle = async () => {
    EventRegister.emit('EXPANDED_ALL_MEDIA', true);
  };

useEffect(() => {
    setCustAttachmentsModal(attachmentPicker);
  }, [attachmentPicker]);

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
  const woName = route?.woName ?? '';
  const maxPrefixLength = 15; // Tweak as needed

  let onPressHandler = null;

  switch (title) {
    case Strings.WOWORKFLOW:
      onPressHandler = expandAllWorkflowsHandle;
      break;
    case Strings.WODETAIL:
      onPressHandler = expandAllWorkOrderDetailsHandle;
      break;
    case Strings.MEDIACENTER2:
      onPressHandler = expandAllMediaHandle;
      break;
    default:
      return null;
  }

  // Build prefix: use woName if available, else fallback
  const rawPrefix =  woName  || `${Strings.WORKORDER4}`;
  // Truncate prefix if needed
  const truncatedPrefix =
    rawPrefix.length > maxPrefixLength
      ? `${rawPrefix.substring(0, maxPrefixLength)}...`
      : rawPrefix;

  return {
    onPress: onPressHandler,
    labelPrefix:` ${truncatedPrefix} #`,
    labelSuffix: interfaceNumber,
  };
};


const config = getTitleConfig();



  const renderTitleAction = () => {
    const buttonContainerStyle = {   
      flexDirection: 'row',
      marginRight: 10,
    };

    if (route?.jobStatus === Status.COMPLETED) return <View />;

    switch (title) {
      case Strings.WODETAIL:
        return (
          <View style={buttonContainerStyle}>
            <TouchableOpacity testID={WorkOrderTestIds.WoEdit} onPress={() => {
              SubNavigation({
                to: 'CreateWorkOrderUi',
                params: { ...route, type: 'Edit', from_screen: WORK_ORDER_DETAILS, uuid_id: route?.sono, woName: route?.woName || '', },
                navigation: navigation,
              });
            }}>
              <Icon name={IconNames.PENCIL} size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                style={styles.ellipsStyle(iconSize)} />
            </TouchableOpacity>
          </View>
        );

      case Strings.MEDIACENTER2:
        return (
          <View style={buttonContainerStyle}>
            <TouchableOpacity testID={WorkOrderTestIds.woHeaderAttachmentAddIcon} onPress={handleAttachModal}>
              <GalleryAddIcon width={25} height={25} />
            </TouchableOpacity>
          </View>
        );

      default:
        return <View />;
    }
  };


 const backNavigationHandler = () => {
    if (route.screen === Strings.CUSTOMER) {
                navigation.navigate(TOP_CUST_TABS_NAVIGATION, {
                  screen: 'Work Orders',
                  custItem: route?.route?.custItem || route?.route?.custNo,
                  wonum: route?.route?.wonum || route?.route?.sono,
                  status: route?.route?.status,
                  interfacenumber:
                    route?.route?.interfacenumber ||
                    route?.route?.interface_number,
                  custName: route?.route?.custName,
                  params: {
                    screen: 'Work Orders',
                    custItem: route?.route?.custItem || route?.route?.custNo,
                    wonum: route?.route?.wonum || route?.route?.sono,
                    status: route?.route?.status,
                    interfacenumber:
                      route?.route?.interfacenumber ||
                      route?.route?.interface_number,
                    custName: route?.route?.custName,
                    from_screen: route?.from_screen,
                    woName: route?.woName || ''
                  },
                  navigation: navigation,
                });
              } else if (route.screen === Strings.EQUIPMENT_WORKORDERS) {
                SubNavigation({
                  to: Strings.TOP_EQUIP_TABS_NAVIGATION,
                  navigation: navigation,
                  params: {
                    screen: 'Work Orders',
                    custItem: route?.route?.custNo || route?.route?.custItem,
                    equipmentName: route?.route?.equipmentName,
                    equipmentId: route?.route?.equipmentId,
                    id: route?.route?.id,
                    route: {...route?.route, screen: ''},
                    equipObj: route?.route?.equipObj,
                    editable: false,
                    sono: route?.route?.sono,
                    pageName: route?.route?.pageName,
                    from_screen: route?.from_screen,
                    interfacenumber: route?.route?.interfacenumber,
                    customerDesc: route?.route?.customerDesc,
                    jobStatus: route?.route?.status,
                    custName: route?.route?.custName,
                  },
                });
              } else {
                navigation.navigate('BottomtabsNavigation', {
                  screen: 'work order',
                  params: {},
                  navigation: navigation,
                });
              }
  }
  
  return (
    <View style={{width: '100%'}}>
      <View style={styles.threeViews(orientation)}>
        <View style={styles.backButtonView}>
          <TouchableOpacity 
            testID='WoDetails'
            hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
            onPress={backNavigationHandler}>
            <ArrowIcon width={28} height={28} />
          </TouchableOpacity>
        </View>
        <View style={styles.titileView}>    
        {config && (
          <TouchableOpacity testID={WorkOrderTestIds.woNameOnHeader} onPress={config.onPress}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text
                numberOfLines={1}
                style={[
                  styles.titleColor(fontSize, orientation),
                  { flexShrink: 1 },
                ]}
              >
                {config.labelPrefix}
              </Text>
              <Text
                style={[
                  styles.titleColor(fontSize, orientation)
                ]}
              >
                {config.labelSuffix}
              </Text>
            </View>
          </TouchableOpacity>
        )}
        </View>
        <View style={styles.filterMainTop}>
          

          {filterIconVisable && (
            <View
              pointerEvents={route?.jobStatus === Status.COMPLETED ? 'none' : 'auto'}
              style={{ opacity: route?.jobStatus === Status.COMPLETED ? 0.5 : 1 }}>
              <TouchableOpacity
                testID={WorkflowsTestIds.addWorkflowsButton}
                onPress={() => {
                  SubNavigation({
                    to: ADD_WORKFLOW_PAGE,
                    params: route,
                    navigation: navigation,
                  });
                }}
                style={{ paddingRight: 7 }}>
                <AddIcon
                  width={25}
                  height={25}
                  color={Colors.shadow}
                  style={styles.filterMain(
                    iconSize,
                    route?.jobStatus === Status.COMPLETED
                  )}
                />
              </TouchableOpacity>
            </View>
          )}
        {renderTitleAction()}
   
          <Pressable testID={WorkflowsTestIds.wfActionHeaderDots} onPress={() => getActionOnHeader()}>
            <Icon
              name={IconNames.ELLIPSISVERTICAL}
              size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
              style={{color: Colors.black}}
            />
          </Pressable>
        </View>
      </View>

      <View style={styles.woView}>
        <View style={styles.direction}>
          <TouchableOpacity
          testID={WorkOrderTestIds.woHeaderCustName}
            onPress={() => {
              // resetState();
              navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                screen: 'INFO_CUSTOMER',
                custItem: route?.custNo || route?.custId,
                wonum: route?.sono,
                status: route?.jobStatus,
                interfacenumber: route?.interfacenumber,
                custName: route?.customerName,
                woName: route?.woName ?? '' 
              });
            }}>
            <Text
              numberOfLines={1}
              style={styles.custName(orientation, fontSize)}>
              {route?.customerName || route?.custName}
            </Text>
          </TouchableOpacity>
        </View>
        <View>
          <Text
            style={{
              alignSelf: alignProps.FLEXEND,
              marginRight: 1,
              marginTop: 3,
              fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
              color: !statusData ? Colors.blue7 : statusData,
            }}>
            {route?.jobStatus}
          </Text>
        </View>
      </View>
      <View style={[styles.bottomLine(orientation)]} />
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
        status={route?.jobStatus}
        sono={route?.sono}
        title={title}
        handleNewStatusPush={handleNewStatusPush}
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
      />)}
    </View>
  );
});
export default DynamicHeader;

const styles = StyleSheet.create({
  ellipsStyle: iconSize => ({
    color: Colors.black,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  bottomLine: orientation => ({
    borderBottomWidth: 2,
    width:
    '100%',
    borderBottomColor: Colors.blue7,
  }),

  custName: (orientation, fontSize) => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.LibText,
    width:
      orientation === Varaitions.LANDSCAPE
        ? SearchDimensions.WIDTHAUTO
        : (WINDOWWIDTH * 65) / 100,
  }),
  woView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: paddingValues.PADDING_10,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  titleColor: (fontSize, _orientation) => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  direction: {flexDirection: FlexProps.DIRECTIONROW},
  backbutton: iconSize => ({
    marginTop: 3,
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    height: increaseIconSize(IconSizes.LARGE, iconSize),
  }),

  threeViews: orientation => ({
    width: orientation === Varaitions.LANDSCAPE ? '100%' : WINDOWWIDTH,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 5,
    marginTop: 2,
  }),
  filterMain: (iconSize, flag) => ({
    // marginTop: 4,
    marginRight: 3,
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    width: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    height: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    tintColor: flag && Colors.G979797,
  }),
  filterMainTop: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: (WINDOWWIDTH * 10) / 100,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backButtonView: {
    width: (WINDOWWIDTH * 5) / 100,
  },
  titileView: {
    width: (WINDOWWIDTH * 75) / 100,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
