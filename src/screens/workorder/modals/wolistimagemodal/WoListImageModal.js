import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
  NativeModules,
  useWindowDimensions,
} from 'react-native';
import {
  increaseIconSize,
  FontsFamily,
  alignProps,
  JustifyContentProps,
  FlexProps,
} from '../../../../utils/Values';
import { WoListImgModalStyles } from './WoListImgModalStyles';
import Strings from '../../../../utils/Strings';
import Loader from '../../../../utils/Loader';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../utils/Colors';
import { ReactNativeZoomableView } from '@openspacelabs/react-native-zoomable-view';
import {
  PICK_MEDIA,
  Varaitions,
  notesTagsTypes,
} from '../../../../utils/constants';
import RNFS from 'react-native-fs';
import {CameraRoll} from '@react-native-camera-roll/camera-roll';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { useFontSize } from '../../../../components/FontSizeContext';
import SoundPlayer from 'react-native-sound-player';
import { ProgressBar } from '@react-native-community/progress-bar-android';
import Toast from '../../../../utils/Toast';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import WoIcon from '../../../../assets/Images/ImagePath.svg';
import DeleteIcon from '../../../../assets/Images/Delete.svg';
import DownloadIcon from '../../../../assets/Images/download.svg';
import CloseRoundIcon from '../../../../assets/Images/CloseRound.svg';
import LeftChevronIcon from '../../../../assets/Images/right_chevron.svg';
import RightChevronIcon from '../../../../assets/Images/left_chevron.svg';
import { getUserFromStorageAsync } from '../../../../services/LocalStorage';
import VideoComponent from './VideoComponent';
import AttachmentDeleteModal from './AttachmentDeleteModal';
import db from '../../../../sqlDatabase/SqliteMainDb';
import { isTablet } from 'react-native-device-info';


