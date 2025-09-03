import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
  Alert,
  Platform,
} from 'react-native';
import RNFS from 'react-native-fs';
import {
  FontsValues,
  FontsFamily,
  paddingValues,
  FlexProps,
  JustifyContentProps,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  IconNames,
  alignProps,
} from '../../utils/Values';
import {HandleModeChange} from '../../utils/OrientationChange';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  CREATEEQUIPMENT,
  TOP_TABS_NAVIGATION,
  notesTagsTypes,
  Varaitions,
  WINDOWWIDTH,
  DocumentPickerTabs,
  ADDEQUIPMENT,
} from '../../utils/constants';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import db from '../../sqlDatabase/SqliteMainDb';
import {useFontSize} from '../FontSizeContext';
import {SafeAreaView} from 'react-native-safe-area-context';
import {EventRegister} from 'react-native-event-listeners';
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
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
import {checkWorkOrderAttachmentExists} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import {Uuid} from '../../services/Uuid';
import useIsConnected from '../atoms/useIsConnected';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import {getCustomerEquipmentCount} from '../../services/EquipmentServices';
import ArrowIcon from '../../assets/Images/arrow.svg';
import AddIcon from '../../assets/Images/plus.svg';
const BackArrow = '../../assets/Images/backArroweimg.png';

