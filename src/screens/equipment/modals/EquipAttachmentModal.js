import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import { increaseIconSize, IconSizes, IconNames, increaseFontSize, FontsValues } from '../../../utils/Values';
import { useFontSize } from '../../../components/FontSizeContext';
import { equipment_test_ids } from '../../../utils/AutomationTestId';

const EquipAttachmentModal = ({
  visible,
  onClose,
  onCameraPress,
  onGalleryPress,
}) => {
    
  const { fontSize, iconSize } = useFontSize();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <Pressable
        testID={equipment_test_ids.equipment_attachment_modal_backdrop}
        accessible={true}
        accessibilityLabel={equipment_test_ids.equipment_attachment_modal_backdrop}
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}>
        <View style={styles.modalContent}>
          <View style={styles.optionContainer}>
            <Pressable
              testID={equipment_test_ids.equipment_attachment_modal_camera}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_attachment_modal_camera}
              onPress={onCameraPress}
              style={styles.option}>
              <View style={styles.iconWrapper}>
                <Icon
                  name={IconNames.CAMERA}
                  size={increaseIconSize(IconSizes.LARGE, iconSize)}
                  color={Colors.white}
                />
              </View>
               <Text style={styles.optionText(fontSize)}>Camera</Text>
            </Pressable>

            <Pressable
              testID={equipment_test_ids.equipment_attachment_modal_gallery}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_attachment_modal_gallery}
              onPress={onGalleryPress}
              style={styles.option}>
              <View style={styles.iconWrapper}>
                <Icon
                  name={IconNames.DOCUMENT}
                  size={increaseIconSize(IconSizes.LARGE, iconSize)}
                  color={Colors.white}
                />
              </View>
              <Text style={styles.optionText(fontSize)}>Gallery</Text>
            </Pressable>
          </View>
        </View>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalContent: {
    backgroundColor: Colors.PickerbgColor,
    height: 150, // 100–200 as requested
    width: '100%',
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    paddingVertical: 20,
    paddingHorizontal: 30,
  },
  optionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    flex: 1,
  },
  option: {
    alignItems: 'center',
  },
  iconWrapper: {
    backgroundColor: Colors.black3,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  optionText: (fontSize)=>({
    color: Colors.white,
    textAlign: 'center',
   fontSize:increaseFontSize(FontsValues.SMALL,fontSize)
  }),
});

export default EquipAttachmentModal;
