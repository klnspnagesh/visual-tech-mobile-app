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
import {theme} from '../../../theme';
import { IconNames } from '../../../utils/Values';
import { useFontSize } from '../../../components/FontSizeContext';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
import Strings from '../../../utils/Strings';
import ModalHeader from '../../../components/molecules/ModalHeader';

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
          <ModalHeader
            title={Strings.ATTACH}
            centerTitle
            inset={{top: 20, horizontal: 30}}
            radius={50}
            titleStyle={styles.headerTitle}
          />
          {/* <View style={styles.header}> */}
          {/*   <Text style={styles.headerText}>{Strings.ATTACH}</Text> */}
          {/* </View> */}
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
                  size={theme.iconSize.px25}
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
                  size={theme.iconSize.px25}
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
    minHeight: 150,
    width: '100%',
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    paddingVertical: 20,
    paddingHorizontal: 30,
    // Clips the red header bar to the sheet's 50px top corners.
    overflow: 'hidden',
  },
  // Red header bar, pulled out over the sheet's padding (20 vertical, 30
  // horizontal) so it runs edge to edge. Title centred so the rounded
  // corners don't clip it.
  header: {
    alignSelf: 'stretch',
    marginTop: -20,
    marginHorizontal: -30,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
  },
  headerText: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    textAlign: 'center',
    // color: Colors.modalHeaderText,
  },
  // The sheet is dark, so the default near-black header title is unreadable.
  // Now the header bar is themed (ModalHeader, as on web), so its own computed
  // text colour applies instead.
  headerTitle: {
    // color: Colors.white,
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
   fontSize:theme.fontSize.sm
  }),
});

export default EquipAttachmentModal;
