import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

import {IconNames, ModalPositions, IconSizes} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {WorningCancelDeleteModalStyles} from './WorningCancelDeleteModalStyles.js';

const WorningCancelDeleteModal = ({
  isVisible,
  onClose,
  navigation,
  takeAction,
}) => {
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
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
                      txtStyle={WorningCancelDeleteModalStyles.ImageGallerytxt}
                      text={'Warning!!!'}
                    />
                  </View>
                </View>

                <View>
                  <Text
                    numberOfLines={1}
                    style={WorningCancelDeleteModalStyles.custdescTxtStyle}>
                    {'This workflow has information attached to it, Would'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={WorningCancelDeleteModalStyles.custdescTxtStyle2}>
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
                            style={
                              WorningCancelDeleteModalStyles.buttonDiscardText
                            }>
                            {'Cancel'}
                          </Text>
                          <Icon
                            name={'close'}
                            size={IconSizes.VERYSMALL}
                            style={WorningCancelDeleteModalStyles.icon1}
                          />
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => takeAction('DELETE')}>
                        <View
                          style={WorningCancelDeleteModalStyles.buttonReturn}>
                          <Text
                            style={
                              WorningCancelDeleteModalStyles.buttonReturnText
                            }>
                            {'Delete'}
                          </Text>
                          <Icon
                            name={IconNames.TRASH}
                            size={IconSizes.VERYSMALL}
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
