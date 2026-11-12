import React from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  Pressable,
} from 'react-native';
import { Checkbox } from 'react-native-paper';
import {theme} from '../theme';
import { JustifyContentProps, scaleIconBox } from '../utils/Values';
import Colors from '../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import { scale } from '../utils/Responsive';
import { cart_counter_test_ids } from '../utils/AutomationTestId';
import { getRolePermission } from '../utils/rolePermissions';

const CartItemCounter = ({ handleAddPress, handleDecrement, handleIncrement, handleManualChange, onDeletePress, value, item, disable, setEditingPartNumber, editingPartNumber, containerStyle, floatingStyle, vertical, isSerialPart, serialData = [], onSerialCheck, partNumber, costMethod, description, isWoCompleted }) => {
  const canEdit = getRolePermission('parts.cart.edit') && !isWoCompleted;
  const canRemove = canEdit && getRolePermission('parts.cart.remove');

  if (isSerialPart) {
    return (
      <View style={[styles.container, containerStyle]}>
        <View style={[styles.serialFloating, floatingStyle]}>
          {serialData.map((serialItem, idx) => (
            <View
              key={serialItem.serialNo ?? idx}
              style={[styles.serialCheckRow, idx < serialData.length - 1 && styles.serialCheckRowBorder]}
            >
              <Checkbox
                testID={cart_counter_test_ids.serial_checkbox(serialItem.serialNo ?? idx)}
                accessible={true}
                accessibilityLabel={cart_counter_test_ids.serial_checkbox(serialItem.serialNo ?? idx)}
                color={Colors.blue7}
                uncheckedColor="#dcdcdc"
                status={serialItem.matched ? 'checked' : 'unchecked'}
                disabled={!canEdit}
                onPress={() => onSerialCheck?.(serialItem, partNumber, costMethod, description)}
              />
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, containerStyle]}>
      <View style={[styles.floatingContainer, floatingStyle]}>

          {value === 0 && editingPartNumber !== item.part_number ? (
            <Pressable
              testID={cart_counter_test_ids.add(item.part_number)}
              accessible={true}
              accessibilityLabel={cart_counter_test_ids.add(item.part_number)}
              disabled={disable || isWoCompleted}
              onPress={() => handleAddPress(item)}
              style={[styles.animatedWrapper, addCircleSize()]}>
              <Icon name="add" size={theme.iconSize.base} color={Colors.white} />
            </Pressable>
          ) : vertical ? (
            <View style={styles.verticalLayout}>
              {canRemove && (
                <View style={styles.deleteContainerVertical}>
                  <Pressable
                    testID={cart_counter_test_ids.delete(item.part_number)}
                    accessible={true}
                    accessibilityLabel={cart_counter_test_ids.delete(item.part_number)}
                    onPress={() => onDeletePress(item)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Icon name="trash-outline" size={theme.iconSize.sm} color={Colors.black} />
                  </Pressable>
                </View>
              )}
              <View style={[styles.qtyInner, (disable || !canEdit) && styles.qtyInnerCompact]}>
                {!disable && canEdit && (
                  <Pressable
                    testID={cart_counter_test_ids.decrement(item.part_number)}
                    accessible={true}
                    accessibilityLabel={cart_counter_test_ids.decrement(item.part_number)}
                    onPress={() => handleDecrement(item)}
                    style={styles.qtyButtonFull}
                    hitSlop={{ top: 10, bottom: 10, left: 0, right: 0 }}
                  >
                    <Icon name="remove" size={theme.iconSize.px22} color={Colors.blue7} />
                  </Pressable>
                )}
                <TextInput
                  testID={cart_counter_test_ids.qty_input(item.part_number)}
                  accessible={true}
                  accessibilityLabel={cart_counter_test_ids.qty_input(item.part_number)}
                  style={[styles.qtyInput, { minWidth: Math.max(32, value?.toString().length * 12) }]}
                  value={value?.toString()}
                  onChangeText={(text) => handleManualChange(item, text)}
                  keyboardType="number-pad"
                  maxLength={4}
                  returnKeyType="done"
                  editable={!disable && canEdit}
                  onFocus={() => setEditingPartNumber(item.part_number)}
                  onBlur={() => {
                    setEditingPartNumber(null);
                    if (!value) {
                      handleManualChange(item, '0');
                    }
                  }}
                />
                {!disable && canEdit && (
                  <Pressable
                    testID={cart_counter_test_ids.increment(item.part_number)}
                    accessible={true}
                    accessibilityLabel={cart_counter_test_ids.increment(item.part_number)}
                    onPress={() => handleIncrement(item)}
                    style={styles.qtyButtonFull}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Icon name="add" size={theme.iconSize.px22} color={Colors.blue7} />
                  </Pressable>
                )}
              </View>
            </View>
          ) : (
            <View style={{flexDirection:'row'}}>
              {canRemove && (
                <View style={styles.deleteContainer}>
                  <Pressable
                    testID={cart_counter_test_ids.delete(item.part_number)}
                    accessible={true}
                    accessibilityLabel={cart_counter_test_ids.delete(item.part_number)}
                    onPress={() => onDeletePress(item)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 0 }}
                  >
                    <Icon name="trash-outline" size={theme.iconSize.sm} color={Colors.black} />
                  </Pressable>
                </View>
              )}
              <View
                style={[styles.qtyInner, (disable || !canEdit) && styles.qtyInnerCompact]}
              >
                {!disable && canEdit && (
                <Pressable
                  testID={cart_counter_test_ids.decrement(item.part_number)}
                  accessible={true}
                  accessibilityLabel={cart_counter_test_ids.decrement(item.part_number)}
                  onPress={() => handleDecrement(item)}
                  style={styles.qtyButtonFull}
                  hitSlop={{ top: 10, bottom: 10, left: 0, right: 0 }}
                >
                  <Icon name="remove" size={theme.iconSize.px22} color={Colors.blue7} />
                </Pressable>
                )}
                <TextInput
                  testID={cart_counter_test_ids.qty_input(item.part_number)}
                  accessible={true}
                  accessibilityLabel={cart_counter_test_ids.qty_input(item.part_number)}
                  style={[styles.qtyInput, { minWidth: Math.max(32, value?.toString().length * 12) }]}
                  value={value?.toString()}
                  onChangeText={(text) => handleManualChange(item, text)}
                  keyboardType="number-pad"
                  maxLength={4}
                  returnKeyType='done'
                  editable={!disable && canEdit}
                  onFocus={() => setEditingPartNumber(item.part_number)}
                  onBlur={() => {
                    setEditingPartNumber(null);
                    if (!value) {
                      handleManualChange(item, '0');
                    }
                  }}
                />
                {!disable && canEdit && (
                <Pressable
                  testID={cart_counter_test_ids.increment(item.part_number)}
                  accessible={true}
                  accessibilityLabel={cart_counter_test_ids.increment(item.part_number)}
                  onPress={() => handleIncrement(item)}
                  style={styles.qtyButtonFull}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Icon name="add" size={theme.iconSize.px22} color={Colors.blue7} />
                </Pressable>
                )}
              </View>
            </View>
          )}
      </View>
    </View>
  );
};

export default React.memo(CartItemCounter);

// The blue "+" circle, sized like the icon inside it: at a fixed 30 the "+",
// which grows with the icon setting and the device font size, filled the
// circle and its arms hit the edge.
const addCircleSize = () => {
  const size = scaleIconBox(30);
  return { width: size, height: size, borderRadius: size / 2 };
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  floatingContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
  },
  serialFloating: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  serialCheckRow: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: scale(4),
  },
  serialCheckRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#dcdcdc',
  },
  animatedWrapper: {
    overflow: 'hidden',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: 'center',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.blue7,
    borderColor: "transparent",
  },
  verticalLayout: {
    flexDirection:'row',
    alignItems: 'stretch',
    gap: scale(4),
  },
  deleteContainerVertical: {
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(4),
    borderRadius: 10,
    borderColor: Colors.blue7,
  },
  qtyInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.white,
    borderRadius:10,
    borderColor: Colors.blue7,
    borderWidth: 1.5,
    minWidth: 75,
  },
  qtyInnerCompact: {
    justifyContent: "center",
  },
  qtyInput: {
    textAlign: 'center',
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    justifyContent:'center',
    paddingVertical: 5,
    // Sized by its digits (minWidth is the 1x floor), so a quantity drawn at
    // a large text size is not squeezed out by the - / + buttons.
    flexGrow: 1,
    flexBasis: 'auto',
  },
  // Sized by its icon first, then sharing any spare width. flex: 1 started
  // it at 0, so the counter's width ignored the buttons and a + / - grown
  // with the icon size was clipped.
  qtyButtonFull: {
    flexGrow: 1,
    flexBasis: 'auto',
    alignItems: 'center',
    justifyContent: 'center',
    // Fills the row's height. A percentage height here resolved against an
    // auto-height parent and stretched the counter once it sat in flow.
    alignSelf: 'stretch',
    paddingVertical: 8,
    paddingHorizontal:2,
  },
  deleteContainer: {
    borderWidth: 1.5,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
    padding: scale(4),
    borderRadius: 10,
    borderColor: Colors.blue7,
  },
});
