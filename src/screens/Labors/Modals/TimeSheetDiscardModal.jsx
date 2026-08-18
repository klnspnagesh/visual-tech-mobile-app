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
import { increaseIconSize, FlexProps, JustifyContentProps } from '../../../utils/Values';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import DynamicButton from '../../../components/DynamicButton';
import { labor_test_ids } from '../../../utils/AutomationTestId';

const TimeSheetDiscardModal = ({ isVisible, onClose, onSave }) => {
  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);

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
            <View style={CreateWoSaveDiscardStyles.ImageGalleryView}>
              <View style={CreateWoSaveDiscardStyles.fisrtView}>
                <Text style={CreateWoSaveDiscardStyles.ImageGallerytxt(fontSize)}>
                  Discard Changes?
                </Text>
                <Pressable
                  testID={labor_test_ids.labor_discard_modal_close}
                  accessible={true}
                  accessibilityLabel={labor_test_ids.labor_discard_modal_close}
                  onPress={onClose}
                  hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
                  <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                </Pressable>
              </View>
            </View>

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
    marginTop: 10,
  },
});
