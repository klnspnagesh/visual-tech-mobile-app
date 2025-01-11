import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  StyleSheet,
  Button,
  Platform,
} from 'react-native';
import {
  Status,
  // TOP_TABS_NAVIGATION,
  EQUIPMENT,
  // LIBRARY,
  MEDIA,
  WORK_FLOW,
  APPLICATIONSLASH,
} from '../../../../utils/constants';
import {
  AttachmentDimensions,
  FlexProps,
  IconNames,
  JustifyContentProps,
  ModalPositions,
  alignProps,
  SearchDimensions,
  FontWeight,
  increaseIconSize,
  FontsFamily,
} from '../../../../utils/Values';
import {getWorkorderAttachments} from '../../../../services/WorkOrderService';
import {WoListImgModalStyles} from './WoListImgModalStyles';
import Strings from '../../../../utils/Strings';
import Loader from '../../../../utils/Loader';
import ImageZoom from 'react-native-image-pan-zoom';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes} from '../../../../utils/Values';
import {WebView} from 'react-native-webview';
import Colors from '../../../../utils/Colors';
import {ReactNativeZoomableView} from '@openspacelabs/react-native-zoomable-view';
import {
  PICK_MEDIA,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../../utils/constants';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {TOP_TABS_NAVIGATION, LIBRARY} from '../../../../utils/constants';
import FastImage from 'react-native-fast-image';
import NetInfo from '@react-native-community/netinfo';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import Video from 'react-native-video';
import {WorkFlowStyles} from '../../../workflow/WorkFlowStyles';
import {useFontSize} from '../../../../components/FontSizeContext';
import SoundPlayer from 'react-native-sound-player';
import {SafeAreaView} from 'react-native-safe-area-context';

const closeImg = '../../../../assets/Images/close.png';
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
}) => {
  const {fontSize, iconSize} = useFontSize();
  const webviewRef = React.useRef(null);
  const [workOrderAttachImage, setWorkOrderAttachImage] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [attachmentsLoaded, setAttachmentsLoaded] = React.useState(false);
  const [isVideoPlay, setIsVideoPlay] = React.useState(false);
  const [showControls, setShowControls] = React.useState(true);
  const controlsTimeout = React.useRef(null);
  const lastIndex = workOrderAttachments?.length - 1;
  const imageId = activeObject?.id;
  const custNum = activeObject?.customer_id;
  const woId = activeObject?.workorder_id;
  const eqptId =
    activeObject?.equipment_id !== null ? activeObject?.equipment_id : 0;
  const user = activeObject?.technician_id;
  const wowf_id =
    activeObject?.workorder_workflow_id || activeObject?.woworkflowid;
  const wos_id = activeObject?.workorder_step_id || activeObject?.wostepid;
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [currentPosition, setCurrentPosition] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  let orientation = HandleModeChange();

  // const getWoAttachments = React.useCallback(async () => {
  //   setLoading(true);

  //   const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  //   let res = [];
  //   if (!isConnected) {
  //     res = {
  //       data: {
  //         attachment: activeObject?.Original,
  //         attachment_name: activeObject?.attachment_name,
  //         attachment_type: activeObject?.file_type,
  //         file_type: activeObject?.file_type,
  //         id: activeObject?.id,
  //       },
  //     };
  //     setLoading(false);
  //   } else {
  //     res = await getWorkorderAttachments(
  //       imageId,
  //       wos_id,
  //       wowf_id,
  //       custNum,
  //       woId,
  //       eqptId,
  //       user,
  //     );
  //   }
  //   setWorkOrderAttachImage(res.data);

  //   setLoading(false);
  // }, [
  //   activeObject?.Original,
  //   activeObject?.attachment_name,
  //   activeObject?.file_type,
  //   activeObject?.id,
  //   imageId,
  //   wos_id,
  //   wowf_id,
  //   custNum,
  //   woId,
  //   eqptId,
  //   user,
  // ]);

  React.useEffect(() => {
    if (handleImage) {
      setAttachmentsLoaded(false);
      setLoading(false);
    }
  }, [handleImage]);

  // React.useEffect(() => {

  // }, [handleImage]);

  React.useEffect(() => {
    if (!loading) {
      setAttachmentsLoaded(true);
      handleImageIndex(Index);
    }
    return SoundPlayer.stop();
  }, [loading, Index, handleImageIndex]);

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

  // const openLibraryScreen = React.useCallback(async () => {
  //   await SubNavigation({
  //     to: TOP_TABS_NAVIGATION,
  //     screen: LIBRARY,
  //     params: libProps,
  //     navigation: navigation,
  //   });
  // }, [libProps, navigation]);

  // const onPressOpenLibrary = React.useMemo(
  //   () => openLibraryScreen,
  //   [openLibraryScreen],
  // );

  //   const htmlContent = `
  //   <html lang="en">
  //   <head>
  //   <meta charset="UTF-8">
  //   <meta name="viewport" content="width=device-width, initial-scale=1.0">
  //   <style>
  //         body {
  //           margin: 0;
  //           padding: 0;
  //         }

  //         video {
  //           width: 100%;
  //           height: 100%;
  //         }

  //         /* Style the play button */
  //         video::-webkit-media-controls-play-button {
  //           background-color: #yourBackgroundColor; /* Set your desired background color */
  //           border: 1px solid #yourBorderColor; /* Set your desired border color */
  //           border-radius: 5px; /* Set your desired border radius */
  //           width: 30px; /* Set your desired width */
  //           height: 30px; /* Set your desired height */
  //         }

  //         /* Additional styles for better visibility */
  //         video::-webkit-media-controls {
  //           background-color: transparent; /* Set background color for the control bar */
  //           color: #yourButtonColor; /* Set color for other control buttons */
  //         }
  //   </style>
  //   </head>
  //   <body>
  //   <video id="myVideo" controls style="object-fit: contain;">
  //   <source src="${
  //     activeObject?.original_file_path?.includes('storage')
  //       ? `file://${activeObject?.original_file_path}`
  //       : activeObject?.original_file_path
  //   }" type="video/mp4">
  //         Your browser does not support the video tag.
  //   </video>

  //       <script>
  //         document.getElementById('myVideo').addEventListener('loadedmetadata', function() {
  //           document.getElementById('myVideo').addEventListener('click', function() {
  //             if (this.requestFullscreen) {
  //               this.requestFullscreen();
  //             } else if (this.mozRequestFullScreen) { /* Firefox */
  //               this.mozRequestFullScreen();
  //             } else if (this.webkitRequestFullscreen) { /* Chrome, Safari and Opera */
  //               this.webkitRequestFullscreen();
  //             } else if (this.msRequestFullscreen) { /* IE/Edge */
  //               this.msRequestFullscreen();
  //             }
  //           });
  //         });
  //   </script>
  //   </body>
  //   </html>
  // `;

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

  const playSound = async () => {
    try {
      if (activeObject?.original_file_path) {
        SoundPlayer.playUrl(activeObject?.original_file_path);
      }
    } catch (error) {
      console.error('Error playing sound:', error);
    }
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

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      // propagateSwipe={true}
      visible={handleImage}>
      <SafeAreaView
        style={{flex: 1, marginTop: Platform.OS === 'ios' ? 40 : 0}}>
        <View
          style={{
            flex: 1,
            backgroundColor: 'white',
            // backgroundColor: 'orange',
          }}>
          <View
            style={{
              flex: 1,
              // backgroundColor: 'red',
              width:
                orientation === Varaitions.LANDSCAPE
                  ? (WINDOWHEIGHT * 90) / 100
                  : WINDOWWIDTH,
              // height: WINDOWHEIGHT,
            }}>
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                justifyContent: 'space-between',
              }}>
              <View style={{padding: 10}}>
                <Text style={WoListImgModalStyles.ImageGallerytxt(fontSize)}>
                  {Strings.IMAGEGALLERY}
                </Text>
              </View>

              <TouchableOpacity onPress={ImageModal}>
                <View style={{padding: 10}}>
                  <Image
                    source={require(closeImg)}
                    resizeMode={AttachmentDimensions.RESIZEMODE}
                    style={WoListImgModalStyles.closeIcon(iconSize)}
                  />
                </View>
              </TouchableOpacity>
            </View>

            {/* <TouchableOpacity onPress={ImageModal}>
            <Image
              source={require(closeImg)}
              resizeMode={AttachmentDimensions.RESIZEMODE}
              style={WoListImgModalStyles.closeIcon(iconSize)}
            />
          </TouchableOpacity> */}
          </View>
          <View style={WoListImgModalStyles.mainView}>
            <View>
              <View
                style={{
                  flex: 1,
                  // backgroundColor: 'green',
                  // height: (WINDOWHEIGHT * 30) / 100,
                }}>
                <View style={WoListImgModalStyles.mainImgView}>
                  {loading ? (
                    <Loader />
                  ) : (
                    <>
                      {workOrderAttachImage?.file_type?.startsWith(
                        PICK_MEDIA.VIDEO,
                      ) ||
                      activeObject?.file_type?.includes(PICK_MEDIA.VIDEO) ? (
                        <View
                          style={{
                            flex: 1,
                            marginBottom: (WINDOWHEIGHT * 30) / 100,
                            // height:
                            //   orientation === Varaitions.LANDSCAPE
                            //     ? '100%'
                            //     : WINDOWHEIGHT,
                            // width: WINDOWWIDTH,

                            // alignSelf: 'center',
                            justifyContent: 'center',
                          }}>
                          <View style={styles.webViewStyle(orientation)}>
                            <Video
                              source={{
                                uri: activeObject?.original_file_path,
                              }}
                              style={styles.video}
                              resizeMode={'contain'}
                              controls={false}
                              paused={isVideoPlay}
                              onTouchStart={onVideoTouch}
                            />

                            {showControls && (
                              <View style={styles.controlsContainer}>
                                {/* Your custom video controls */}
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
                                {/* Add other controls as needed */}
                              </View>
                            )}
                          </View>
                        </View>
                      ) : workOrderAttachImage?.file_type?.startsWith(
                          PICK_MEDIA.IMAGE,
                        ) ||
                        activeObject?.file_type?.includes(PICK_MEDIA.IMAGE) ? (
                        // <View
                        //   style={{
                        //     flex: 1,
                        //   }}>
                        <View
                          style={{
                            flex: 1,
                            position: 'relative',
                            flexDirection: 'row',
                            // justifyContent: 'space-between',
                            // alignItems: 'center',
                          }}>
                          <View
                            style={{
                              position: 'absolute',
                              zIndex: 1,
                              // top: '50%',
                              left: '2%',
                            }}>
                            {Index > 0 && (
                              <TouchableOpacity
                                hitSlop={{
                                  top: 30,
                                  bottom: 30,
                                  left: 30,
                                  right: 30,
                                }}
                                onPress={handlePrevious}
                                style={{
                                  color: 'white',
                                  height: 30,
                                  width: 30,
                                  // position: 'absolute',
                                  borderRadius: 15,
                                  backgroundColor: Colors.gray9,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  // zIndex: 1,
                                }}>
                                <Icon
                                  name={IconNames.CHEVRONBACKOUTLINE}
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  style={WoListImgModalStyles.iconStyle}
                                  color={Colors.white}
                                />
                              </TouchableOpacity>
                            )}
                          </View>
                          {/* <View>
                          <Image
                            source={require('../../../../assets/Images/AttachImg.png')}
                            style={WorkFlowStyles.titleAttachImgView}
                          />
                        </View> */}
                          <View
                            style={{
                              // height:
                              //   orientation === Varaitions.LANDSCAPE
                              //     ? '100%'
                              //     : '60%',
                              // width: '100%',
                              alignSelf: 'center',
                              justifyContent: 'center',
                              // position: 'relative',
                            }}>
                            {/* <ImageZoom
                          cropWidth={'100%'}
                          cropHeight={'100%'}
                          imageWidth={'100%'}
                          imageHeight={'100%'}
                          centerOn={{x: 45, y: 0, scale: 1, duration: 0}}> */}

                            <View
                              style={{
                                // borderWidth: 5,
                                // flexShrink: 1,
                                height:
                                  orientation === Varaitions.LANDSCAPE
                                    ? (WINDOWHEIGHT * 30) / 100
                                    : (WINDOWHEIGHT * 90) / 100,
                                width:
                                  orientation === Varaitions.LANDSCAPE
                                    ? (WINDOWWIDTH * 90) / 100
                                    : WINDOWWIDTH,
                                justifyContent: 'center',
                                alignItems: 'center',
                              }}>
                              <ReactNativeZoomableView
                                maxZoom={30}
                                // Give these to the zoomable view so it can apply the boundaries around the actual content.
                                // Need to make sure the content is actually centered and the width and height are
                                // dimensions when it's rendered naturally. Not the intrinsic size.
                                // For example, an image with an intrinsic size of 400x200 will be rendered as 300x150 in this case.
                                // Therefore, we'll feed the zoomable view the 300x150 size.
                                contentWidth={310}
                                contentHeight={500}>
                                <FastImage
                                  source={{
                                    priority: FastImage.priority.normal,
                                    uri: activeObject?.original_file_path?.includes(
                                      'storage',
                                    )
                                      ? `file://${activeObject?.original_file_path}`
                                      : activeObject?.original_file_path,

                                    //   activeObject?.thumbnail?.includes(
                                    //     Strings.BASE64,
                                    //   )
                                    // ? activeObject?.file_path
                                    // : `data:${activeObject?.file_type};base64,${activeObject?.thumbnail}`,
                                  }}
                                  resizeMode={
                                    AttachmentDimensions.AttachmentDimensions
                                  }
                                  style={{
                                    height:
                                      orientation === Varaitions.LANDSCAPE
                                        ? '100%'
                                        : WINDOWHEIGHT,
                                    width: WINDOWWIDTH,

                                    alignSelf: 'center',
                                    justifyContent: 'center',
                                    transform: [
                                      {
                                        rotate:
                                          activeObject?.attachment_name?.includes(
                                            'undefined',
                                          ) ||
                                          activeObject?.attachment_name?.includes(
                                            'Screenshot',
                                          )
                                            ? '0deg'
                                            : '0deg',
                                      },
                                    ],
                                  }}
                                />
                              </ReactNativeZoomableView>
                            </View>

                            {/* </ImageZoom> */}
                          </View>

                          <View
                            style={{
                              position: 'absolute',
                              zIndex: 1,
                              // top: '50%',
                              left: '90%',
                            }}>
                            {Index < lastIndex && (
                              <TouchableOpacity
                                hitSlop={{
                                  top: 30,
                                  bottom: 30,
                                  left: 30,
                                  right: 30,
                                }}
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
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  style={WoListImgModalStyles.iconStyle}
                                  color={Colors.white}
                                />
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      ) : // </View>
                      workOrderAttachImage?.file_type?.startsWith(
                          PICK_MEDIA.AUDIOMP3,
                        ) ||
                        activeObject?.file_type?.includes(
                          PICK_MEDIA.AUDIOMP3,
                        ) ? (
                        <View style={styles.webViewaudioStyle(orientation)}>
                          <View style={styles.audiocontainer(orientation)}>
                            <View style={styles.controls}>
                              <TouchableOpacity
                                onPress={playPauseToggle}
                                style={styles.controlButton}
                                hitSlop={{
                                  top: 30,
                                  bottom: 30,
                                  left: 30,
                                  right: 30,
                                }}>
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
                    borderColor: 'black',
                    justifyContent: 'center',
                    borderRadius: 8,
                    backgroundColor: '#e9ebec',
                  }}>
                  <View>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'center',
                      }}>
                      <Image
                        source={require(closeImg)}
                        resizeMode={AttachmentDimensions.RESIZEMODE}
                        style={WoListImgModalStyles.closeIconbtn(iconSize)}
                      />
                      <Text
                        style={{
                          textAlign: 'center',
                          fontSize: 15,
                          fontFamily: FontsFamily.SOFIAPROMEDIUM,
                          letterSpacing: 0.5,
                        }}>
                        Close
                      </Text>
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
                          // customerDesc: item?.Customer?.description
                          //   ? item?.Customer?.description
                          //   : '',
                          jobStatus: libProps?.jobStatus,
                          // cookies: params?.cookies,
                          // attachment: item?.attachments,
                          // woObject: item,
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

              {/* <View style={WoListImgModalStyles.bottomView}>
              {!loading && Index > 0 && attachmentsLoaded && (
                <View>
                  <TouchableOpacity
                    onPress={handlePrevious}
                    disabled={Index > 0 ? false : true}>
                    {Index > 0 && (
                      <View style={WoListImgModalStyles.opnLibView}>
                        <Icon
                          name={IconNames.CHEVRONBACKOUTLINE}
                          size={increaseIconSize(IconSizes.MEDIUM,iconSize)}
                          style={WoListImgModalStyles.iconStyle}
                        />
                        <Text style={styles.previousTxt}>
                          {Strings.PREVIOUS}
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              )}
 
              {!loading && Index < lastIndex && attachmentsLoaded && (
                <View style={styles.next}>
                  <TouchableOpacity onPress={handleNext}>
                    {Index < lastIndex && (
                      <View style={WoListImgModalStyles.opnLibView}>
                        <Text style={styles.previousTxt}>{Strings.NEXT}</Text>
                        <View style={styles.forwardIcon}>
                          <Icon
                            name={IconNames.CHEVRONFORWARD}
                            size={increaseIconSize(IconSizes.MEDIUM,iconSize)}
                            style={WoListImgModalStyles.iconStyle}
                          />
                        </View>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </View>
            <View style={styles.libMainView}>
              {libProps ? (
                <TouchableOpacity
                  onPress={onPressOpenLibrary}
                  pressDuration={1000}>
                  <View style={styles.librarysubView}>
                    <Image
                      source={require('../../../../assets/Images/Library.png')}
                      style={styles.libImage}
                    />
                    <Text style={styles.openlibTxt}>{Strings.OPENLIBRARY}</Text>
                  </View>
                </TouchableOpacity>
              ) : (
                ''
              )}
            </View> */}
            </View>
          </View>
        </View>
      </SafeAreaView>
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
  videoView: {
    // flex: 1,
    // justifyContent: JustifyContentProps.CONTENTCENTER,
    // alignItems: alignProps.ITEMSCENTER,
  },
  webViewStyle: orientation => ({
    height:
      orientation === Varaitions.LANDSCAPE ? '100%' : (WINDOWHEIGHT * 60) / 100,
    width: WINDOWWIDTH,
    justifyContent: 'center',
    alignItems: 'center',
    // paddingHorizontal: 15,
    // marginTop: 30,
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
    // marginTop: 30,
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
    width: '100%', // Make the video fill the container horizontally
    aspectRatio: 16 / 9,
    height: '100%',
    // justifyContent: 'center',
    // alignItems: 'center',
    // zIndex: 1, // Adjust aspect ratio as per your video aspect ratio
    // Add any other styles you need for the video container
  },
  controlsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent', // Make controls container transparent so it doesn't block video
  },
  videoPlay: iconSize => ({
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    height: increaseIconSize(IconSizes.LARGE, iconSize),
  }),
});