const CustDynamicHeader = ({route, navigation, title}) => {
  const [customerTotalData, setcustomerTotalData] = React.useState([]);
  const [RecVideo, setRecVideo] = React.useState(false);
  const [videoSwitch, setVideoSwitch] = React.useState(false);

  const [collapsableValue, setcollapsableValue] = React.useState(false);
  const [detailsHeaderModalVisable, setDetailsHeaderModalVisable] =
    React.useState(false);
  const [attachmentPicker, setAttachmentPicker] = React.useState(false);
  const [cameraLoading, setcameraLoading] = React.useState(false);
  const isFocused = useIsFocused();
  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [videoModalVisible, setvideoModalVisible] = React.useState(false);
  const orientation = HandleModeChange();
  const {fontSize, iconSize} = useFontSize();
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [custEquipCount, setCustEquipCount] = React.useState(0);
  const [libraryExpanded, setLibraryExpanded] = React.useState(true);


  const {saveFlagForTabRender} = useTabData();
  const handleIconPress = () => {
    SubNavigation({
      to: 'CustomerEditScreen',
      params: {custNo: route?.custItem, ...route},
      navigation: navigation,
    });
  };

  const uuid_id = Uuid();
  const isConnected = useIsConnected();
  const handleStartRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        setRecVideo(true);
        await cameraRef.current.startRecording({
          flash: 'off',
          videoCodec: 'h265',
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
  const iconSizeValue = increaseIconSize(24, iconSize);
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
  const refreshnewEquipment = () => {
    s;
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
          } else {
            /* empty */
          }
        },
        (_, _error) => {},
      );
    });
  };
  const getCustomerEquipmentList = async () => {
    const count = await getCustomerEquipmentCount(route?.custItem);
    setCustEquipCount(count);
  };
  React.useEffect(() => {
    custData();
    getCustomerEquipmentList();
  }, [route]);

  React.useEffect(() => {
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
    EventRegister.emit('EventListener for Customer Library add', inpObj);
    setDetailsHeaderModalVisable(false);
    await PostAttachMediaAsync({...inpObj, work_order_id: 0});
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

  const handleNewStatusPush = _newStatus => {};

  return (
    <>
      <View>
        <View style={styles.subView}>
          <View style={styles.backButtonView}>
            <TouchableOpacity
              onPress={() => {
                if (
                  route?.from_screen === Strings.WORKORDERLIST ||
                  route?.params?.from_screen === Strings.WORKORDERLIST
                ) {
                  navigation.navigate('BottomtabsNavigation', {
                    screen: 'work order',
                    params: {},
                    navigation: navigation,
                  });
                } else if (
                  route?.from_screen === Strings.FILEROOM ||
                  route?.params?.from_screen === Strings.FILEROOM
                ) {
                  navigation.navigate('BottomtabsNavigation', {
                    screen: Strings.MEDIACENTER,
                    params: {},
                    navigation: navigation,
                  });
                } else if (
                  route?.from_screen === 'equipment' ||
                  route?.params?.from_screen === 'equipment'
                ) {
                  navigation.goBack();
                } else {
                  SubNavigation({
                    to: TOP_TABS_NAVIGATION,
                    screen: Strings.DETAILS,
                    params: {
                      sono: route?.wonum,
                      interfacenumber: route?.interfacenumber,
                      custNo: route?.custItem,
                      customerName: route?.custName,
                      customerDesc: route?.customerDesc,
                      jobStatus: route?.status,
                      woObject: route?.custItem,
                    },
                    navigation: navigation,
                  });
                  saveFlagForTabRender(true);
                }
              }}>
              <ArrowIcon width={26} height={26} />
            </TouchableOpacity>
          </View>
          <View style={styles.titileView}>
            {customerTotalData?.map(item => (
              <View
                style={{
                  // backgroundColor: 'red',
                  flex: 1,
                  flexDirection: FlexProps.DIRECTIONROW,
                  justifyContent: 'space-between',
                }}>
                <View
                  style={{
                    // flex: 1,
                    // flexDirection: FlexProps.DIRECTIONROW,
                    // justifyContent: 'space-between',
                    // backgroundColor: 'red',
                    width: '70%',
                  }}>
                  <View style={styles.custTitleView(orientation)}>
                    {(title === Strings.TITLECUSTEQUIPMENTS || title === Strings.TITLECUSTSETTINGS) ? (
                      // Render without TouchableOpacity
                      <View style={styles.nameView(orientation)}>
                        <Text numberOfLines={1} style={styles.title1(fontSize)}>
                          {item?.name}
                        </Text>
                        <Text numberOfLines={1} style={styles.title2(fontSize)}>
                          ({item?.interface_number})
                        </Text>
                      </View>
                    ) : (
                      // Render with TouchableOpacity
                      <TouchableOpacity
                        onPress={() => {
                          if (title === 'Library') {
                            toggleLibraryExpand();
                          } else {
                            expandAllCustomersHandle();
                          }
                        }}>
                        <View style={styles.nameView(orientation)}>
                          <Text numberOfLines={1} style={styles.title1(fontSize)}>
                            {item?.name}
                          </Text>
                          <Text numberOfLines={1} style={styles.title2(fontSize)}>
                            ({item?.interface_number})
                          </Text>
                        </View>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
                <View style={styles.rightSideView(orientation)}>
                  {route?.status === 'COMPL' ? (
                    ''
                  ) : (
                    <View
                      style={
                        {
                          // backgroundColor: 'blue',
                          // justifyContent: 'flex-end',
                        }
                      }>
                      {title === Strings.TITLECUSTINFO ? (
                        <TouchableOpacity onPress={handleIconPress}>
                          <Icon
                            name={'pencil'}
                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                            color={Colors.shadow}
                            style={{height: 24, width: 24}}
                          />
                        </TouchableOpacity>
                      ) : title === 'Library' ? (
                        <TouchableOpacity onPress={() => getActionOnHeader()}>
                          <AddIcon width={26} height={26} />
                        </TouchableOpacity>
                      ) : title === Strings.TITLECUSTEQUIPMENTS ? (
                        <TouchableOpacity
                          onPress={() => {
                            if (custEquipCount > 0) {
                              SubNavigation({
                                to: ADDEQUIPMENT,
                                navigation: navigation,
                                params: {
                                  sono: 0,
                                  jobStatus: route?.status,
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
                                  jobStatus: route?.status,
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
                          }}>
                          <AddIcon width={26} height={26} />
                        </TouchableOpacity>
                      ) : (
                        ''
                      )}
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>
        <View style={styles.borderLine(orientation)} />

        {detailsHeaderModalVisable && (<AttachPickerModal
          handleAttachPickerModal={() => setDetailsHeaderModalVisable(false)}
          handleAttachPickerCloseModal={detailsHeaderModalVisable}
          navigation={navigation}
          route={{
            ...route,
            sono: route?.wonum,
            wonum: undefined, // optionally remove wonum
          }}
          selectedStep={''}
          handleimg={handleimgChange}
          handleNextPageNavigation={handleTakeaPhoto}
          handleVideoPageNavigation={handleTakeaVideo}
          reference_id={route?.custItem}
          reference_type={notesTagsTypes.customer}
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
        />
      </View>
    </>
  );
};
export default CustDynamicHeader;

const styles = StyleSheet.create({
  custTitleView: orientation => ({
    // width: orientation === Varaitions.LANDSCAPE ? '90%' : '70.5%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // backgroundColor: 'red,',
  }),
  line: {
    borderBottomWidth: 2,
    width: WINDOWWIDTH,
  },
  nameView: orientation => ({
    flexDirection: 'row',
     marginLeft: orientation === Varaitions.LANDSCAPE ? '0%' : '10%',
    justifyContent: 'center',
    alignItems: 'center',
  }),
  flexDir: {flexDirection: FlexProps.DIRECTIONROW},
  bottomView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  image: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  title2: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginTop: 5,
    marginLeft: 3,
  }),
  title1: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 0.4,
  }),
  subView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    width: '100%',
    height: 30,
    // backgroundColor: 'orange',
    alignItems: alignProps.ITEMSCENTER,
  },
  borderLine: orientation => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? Dimensions.get(Varaitions.WINDOW).width
        : WINDOWWIDTH,
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  }),
  mainView: {marginTop: 20},
  pencilIconView: iconSize => ({
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  backbutton: iconSize => ({
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  titileView: {
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // backgroundColor: 'pink',
    // width: '40%',
  },
  backButtonView: {
    height: 30,
    alignSelf: alignProps.SELFCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 7,
    // backgroundColor: 'red',
  },
  rightSideView: orientation => ({
    height: 30,
    // width: orientation === Varaitions.LANDSCAPE ? '12%' : '8%',
    alignSelf: alignProps.SELFCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    // backgroundColor: 'orange',
    width: 30,
  }),
  pencilIcon: _orientation => ({
    height: 40,
    width: 40,
  }),
  customerPlusIcon: {
    width: 15,
    height: 19,
    padding: 9,
    // marginBottom: 7,
    resizeMode: 'contain',
  },
});
