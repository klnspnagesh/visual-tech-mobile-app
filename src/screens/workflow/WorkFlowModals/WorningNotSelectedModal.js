import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  Pressable,
  StyleSheet,
} from 'react-native';
import {
  ModalPositions,
} from '../../../utils/Values';
import {WorningNotSelectedModalStyles} from './WorningNotSeinModalStyles';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import ArrowIcon from '../../../assets/Images/arrowLeft.svg';
import DynamicButton from '../../../components/DynamicButton';
import { workflows_test_ids, workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import Strings from '../../../utils/Strings';
import ModalHeader from '../../../components/molecules/ModalHeader';
import DynamicButtonGroup from '../../../components/molecules/DynamicButtonGroup';

const WorningNotSelectedModal = ({isVisible, onClose, navigation}) => {
    const iconSizeValue = 20;

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_not_selected_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_not_selected_backdrop}
          style={WorningNotSelectedModalStyles.mainView}
          onPress={onClose}>
          <View>
            <TouchableWithoutFeedback>
              <View style={WorningNotSelectedModalStyles.modalView}>
                {/* <View style={WorningNotSelectedModalStyles.ImageGalleryView}> */}
                <ModalHeader
                  title={'Not selected !!!'}
                  radius={8}
                />

                <View>
                  <Text
                    style={WorningNotSelectedModalStyles.custdescTxtStyle}>
                    {'No workflow has been added or removed, Would'}
                  </Text>
                  <Text
                    style={WorningNotSelectedModalStyles.custdescTxtStyle2}>
                    {'you still like to stay or back to workflows?'}
                  </Text>
                </View>
                <View>
                  <DynamicButtonGroup style={styles.buttons}>

                      <DynamicButton
                      testID={workflows_test_ids.workflow_ison_workorder_cancel}
                      accessible={true}
                      accessibilityLabel={workflows_test_ids.workflow_ison_workorder_cancel}
                      title={Strings.CANCEL}
                      Icon={CloseMainIcon}
                      btnSizeValue={iconSizeValue}
                     onPress={onClose}
                    />

                    <DynamicButton
                      testID={workflows_test_ids.workflow_ison_workorder}
                      accessible={true}
                      accessibilityLabel={workflows_test_ids.workflow_ison_workorder}
                      title={'Back'}
                      Icon={ArrowIcon}
                      btnSizeValue={iconSizeValue}
                       onPress={() => navigation.goBack()}
                    />
                  </DynamicButtonGroup>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default WorningNotSelectedModal;

const styles = StyleSheet.create({
  buttons: {
    padding: 10,
  },
});

