import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import CustomText from '../../../components/atoms/CustomText';
import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';

const CompleteWoModal = ({handleCompleteWoModal, handleWoCloseModal}) => {
  const {fontSize, iconSize} = useFontSize();

  return (
    <View>
      <Modal
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleWoCloseModal}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_complete_wo_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_complete_wo_backdrop}
          onPress={handleCompleteWoModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView}>
              <View style={WorkFlowModalStyles.pswdmodalView}>
                <View style={WorkFlowModalStyles.txtView}>
                  <CustomText
                    txtStyle={WorkFlowModalStyles.headertext(fontSize)}
                    text={Strings.UPDATEWOSTATUS}
                  />
                  <Pressable
                    testID={workflow_modal_test_ids.workflow_complete_wo_close}
                    accessible={true}
                    accessibilityLabel={workflow_modal_test_ids.workflow_complete_wo_close}
                    onPress={handleCompleteWoModal}>
                    <Image
                      source={require('../../../assets/Images/close.png')}
                      style={WorkFlowModalStyles.closeImg(iconSize)}
                    />
                  </Pressable>
                </View>
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.completeWoTxt(fontSize)}>
                    {Strings.PLEASECOMPLETEREMAINGWO}
                  </Text>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      testID={workflow_modal_test_ids.workflow_complete_wo_open}
                      btnStyle={WorkFlowModalStyles.customButton2}
                      text={Strings.OPEN}
                      textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                      onClick={handleCompleteWoModal}
                    />
                    <CustomButton
                      testID={workflow_modal_test_ids.workflow_complete_wo_required}
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.REQUIRED}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                    />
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

export default CompleteWoModal;
