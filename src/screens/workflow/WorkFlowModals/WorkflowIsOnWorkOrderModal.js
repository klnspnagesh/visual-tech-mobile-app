import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
} from 'react-native';
import {
  ModalPositions,
  increaseIconSize,
} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import {WorkflowIsOnWorkOrderModalStyles} from './WorkflowIsOnWorkOrderModalStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import SaveIcon from '../../../assets/Images/save.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';

const WorkflowIsOnWorkOrderModal = ({
  isVisible,
  onClose,
  navigation,
  optinalSelected,
  handleOptionSelect,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const iconSizeValue = increaseIconSize(20, iconSize);
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <Pressable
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
                      <Pressable onPress={onClose}>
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

                          <CloseMainIcon
                            height={iconSizeValue}
                            width={iconSizeValue}
                          />
                        </View>
                      </Pressable>
                      <Pressable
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
                          <SaveIcon
                            height={iconSizeValue}
                            width={iconSizeValue}
                          />
                        </View>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default WorkflowIsOnWorkOrderModal;
