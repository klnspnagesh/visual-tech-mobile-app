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
} from 'react-native';
import {
  AttachmentDimensions,
  FlexProps,
  IconNames,
  JustifyContentProps,
  ModalPositions,
  alignProps,
  FontWeight,
  increaseIconSize,
  FontsFamily,
  IconSizes,
} from '../../../../utils/Values';
import {WoListImgModalStyles} from './WoListImgModalStyles';
import Strings from '../../../../utils/Strings';
import Loader from '../../../../utils/Loader';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../utils/Colors';
import {ReactNativeZoomableView} from '@openspacelabs/react-native-zoomable-view';
import {
  PICK_MEDIA,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  MEDIA,
  TOP_TABS_NAVIGATION,
} from '../../../../utils/constants';
import RNFS from 'react-native-fs';
import CameraRoll from '@react-native-camera-roll/camera-roll';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import Video from 'react-native-video';
import {useFontSize} from '../../../../components/FontSizeContext';
import SoundPlayer from 'react-native-sound-player';
import {ProgressBar} from '@react-native-community/progress-bar-android';
import {EquipmentCannotBeSavedModalStyles} from '../../../equipment/modals/EquipmentCannotBeSavedModalStyles';
import Toast from '../../../../utils/Toast';
import {PixelRatio} from 'react-native';
const closeImg = '../../../../assets/Images/CloseOverlay.png';

import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';
import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import DownloadIcon from '../../../../assets/Images/download.svg';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';

