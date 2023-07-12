import React from 'react';
import { View, Text, Modal, TouchableOpacity, TouchableWithoutFeedback, Image } from 'react-native';
import { AttachmentDimensions, ModalPositions } from '../../../../utils/Values';
import { getWorkorderAttachments } from '../../../../services/WorkOrderService';
import {WoListImgModalStyles} from './WoListImgModalStyles';
import Strings from '../../../../utils/Strings';
import Loader from '../../../../utils/Loader';
import ImageZoom from 'react-native-image-pan-zoom';
import Icon from 'react-native-vector-icons/Ionicons';
import { IconSizes } from '../../../../utils/Values';

const closeImg = '../../../../assets/Images/close.png';
const libraryImg = '../../../../assets/Images/Library.png';


export const WoListImageModal = ({
  ImageModal,
  handleImage,
  activeObject,
  workOrderAttachments,
  SetActiveObject,
}) => {
  const [workOrderAttachImage, setWorkOrderAttachImage] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [hideNextArrow, setHideNextArrow] = React.useState(true);
  const [hideBackArrow, setHideBackArrow] = React.useState(true);
  const [activeIndex, setActiveIndex] = React.useState('');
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
      wos_id
    );
    setWorkOrderAttachImage(res.data);
    setLoading(false);
  }, [imageId, custNum, woId, eqptId, user, wowf_id, wos_id]);

  React.useEffect(() => {
    if (handleImage === false) {
      setActiveIndex('');
      setHideNextArrow(true);
      setHideBackArrow(true);
      SetActiveObject('');
    }
    else {
      setActiveIndex(workOrderAttachments?.indexOf(activeObject));
      if (activeIndex === lastIndex) {
        setHideNextArrow(false);
      }
      if (activeIndex === 0) {
        setHideBackArrow(false);
      }
      if (workOrderAttachments?.length === 1){
        setHideBackArrow(false);
        setHideNextArrow(false);
      }
    }
    getWoAttachments();
  }, [getWoAttachments, handleImage, workOrderAttachments, activeObject, lastIndex, activeIndex, SetActiveObject]);

  const getPreviousObject = async () => {
    let currentIndex = activeIndex - 1;
    if (currentIndex < lastIndex){
      setActiveIndex(currentIndex);
      setHideNextArrow(true);
    }
    const previousObject = workOrderAttachments[currentIndex];
    if (previousObject !== undefined || previousObject !== null) {
      SetActiveObject(previousObject);
    }
    let prevsimageId = activeObject?.id;
    let prevscustNum = activeObject?.customer_id;
    let prevswoId = activeObject?.workorder_id;
    let prevseqptId = activeObject?.equipment_id;
    let prevsuser = activeObject?.technician_id;
    let prevswowf_id = activeObject?.workorder_workflow_id;
    let prevswos_id = activeObject?.workorder_step_id;
    const res = await getWorkorderAttachments(prevsimageId, prevscustNum, prevswoId, prevseqptId, prevsuser, prevswowf_id, prevswos_id);
    setWorkOrderAttachImage(res.data);
    if (currentIndex < 1){
      setHideBackArrow(false);
    }
  };

  const getNextObject = async () => {
    let currentIndex = activeIndex + 1;
    if (currentIndex > activeIndex){
       setActiveIndex(currentIndex);
       setHideBackArrow(true);
    }
    const nextObject = workOrderAttachments[currentIndex];
    if (nextObject !== undefined || nextObject !== null) {
      SetActiveObject(nextObject);
    }
    let nextimageId = activeObject?.id;
    let nextcustNum = activeObject?.customer_id;
    let nextwoId = activeObject?.workorder_id;
    let nexteqptId = activeObject?.equipment_id;
    let nextuser = activeObject?.technician_id;
    let nextwowf_id = activeObject?.workorder_workflow_id;
    let nextwos_id = activeObject?.workorder_step_id;
    const res = await getWorkorderAttachments(nextimageId, nextcustNum, nextwoId, nexteqptId, nextuser, nextwowf_id, nextwos_id);
    setWorkOrderAttachImage(res.data);
    if (currentIndex === lastIndex){
      setHideNextArrow(false);
    }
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
                {hideBackArrow &&
                  <TouchableOpacity
                    onPress={() => getPreviousObject()}
                    style={WoListImgModalStyles.arrowStyles}>
                    <Icon
                      name={'chevron-back-outline'}
                      size={IconSizes.MEDIUMLARGE} />
                  </TouchableOpacity>
                }
                {loading ? (
                  <Loader />
                ) : (
                  <>
                    <ImageZoom
                      cropWidth={AttachmentDimensions.WIDTH}
                      cropHeight={AttachmentDimensions.HEIGHT}
                      imageWidth={AttachmentDimensions.WIDTH}
                      imageHeight={AttachmentDimensions.HEIGHT}
                    >
                      <Image
                        source={{ uri: workOrderAttachImage?.attachment }}
                        resizeMode={AttachmentDimensions.RESIZEMODE}
                        style={{
                          height: AttachmentDimensions.HEIGHT,
                          width: AttachmentDimensions.WIDTH,
                        }}
                      />
                    </ImageZoom>
                  </>
                )}
                {hideNextArrow &&
                  <TouchableOpacity
                    onPress={() => getNextObject()}
                    style={WoListImgModalStyles.arrowStyles}>
                    <Icon
                      name={'chevron-forward'}
                      size={IconSizes.MEDIUMLARGE} />
                  </TouchableOpacity>
                }
              </View>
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
