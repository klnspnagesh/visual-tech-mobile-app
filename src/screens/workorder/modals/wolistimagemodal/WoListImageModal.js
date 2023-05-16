import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import { WoListImgModalStyles } from './WoListImgModalStyles';
import Strings from '../../../../utils/Strings';
import { AttachmentDimensions } from '../../../../utils/Values';


export const WoListImageModal = props => {
  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={props.props2}>
        <TouchableOpacity style={WoListImgModalStyles.mainView}>
          <View>
            <TouchableWithoutFeedback>
              <View style={WoListImgModalStyles.modalView}>
                <View style={WoListImgModalStyles.ImageGalleryView}>
                  <Text style={WoListImgModalStyles.ImageGallerytxt}>Image Gallery</Text>
                  <TouchableOpacity onPress={props.props}>
                    <Image
                      source={require('../../../../assets/Images/close.png')}
                      resizeMode={AttachmentDimensions.RESIZEMODE}
                      style={WoListImgModalStyles.closeIcon}
                    />
                  </TouchableOpacity>
                </View>

                <View style={WoListImgModalStyles.mainImgView}>
                  <Image
                    source={require('../../../../assets/Images/acpic.png')}
                    resizeMode={AttachmentDimensions.RESIZEMODE}
                    style={{height:AttachmentDimensions.HEIGHT,width:AttachmentDimensions.WIDTH}}
                  />
                </View>

                <View style={WoListImgModalStyles.bottomView}>
                  <TouchableOpacity>
                    <View style={WoListImgModalStyles.opnLibView}>
                      <Image
                        source={require('../../../../assets/Images/Library.png')}
                        resizeMode={AttachmentDimensions.RESIZEMODE}
                        style={WoListImgModalStyles.libImgView}
                      />
                      <Text style={WoListImgModalStyles.opnLibTxt}>{Strings.OpenLibrary}</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={props.props}>
                    <View style={WoListImgModalStyles.opnLibView}>
                      <Image
                        source={require('../../../../assets/Images/close.png')}
                        resizeMode={AttachmentDimensions.RESIZEMODE}
                        style={WoListImgModalStyles.closeimage}
                      />
                      <Text style={WoListImgModalStyles.opnLibTxt}>{Strings.Close}</Text>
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


