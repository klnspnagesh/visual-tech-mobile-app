import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import {WoListImgModalStyles} from './WoListImgModalStyles';
import Strings from '../../../../utils/Strings';
import {AttachmentDimensions} from '../../../../utils/Values';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {getWorkorderAttachments} from '../../../../services/WorkOrderService';
import Loader from '../../../../utils/Loader';

export const WoListImageModal = ({
  ImageModal,
  handleImage,
  img,
  Attachment,
  customerNum,
}) => {
  const [workOrderAttachImage, setWorkOrderAttachImage] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  const AttachId = Attachment.id;
  const AssignedTo = Attachment.assigned_to;

  const getWoAttachments = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderAttachments(
      AttachId,
      customerNum,
      AssignedTo,
      user,
    );
    setWorkOrderAttachImage(res.data);
    setLoading(false);
  }, [AttachId, customerNum, AssignedTo]);

  React.useEffect(() => {
    getWoAttachments();
  }, [getWoAttachments]);

  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleImage}>
        <TouchableOpacity
          onPress={ImageModal}
          style={WoListImgModalStyles.mainView}>
          <View>
            <TouchableWithoutFeedback>
              <View style={WoListImgModalStyles.modalView}>
                <View style={WoListImgModalStyles.ImageGalleryView}>
                  <Text style={WoListImgModalStyles.ImageGallerytxt}>
                    {Strings.IMAGEGALLERY}
                  </Text>
                  <TouchableOpacity onPress={ImageModal}>
                    <Image
                      source={require('../../../../assets/Images/close.png')}
                      resizeMode={AttachmentDimensions.RESIZEMODE}
                      style={WoListImgModalStyles.closeIcon}
                    />
                  </TouchableOpacity>
                </View>
                {loading ? (
                  <Loader />
                ) : (
                  <View style={WoListImgModalStyles.mainImgView}>
                    <Image
                      source={{uri: workOrderAttachImage.attachment}}
                      resizeMode={AttachmentDimensions.RESIZEMODE}
                      style={{
                        height: AttachmentDimensions.HEIGHT,
                        width: AttachmentDimensions.WIDTH,
                      }}
                    />
                  </View>
                )}

                <View style={WoListImgModalStyles.bottomView}>
                  <TouchableOpacity>
                    <View style={WoListImgModalStyles.opnLibView}>
                      <Image
                        source={require('../../../../assets/Images/Library.png')}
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
                        source={require('../../../../assets/Images/close.png')}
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
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};
