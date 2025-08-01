import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Image,
  StyleSheet,
  PermissionsAndroid,
  Platform,
  NativeModules,
  useWindowDimensions,
  PanResponder,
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
  MEDIA,
  TOP_TABS_NAVIGATION,
  notesTagsTypes,
} from '../../../../utils/constants';
import RNFS from 'react-native-fs';
import CameraRoll from '@react-native-camera-roll/camera-roll';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import Video from 'react-native-video';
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
  sono
}) => {
  const { fontSize, iconSize } = useFontSize();
  const { width: deviceWidth, height: deviceHeight } = useWindowDimensions();
  const orientation = HandleModeChange();
  const isLandscape = orientation === Varaitions.LANDSCAPE;

  const [loading, setLoading] = React.useState(true);
  const [isVideoPlay, setIsVideoPlay] = React.useState(false);
  const [showControls, setShowControls] = React.useState(true);
  const [videoProgress, setVideoProgress] = React.useState(0);
  const [videoDuration, setVideoDuration] = React.useState(0);
  const [isSeeking, setIsSeeking] = React.useState(false);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [currentPosition, setCurrentPosition] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [toastMessage, setToastMessage] = React.useState('');
  const [toastVisible, setToastVisible] = React.useState(false);
  const [videoEnded, setVideoEnded] = React.useState(false);
  const [isFullScreen, setIsFullScreen] = React.useState(false);
  const [volumeLevel, setVolumeLevel] = React.useState(1);
  const [isVolumeVisible, setIsVolumeVisible] = React.useState(false);
  const [lastTapTime, setLastTapTime] = React.useState(0);
  const [zoomPercentage, setZoomPercentage] = React.useState(0);
  const [userName, setUserNmae] = React.useState({});


  const videoRef = React.useRef(null);
  const controlsTimeout = React.useRef(null);
  const iconSizeValue = increaseIconSize(22, iconSize);
  const lastIndex = workOrderAttachments?.length - 1;

  // Dynamic image size
  const imageMaxWidth = isLandscape ? deviceWidth * 0.6 : deviceWidth * 0.8;
  const imageMaxHeight = isLandscape ? deviceHeight * 0.6 : deviceHeight * 0.5;

  React.useEffect(() => {
    if (handleImage) {
      setLoading(false);
    }
  }, [handleImage]);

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

  // --- Full-Screen Toggle ---
  const toggleFullScreen = () => {
    setIsFullScreen((prev) => !prev);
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

  // --- Storage Permission ---
  const requestStoragePermission = async () => {
    try {
      if (Platform.OS === 'android') {
        if (Platform.Version >= 33) {
          const readImages = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
          );
          const readVideos = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO
          );
          if (readImages === PermissionsAndroid.RESULTS.GRANTED || readVideos === PermissionsAndroid.RESULTS.GRANTED) {
            return true;
          } else {
            showToast('Permission Denied. This app needs permission to access media files.');
            return false;
          }
        } else {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
          );
          if (granted === PermissionsAndroid.RESULTS.GRANTED) {
            return true;
          } else {
            showToast('Permission Required. Please grant storage access to download files.');
            return false;
          }
        }
      }
      return true;
    } catch (error) {
      return false;
    }
  };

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
          await CameraRoll.save(downloadPath, { type: fileExtension.includes('jpg') ? 'photo' : 'video' });
          showToast('Success: File saved to Photos!');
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
    >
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
                onPress={() => HandleAttachmentDeleteModal(activeObject)}
              >
                <DeleteIcon width={20} height={20} />
              </TouchableOpacity>
              <TouchableOpacity
                style={WoListImgModalStyles.padding}
                onPress={() => attachmentDownload()}
              >
                <DownloadIcon width={20} height={20} />
              </TouchableOpacity>
              <TouchableOpacity style={WoListImgModalStyles.padding} onPress={ImageModal}>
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
            <View style={{justifyContent:'center',alignItems:'center',padding:10}}>
              <Text style={styles.indexText}>{`${Index + 1} / ${workOrderAttachments.length}`}</Text>
            </View>

            {/* Media Viewer */}
            {activeObject?.file_type?.includes(PICK_MEDIA.VIDEO) ? (
              <View style={[styles.imageContainer, { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.gray4 }]}>
                <TouchableOpacity
                  onPress={handlePrevious}
                  disabled={Index <= 0}
                  style={[styles.navButton, Index <= 0 && styles.disabledButton]}
                >
                  <RightChevronIcon width={28} height={28} />
                </TouchableOpacity>

                {/* Video Container */}
                <View
                  style={[
                    styles.videoContainer,
                    isFullScreen && {
                      marginHorizontal: 0,
                      borderRadius: 0,
                    },
                  ]}
                >
                  <Video
                    ref={videoRef}
                    source={{
                      uri: activeObject?.original_file_path || activeObject?.original_path_url,
                    }}
                    style={styles.video}
                    resizeMode="contain"
                    paused={isVideoPlay && !isSeeking}
                    onTouchStart={onVideoTouch}
                    onEnd={() => {
                      setIsVideoPlay(true);
                      setVideoEnded(true);
                      setShowControls(true);
                    }}
                    onLoad={(data) => setVideoDuration(data.duration)}
                    onProgress={(data) => {
                      if (!isSeeking) {
                        setVideoProgress(data.currentTime);
                      }
                    }}
                    volume={volumeLevel}
                    ignoreSilentSwitch="ignore"
                  />

                  {/* YouTube-Style Control Bar */}
                  {showControls && (
                    <View style={styles.youtubeBottomBar}>
                      <TouchableOpacity
                        style={styles.playPauseButtonOverlay}
                        onPress={videoEnded ? handleRestart : videoPlayFun}
                      >
                        <Image
                          source={
                            videoEnded
                              ? require('../../../../assets/Images/Play.png')
                              : !isVideoPlay
                                ? require('../../../../assets/Images/Pause.png')
                                : require('../../../../assets/Images/Play.png')
                          }
                          style={styles.videoPlay(iconSize)}
                        />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                {/* Next Button */}
                <TouchableOpacity
                  onPress={handleNext}
                  disabled={Index >= lastIndex}
                  style={[styles.navButton, Index >= lastIndex && styles.disabledButton]}
                >
                  <LeftChevronIcon width={28} height={28} />
                </TouchableOpacity>
              </View>
            ) : activeObject?.file_type?.includes(PICK_MEDIA.IMAGE) ? (
              <View
                style={[
                  styles.imageContainer,
                  {
                    flexDirection: 'row',
                    backgroundColor: Colors.gray4,
                    ...isFullScreen && {
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      zIndex: 1000,
                      backgroundColor: 'black',
                    },
                  },
                ]}
              >
                {/* Show nav buttons only if NOT in full screen */}
                {/* {!isFullScreen && ( */}
                  <TouchableOpacity
                    onPress={handlePrevious}
                    disabled={Index <= 0}
                    style={[styles.navButton, Index <= 0 && styles.disabledButton]}
                  >
                    <RightChevronIcon width={28} height={28} />
                  </TouchableOpacity>
                {/* // )} */}

                {/* Image Container */}
                <View
                  style={[
                    styles.imagePadding,
                    isFullScreen && {
                      flex: 1,
                      width: '100%',
                      height: '100%',
                      margin: 0,
                    },
                  ]}
                >
                  <ReactNativeZoomableView
                    key={Index}
                    maxZoom={5}
                    minZoom={1}
                    initialZoom={1}
                    zoomStep={0.5}
                    contentWidth={isFullScreen ? '100%' : imageMaxWidth}
                    contentHeight={isFullScreen ? '100%' : imageMaxHeight}
                    onZoomAfter={(event, gestureState, zoomableViewEventObject) => {
                      const scale = zoomableViewEventObject.zoomLevel;
                      const percentage = Math.round(((scale - 1) / 4) * 100); // max zoom 5 → (5-1)=4
                      setZoomPercentage(Math.min(Math.max(percentage, 0), 100));
                    }}
                    style={[
                      styles.zoomView,
                      isFullScreen && {
                        width: '100%',
                        height: '100%',
                      },
                    ]}
                  >
                    <Image
                      source={{
                        uri: activeObject?.original_file_path?.includes('storage')
                          ? `file://${activeObject.original_file_path}`
                          : activeObject.original_file_path,
                        cache: 'immutable',
                      }}
                      style={{
                        width: isFullScreen ? '100%' : imageMaxWidth,
                        height: isFullScreen ? '100%' : imageMaxHeight,
                        resizeMode: 'contain',
                      }}
                    />
                  </ReactNativeZoomableView>
                </View>

                {/* Show next button only if NOT in full screen */}
                {/* {!isFullScreen && ( */}
                  <TouchableOpacity
                    onPress={handleNext}
                    disabled={Index >= lastIndex}
                    style={[styles.navButton, Index >= lastIndex && styles.disabledButton]}
                  >
                    <LeftChevronIcon width={28} height={28} />
                  </TouchableOpacity>
                {/* )} */}

                {/* Zoom / Exit Button */}

              </View>

            ) : activeObject?.file_type?.includes(PICK_MEDIA.AUDIOMP3) ? (
              <View style={styles.audioContainer}>
                <View style={styles.controls}>
                  <TouchableOpacity onPress={playPauseToggle} style={styles.controlButton}>
                    <Icon name={isPlaying ? 'pause-circle' : 'play-circle'} size={30} color="#fff" />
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

            {/* Zoom Percentage */}


            {/* <TouchableOpacity
              onPress={() => setIsFullScreen((prev) => !prev)}
              style={{ padding: 10 }}
            >
              <Text style={{ color: 'black' }}>
                {isFullScreen ? 'Close' : 'Zoom'}
              </Text>
            </TouchableOpacity> */}

            {activeObject?.file_type?.includes(PICK_MEDIA.IMAGE) && (
              <View style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'row', marginTop: 10 }}>
                <Text style={{ marginRight: 10 }}>Zoom: </Text>
                <View style={{ borderWidth: 1, borderColor: Colors.gray4, borderRadius: 4 }}>
                  <Text style={styles.zoomText}>{zoomPercentage}%</Text>
                </View>
              </View>
            )}


            {/* Footer Info */}
            <View style={styles.footer}>
              <TouchableOpacity style={[styles.footerItem, { borderWidth: 1, borderColor: Colors.gray4 }]}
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
           
                <View >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={styles.footerText}>
                      WorkOrder #{activeObject?.reference_id}</Text>
                    <WoIcon width={20} height={20} style={{ marginLeft: 6, marginTop: 3 }} />
                  </View>
                  <Text>{referenceTypeLabels[activeObject?.reference_type] || 'Unknown'}</Text>
                </View>
              </TouchableOpacity>

              <View style={{ paddingHorizontal: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <Text
                    style={{
                      color: Colors.blue7,
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      flexShrink: 0,
                    }}
                  >
                    Uploaded by :
                  </Text>
                  <Text
                    style={{
                      color: Colors.blue7,
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      marginLeft: 5,
                      width: '50%',
                      flexWrap: 'wrap',
                    }}
                  >
                    {userName}
                  </Text>
                </View>


                <Text
                  style={{
                    marginTop: 3,
                    // textAlign: 'center',
                  }}
                >
                  {formatedDate(activeObject?.created_date)}
                </Text>
              </View>
            
            </View>
          </View>
        )}
      </View>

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
    marginTop:Platform.OS === 'ios' ? 40 : 0,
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
    fontFamily:FontsFamily.SOFIAPROMEDIUM,
     borderWidth: 1,
    color: Colors.black3,
    paddingHorizontal: 10,
    borderColor:Colors.gray4,
    borderRadius:4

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
    height: 60,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    paddingHorizontal: 20,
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
    textAlign: 'center',
    fontSize: 14,
    color: Colors.blue7,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD
  },

});