const bookImg = '../../../../assets/Images/bookmark.png';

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
}) => {
  const {fontSize, iconSize} = useFontSize();

  const [workOrderAttachImage, setWorkOrderAttachImage] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [attachmentsLoaded, setAttachmentsLoaded] = React.useState(false);
  const [isVideoPlay, setIsVideoPlay] = React.useState(false);
  const [showControls, setShowControls] = React.useState(true);
  const controlsTimeout = React.useRef(null);
  const lastIndex = workOrderAttachments?.length - 1;
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [BackButton, setBackButton] = React.useState(false);
  const [NextButton, setNextButton] = React.useState(false);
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
      setAttachmentsLoaded(false);
      setLoading(false);
    }
  }, [handleImage]);

  React.useEffect(() => {
    if (!loading) {
      setAttachmentsLoaded(true);
      if (
        workOrderAttachments[Index]?.file_type.includes(PICK_MEDIA.IMAGE) ||
        workOrderAttachments[Index]?.file_type.includes(PICK_MEDIA.VIDEO)
      ) {
        handleImageIndex(Index);
      } else {
        if (NextButton) {
          handleImageIndex(Index + 1);
        } else if (BackButton) {
          handleImageIndex(Index - 1);
        }
      }
    }
    return SoundPlayer.stop();
  }, [loading, Index, handleImageIndex]);

  const handleNext = () => {
    setNextButton(true);
    setBackButton(false);
    if (Index < lastIndex) {
      handleImageIndex(Index + 1);
    }
  };

  const handlePrevious = () => {
    setBackButton(true);
    setNextButton(false);
    if (Index > 0) {
      handleImageIndex(Index - 1);
    }
  };

  const videoPlayFun = () => {
    setIsVideoPlay(!isVideoPlay);
    setShowControls(true);
    clearTimeout(controlsTimeout.current);
    if (isVideoPlay) {
      // If video is played, hide controls after 5 seconds
      controlsTimeout.current = setTimeout(() => {
        setShowControls(false);
      }, 1000);
    }
  };
  const onVideoTouch = () => {
    setShowControls(true);
    clearTimeout(controlsTimeout.current);
    // Reset timeout to hide controls after 5 seconds
    controlsTimeout.current = setTimeout(() => {
      setShowControls(false);
    }, 5000);
  };

  React.useEffect(() => {
    const onFinishedPlayingSubscription = SoundPlayer.addEventListener(
      'FinishedPlaying',
      () => {
        setIsPlaying(false);
      },
    );

    return () => {
      onFinishedPlayingSubscription.remove();
    };
  }, []);

  React.useEffect(() => {
    let interval;
    if (isPlaying) {
      interval = setInterval(async () => {
        try {
          const info = await SoundPlayer.getInfo();

          setCurrentPosition(Math.round(info.currentTime));
          setDuration(Math.round(info.duration));
        } catch (e) {}
      }, 1000);
    } else {
      clearInterval(interval);
    }

    return () => clearInterval(interval);
  }, [isPlaying]);

  const playPauseToggle = () => {
    if (isPlaying) {
      SoundPlayer.pause();
    } else {
      SoundPlayer.playUrl(activeObject?.original_file_path);
    }
    setIsPlaying(!isPlaying);
  };

  const progress = duration > 0 ? currentPosition / duration : 0;

  const requestStoragePermission = async () => {
    try {
      if (Platform.OS === 'android') {
        if (Platform.Version >= 33) {
          // Android 13+ (Scoped Storage)
          const readImages = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
          );
          const readVideos = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
          );

          if (
            readImages === PermissionsAndroid.RESULTS.GRANTED ||
            readVideos === PermissionsAndroid.RESULTS.GRANTED
          ) {
            return true;
          } else {
            showToast(
              'Permission Denied, This app needs permission to access media files.',
            );
            return false;
          }
        } else {
          // Android 12 and below
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
          );

          if (granted === PermissionsAndroid.RESULTS.GRANTED) {
            return true;
          } else {
            showToast(
              'Permission Required, Please grant storage access to download files.',
            );
            return false;
          }
        }
      }
    } catch (error) {
      return false;
    }
  };

  const refreshGalleryAndroid = filePath => {
    const {MediaScannerConnection} = NativeModules;
    if (MediaScannerConnection) {
      MediaScannerConnection.scanFile(filePath, 'image/*');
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
  const showToast = message => {
    setToastMessage(message);
    setToastVisible(true);
    setTimeout(() => {
      setToastVisible(false);
    }, 3000);
  };
  const attachmentDownload = async () => {
    try {
      if (!activeObject?.original_file_path) {
        showToast('Error, No file to download');
        return;
      }

      let fileUri = activeObject.original_file_path;

      if (!fileUri.startsWith('file://')) {
        fileUri = `file://${fileUri}`;
      }

      // Check if the source file exists
      const sourceFileExists = await RNFS.exists(fileUri);
      if (!sourceFileExists) {
        showToast('Error, Source file does not exist.');
        return;
      }
      const currentTime = new Date().getTime();
      const fileExtension = fileUri.split('.').pop();
      const fileName =
        activeObject.attachment_name ||
        `downloaded_file_${currentTime}.${fileExtension}`;

      const androidBasePath = `${RNFS.ExternalStorageDirectoryPath}/Download`;
      const iosBasePath = RNFS.DocumentDirectoryPath;
      const basePath =
        Platform.OS === 'android' ? androidBasePath : iosBasePath;

      // Ensure directory exists
      await RNFS.mkdir(basePath).catch({});

      // Generate a unique file path to avoid overwriting
      const downloadPath = await getUniqueFilePath(basePath, fileName);

      // Request storage permission
      const hasPermission = await requestStoragePermission();
      if (!hasPermission) {
        return;
      }

      try {
        const fileContent = await RNFS.readFile(fileUri, 'base64');
        await RNFS.writeFile(downloadPath, fileContent, 'base64');
      } catch (writeError) {
        showToast(`Error, Failed to write file: ${writeError.message}`);
        return;
      }

      // Verify the new file
      if (await RNFS.exists(downloadPath)) {
        if (Platform.OS === 'android') {
          showToast(`Success, File saved as ${downloadPath.split('/').pop()}`);
        } else {
          await CameraRoll.save(downloadPath, {
            type: fileExtension.includes('jpg') ? 'photo' : 'video',
          });
          showToast('Success, File saved to Photos!');
        }
      } else {
        showToast('Error, Failed to save the file.');
      }
    } catch (error) {
      showToast(
        `Error, Something went wrong while downloading: ${error.message}`,
      );
    }
  };

  const iconSizeValue = increaseIconSize(22, iconSize);
  return (
    <Modal
      animationType={ModalPositions.FADE}
      transparent={true}
      visible={handleImage}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'white',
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

              <View style={WoListImgModalStyles.buttonRow}>
                {/* Delete Button */}
                {typeof HandleAttachmentDeleteModal === 'function' && (
                  <TouchableOpacity
                    style={WoListImgModalStyles.padding}
                    onPress={() => HandleAttachmentDeleteModal(activeObject)}>
                    <Icon
                      name={IconNames.TRASH}
                      size={increaseIconSize(IconSizes.SMALL, iconSize)}
                      style={WoListImgModalStyles.iconStyle}
                    />
                  </TouchableOpacity>
                )}

                {/* Close Button */}
                <TouchableOpacity
                  style={WoListImgModalStyles.padding}
                  onPress={ImageModal}>
                  <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
        <View style={WoListImgModalStyles.mainView}>
          <View>
            <View
              style={{
                flex: 1,
              }}>
              <View style={WoListImgModalStyles.mainImgView}>
                {loading ? (
                  <Loader />
                ) : (
                  <>
                    <View
                      style={{
                        position: 'absolute',
                        zIndex: 1,
                        left: '2%',
                      }}>
                      {Index > 0 && (
                        <TouchableOpacity
                          onPress={handlePrevious}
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
                            name={IconNames.CHEVRONBACKOUTLINE}
                            size={increaseIconSize(IconSizes.LARGE, iconSize)}
                            style={WoListImgModalStyles.iconStyle}
                            color={Colors.white}
                          />
                        </TouchableOpacity>
                      )}
                    </View>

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
                        }}>
                        <View style={styles.webViewStyle(orientation)}>
                          <Video
                            ref={videoRef}
                            source={{
                              uri: activeObject?.original_file_path
                                ? activeObject?.original_file_path
                                : activeObject?.original_path_url,
                            }}
                            style={styles.video}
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
                              // backgroundColor: 'red',
                            }}>
                            {/* <ReactNativeZoomableView
                              key={
                                activeObject?.id || activeObject?.attachment_id
                              }
                              maxZoom={30}
                              contentWidth={PixelRatio.getPixelSizeForLayoutSize(
                                300,
                              )}
                              contentHeight={500}>
                              <Image
                                source={{
                                  uri: activeObject?.original_file_path
                                    ? activeObject?.original_file_path?.includes(
                                        'storage',
                                      )
                                      ? `file://${activeObject?.original_file_path}`
                                      : activeObject?.original_file_path
                                    : activeObject?.thumbnail?.includes(
                                        Strings.BASE64,
                                      )
                                    ? activeObject?.thumbnail
                                    : `data:${activeObject?.file_type};base64,${activeObject?.thumbnail}`,
                                  cache: 'immutable',
                                }}
                                style={{
                                  // flex: 1,
                                  resizeMode: 'contain',
                                  height:
                                    orientation === Varaitions.LANDSCAPE
                                      ? '100%'
                                      : '60%',
                                  width:
                                    orientation === Varaitions.LANDSCAPE
                                      ? (WINDOWWIDTH * 90) / 100
                                      : PixelRatio.getPixelSizeForLayoutSize(
                                          240,
                                        ),

                                  alignSelf: 'center',
                                  justifyContent: 'center',
                                }}
                              />
                            </ReactNativeZoomableView> */}

                            <ReactNativeZoomableView
                              key={
                                MathTruncHandler(activeObject?.id) || MathTruncHandler(activeObject?.attachment_id)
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
                                  cache: 'immutable',
                                }}
                                style={{
                                  resizeMode: 'contain',
                                  width: imageWidth,
                                  height: imageHeight,
                                  alignSelf: 'center',
                                  justifyContent: 'center',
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
                </View>
              </TouchableOpacity>
              {mediaButtonFlag === true ? (
                <TouchableOpacity
                  style={{
                    height: 30,
                    width: '47%',
                    borderWidth: 1,
                    borderColor: 'black',
                    justifyContent: 'center',
                    borderRadius: 8,
                    backgroundColor: '#e9ebec',
                  }}
                  onPress={() => {
                    SubNavigation({
                      to: TOP_TABS_NAVIGATION,
                      params: {
                        sono: libProps?.sono,
                        interfacenumber: libProps?.sono,
                        custNo: libProps?.custNo,
                        customerName: libProps?.customerName,
                        jobStatus: libProps?.jobStatus,
                        screen: MEDIA,
                      },
                      navigation: navigation,
                    });
                  }}>
                  <View>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'center',
                      }}>
                      <Image
                        source={require(bookImg)}
                        resizeMode={AttachmentDimensions.RESIZEMODE}
                        style={WoListImgModalStyles.bookIconbtn(iconSize)}
                      />
                      <Text
                        style={{
                          textAlign: 'center',
                          fontSize: 15,
                          fontFamily: FontsFamily.SOFIAPROMEDIUM,
                          letterSpacing: 0.5,
                        }}>
                        Open Media Center
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ) : (
                ''
              )}
            </View>
          </View>
        </View>
      </View>
      <Toast visible={toastVisible} message={toastMessage} />
    </Modal>
  );
};

