import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
} from 'react-native';
import { CreateWoSaveDiscardStyles } from '../../workorder/workorder/modals/CreateWoSaveDiscardStyles';
import { useFontSize } from '../../../components/FontSizeContext';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import DynamicButton from '../../../components/DynamicButton';
import { labor_test_ids } from '../../../utils/AutomationTestId';
import { scale } from '../../../utils/Responsive';
import ModalHeader from '../../../components/molecules/ModalHeader';
import DynamicButtonGroup from '../../../components/molecules/DynamicButtonGroup';

const TimeSheetDiscardModal = ({ isVisible, onClose, onSave }) => {
  const { fontSize } = useFontSize();
  const iconSizeValue = 22;

  return (
    <Modal
      animationType="fade"
      transparent
      supportedOrientations={['portrait', 'landscape']}
      visible={isVisible}>
      <Pressable
        testID={labor_test_ids.labor_discard_modal_backdrop}
        // Holds the close / Cancel / Discard controls: not one element, or iOS hides them
        accessible={false}
        accessibilityLabel={labor_test_ids.labor_discard_modal_backdrop}
        style={CreateWoSaveDiscardStyles.mainView}
        onPress={onClose}>
        <>
          <View style={CreateWoSaveDiscardStyles.modalView}>
            {/* Header */}
            <ModalHeader
              title="Discard Changes?"
              onClose={onClose}
              closeTestID={labor_test_ids.labor_discard_modal_close}
              inset={scale(6)}
              radius={8}
            />
           
            {/* Body */}
            <Text style={CreateWoSaveDiscardStyles.custdescTxtStyle(fontSize)}>
              Changes have been made to the time log. Are you sure you want to discard these changes?
            </Text>

            {/* Buttons */}
            <DynamicButtonGroup style={styles.buttons}>
              <DynamicButton
                testID={labor_test_ids.labor_discard_modal_cancel}
                accessible={true}
                accessibilityLabel={labor_test_ids.labor_discard_modal_cancel}
                title="Cancel"
                Icon={CloseMainIcon}
                btnSizeValue={iconSizeValue}
                onPress={onClose}
              />
              <DynamicButton
                testID={labor_test_ids.labor_discard_modal_discard}
                accessible={true}
                accessibilityLabel={labor_test_ids.labor_discard_modal_discard}
                title="Discard"
                Icon={SaveIcon}
                btnSizeValue={iconSizeValue}
                onPress={onSave}
              />
            </DynamicButtonGroup>
          </View>
        </>
      </Pressable>
    </Modal>
  );
};

export default TimeSheetDiscardModal;

const styles = StyleSheet.create({
  buttons: {
    marginTop: 10,
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
});
