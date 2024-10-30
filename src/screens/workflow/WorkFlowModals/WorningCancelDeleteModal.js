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
import Strings from '../../../utils/Strings';
import {WorningCancelDeleteModalStyles} from './WorningCancelDeleteModalStyles.js';
import {useFontSize} from '../../../components/FontSizeContext';

const WorningCancelDeleteModal = ({
  isVisible,
  onClose,
  navigation,
  takeAction,
}) => {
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
          style={WorningCancelDeleteModalStyles.mainView}
          onPress={onClose}>
          <View>
            <TouchableWithoutFeedback>
              <View style={WorningCancelDeleteModalStyles.modalView}>
                <View style={WorningCancelDeleteModalStyles.ImageGalleryView}>
                  <View style={WorningCancelDeleteModalStyles.fisrtView}>
                    <CustomText
                      txtStyle={WorningCancelDeleteModalStyles.ImageGallerytxt(
                        fontSize,
                      )}
                      text={'Warning!!!'}
                    />
                  </View>
                </View>

                <View>
                  <Text
                    numberOfLines={1}
                    style={WorningCancelDeleteModalStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {'This workflow has information attached to it, Would'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={WorningCancelDeleteModalStyles.custdescTxtStyle2(
                      fontSize,
                    )}>
                    {'You still like to delete the workflow?'}
                  </Text>
                </View>
                <View>
                  <View style={WorningCancelDeleteModalStyles.iconTop}>
                    <View style={WorningCancelDeleteModalStyles.button1}>
                      <TouchableOpacity onPress={onClose}>
                        <View
                          style={WorningCancelDeleteModalStyles.buttonDiscard}>
                          <Text
                            style={WorningCancelDeleteModalStyles.buttonDiscardText(
                              fontSize,
                            )}>
                            {'Cancel'}
                          </Text>
                          <Icon
                            name={'close'}
                            size={increaseIconSize(
                              IconSizes.VERYSMALL,
                              iconSize,
                            )}
                            style={WorningCancelDeleteModalStyles.icon1}
                          />
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => takeAction('DELETE')}>
                        <View
                          style={WorningCancelDeleteModalStyles.buttonReturn}>
                          <Text
                            style={WorningCancelDeleteModalStyles.buttonReturnText(
                              fontSize,
                            )}>
                            {'Delete'}
                          </Text>
                          <Icon
                            name={IconNames.TRASH}
                            size={increaseIconSize(
                              IconSizes.VERYSMALL,
                              iconSize,
                            )}
                            style={WorningCancelDeleteModalStyles.icon2}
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

export default WorningCancelDeleteModal;