export const WoListImageModal = ({
  ImageModal,
  handleImage,
  activeObject,
  workOrderAttachments,
  Index,
  handleImageIndex,
  libProps,
  navigation,
  mediaButtonFlag,
  HandleAttachmentDeleteModal,
  customerName,
  customerId,
  interfaceNumber,
  jobStatus,
  sono,
  AttachmentCloseModal,
  deleteModal,
  attachmentItem,
  TotalAttachmentsFilter,
  deleteAttachment,
  specificStepItem
}) => {
  const { fontSize, iconSize } = useFontSize();
  const { width: deviceWidth, height: deviceHeight } = useWindowDimensions();
  const orientation = HandleModeChange();
  const isLandscape = orientation === Varaitions.LANDSCAPE;

  const [loading, setLoading] = React.useState(true);
  const [isVideoPlay, setIsVideoPlay] = React.useState(false);
  const [showControls, setShowControls] = React.useState(true);
  const [videoProgress, setVideoProgress] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [currentPosition, setCurrentPosition] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [toastMessage, setToastMessage] = React.useState('');
  const [toastVisible, setToastVisible] = React.useState(false);
  const [videoEnded, setVideoEnded] = React.useState(false);
  const [lastTapTime, setLastTapTime] = React.useState(0);
  const [zoomPercentage, setZoomPercentage] = React.useState(0);
  const [userName, setUserNmae] = React.useState('');
const [referenceTypeName, setReferenceTypeName] = React.useState('');
  const videoRef = React.useRef(null);
  const controlsTimeout = React.useRef(null);
  const lastIndex = workOrderAttachments?.length - 1;

  // Dynamic image size
  const imageMaxWidth = isLandscape ? deviceWidth * 0.6 : deviceWidth * 0.8;
  const imageMaxHeight = isLandscape ? deviceHeight * 0.6 : deviceHeight * 0.3;

const getReferenceTypeNameofAttach = () => {
  const respectedType = referenceTypeLabels[activeObject?.reference_type];

  if (respectedType === 'Work Order') {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT name FROM work_order WHERE work_order_id = ?',
        [Number(activeObject?.reference_id)],
        async (_, results) => {
          if (results.rows.length > 0) {
            const name = results.rows.item(0).name;
            // You can use or set the name here
            setReferenceTypeName(name);
          } else {
            console.log('No work order found for this ID');
          }
        },
        (_, error) => {
          console.error('SQL SELECT error:', error);
          return false; // important: return false to indicate error handled
        }
      );
    });
  }
  else if(respectedType === 'Work Order Step'){
      db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order_workflow_step WHERE work_order_workflow_step_id = ?',
        [Number(activeObject?.reference_id)],
        async (_, results) => {
          if (results.rows.length > 0) {
            const Attribute = results.rows.item(0).attribute;
            const JsonAttribute = JSON.parse(Attribute)
const name = JsonAttribute[0].step_name
            // You can use or set the name here
             setReferenceTypeName(name);
          } else {
            console.log('No work order found for this ID');
          }
        },
        (_, error) => {
          console.error('SQL SELECT error:', error);
          return false; // important: return false to indicate error handled
        }
      );
    });
  }
  else if(respectedType === 'Equipment')
  {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT equipment_type FROM equipment WHERE equipment_id = ?',
        [Number(activeObject?.reference_id)],
        async (_, results) => {
          if (results.rows.length > 0) {
            const name = results.rows.item(0).equipment_type;
            // You can use or set the name here
            setReferenceTypeName(name);
          } else {
            console.log('No work order found for this ID');
          }
        },
        (_, error) => {
          console.error('SQL SELECT error:', error);
          return false; // important: return false to indicate error handled
        }
      );
    });
  }
};
        

  React.useEffect(() => {
    if (handleImage) {
      setLoading(false);
    }
    getReferenceTypeNameofAttach()
  }, [handleImage,handleImageIndex]);

  React.useEffect(() => {
    return SoundPlayer.stop();
  }, []);

  // Double-tap detection delay
  const DOUBLE_TAP_DELAY = 300;

  // --- Double-Tap & Single-Tap Handler ---
  const onVideoTouch = () => {
    const now = Date.now();
    if (now - lastTapTime < DOUBLE_TAP_DELAY) {
      videoPlayFun(); // Double-tap: play/pause
    } else {
      setShowControls((prev) => !prev); // Single-tap: toggle controls
      clearTimeout(controlsTimeout.current);
      if (!showControls) {
        controlsTimeout.current = setTimeout(() => {
          setShowControls(false);
        }, 5000);
      }
    }
    setLastTapTime(now);
  };

  // --- Video Play/Pause Toggle ---
  const videoPlayFun = () => {
    setIsVideoPlay(!isVideoPlay);
    setShowControls(true);
    clearTimeout(controlsTimeout.current);
    if (!isVideoPlay) {
      controlsTimeout.current = setTimeout(() => {
        setShowControls(false);
      }, 5000);
    }
  };

  // --- Handle Next/Previous ---
  const handleNext = () => {
    if (Index < lastIndex) {
      handleImageIndex(Index + 1);
    }
  };

  const handlePrevious = () => {
    if (Index > 0) {
      handleImageIndex(Index - 1);
    }
  };


  // --- Restart Video ---
  const handleRestart = () => {
    videoRef.current?.seek(0);
    setVideoProgress(0);
    setIsVideoPlay(false);
    setVideoEnded(false);
  };





  const playPauseToggle = () => {
    if (isPlaying) {
      SoundPlayer.pause();
    } else {
      SoundPlayer.playUrl(activeObject?.original_file_path);
    }
    setIsPlaying(!isPlaying);
  };

  const progress = duration > 0 ? currentPosition / duration : 0;


  const getUserFromStorage = React.useCallback(async () => {
    const loginuserName = await getUserFromStorageAsync(Strings.TECH_NAME);
    setUserNmae(loginuserName)
  }, []);

  React.useEffect(() => {
    getUserFromStorage();
  }, [getUserFromStorage]);



  const getUniqueFilePath = async (basePath, fileName) => {
    let filePath = `${basePath}/${fileName}`;
    let fileExists = await RNFS.exists(filePath);
    let counter = 1;
    while (fileExists) {
      const nameWithoutExt = fileName.replace(/\.[^/.]+$/, '');
      const extension = fileName.split('.').pop();
      filePath = `${basePath}/${nameWithoutExt}(${counter}).${extension}`;
      fileExists = await RNFS.exists(filePath);
      counter++;
    }
    return filePath;
  };




  const referenceTypeLabels = {
    [notesTagsTypes.company]: 'Company',
    [notesTagsTypes.technician]: 'Technician',
    [notesTagsTypes.contact]: 'Contact',
    [notesTagsTypes.customer]: 'Customer',
    [notesTagsTypes.equipment]: 'Equipment',
    [notesTagsTypes.vendor]: 'Vendor',
    [notesTagsTypes.item]: 'Item',
    [notesTagsTypes.work_flow]: 'Work Flow',
    [notesTagsTypes.work_flow_step]: 'Work Flow Step',
    [notesTagsTypes.work_order]: 'Work Order',
    [notesTagsTypes.work_order_work_flow]: 'Work Order Work Flow',
    [notesTagsTypes.work_order_step]: 'Work Order Step',
  };

  const showToast = (message) => {
    setToastMessage(message);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3000);
  };

  const attachmentDownload = async () => {
    try {
      if (!activeObject?.original_file_path) {
        showToast('Error: No file to download');
        return;
      }
      let fileUri = activeObject.original_file_path.startsWith('file://')
        ? activeObject.original_file_path
        : `file://${activeObject.original_file_path}`;
      const sourceExists = await RNFS.exists(fileUri);
      if (!sourceExists) {
        showToast('Error: Source file does not exist.');
        return;
      }
      const fileExtension = fileUri.split('.').pop();
      const fileName = activeObject.attachment_name || `downloaded_file_${Date.now()}.${fileExtension}`;
      const basePath =
        Platform.OS === 'android'
          ? `${RNFS.ExternalStorageDirectoryPath}/Download`
          : RNFS.DocumentDirectoryPath;
      await RNFS.mkdir(basePath).catch(() => { });
      const downloadPath = await getUniqueFilePath(basePath, fileName);
      const fileContent = await RNFS.readFile(fileUri, 'base64');
      await RNFS.writeFile(downloadPath, fileContent, 'base64');
      if (await RNFS.exists(downloadPath)) {
        if (Platform.OS === 'android') {
          NativeModules.MediaScannerConnection?.scanFile(downloadPath, `image/${fileExtension}`);
          showToast(`Success: File saved as ${downloadPath.split('/').pop()}`);
        } else {
          try {
    const tempPath = `${RNFS.TemporaryDirectoryPath}${fileName}`;

    await RNFS.copyFile(downloadPath, tempPath);

    const iosPath = tempPath.startsWith('file://')
      ? tempPath
      : `file://${tempPath}`;

    const result = await CameraRoll.saveAsset(iosPath, {
      type: fileExtension.match(/jpg|jpeg|png/i) ? 'photo' : 'video',
    });

    showToast('Success: File saved to Photos!');
  } catch (error) {
   
    showToast(`iOS Save error: ${error?.message}`);
  }
        }
      } else {
        showToast('Error: Failed to save the file.');
      }
    } catch (error) {
      showToast(`Error: ${error.message}`);
    }
  };


  React.useEffect(() => {
    if (activeObject?.file_type?.includes(PICK_MEDIA.IMAGE)) {
      setZoomPercentage(0);
    }
  }, [Index]);






  const formatedDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const month = String(date.getMonth() + 1).padStart(2, '0'); // mm
    const day = String(date.getDate()).padStart(2, '0');         // dd
    const year = String(date.getFullYear()).slice(-2);           // yy

    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    const formattedHours = String(hours).padStart(2, '0');

    return `${month}/${day}/${year}  ${formattedHours}:${minutes} ${ampm}`;
  }

  return (
    <Modal
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      transparent={false}
      visible={handleImage}
      onRequestClose={ImageModal}
      presentationStyle="overFullScreen">
      <View style={styles.container}>
        {/* Header */}
        <View style={WoListImgModalStyles.headerRow}>
          <View style={styles.headerMainView}>
            <View style={styles.backButtonView}>
              <TouchableOpacity onPress={ImageModal}>
                <ArrowIcon width={25} height={25} />
              </TouchableOpacity>
            </View>

            <View style={styles.headerCenterTextView}>
              <Text style={WoListImgModalStyles.ImageGallerytxt(fontSize)}>
                {Strings.IMAGEGALLERY}
              </Text>
            </View>

            <View style={styles.multipleIcons}>
              <TouchableOpacity
                style={WoListImgModalStyles.padding}
                onPress={() => HandleAttachmentDeleteModal(activeObject)}>
                <DeleteIcon width={20} height={20} />
              </TouchableOpacity>
              <TouchableOpacity
                style={WoListImgModalStyles.padding}
                onPress={() => attachmentDownload()}>
                <DownloadIcon width={20} height={20} />
              </TouchableOpacity>
              <TouchableOpacity
                style={WoListImgModalStyles.padding}
                onPress={ImageModal}>
                <CloseRoundIcon width={20} height={20} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {loading ? (
          <Loader />
        ) : (
          <View style={styles.content}>
            {/* Image Index */}
            <View
              style={{
                justifyContent: 'center',
                alignItems: 'center',
                padding: 10,
              }}>
              <Text style={styles.indexText}>{`${Index + 1} / ${
                workOrderAttachments.length
              }`}</Text>
            </View>

            {/* Media Viewer */}
            {activeObject?.file_type?.includes(PICK_MEDIA.VIDEO) ? (
              <View
                style={[
                  styles.imageContainer,
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: Colors.gray4,
                    maxHeight:orientation === Varaitions.LANDSCAPE ? '60%' : '80%',
                  },
                ]}>
                <TouchableOpacity
                  onPress={handlePrevious}
                  disabled={Index <= 0}
                  style={[
                    styles.navButton,
                    Index <= 0 && styles.disabledButton,
                  ]}>
                  <RightChevronIcon width={28} height={28} />
                </TouchableOpacity>

                {/* Video Container */}

                <VideoComponent activeObject={activeObject} />

                {/* Next Button */}
                <TouchableOpacity
                  onPress={handleNext}
                  disabled={Index >= lastIndex}
                  style={[
                    styles.navButton,
                    Index >= lastIndex && styles.disabledButton,
                  ]}>
                  <LeftChevronIcon width={28} height={28} />
                </TouchableOpacity>
              </View>
            ) : activeObject?.file_type?.includes(PICK_MEDIA.IMAGE) ||
                activeObject?.file_type?.includes(PICK_MEDIA.SIGNATURE) ||
                activeObject?.file_type?.includes(PICK_MEDIA.ONLYPNG) ? (
              <View
                style={[
                  styles.imageContainer,
                  {
                    flexDirection: 'row',
                    backgroundColor: Colors.gray4,
                    maxHeight: orientation === Varaitions.LANDSCAPE
                      ? (isTablet() ? '80%' : '50%')
                      : '80%',
                  },
                ]}>
                {/* Show nav buttons only if NOT in full screen */}
               
                <TouchableOpacity
                  onPress={handlePrevious}
                  disabled={Index <= 0}
                  style={[
                    styles.navButton,
                    Index <= 0 && styles.disabledButton,
                  ]}>
                  <RightChevronIcon width={28} height={28} />
                </TouchableOpacity>

                {/* Image Container */}
                <View
                  style={[
                    styles.imagePadding,
               
                  ]}>
                  <ReactNativeZoomableView
                    key={Index}
                    maxZoom={5}
                    minZoom={1}
                    initialZoom={1}
                    zoomStep={0.5}
                    contentWidth={imageMaxWidth}
                    contentHeight={imageMaxHeight}
                    onZoomAfter={(
                      event,
                      gestureState,
                      zoomableViewEventObject,
                    ) => {
                      const scale = zoomableViewEventObject.zoomLevel;
                      const percentage = Math.round(((scale - 1) / 4) * 100); // max zoom 5 → (5-1)=4
                      setZoomPercentage(Math.min(Math.max(percentage, 0), 100));
                    }}
                    style={[
                      styles.zoomView,
                
                    ]}>
                    <Image
                      source={{
                        uri: activeObject?.original_file_path?.includes(
                          'storage',
                        )
                          ? `file://${activeObject.original_file_path}`
                          : `${activeObject.original_file_path}`,
                      
                      }}
                      style={{
                        width:  orientation === Varaitions.LANDSCAPE ? imageMaxWidth : deviceWidth*0.8,
                        height:  orientation === Varaitions.LANDSCAPE ? imageMaxHeight : deviceHeight*0.5,
                        resizeMode: 'contain',
                      }}
                    />
                  </ReactNativeZoomableView>
                </View>

                {/* Show next button only if NOT in full screen */}
                <TouchableOpacity
                  onPress={handleNext}
                  disabled={Index >= lastIndex}
                  style={[
                    styles.navButton,
                    Index >= lastIndex && styles.disabledButton,
                  ]}>
                  <LeftChevronIcon width={28} height={28} />
                </TouchableOpacity>

              </View>
            ) : activeObject?.file_type?.includes(PICK_MEDIA.AUDIOMP3) ? (
              <View style={styles.audioContainer}>
                <View style={styles.controls}>
                  <TouchableOpacity
                    onPress={playPauseToggle}
                    style={styles.controlButton}>
                    <Icon
                      name={isPlaying ? 'pause-circle' : 'play-circle'}
                      size={30}
                      color="#fff"
                    />
                  </TouchableOpacity>
                </View>
                <View style={styles.progressView}>
                  <ProgressBar
                    styleAttr="Horizontal"
                    indeterminate={false}
                    progress={progress}
                    color="#ffffff"
                    style={styles.progressBar}
                  />
                  <Text style={styles.time}>
                    {currentPosition}s / {duration}s
                  </Text>
                </View>
              </View>
            ) : (
              <Text>{Strings.UNKNOWNFILE}</Text>
            )}


            {activeObject?.file_type?.includes(PICK_MEDIA.IMAGE) && (
              <View
                style={{
                  justifyContent: 'center',
                  alignItems: 'center',
                  flexDirection: 'row',
                  marginTop: 10,
                }}>
                <Text style={{marginRight: 10}}>Zoom: </Text>
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: Colors.gray4,
                    borderRadius: 4,
                  }}>
                  <Text style={styles.zoomText}>{zoomPercentage}%</Text>
                </View>
              </View>
            )}

            {/* Footer Info */}
            <View style={styles.footer}>
              <TouchableOpacity
                style={[
                  styles.footerItem,
                  {borderWidth: 1, borderColor: Colors.gray4},
                ]}
                // onPress={() => {
                //   SubNavigation({
                //     to: TOP_TABS_NAVIGATION,
                //     params: {
                //       sono: sono,
                //       interfacenumber: interfaceNumber,
                //       custNo: customerId,
                //       customerName: customerName,
                //       jobStatus: jobStatus,
                //       screen: MEDIA,
                //     },
                //     navigation: navigation,
                //   });
                // }}
              >
                <View style={{width:'100%'}}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}>
                      <View style={{flexWrap:'wrap',width:'80%'}}>
 <Text style={[styles.footerText,{width:'100%'}]} numberOfLines={1}>
                      {referenceTypeLabels[activeObject?.reference_type]}
                    </Text>
                      </View>
                   
                     
                    <WoIcon
                      width={20}
                      height={20}
                      style={{marginLeft: 6, marginTop: 3}}
                    />
                  </View>
                  <Text numberOfLines={1}>
                    {referenceTypeName ||
                      'Unknown'}
                  </Text>
                </View>
              </TouchableOpacity>

              <View style={{paddingHorizontal: 10}}>
                <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
                  <Text
                    style={{
                      color: Colors.blue7,
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      flexShrink: 0,
                    }}>
                    Uploaded by :
                  </Text>
                  <Text
                    style={{
                      color: Colors.blue7,
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      marginLeft: 5,
                      width: '50%',
                      flexWrap: 'wrap',
                    }}>
                    {userName}
                  </Text>
                </View>

                <Text
                  style={{
                    marginTop: 3,
                    // textAlign: 'center',
                  }}>
                  {formatedDate(activeObject?.created_date)}
                </Text>
              </View>
            </View>
          </View>
        )}
      </View>
      {deleteModal && (
        <AttachmentDeleteModal
          AttachmentCloseModal={AttachmentCloseModal}
          deleteModal={deleteModal}
          attachmentItem={attachmentItem}
          TotalAttachmentsFilter={TotalAttachmentsFilter}
          specificStepItem={specificStepItem}
          deleteAttachment={deleteAttachment}
        />
      )}
      {/* Toast */}
      <Toast visible={toastVisible} message={toastMessage} />
    </Modal>
  );
};

