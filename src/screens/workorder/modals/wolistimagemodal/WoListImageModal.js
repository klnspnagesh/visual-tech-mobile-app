import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Image,
  StyleSheet,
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
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import Video from 'react-native-video';
import {useFontSize} from '../../../../components/FontSizeContext';
import SoundPlayer from 'react-native-sound-player';
import {ProgressBar} from '@react-native-community/progress-bar-android';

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

  const orientation = HandleModeChange();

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

  console.log(activeObject, 'jhghgfhg');

  return (
    <Modal
      animationType={ModalPositions.FADE}
      transparent={true}
      // propagateSwipe={true}
      visible={handleImage}>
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
                    ) || activeObject?.file_type?.includes(PICK_MEDIA.VIDEO) ? (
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
                              uri: activeObject?.original_file_path
                                ? activeObject?.original_file_path
                                : activeObject?.original_path_url,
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
                              <Image
                                source={{
                                  uri: activeObject?.thumbnail
                                    ? activeObject?.thumbnail?.includes(
                                        Strings.BASE64,
                                      )
                                      ? activeObject?.thumbnail
                                      : `data:${activeObject?.file_type};base64,${activeObject?.thumbnail}`
                                    : activeObject?.original_file_path?.includes(
                                        'storage',
                                      )
                                    ? `file://${activeObject?.original_file_path}`
                                    : activeObject?.original_file_path,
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
              {/* <TouchableOpacity
                onPress={()=>attachmentsDelete()}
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
                      alignItems: 'center',
                    }}>
                    <Icon
                      name={IconNames.TRASH}
                      size={IconSizes.VERYSMALL}
                      style={EquipmentCannotBeSavedModalStyles.icon2}
                    />
                    <Text
                      style={{
                        textAlign: 'center',
                        fontSize: 15,
                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        letterSpacing: 0.5,
                      }}>
                      Delete
                    </Text>
                  </View>
                </View>
              </TouchableOpacity> */}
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
          </View>
        </View>
      </View>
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
  }),
});
