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

const EquipAttachmentModal = ({
  visible,
  onClose,
  onCameraPress,
  onGalleryPress,
  onTesseractPress,
  onNativeScanPress,
  isConnected,
}) => {

  const { fontSize, iconSize } = useFontSize();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <Pressable
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}>
        <View style={styles.modalContent}>
          <View style={styles.optionContainer}>
            <Pressable
              onPress={isConnected ? onCameraPress : undefined}
              style={[styles.option, !isConnected && styles.optionDisabled]}>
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
              onPress={isConnected ? onGalleryPress : undefined}
              style={[styles.option, !isConnected && styles.optionDisabled]}>
              <View style={styles.iconWrapper}>
                <Icon
                  name={IconNames.DOCUMENT}
                  size={increaseIconSize(IconSizes.LARGE, iconSize)}
                  color={Colors.white}
                />
              </View>
              <Text style={styles.optionText(fontSize)}>Gallery</Text>
            </Pressable>

            <Pressable onPress={onTesseractPress} style={styles.option}>
              <View style={styles.iconWrapper}>
                <Icon
                  name="document-text-outline"
                  size={increaseIconSize(IconSizes.LARGE, iconSize)}
                  color={Colors.white}
                />
              </View>
              <Text style={styles.optionText(fontSize)}>Tesseract OCR</Text>
            </Pressable>

            <Pressable onPress={onNativeScanPress} style={styles.option}>
              <View style={styles.iconWrapper}>
                <Icon
                  name="scan-outline"
                  size={increaseIconSize(IconSizes.LARGE, iconSize)}
                  color={Colors.white}
                />
              </View>
              <Text style={styles.optionText(fontSize)}>Android OCR</Text>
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
    height: 150,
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
  optionDisabled: {
    opacity: 0.35,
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
