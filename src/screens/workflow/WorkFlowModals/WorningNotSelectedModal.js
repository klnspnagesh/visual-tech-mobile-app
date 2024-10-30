import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

import {
  IconNames,
  ModalPositions,
  IconSizes,
  increaseIconSize,
} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import {WorningNotSelectedModalStyles} from './WorningNotSeinModalStyles';
import {useFontSize} from '../../../components/FontSizeContext';

const WorningNotSelectedModal = ({isVisible, onClose, navigation}) => {
  const {fontSize, iconSize} = useFontSize();

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <TouchableOpacity
          style={WorningNotSelectedModalStyles.mainView}
          onPress={onClose}>
          <View>
            <TouchableWithoutFeedback>
              <View style={WorningNotSelectedModalStyles.modalView}>
                <View style={WorningNotSelectedModalStyles.ImageGalleryView}>
                  <View style={WorningNotSelectedModalStyles.fisrtView}>
                    <CustomText
                      txtStyle={WorningNotSelectedModalStyles.ImageGallerytxt}
                      text={'Not selected !!!'}
                    />
                  </View>
                </View>

                <View>
                  <Text
                    numberOfLines={1}
                    style={WorningNotSelectedModalStyles.custdescTxtStyle}>
                    {'No workflow has been added or removed, Would'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={WorningNotSelectedModalStyles.custdescTxtStyle2}>
                    {'you still like to stay or back to workflows?'}
                  </Text>
                </View>
                <View>
                  <View style={WorningNotSelectedModalStyles.iconTop}>
                    <View style={WorningNotSelectedModalStyles.button1}>
                      <TouchableOpacity onPress={onClose}>
                        <View
                          style={WorningNotSelectedModalStyles.buttonDiscard}>
                          <Text
                            style={
                              WorningNotSelectedModalStyles.buttonDiscardText
                            }>
                            {'Cancel'}
                          </Text>
                          <Icon
                            name={'close'}
                            size={increaseIconSize(
                              IconSizes.VERYSMALL,
                              iconSize,
                            )}
                            style={WorningNotSelectedModalStyles.icon1}
                          />
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => navigation.goBack()}>
                        <View
                          style={WorningNotSelectedModalStyles.buttonReturn}>
                          <Text
                            style={
                              WorningNotSelectedModalStyles.buttonDiscardText
                            }>
                            {'Back'}
                          </Text>
                          <Icon
                            name={IconNames.CHEVRONBACKOUTLINE}
                            size={increaseIconSize(
                              IconSizes.VERYSMALL,
                              iconSize,
                            )}
                            style={WorningNotSelectedModalStyles.icon2}
                          />
                        </View>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default WorningNotSelectedModal;
