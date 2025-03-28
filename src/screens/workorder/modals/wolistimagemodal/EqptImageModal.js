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

import Colors from '../../../../utils/Colors';

import {
  PICK_MEDIA,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../../utils/constants';

import {HandleModeChange} from '../../../../utils/OrientationChange';

import {useFontSize} from '../../../../components/FontSizeContext';
import SoundPlayer from 'react-native-sound-player';
import {ReactNativeZoomableView} from '@openspacelabs/react-native-zoomable-view';

const trash = '../../../../assets/Images/trash.png';
const closeImg = '../../../../assets/Images/close.png';
const bookImg = '../../../../assets/Images/bookmark.png';

export const EqptImageModal = ({
  ImageModal,
  handleImage,
  activeObject,
  workOrderAttachments,
  Index,
  handleImageIndex,
}) => {
  const {fontSize, iconSize} = useFontSize();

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

  return (
    <Modal
      animationType={ModalPositions.FADE}
      transparent={true}
      supportedOrientations={['portrait', 'landscape']}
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
                      }}></View>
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
                                : activeObject?.original_path_url?.includes(
                                    'storage',
                                  )
                                ? `file://${activeObject?.original_path_url}`
                                : activeObject?.original_path_url,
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
                      }}></View>
                  </View>
                )}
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
              </View>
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
