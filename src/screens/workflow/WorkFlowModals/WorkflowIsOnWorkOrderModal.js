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
import {WorkflowIsOnWorkOrderModalStyles} from './WorkflowIsOnWorkOrderModalStyles';

const WorkflowIsOnWorkOrderModal = ({
  isVisible,
  onClose,
  navigation,
  optinalSelected,
  handleOptionSelect,
}) => {
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <TouchableOpacity
          style={WorkflowIsOnWorkOrderModalStyles.mainView}
          onPress={onClose}>
          <View>
            <TouchableWithoutFeedback>
              <View style={WorkflowIsOnWorkOrderModalStyles.modalView}>
                <View style={WorkflowIsOnWorkOrderModalStyles.ImageGalleryView}>
                  <View style={WorkflowIsOnWorkOrderModalStyles.fisrtView}>
                    <CustomText
                      txtStyle={
                        WorkflowIsOnWorkOrderModalStyles.ImageGallerytxt
                      }
                      text={'Workflow is on Work Order'}
                    />
                  </View>
                </View>

                <View>
                  <Text
                    numberOfLines={1}
                    style={WorkflowIsOnWorkOrderModalStyles.custdescTxtStyle}>
                    {'This workflow is already on the work order. Are you'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={WorkflowIsOnWorkOrderModalStyles.custdescTxtStyle2}>
                    {'sure you would like to add this workflow again?'}
                  </Text>
                </View>
                <View>
                  <View style={WorkflowIsOnWorkOrderModalStyles.iconTop}>
                    <View style={WorkflowIsOnWorkOrderModalStyles.button1}>
                      <TouchableOpacity onPress={onClose}>
                        <View
                          style={
                            WorkflowIsOnWorkOrderModalStyles.buttonDiscard
                          }>
                          <Text
                            style={
                              WorkflowIsOnWorkOrderModalStyles.buttonDiscardText
                            }>
                            {'Cancel'}
                          </Text>
                          <Icon
                            name={'close'}
                            size={IconSizes.VERYSMALL}
                            style={WorkflowIsOnWorkOrderModalStyles.icon1}
                          />
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          handleOptionSelect(optinalSelected);
                          onClose(!isVisible);
                        }}>
                        <View
                          style={WorkflowIsOnWorkOrderModalStyles.buttonReturn}>
                          <Text
                            style={
                              WorkflowIsOnWorkOrderModalStyles.buttonDiscardText
                            }>
                            {'Confirm'}
                          </Text>
                          <Icon
                            name={'save'}
                            size={IconSizes.VERYSMALL}
                            style={WorkflowIsOnWorkOrderModalStyles.icon2}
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

export default WorkflowIsOnWorkOrderModal;