// --- STYLES ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
    marginTop: Platform.OS === 'ios' ? 40 : 0,
  },
  content: {
    flex: 1,
    // padding: 10,
  },
  indexBar: {
    // alignItems: alignProps.ITEMSCENTER,
    // marginVertical: 4
  },
  indexText: {
    fontSize: 16,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    borderWidth: 1,
    color: Colors.black3,
    paddingHorizontal: 10,
    borderColor: Colors.gray4,
    borderRadius: 4

  },
  videoContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.black,
    marginHorizontal: 10,
    borderRadius: 8,
    overflow: 'hidden',
  },
  video: {
    width: '100%',
    aspectRatio: 16 / 9,
    height: '60%',
    backgroundColor: Colors.black,
  },
  youtubeBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 90,
    // backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    // paddingHorizontal: 20,
  },
  seekBarContainer: {
    width: '100%',
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  seekBarBackground: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  seekBarProgress: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 2,
  },
  headerMainView: { flexDirection: 'row' },
  seekBarTouchArea: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    left: 0,
    right: 0,
    backgroundColor: 'transparent',
  },
  playPauseButtonOverlay: {
    alignSelf: 'center',
    marginTop: 10,
  },
  backButtonView: { height: 40, justifyContent: JustifyContentProps.CONTENTCENTER, alignItems: alignProps.ITEMSCENTER, width: '10%' },
  videoPlay: (size) => ({
    width: increaseIconSize(40, size),
    height: increaseIconSize(40, size),
    tintColor: '#fff',
    marginBottom: 50
  }),
  imageContainer: {
    flex: 1,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    

  },
  headerCenterTextView: { width: '60%', height: 40, justifyContent: JustifyContentProps.CONTENTCENTER, alignItems: alignProps.ITEMSCENTER },
  imagePadding: {
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
  multipleIcons: { flexDirection: FlexProps.DIRECTIONROW, width: '30%', justifyContent: 'flex-end' },
  navButton: {
    borderRadius: 30,
  },
  disabledButton: {
    opacity: 0.3,
  },
  zoomView: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  audioContainer: {
    width: '100%',
    height: 150,
    backgroundColor: '#282c34',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  controls: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    zIndex: 1,
  },
  controlButton: {
    marginHorizontal: 20,
  },
  progressView: {
    width: '90%',
    justifyContent: 'flex-end',
    alignItems: alignProps.ITEMSCENTER,
    marginVertical: 10,
  },
  progressBar: {
    width: '100%',
    height: 10,
  },
  time: {
    fontSize: 18,
    color: '#fff',
    marginTop: 5,
  },
  zoomPercentage: {
    position: 'absolute',
    top: 80,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  zoomText: {
    color: 'black',
    fontWeight: 'bold',
    fontSize: 14,
    paddingHorizontal: 10,
  },
  footer: {
    flex: 0.1,
    flexDirection: FlexProps.DIRECTIONROW,
    padding: 10,
  },
  footerItem: {
    width: '45%',
    height: 45,
    paddingHorizontal: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 6,
  },
  footerDateItem: {
    width: '45%',
    paddingHorizontal: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 6,
  },
  footerText: {
    // textAlign: 'center',
    fontSize: 14,
    color: Colors.blue7,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD
  },

});