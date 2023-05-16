import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import {CustomerModalStyles} from './CustomerModalStyles';
import { AttachmentDimensions } from '../../../../utils/Values';

const CustomerModal = props => {
  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={props.props3}>
        <TouchableOpacity style={CustomerModalStyles.mainView}>
          <View>
            <TouchableWithoutFeedback>
              <View style={CustomerModalStyles.modalView}>
                <View style={CustomerModalStyles.ImageGalleryView}>
                  <Image
                    source={require('../../../../assets/Images/custImg.png')}
                    resizeMode={AttachmentDimensions.RESIZEMODE}
                    style={CustomerModalStyles.custImage}
                  />
                  <Text style={CustomerModalStyles.ImageGallerytxt}>
                    {props.customerName}
                  </Text>
                  <TouchableOpacity onPress={props.props}>
                    <Image
                      source={require('../../../../assets/Images/arrow_main.png')}
                      resizeMode={AttachmentDimensions.RESIZEMODE}
                      style={CustomerModalStyles.closeIcon}
                    />
                  </TouchableOpacity>
                </View>

                <View style={CustomerModalStyles.mainImgView}>
                  <Text>hi</Text>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default CustomerModal;
