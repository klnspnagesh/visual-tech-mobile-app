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
import { FlexProps, JustifyContentProps } from '../../../utils/Values';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import DynamicButton from '../../../components/DynamicButton';
import { labor_test_ids } from '../../../utils/AutomationTestId';
import { scale } from '../../../utils/Responsive';
import ModalHeader from '../../../components/molecules/ModalHeader';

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
        accessible={true}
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
            <View style={styles.buttons}>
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
            </View>
          </View>
        </>
      </Pressable>
    </Modal>
  );
};

export default TimeSheetDiscardModal;

const styles = StyleSheet.create({
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
});
