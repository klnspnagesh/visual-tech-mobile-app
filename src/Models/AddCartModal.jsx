import {
  Modal,
  StyleSheet,
  Text,
  View,
  Pressable
} from 'react-native';
import React from 'react';
import { LABORSCREEN, PARTSSCREEN } from '../utils/constants';
import Colors from '../utils/Colors';
import {
  alignProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
  JustifyContentProps,
  ModalPositions
} from '../utils/Values';
import { useFontSize } from '../components/FontSizeContext';
import LaborIcon from '../assets/Images/Technician.svg';
import EquipIcon from '../assets/Images/equipment.svg';
import WFIcon from '../assets/Images/WorkFlowWrench.svg';
import PartsIcon from '../assets/Images/parts_Outline.svg';
import MiscIcon from '../assets/Images/miscoutline.svg';
import { isTablet } from 'react-native-device-info';
import { parts_test_ids } from '../utils/AutomationTestId';
import { getRolePermission } from '../utils/rolePermissions';

const AddCartItemModal = ({ addCartModal, setAddCartModal, handleNavigation }) => {

  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(24, iconSize);


  const cartItems = [
    ...(getRolePermission('parts.list.view') ? [{ id: '1', label: 'Add part(s)', icon: PartsIcon, route: PARTSSCREEN }] : []),
    // { id: '2', label: 'Add labor(s)', icon: LaborIcon, route: LABORSCREEN },
    // { id: '3', label: 'Add misc(s)', icon: MiscIcon, route: 'misc' },
    // { id: '4', label: 'Add equipment', icon: EquipIcon, route: 'equipment' },
    // { id: '5', label: 'Add workflow(s)', icon: WFIcon, route: 'workflow' },
  ];



  const RenderItem = ({ item }) => {
    const IconComponent = item.icon;
    return (
      <Pressable
        testID={parts_test_ids.add_cart_modal_item(item.route)}
        accessible={true}
        accessibilityLabel={parts_test_ids.add_cart_modal_item(item.route)}
        style={styles.itemContainer}
        onPress={() => handleNavigation(item.route)}
      >
        <IconComponent width={iconSizeValue} height={iconSizeValue} />
        <Text
          style={styles.labelText(increaseFontSize(FontsValues.MEDIUM, fontSize))}
        >
          {item?.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={addCartModal}
      onRequestClose={() => setAddCartModal(false)}
    >
      <Pressable
        testID={parts_test_ids.add_cart_modal_backdrop}
        accessible={true}
        accessibilityLabel={parts_test_ids.add_cart_modal_backdrop}
        style={styles.PressableContainer}
        onPress={() => setAddCartModal(false)}
        activeOpacity={1}
      >
        <View style={styles.modalContainer}>
            <View style={styles.modalMain}>
              { cartItems.map((item, idx)=> <RenderItem item={item} key={idx}/>)}
            </View>
        </View>
      </Pressable>
    </Modal>
  );
};

export default AddCartItemModal;

const styles = StyleSheet.create({
  PressableContainer:{
    flex: 1, 
    backgroundColor: Colors.modalbgColor 
  },
  modalContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXSTART,
    alignItems: alignProps.ITEMSCENTER,
    top: 140,
    right: 20,
    backgroundColor: 'transparent',
  },
  modalMain: {
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#cccccc',
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    paddingHorizontal: 16,
    paddingVertical: 8,
    top: isTablet() ? 10 : 0,
    shadowOffset: { width: 0, height: 2 },
    alignSelf: 'flex-end',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  labelText: (fontSize) => ({
    color: Colors.black,
    letterSpacing: 0.25,
    paddingLeft: 10,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: fontSize,
  })
});
