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
// import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import DynamicButton from '../../../components/DynamicButton';
import { labor_test_ids } from '../../../utils/AutomationTestId';
// import Colors from '../../../utils/Colors';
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
            {/* <View style={CreateWoSaveDiscardStyles.ImageGalleryView}> */}
            {/* <View style={[CreateWoSaveDiscardStyles.ImageGalleryView, styles.header]}> */}
            {/*   <View style={CreateWoSaveDiscardStyles.fisrtView}> */}
                {/* <Text style={CreateWoSaveDiscardStyles.ImageGallerytxt(fontSize)}> */}
            {/*     <Text style={[CreateWoSaveDiscardStyles.ImageGallerytxt(fontSize), styles.headerText]}> */}
            {/*       Discard Changes? */}
            {/*     </Text> */}
            {/*     <Pressable */}
            {/*       testID={labor_test_ids.labor_discard_modal_close} */}
            {/*       accessible={true} */}
            {/*       accessibilityLabel={labor_test_ids.labor_discard_modal_close} */}
            {/*       onPress={onClose} */}
            {/*       hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}> */}
            {/*       <CloseIcon width={iconSizeValue} height={iconSizeValue} /> */}
            {/*     </Pressable> */}
            {/*   </View> */}
            {/* </View> */}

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
  // Red header bar, pulled out over the card's padding (scale(6) in the shared
  // CreateWoSaveDiscardStyles.modalView) so it runs edge to edge.
  header: {
    alignItems: 'center',
    marginTop: -scale(6),
    marginHorizontal: -scale(6),
    marginBottom: scale(6),
    paddingHorizontal: scale(10),
    paddingVertical: scale(6),
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
});
