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
  ModalPositions,
  IconSizes,
  increaseIconSize,
} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import {WorkflowIsOnWorkOrderModalStyles} from './WorkflowIsOnWorkOrderModalStyles';
import {useFontSize} from '../../../components/FontSizeContext';

const WorkflowIsOnWorkOrderModal = ({
  isVisible,
  onClose,
  navigation,
  optinalSelected,
  handleOptionSelect,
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
          style={WorkflowIsOnWorkOrderModalStyles.mainView}
          onPress={onClose}>
          <View>
            <TouchableWithoutFeedback>
              <View style={WorkflowIsOnWorkOrderModalStyles.modalView}>
                <View style={WorkflowIsOnWorkOrderModalStyles.ImageGalleryView}>
                  <View style={WorkflowIsOnWorkOrderModalStyles.fisrtView}>
                    <CustomText
                      txtStyle={WorkflowIsOnWorkOrderModalStyles.ImageGallerytxt(
                        fontSize,
                      )}
                      text={'Workflow is on Work Order'}
                    />
                  </View>
                </View>

                <View>
                  <Text
                    numberOfLines={1}
                    style={WorkflowIsOnWorkOrderModalStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {'This workflow is already on the work order.'}
                  </Text>

                  <Text
                    numberOfLines={1}
                    style={WorkflowIsOnWorkOrderModalStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {'Are you sure you would like to'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={WorkflowIsOnWorkOrderModalStyles.custdescTxtStyle2(
                      fontSize,
                    )}>
                    {'add this workflow again?'}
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
                            style={WorkflowIsOnWorkOrderModalStyles.buttonDiscardText(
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
                            style={WorkflowIsOnWorkOrderModalStyles.icon1}
                          />
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          handleOptionSelect(optinalSelected);
                        }}>
                        <View
                          style={WorkflowIsOnWorkOrderModalStyles.buttonReturn}>
                          <Text
                            style={WorkflowIsOnWorkOrderModalStyles.buttonDiscardText(
                              fontSize,
                            )}>
                            {'Confirm'}
                          </Text>
                          <Icon
                            name={'save'}
                            size={increaseIconSize(
                              IconSizes.VERYSMALL,
                              iconSize,
                            )}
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
