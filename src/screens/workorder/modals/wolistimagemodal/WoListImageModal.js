import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import {
  AttachmentDimensions,
  FlexProps,
  IconNames,
  JustifyContentProps,
  ModalPositions,
  alignProps,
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
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../../../utils/constants';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {TOP_TABS_NAVIGATION, LIBRARY} from '../../../../utils/constants';
import MyPDFViewer from '../../../../components/Pdfview';
import FileViewer from 'react-native-file-viewer';
import FastImage from 'react-native-fast-image';
import NetInfo from '@react-native-community/netinfo';

const closeImg = '../../../../assets/Images/close.png';

export const WoListImageModal = ({
  ImageModal,
  handleImage,
  activeObject,
  workOrderAttachments,
  Index,
  handleImageIndex,
  libProps,
  navigation,
}) => {
  console.log(activeObject, 'line49clickedImage');
  const webviewRef = React.useRef(null);
  const [workOrderAttachImage, setWorkOrderAttachImage] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [attachmentsLoaded, setAttachmentsLoaded] = React.useState(false);
  const lastIndex = workOrderAttachments?.length - 1;
  const imageId = activeObject?.id;
  const custNum = activeObject?.customer_id;
  const woId = activeObject?.workorder_id;
  const eqptId =
    activeObject?.equipment_id !== null ? activeObject.equipment_id : 0;
  const user = activeObject?.technician_id;
  const wowf_id =
    activeObject?.workorder_workflow_id || activeObject.woworkflowid;
  const wos_id = activeObject?.workorder_step_id || activeObject.wostepid;

  const getWoAttachments = React.useCallback(async () => {
    setLoading(true);

    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    let res = [];
    if (!isConnected) {
      res = {
        data: {
          attachment: activeObject.Original,
          attachment_name: activeObject.attachment_name,
          attachment_type: activeObject.file_type,
          file_type: activeObject.file_type,
          id: activeObject.id,
        },
      };
      // Handle the case where there is no internet connection

      // You may set an error state or display a message to the user
      setLoading(false);
    } else {
      res = await getWorkorderAttachments(
        imageId,
        wos_id,
        wowf_id,
        custNum,
        woId,
        eqptId,
        user,
      );
    }
    console.log(res, 'line76specificImage');
    setWorkOrderAttachImage(res.data);
    setLoading(false);
  }, [
    activeObject.Original,
    activeObject.attachment_name,
    activeObject.file_type,
    activeObject.id,
    imageId,
    wos_id,
    wowf_id,
    custNum,
    woId,
    eqptId,
    user,
  ]);

  React.useEffect(() => {
    if (handleImage) {
      getWoAttachments();
    }
  }, [getWoAttachments, handleImage]);

  React.useEffect(() => {
    setAttachmentsLoaded(false);
  }, [handleImage]);

  React.useEffect(() => {
    if (!loading) {
      setAttachmentsLoaded(true);
      handleImageIndex(Index);
    }
  }, [loading, Index, handleImageIndex]);

  const handleNext = () => {
    if (Index < lastIndex) {
      handleImageIndex(Index + 1);
    } else {
      Alert.alert('Alert', 'This is the last image.');
    }
  };

  const handlePrevious = () => {
    if (Index > 0) {
      handleImageIndex(Index - 1);
    } else {
      Alert.alert('Alert', 'This is the first image.');
    }
  };

  const showPdfFun = async data => {
    if (data.file_path.includes('.pdf')) {
      SubNavigation({
        to: MyPDFViewer,
        params: {
          uri: data?.thumbnail,
          file_path: data?.file_path,
          attachment_name: data?.attachment_name,
        },
        navigation: navigation,
      });
    } else {
      FileViewer.open(data.file_path)
        .then(() => {})
        .catch(error => {});
    }
  };

  const openLibraryScreen = React.useCallback(async () => {
    await SubNavigation({
      to: TOP_TABS_NAVIGATION,
      screen: LIBRARY,
      params: libProps,
      navigation: navigation,
    });
  }, [libProps, navigation]);

  const onPressOpenLibrary = React.useMemo(
    () => openLibraryScreen,
    [openLibraryScreen],
  );

  const htmlContent = `
  <html lang="en">
  <head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
        body {
          margin: 0;
          padding: 0;
        }
   
        video {
          width: 100%;
          height: 100%;
        }
   
        /* Style the play button */
        video::-webkit-media-controls-play-button {
          background-color: #yourBackgroundColor; /* Set your desired background color */
          border: 1px solid #yourBorderColor; /* Set your desired border color */
          border-radius: 5px; /* Set your desired border radius */
          width: 30px; /* Set your desired width */
          height: 30px; /* Set your desired height */
        }
   
        /* Additional styles for better visibility */
        video::-webkit-media-controls {
          background-color: transparent; /* Set background color for the control bar */
          color: #yourButtonColor; /* Set color for other control buttons */
        }
  </style>
  </head>
  <body>
  <video id="myVideo" controls style="object-fit: contain;">
  <source src="${
    workOrderAttachImage?.attachment
      ? `data:${workOrderAttachImage?.file_type};base64,${workOrderAttachImage?.attachment}`
      : activeObject.thumbnail
  }" type="video/mp4">
        Your browser does not support the video tag.
  </video>
   
      <script>
        document.getElementById('myVideo').addEventListener('loadedmetadata', function() {
          document.getElementById('myVideo').addEventListener('click', function() {
            if (this.requestFullscreen) {
              this.requestFullscreen();
            } else if (this.mozRequestFullScreen) { /* Firefox */
              this.mozRequestFullScreen();
            } else if (this.webkitRequestFullscreen) { /* Chrome, Safari and Opera */
              this.webkitRequestFullscreen();
            } else if (this.msRequestFullscreen) { /* IE/Edge */
              this.msRequestFullscreen();
            }
          });
        });
  </script>
  </body>
  </html>
`;

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleImage}>
        <TouchableOpacity
          onPress={ImageModal}
          style={WoListImgModalStyles.mainView}>
          <TouchableWithoutFeedback>
            <View style={WoListImgModalStyles.modalView}>
              <View style={WoListImgModalStyles.ImageGalleryView}>
                <Text style={WoListImgModalStyles.ImageGallerytxt}>
                  {Strings.IMAGEGALLERY}
                </Text>
                <TouchableOpacity onPress={ImageModal}>
                  <Image
                    source={require(closeImg)}
                    resizeMode={AttachmentDimensions.RESIZEMODE}
                    style={WoListImgModalStyles.closeIcon}
                  />
                </TouchableOpacity>
              </View>
              <View style={WoListImgModalStyles.mainImgView}>
                {loading ? (
                  <Loader />
                ) : (
                  <>
                    <ScrollView
                      horizontal
                      pagingEnabled
                      showsHorizontalScrollIndicator={false}>
                      <View style={styles.container}>
                        {workOrderAttachImage?.file_type?.startsWith(
                          'video/',
                        ) || activeObject?.thumbnail.includes('video/') ? (
                          <View style={styles.videoView}>
                            <View style={styles.webViewStyle}>
                              <WebView
                                source={{html: htmlContent}}
                                style={{flex: 1}}
                                javaScriptEnabled={true}
                                domStorageEnabled={true}
                                allowsFullscreenVideo={true}
                              />
                            </View>
                          </View>
                        ) : workOrderAttachImage?.file_type?.startsWith(
                            'image/',
                          ) || activeObject?.thumbnail.includes('image/') ? (
                          <View style={styles.imageView}>
                            <ImageZoom
                              cropWidth={AttachmentDimensions.WIDTH}
                              cropHeight={AttachmentDimensions.HEIGHT}
                              imageWidth={AttachmentDimensions.WIDTH}
                              imageHeight={AttachmentDimensions.HEIGHT}>
                              <FastImage
                                source={{
                                  priority: FastImage.priority.normal,
                                  uri: workOrderAttachImage?.attachment
                                    ? workOrderAttachImage?.attachment.includes(
                                        'base64',
                                      )
                                      ? workOrderAttachImage?.attachment
                                      : `data:${workOrderAttachImage.file_type};base64,${workOrderAttachImage?.attachment}`
                                    : activeObject.thumbnail.includes('base64')
                                    ? activeObject.thumbnail
                                    : `data:image/jpeg;base64,${activeObject.thumbnail}`,
                                }}
                                resizeMode="contain"
                                style={{
                                  height: AttachmentDimensions.HEIGHT,
                                  width: AttachmentDimensions.WIDTH,
                                }}
                                // defaultSource={require('path/to/placeholderImage.jpg')}
                              />

                              {/* <Image
                                source={{
                                  uri: workOrderAttachImage?.attachment
                                    ? workOrderAttachImage?.attachment
                                    : activeObject.thumbnail,
                                }}
                                resizeMode="contain"
                                style={{
                                  height: AttachmentDimensions.HEIGHT,
                                  width: AttachmentDimensions.WIDTH,
                                }}
                              /> */}
                            </ImageZoom>
                          </View>
                        ) : workOrderAttachImage?.file_type?.startsWith(
                            'audio/mp3',
                          ) ? (
                          <TouchableOpacity>
                            <View style={styles.webViewaudioStyle}>
                              <WebView
                                ref={webviewRef}
                                source={{uri: workOrderAttachImage?.attachment}}
                                injectedJavaScript={`
                                document.getElementsByTagName("audio")[0].removeAttribute("autoplay"); // this one was the key for me!
                            `}
                              />
                            </View>
                          </TouchableOpacity>
                        ) : (
                          <View>
                            <Text>{Strings.UNKNOWNFILE}</Text>
                          </View>
                        )}
                      </View>
                    </ScrollView>
                  </>
                )}
              </View>
              <View style={WoListImgModalStyles.bottomView}>
                {!loading && Index > 0 && attachmentsLoaded && (
                  <View>
                    <TouchableOpacity
                      onPress={handlePrevious}
                      disabled={Index > 0 ? false : true}>
                      {Index > 0 && (
                        <View style={WoListImgModalStyles.opnLibView}>
                          <Icon
                            name={IconNames.CHEVRONBACKOUTLINE}
                            size={IconSizes.MEDIUM}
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
                              size={IconSizes.MEDIUM}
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
                    pressDuration={1000} // Set to your desired duration
                  >
                    <View style={styles.librarysubView}>
                      <Image
                        source={require('../../../../assets/Images/Library.png')}
                        style={styles.libImage}
                      />
                      <Text style={styles.openlibTxt}>
                        {Strings.OPENLIBRARY}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  ''
                )}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
  videoView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  webViewStyle: {
    height: (WINDOWHEIGHT * 40) / 100,
    width: (WINDOWWIDTH * 95) / 100,
    paddingHorizontal: 15,
    marginTop: 30,
  },
  webViewaudioStyle: {
    height: (WINDOWHEIGHT * 40) / 100,
    width: (WINDOWWIDTH * 95) / 100,
    paddingHorizontal: 15,
    marginTop: 30,
  },
  imageView: {
    paddingHorizontal: 18,
    alignItems: alignProps.ITEMSCENTER,
  },
  previousTxt: {
    fontSize: 16,
    color: Colors.black3,
    fontWeight: 'bold',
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
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  next: {flex: 1, alignItems: 'flex-end'},
});
