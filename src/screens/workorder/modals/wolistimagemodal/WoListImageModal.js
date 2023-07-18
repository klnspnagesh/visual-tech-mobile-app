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
} from 'react-native';
import {AttachmentDimensions, ModalPositions} from '../../../../utils/Values';
import {getWorkorderAttachments} from '../../../../services/WorkOrderService';
import {WoListImgModalStyles} from './WoListImgModalStyles';
import Strings from '../../../../utils/Strings';
import Loader from '../../../../utils/Loader';
import ImageZoom from 'react-native-image-pan-zoom';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes} from '../../../../utils/Values';
import {WebView} from 'react-native-webview';
import Colors from '../../../../utils/Colors';
import {WINDOWWIDTH} from '../../../../utils/constants';

const closeImg = '../../../../assets/Images/close.png';

export const WoListImageModal = ({
  ImageModal,
  handleImage,
  activeObject,
  workOrderAttachments,
  SetActiveObject,
  Index,
  handleImageIndex,
}) => {
  const webviewRef = React.useRef(null);
  const [workOrderAttachImage, setWorkOrderAttachImage] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [isPlaying, setIsPlaying] = React.useState(false);

  const lastIndex = workOrderAttachments?.length - 1;
  const imageId = activeObject?.id;
  const custNum = activeObject?.customer_id;
  const woId = activeObject?.workorder_id;
  const eqptId = activeObject?.equipment_id;
  const user = activeObject?.technician_id;
  const wowf_id = activeObject?.workorder_workflow_id;
  const wos_id = activeObject?.workorder_step_id;

  const getWoAttachments = React.useCallback(async () => {
    setLoading(true);
    const res = await getWorkorderAttachments(
      imageId,
      custNum,
      woId,
      eqptId,
      user,
      wowf_id,
      wos_id,
    );
    setWorkOrderAttachImage(res.data);
    setLoading(false);
  }, [imageId, custNum, woId, eqptId, user, wowf_id, wos_id]);

  React.useEffect(() => {
    getWoAttachments();
  }, [
    getWoAttachments,
    handleImage,
    workOrderAttachments,
    activeObject,
    lastIndex,
    SetActiveObject,
  ]);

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

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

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
                      <View
                        style={{
                          flexDirection: 'row',
                          // justifyContent: 'center',
                          // alignItems: 'center',
                        }}>
                        {workOrderAttachImage.file_type === 'video/mp4' ? (
                          <View
                            style={{
                              justifyContent: 'center',
                              alignItems: 'center',
                            }}>
                            <View
                              style={{
                                height: 200,
                                width: (WINDOWWIDTH * 95) / 100,
                                paddingHorizontal: 15,
                                marginTop: 30,
                              }}>
                              <WebView
                                ref={webviewRef}
                                source={{uri: workOrderAttachImage.attachment}}
                                allowsFullscreenVideo={true}
                                injectedJavaScript={`
                                document.getElementsByTagName("video")[0].removeAttribute("autoplay"); // this one was the key for me!
                            `}
                              />
                            </View>
                          </View>
                        ) : workOrderAttachImage.file_type === 'image/jpeg' ? (
                          <View
                            style={{
                              paddingHorizontal: 18,
                              alignItems: 'center',
                            }}>
                            <ImageZoom
                              cropWidth={AttachmentDimensions.WIDTH}
                              cropHeight={AttachmentDimensions.HEIGHT}
                              imageWidth={AttachmentDimensions.WIDTH}
                              imageHeight={AttachmentDimensions.HEIGHT}>
                              <Image
                                source={{
                                  uri: workOrderAttachImage.attachment,
                                }}
                                resizeMode="contain"
                                style={{
                                  height: AttachmentDimensions.HEIGHT,
                                  width: AttachmentDimensions.WIDTH,

                                  // marginLeft: 20,
                                }}
                              />
                            </ImageZoom>
                          </View>
                        ) : workOrderAttachImage.file_type === 'audio/mpeg' ? (
                          <View>
                            <Text>audio</Text>
                          </View>
                        ) : (
                          <View>
                            <Text>unknown file type</Text>
                          </View>
                        )}
                      </View>
                    </ScrollView>
                  </>
                )}
              </View>
              <View style={WoListImgModalStyles.bottomView}>
                <TouchableOpacity
                  onPress={handlePrevious}
                  disabled={Index > 0 ? false : true}>
                  {Index > 0 && ( // Render the View only if Index > 0
                    <View
                      style={[
                        WoListImgModalStyles.opnLibView,
                        {opacity: Index > 0 ? 1 : 0.5},
                      ]}>
                      <Icon
                        name={'chevron-back-outline'}
                        size={IconSizes.MEDIUM}
                        style={WoListImgModalStyles.iconStyle}
                      />
                      <Text style={{fontSize: 14, color: 'black'}}>
                        Previous
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>

                <TouchableOpacity onPress={handleNext}>
                  {Index < lastIndex && ( // Render the View only if Index < lastIndex
                    <View
                      style={[
                        WoListImgModalStyles.opnLibView,
                        {opacity: Index < lastIndex ? 1 : 0.5},
                      ]}>
                      <Text style={{fontSize: 14, color: 'black'}}>Next</Text>
                      <View style={{marginTop: 2}}>
                        <Icon
                          name={'chevron-forward'}
                          size={IconSizes.MEDIUM}
                          style={WoListImgModalStyles.iconStyle}
                        />
                      </View>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
              <View
                style={{
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: 10,
                }}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'center',
                    alignItems: 'center',
                    height: 30,
                    width: 120,
                    backgroundColor: Colors.searchbgColor,
                    borderRadius: 8,
                    borderWidth: 1,
                  }}>
                  {/* <Icon
                    name={'chevron-forward'}
                    size={IconSizes.MEDIUM}
                    style={WoListImgModalStyles.iconStyle}
                  /> */}
                  <Image
                    source={require('../../../../assets/Images/Library.png')}
                    style={{height: 15}}
                  />
                  <Text style={{fontSize: 14, color: 'black'}}>
                    Open Library
                  </Text>
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};