const styles = StyleSheet.create({
  audiocontainer: orientation => ({
    width: '100%',
    height: orientation === Varaitions.LANDSCAPE ? '80%' : '50%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#282c34',
  }),
  title: {
    fontSize: 24,
    color: '#fff',
    marginBottom: 20,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    zIndex: 1,
  },
  controlButton: {
    marginHorizontal: 20,
  },
  progressView: {
    flex: 1,
    width: '90%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginVertical: 10,
  },
  progressBar: {
    width: '90%',
    height: 10,
  },
  time: {
    fontSize: 18,
    color: '#fff',
  },
  container: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
  },
  videoView: {},
  webViewStyle: orientation => ({
    height:
      orientation === Varaitions.LANDSCAPE ? '100%' : (WINDOWHEIGHT * 60) / 100,
    width: WINDOWWIDTH,
    justifyContent: 'center',
    alignItems: 'center',
  }),
  webViewaudioStyle: orientation => ({
    height:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWWIDTH * 70) / 100
        : (WINDOWHEIGHT * 80) / 100,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 40) / 100
        : (WINDOWWIDTH * 95) / 100,
    paddingHorizontal: 15,
    justifyContent: 'center',
    alignSelf: 'center',
  }),
  imageView: {
    paddingHorizontal: 18,
    alignItems: alignProps.ITEMSCENTER,
  },
  previousTxt: {
    fontSize: 16,
    color: Colors.black3,
    fontWeight: FontWeight.BOLD,
    letterSpacing: 0.5,
  },
  forwardIcon: {marginTop: 2},
  libMainView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginBottom: 10,
  },
  librarysubView: {
    flexDirection: FlexProps.DIRECTIONROW,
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
  video: {
    flex: 1,
    width: '100%',
    aspectRatio: 16 / 9,
    height: '100%',
  },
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
    fontSize: 15,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    letterSpacing: 0.5,
  },
});
