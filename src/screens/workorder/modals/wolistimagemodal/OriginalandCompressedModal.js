import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  ScrollView,
  StyleSheet,
} from 'react-native';
import {
  AttachmentDimensions,
  FlexProps,
  FontWeight,
  JustifyContentProps,
  ModalPositions,
  alignProps,
} from '../../../../utils/Values';
import {getWorkorderAttachments} from '../../../../services/WorkOrderService';
import {WoListImgModalStyles} from './WoListImgModalStyles';
import Strings from '../../../../utils/Strings';
import Loader from '../../../../utils/Loader';
import ImageZoom from 'react-native-image-pan-zoom';
import {WebView} from 'react-native-webview';
import Colors from '../../../../utils/Colors';
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../../../utils/constants';

import RNFetchBlob from 'rn-fetch-blob';

const closeImg = '../../../../assets/Images/close.png';

export const OriginalandCompressedModal = ({
  ImageModal,
  handleImage,
  activeObject,
  workOrderAttachments,
  Index,
  handleImageIndex,
  libProps,
  navigation,
}) => {
  const webviewRef = React.useRef(null);
  const [workOrderAttachImage, setWorkOrderAttachImage] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [setAttachmentsLoaded] = React.useState(false);
  const [originalFileMB, setOriginalFileMB] = React.useState(0);
  const [compressedFileMB, setCompressedFileMB] = React.useState(0);
  // const lastIndex = workOrderAttachments?.length - 1;
  const imageId = activeObject?.id;
  const custNum = activeObject?.customer_id;
  const woId = activeObject?.workorder_id;
  const eqptId =
    activeObject?.equipment_id !== null ? activeObject.equipment_id : 0;
  const user = activeObject?.technician_id;
  const wowf_id =
    activeObject?.workorder_workflow_id || activeObject.woworkflowid;
  const wos_id = activeObject?.workorder_step_id || activeObject.wostepid;
  const getImageSizes = React.useCallback(async () => {
    const Original_URLPath = await RNFetchBlob.base64.decode(
      activeObject?.thumbnail_original.split(',').pop(),
    );
    const Compressed_URLPath = await RNFetchBlob.base64.decode(
      activeObject?.thumbnail.split(',').pop(),
    );
    const Original_SizeMB = Original_URLPath.length / (1024 * 1024);
    setOriginalFileMB(Original_SizeMB);
    const Compressed_SizeMB = Compressed_URLPath.length / (1024 * 1024);
    setCompressedFileMB(Compressed_SizeMB);
  }, [activeObject.thumbnail, activeObject.thumbnail_original]);

  const getWoAttachments = React.useCallback(async () => {
    setLoading(true);
    const res = await getWorkorderAttachments(
      imageId,
      wos_id,
      wowf_id,
      custNum,
      woId,
      eqptId,
      user,
    );
    setWorkOrderAttachImage(res.data);
    setLoading(false);
  }, [imageId, custNum, woId, eqptId, user, wowf_id, wos_id]);

  React.useEffect(() => {
    if (handleImage) {
      getWoAttachments();
    }
  }, [getWoAttachments, handleImage]);

  React.useEffect(() => {
    getImageSizes();
  }, [getImageSizes]);

  React.useEffect(() => {
    setAttachmentsLoaded(false);
  }, [handleImage, setAttachmentsLoaded]);

  React.useEffect(() => {
    if (!loading) {
      setAttachmentsLoaded(true);
      handleImageIndex(Index);
    }
  }, [loading, Index, handleImageIndex, setAttachmentsLoaded]);

  // const openLibraryScreen = React.useCallback(async () => {
  //   await SubNavigation({
  //     to: TOP_TABS_NAVIGATION,
  //     screen: LIBRARY,
  //     params: libProps,
  //     navigation: navigation,
  //   });
  // }, [libProps, navigation]);

  const htmlCompressedContent = `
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
      ? workOrderAttachImage?.attachment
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

  const htmlOriginalContent = `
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
      ? workOrderAttachImage?.attachment
      : activeObject.thumbnail_original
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
            <View style={WoListImgModalStyles.CompressedmodalView}>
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
                          <ScrollView>
                            <View>
                              <View style={styles.webViewStyle}>
                                <WebView
                                  source={{html: htmlOriginalContent}}
                                  style={styles.flexStyle}
                                  javaScriptEnabled={true}
                                  domStorageEnabled={true}
                                  allowsFullscreenVideo={true}
                                />
                                <View style={styles.originalView}>
                                  <Text style={{fontWeight: FontWeight.BOLD}}>
                                    Original
                                  </Text>
                                  <Text style={styles.compressed}>
                                    {activeObject.filename.split('.').pop()}
                                  </Text>
                                  <Text style={styles.compressed}>
                                    {originalFileMB.toFixed(2)}mb
                                  </Text>
                                </View>
                              </View>

                              <View style={styles.lineView} />

                              <View style={styles.webViewStyle}>
                                <WebView
                                  source={{html: htmlCompressedContent}}
                                  style={styles.flexStyle}
                                  javaScriptEnabled={true}
                                  domStorageEnabled={true}
                                  allowsFullscreenVideo={true}
                                />
                                <View style={styles.exact}>
                                  <Text style={{fontWeight: FontWeight.BOLD}}>
                                    Compressed
                                  </Text>
                                  <Text style={styles.compressed}>
                                    {compressedFileMB.toFixed(2)}mb
                                  </Text>
                                </View>
                              </View>
                            </View>
                            {/* <View style={{marginBottom: 20}}></View> */}
                          </ScrollView>
                        ) : workOrderAttachImage?.file_type?.startsWith(
                            'image/',
                          ) || activeObject?.thumbnail.includes('image/') ? (
                          <View style={styles.imageView}>
                            <ScrollView>
                              <View>
                                <View>
                                  <ImageZoom
                                    cropWidth={AttachmentDimensions.WIDTH}
                                    cropHeight={220}
                                    imageWidth={AttachmentDimensions.WIDTH}
                                    imageHeight={200}>
                                    <Image
                                      source={{
                                        uri: workOrderAttachImage?.attachment
                                          ? workOrderAttachImage?.attachment
                                          : activeObject.thumbnail_original,
                                      }}
                                      resizeMode="contain"
                                      style={styles.imgSize}
                                    />
                                  </ImageZoom>
                                  <View style={styles.fun}>
                                    <Text style={{fontWeight: FontWeight.BOLD}}>
                                      Original size
                                    </Text>
                                    <Text style={styles.compressed}>
                                      {originalFileMB.toFixed(2)}mb
                                    </Text>
                                    <Text style={styles.compressed}>
                                      {activeObject?.filename?.split('.').pop()}
                                    </Text>
                                  </View>
                                </View>
                                <View style={styles.zoomView} />
                                <ImageZoom
                                  cropWidth={AttachmentDimensions.WIDTH}
                                  cropHeight={220}
                                  imageWidth={AttachmentDimensions.WIDTH}
                                  imageHeight={200}>
                                  <Image
                                    source={{
                                      uri: workOrderAttachImage?.attachment
                                        ? workOrderAttachImage?.attachment
                                        : activeObject.thumbnail,
                                    }}
                                    resizeMode="contain"
                                    style={styles.imgSize}
                                  />
                                </ImageZoom>

                                <View style={styles.compressedView}>
                                  <Text style={{fontWeight: FontWeight.BOLD}}>
                                    Compressed
                                  </Text>
                                  <Text style={styles.compressed}>
                                    {compressedFileMB.toFixed(2)}mb
                                  </Text>
                                </View>
                              </View>
                            </ScrollView>
                          </View>
                        ) : workOrderAttachImage.file_type?.startsWith(
                            'audio/',
                          ) ? (
                          <TouchableOpacity>
                            <View style={styles.webViewaudioStyle}>
                              <WebView
                                ref={webviewRef}
                                source={{uri: workOrderAttachImage.attachment}}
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
  webViewStyle: {
    height: (WINDOWHEIGHT * 35) / 100,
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
    // paddingHorizontal: 18,
    // alignItems: alignProps.ITEMSCENTER,
  },
  zoomView: {
    backgroundColor: Colors.black,
    height: 1,
    width: WINDOWWIDTH,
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
  originalView: {
    paddingHorizontal: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  compressed: {
    fontWeight: 'bold',
    color: Colors.blue7,
    marginLeft: 20,
  },
  compressedView: {
    paddingHorizontal: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    // justifyContent: 'space-around',
  },
  exact: {
    paddingHorizontal: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    marginBottom: 20,
  },
  lineView: {
    backgroundColor: 'black',
    height: 1,
    width: WINDOWWIDTH,
  },
  fun: {
    flex: 1,
    paddingHorizontal: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    marginBottom: 15,
  },
  imgSize: {
    height: 200,
    width: AttachmentDimensions.WIDTH,
  },
  flexStyle: {flex: 1},
});
