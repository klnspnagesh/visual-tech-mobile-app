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
                      resizeMode="contain"
                      style={WoListImgModalStyles.closeIcon}
                    />
                  </TouchableOpacity>
                </View>

                <View style={WoListImgModalStyles.mainImgView}>
                  <Image
                    source={require('../../../../assets/Images/acpic.png')}
                    resizeMode="contain"
                    style={WoListImgModalStyles.imgStyle}
                  />
                </View>

                <View style={WoListImgModalStyles.bottomView}>
                  <TouchableOpacity>
                    <View style={WoListImgModalStyles.opnLibView}>
                      <Image
                        source={require('../../../../assets/Images/Library.png')}
                        resizeMode="contain"
                        style={WoListImgModalStyles.libImgView}
                      />
                      <Text style={WoListImgModalStyles.opnLibTxt}>Open Library</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={props.props}>
                    <View style={WoListImgModalStyles.opnLibView}>
                      <Image
                        source={require('../../../../assets/Images/close.png')}
                        resizeMode="contain"
                        style={WoListImgModalStyles.closeimage}
                      />
                      <Text style={WoListImgModalStyles.opnLibTxt}>Close</Text>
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


