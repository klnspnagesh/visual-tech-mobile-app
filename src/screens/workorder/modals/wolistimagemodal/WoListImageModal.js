import React from 'react';
import { View, Text, Modal, TouchableOpacity, TouchableWithoutFeedback,Image } from 'react-native';
import { WoListImgModalStyles } from './WoListImgModalStyles';
import Strings from '../../../../utils/Strings';
import { AttachmentDimensions,ModalPositions } from '../../../../utils/Values';
import { getWorkorderAttachments } from '../../../../services/WorkOrderService';
import Loader from '../../../../utils/Loader';
import ImageZoom from 'react-native-image-pan-zoom';

const closeImg = '../../../../assets/Images/close.png';
const libraryImg = '../../../../assets/Images/Library.png';


export const WoListImageModal = ({
  ImageModal,
  handleImage,
  img,
}) => {
  const [workOrderAttachImage, setWorkOrderAttachImage] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const imageId = img.id;
  const  stepId = img.workorder_step_id;
  const workFlowId = img.workorder_workflow_id;
  const custNum = img.customer_id;
  const woId = img.workorder_id;
  const eqptId = img.equipment_id;
  const user = img.technician_id;




  const getWoAttachments = React.useCallback(async () => {
    setLoading(true);
    const res = await getWorkorderAttachments(
      imageId,
      stepId ,
      workFlowId,
      custNum,
      woId,
      eqptId,
      user,
    );
    setWorkOrderAttachImage(res.data);
    setLoading(false);
  }, [imageId,stepId,workFlowId, custNum, woId, eqptId, user]);



  React.useEffect(() => {
    getWoAttachments();
  }, [getWoAttachments]);

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleImage}
      >
        <TouchableOpacity
          onPress={ImageModal}
          style={WoListImgModalStyles.mainView}
        >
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
              {loading ? (
                <Loader />
              ) : (
                <View style={WoListImgModalStyles.mainImgView}>
                  <ImageZoom
                    cropWidth={AttachmentDimensions.WIDTH}
                    cropHeight={AttachmentDimensions.HEIGHT}
                    imageWidth={AttachmentDimensions.WIDTH}
                    imageHeight={AttachmentDimensions.HEIGHT}
                  >
                    <Image
                      source={{ uri: workOrderAttachImage.attachment }}
                      resizeMode={AttachmentDimensions.RESIZEMODE}
                      style={{
                        height: AttachmentDimensions.HEIGHT,
                        width: AttachmentDimensions.WIDTH,
                      }}
                    />
                  </ImageZoom>
                </View>
              )}

              <View style={WoListImgModalStyles.bottomView}>
                <TouchableOpacity>
                  <View style={WoListImgModalStyles.opnLibView}>
                    <Image
                      source={require(libraryImg)}
                      resizeMode={AttachmentDimensions.RESIZEMODE}
                      style={WoListImgModalStyles.libImgView}
                    />
                    <Text style={WoListImgModalStyles.opnLibTxt}>
                      {Strings.OPENLIBRARY}
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity onPress={ImageModal}>
                  <View style={WoListImgModalStyles.opnLibView}>
                    <Image
                      source={require(closeImg)}
                      resizeMode={AttachmentDimensions.RESIZEMODE}
                      style={WoListImgModalStyles.closeimage}
                    />
                    <Text style={WoListImgModalStyles.opnLibTxt}>
                      {Strings.CLOSE}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};
