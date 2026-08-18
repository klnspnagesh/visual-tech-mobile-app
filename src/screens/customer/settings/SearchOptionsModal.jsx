import {
  Modal,
  StyleSheet,
  Text,
  View,
  Pressable,
} from 'react-native';
import React, { useState, memo } from 'react';
 
import {
  alignProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
  JustifyContentProps,
  ModalPositions,
} from '../../../utils/Values';
 
import { isTablet } from 'react-native-device-info';
import Colors from '../../../utils/Colors';
import { useFontSize } from '../../../components/FontSizeContext';
import { customer_test_ids } from '../../../utils/AutomationTestId';
 
const SearchOptionsModal = ({
  modalVisible,
  closeModal,
  searchOptions,
  onSelectingOption,
  selectedOption,
}) => {
  const { fontSize } = useFontSize();
 
  /* -------------------- STATE -------------------- */
  const [selectedKey, setSelectedKey] = useState(selectedOption || null);
 
  /* -------------------- HANDLERS -------------------- */
  const onSelectItem = (item) => {
    setSelectedKey(item.key);
 
    if (onSelectingOption) {
      onSelectingOption(item.key); // pass key to AllCustomers
    }
 
    // close modal after selection
    closeModal();
  };
 
  /* -------------------- RENDER ITEM -------------------- */
  const RenderItem = memo(({ item }) => {
    const isChecked = selectedKey === item.key;
 
    return (
      <Pressable
        testID={customer_test_ids.search_options_modal_item(item.key)}
        accessible={true}
        accessibilityLabel={customer_test_ids.search_options_modal_item(item.key)}
        style={styles.itemContainer}
        onPress={() => onSelectItem(item)}
      >
        {/* Checkbox */}
        <View style={styles.checkbox(isChecked)}>
          {isChecked && <View style={styles.checkboxInner} />}
        </View>
 
        <Text
          style={styles.labelText(
            increaseFontSize(FontsValues.MEDIUM, fontSize)
          )}
        >
          {item.label}
        </Text>
      </Pressable>
    );
  });
 
  /* -------------------- UI -------------------- */
  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent
      visible={modalVisible}
      onRequestClose={closeModal}
    >
      {/* Overlay */}
      <Pressable
        testID={customer_test_ids.search_options_modal_backdrop}
        accessible={true}
        accessibilityLabel={customer_test_ids.search_options_modal_backdrop}
        style={styles.pressableContainer}
        onPress={closeModal}
      >
        <View style={styles.modalContainer}>
          {/* Modal Content */}
          <Pressable style={styles.modalMain}>
            {searchOptions.map((item) => (
              <RenderItem key={item.id} item={item} />
            ))}
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
};
 
export default SearchOptionsModal;
 
/* -------------------- STYLES -------------------- */
const styles = StyleSheet.create({
  pressableContainer: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
 
  modalContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXSTART,
    alignItems: alignProps.ITEMSCENTER,
    top: 85,
    right: 10,
  },
 
  modalMain: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ccc',
    backgroundColor: Colors.white,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignSelf: 'flex-end',
    top: isTablet() ? 10 : 0,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
 
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
 
  checkbox: (checked) => ({
    width: 18,
    height: 18,
    borderRadius: 3,
    borderWidth: 2,
    borderColor: checked ? Colors.blue7 : Colors.gray,
    alignItems: 'center',
    justifyContent: 'center',
  }),
 
  checkboxInner: {
    width: 10,
    height: 10,
    backgroundColor: Colors.blue7,
    borderRadius: 2,
  },
 
  labelText: (fontSize) => ({
    marginLeft: 10,
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize,
    letterSpacing: 0.25,
  }),
});