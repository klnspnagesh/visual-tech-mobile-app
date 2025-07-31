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
import AttachmentDeleteModal from './AttachmentDeleteModal';
const closeImg = '../../../../assets/Images/CloseOverlay.png';

import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';
import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import DownloadIcon from '../../../../assets/Images/download.svg';
import {MathTruncHandler} from '../../../../components/MathTruncHandler';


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
  AttachmentCloseModal,
  deleteModal,
  attachmentItem,
  TotalAttachmentsFilter,
  specificStepItem,
  deleteAttachment,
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
  const videoRef = React.useRef(null);

  const {width: deviceWidth, height: deviceHeight} = useWindowDimensions();
  const orientation = HandleModeChange();

  const zoomFactor = deviceWidth / 400; // Adjust base 400 as needed
  const contentWidth = deviceWidth * 0.9;
  const contentHeight = deviceHeight * 0.6;

  const isLandscape = orientation === Varaitions.LANDSCAPE;

  const imageWidth = isLandscape ? contentWidth : deviceWidth;
  const imageHeight = isLandscape ? contentHeight : deviceHeight;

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
      animationType={ModalPositions.FADE}
      transparent={true}
      supportedOrientations={['portrait', 'landscape']}
      visible={handleImage}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'white',
          marginTop: '10%',
        }}>
        <View
          style={{
            flex: 1,
            width:
              orientation === Varaitions.LANDSCAPE
                ? (WINDOWHEIGHT * 90) / 100
                : WINDOWWIDTH,
          }}>
          <View style={WoListImgModalStyles.attachmentView}>
            <View style={WoListImgModalStyles.headerRow}>
              <View style={WoListImgModalStyles.padding}>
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

                    <View
                      style={{
                        position: 'absolute',
                        zIndex: 1,
                        left: '90%',
                      }}>
                      {Index < lastIndex && (
                        <TouchableOpacity
                          onPress={handleNext}
                          style={{
                            color: 'white',
                            height: 30,
                            width: 30,
                            borderRadius: 15,
                            backgroundColor: Colors.gray9,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                          <Icon
                            name={IconNames.CHEVRONFORWARD}
                            size={increaseIconSize(IconSizes.LARGE, iconSize)}
                            style={WoListImgModalStyles.iconStyle}
                            color={Colors.white}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                    {workOrderAttachImage?.file_type?.startsWith(
                      PICK_MEDIA.VIDEO,
                    ) || activeObject?.file_type?.includes(PICK_MEDIA.VIDEO) ? (
                      <View
                        style={{
                          flex: 1,
                          marginBottom: (WINDOWHEIGHT * 30) / 100,
                          justifyContent: 'center',
                          alignSelf: 'center',
                        }}>
                        <View style={styles.webViewStyle(orientation)}>
                          <Video
                            ref={videoRef}
                            source={{
                              uri: activeObject?.original_file_path
                                ? activeObject?.original_file_path
                                : activeObject?.original_path_url,
                            }}
                            style={styles.video(orientation)}
                            resizeMode={'contain'}
                            controls={false}
                            paused={isVideoPlay}
                            onTouchStart={onVideoTouch}
                            onEnd={() => {
                              setIsVideoPlay(true);
                              setVideoEnded(true);
                              setShowControls(true);
                            }}
                          />
                              {showControls && (
                                <View style={styles.controlsContainer}>
                                  {videoEnded ? (
                                    <TouchableOpacity
                                      onPress={() => {
                                        videoRef.current?.seek(0);
                                        setIsVideoPlay(false); // restart
                                        setVideoEnded(false);
                                      }}>
                                      <Image
                                        source={require('../../../../assets/Images/Play.png')}
                                        style={styles.videoPlay(iconSize)}
                                      />
                                    </TouchableOpacity>
                                  ) : (
                                    <TouchableOpacity onPress={videoPlayFun}>
                                      {!isVideoPlay ? (
                                        <Image
                                          source={require('../../../../assets/Images/Pause.png')}
                                          style={styles.videoPlay(iconSize)}
                                        />
                                      ) : (
                                        <Image
                                          source={require('../../../../assets/Images/Play.png')}
                                          style={styles.videoPlay(iconSize)}
                                        />
                                      )}
                                    </TouchableOpacity>
                                  )}
                                </View>
                              )}
                        </View>
                      </View>
                    ) : workOrderAttachImage?.file_type?.startsWith(
                        PICK_MEDIA.IMAGE,
                      ) ||
                      activeObject?.file_type?.includes(PICK_MEDIA.IMAGE) ? (
                      <View
                        style={{
                          flex: 1,
                          // position: 'relative',
                          flexDirection: 'row',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                        <View
                          style={{
                            width: '100%',
                            alignSelf: 'center',
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}>
                          <View
                            style={{
                              height:
                                orientation === Varaitions.LANDSCAPE
                                  ? (WINDOWHEIGHT * 30) / 100
                                  : (WINDOWHEIGHT * 86) / 100,
                              width:
                                orientation === Varaitions.LANDSCAPE
                                  ? (WINDOWWIDTH * 90) / 100
                                  : WINDOWWIDTH,
                              justifyContent: 'center',
                              alignItems: 'center',
                              marginBottom: '7%',
                            }}>
                            <ReactNativeZoomableView
                              key={
                                MathTruncHandler(activeObject?.id) ||
                                MathTruncHandler(activeObject?.attachment_id)
                              }
                              maxZoom={3 * zoomFactor} // Adjust based on device width
                              contentWidth={contentWidth}
                              contentHeight={contentHeight}>
                              <Image
                                source={{
                                  uri: activeObject?.original_file_path
                                    ? activeObject?.original_file_path.includes(
                                        'storage',
                                      )
                                      ? `file://${activeObject?.original_file_path}`
                                      : activeObject?.original_file_path
                                    : activeObject?.thumbnail?.includes(
                                        Strings.BASE64,
                                      )
                                    ? activeObject?.thumbnail
                                    : `data:${activeObject?.file_type};base64,${activeObject?.thumbnail}`,
                                  cache: 'default',
                                }}
                                style={{
                                  width: imageWidth,
                                  height: imageHeight,
                                  alignSelf: 'center',
                                  justifyContent: 'center',
                                  resizeMode: 'contain',
                                }}
                              />
                            </ReactNativeZoomableView>
                          </View>
                        </View>
                      </View>
                    ) : workOrderAttachImage?.file_type?.startsWith(
                        PICK_MEDIA.AUDIOMP3,
                      ) ||
                      activeObject?.file_type?.includes(PICK_MEDIA.AUDIOMP3) ? (
                      <View style={styles.webViewaudioStyle(orientation)}>
                        <View style={styles.audiocontainer(orientation)}>
                          <View style={styles.controls}>
                            <TouchableOpacity
                              onPress={playPauseToggle}
                              style={styles.controlButton}>
                              <Icon
                                name={
                                  isPlaying ? 'pause-circle' : 'play-circle'
                                }
                                size={30}
                                color="#fff"
                              />
                            </TouchableOpacity>
                          </View>
                          <View style={styles.progressView}>
                            {/* <ProgressBar
                              styleAttr="Horizontal"
                              indeterminate={false}
                              progress={progress}
                              color="#ffffff"
                              style={styles.progressBar}
                            /> */}
                            <Text style={styles.time}>
                              {currentPosition}s / {duration}s
                            </Text>
                          </View>
                        </View>
                      </View>
                    ) : (
                      <View>
                        <Text>{Strings.UNKNOWNFILE}</Text>
                      </View>
                    )}
                  </>
                )}
              </View>
            </View>

            <View
              style={{
                marginBottom: 20,
                padding: 10,
                flexDirection: 'row',
                justifyContent: 'space-around',
              }}>
              <TouchableOpacity
                onPress={ImageModal}
                style={{
                  height: 30,
                  width: '47%',
                  borderWidth: 1,
                  borderColor: Colors.gray4,
                  justifyContent: 'center',
                  borderRadius: 8,
                  borderBottomWidth: 3,

                  backgroundColor: Colors.white,
                }}>
                <View>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'center',
                    }}>
                    <Text
                      style={{
                        textAlign: 'center',
                        fontSize: 16,
                        fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                        letterSpacing: 0.5,
                      }}>
                      Close
                    </Text>
                    <View style={{marginLeft: 5}}>
                      <CloseMainIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={WoListImgModalStyles.closeIconbtn(iconSize)}
                      />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => attachmentDownload()}
                style={styles.downloadAttachmentView}>
                <View>
                  <View style={styles.downloadAttachmentContent}>
                    <Text style={styles.downloadAttachmentText}>Download</Text>

                    <DownloadIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      style={EquipmentCannotBeSavedModalStyles.icon2}
                    />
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
        </View>
      </View>
      <AttachmentDeleteModal
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
        TotalAttachmentsFilter={TotalAttachmentsFilter}
        specificStepItem={specificStepItem}
        deleteAttachment={deleteAttachment}
      />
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
    height: 30,
    width: 140,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
  },
  libImage: {height: 15},
  openlibTxt: {
    fontSize: 16,
    color: Colors.black3,
    fontWeight: FontWeight.BOLD,
    letterSpacing: 0.5,
  },
  webview: {flex: 1},
  next: {flex: 1, alignItems: alignProps.FLEXEND},
  video: orientation => ({
    // flex: 1,
    width: '100%',
    // aspectRatio: 16 / 9,
    height:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 90) / 100
        : (WINDOWHEIGHT * 60) / 100,
  }),
  controlsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  videoPlay: iconSize => ({
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    backgroundColor: Colors.white,
  }),
  downloadAttachmentView: {
    height: 30,
    width: '47%',
    borderWidth: 1,
    borderColor: Colors.gray4,
    justifyContent: 'center',
    borderRadius: 8,
    borderBottomWidth: 3,
    backgroundColor: Colors.white,
  },
  downloadAttachmentContent: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  downloadAttachmentText: {
    textAlign: 'center',
    fontSize: 14,
    color: Colors.blue7,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD
  },

});