import React from "react";
import { StyleSheet, View, Text, TextInput, Pressable } from "react-native";
import Colors from "../../utils/Colors";
import Icon from "react-native-vector-icons/Ionicons";
import { scale } from "../../utils/Responsive";
import { parts_test_ids } from "../../utils/AutomationTestId";
import { getRolePermission } from "../../utils/rolePermissions";
import {theme} from '../../theme';
import { scaleIconBox } from "../../utils/Values";
import { useFontSize } from "../../components/FontSizeContext";
import InputPlaceholder, { showsPlaceholderOverlay } from "../../components/atoms/InputPlaceholder";

const COST_PLACEHOLDER = "Enter Cost";
const COST_PLACEHOLDER_COLOR = "#ccc";

export default function SerialCatalogCard({
  serialNo,
  isLastItem,
  checked,
  onPress,
  cost,
  editCost,
  onChangeText,
  defaultEditCost,
  costMethod,
  costErrorMsg,
  isWoCompleted,
  // Display only (Collect Payment's parts list): checkbox and cost field can't be changed.
  readOnly = false,
  // Overrides the serial number text (Collect Payment uses a smaller size).
  titleStyle,
}) {
  const isChecked = checked || (costMethod === "7" && !!editCost);
  // const canEditCart = getRolePermission('parts.cart.edit') && !isWoCompleted;
  const canEditCart = getRolePermission('parts.cart.edit') && !isWoCompleted && !readOnly;
  // Re-renders on an icon size change so the checkbox grows with its tick.
  useFontSize();
  // See atoms/InputPlaceholder: the 100-wide cost field clipped "Enter Cost"
  // on Android at a large text size.
  const showCostPlaceholder = showsPlaceholderOverlay({
    placeholder: COST_PLACEHOLDER,
    // Mirrors what the field shows (its value is String(editCost)).
    isEmpty: String(editCost) === "",
    multiline: false,
  });

  return (
    <View style={[!isLastItem && styles.bottomBorder]}>
      <View style={styles.row}>
        <View style={styles.content}>
          {/* <Text style={styles.title}>{serialNo}</Text> */}
          <Text style={[styles.title, titleStyle]}>{serialNo}</Text>
        </View>

        <View style={styles.checkboxWrapper}>
          <Pressable
            testID={parts_test_ids.parts_serial_card_checkbox(serialNo)}
            accessible={true}
            accessibilityLabel={parts_test_ids.parts_serial_card_checkbox(serialNo)}
            onPress={onPress}
            disabled={!canEditCart}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <View style={[styles.checkboxBox, styles.checkboxBoxSize(), isChecked && styles.checkboxBoxChecked]}>
              {isChecked && <Icon name="checkmark" size={theme.iconSize.px12} color="#fff" />}
            </View>
          </Pressable>
        </View>
      </View>
      {costMethod === "7" && (
        <>
        <View style={styles.textInputContainer}>
          <View>
          <TextInput
            value={String(editCost)}
            maxLength={10}
            onChangeText={onChangeText}
            placeholder={showCostPlaceholder ? undefined : COST_PLACEHOLDER}
            style={styles.textInput}
            placeholderTextColor={COST_PLACEHOLDER_COLOR}
            keyboardType={"decimal-pad"}
            editable={canEditCart}
            testID={parts_test_ids.parts_serial_card_cost_input(serialNo)}
            accessible={true}
            accessibilityLabel={parts_test_ids.parts_serial_card_cost_input(serialNo)}
          />
          {showCostPlaceholder && (
            <InputPlaceholder
              text={COST_PLACEHOLDER}
              style={[styles.textInput, styles.costPlaceholderInset]}
              color={COST_PLACEHOLDER_COLOR}
            />
          )}
          </View>
          <Text style={styles.cost}> / {cost}</Text>
        </View>
        {costErrorMsg && <Text style={styles.error}>{costErrorMsg}</Text>}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#dcdcdc",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  content: {
    flex: 1,
    paddingHorizontal: scale(10),
    paddingVertical: scale(4),
  },
  title: {
    fontSize: theme.fontSize.base,
    fontWeight: "700",
    color: "#222",
  },
  textInputContainer: {
    marginHorizontal: scale(8),
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: scale(3)
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#dcdcdc",
    borderRadius: 8,
    fontSize: theme.fontSize.base,
    fontWeight: "500", width: 100,
    color: "#222",
    padding:6,
    
  },
  cost: {
    fontSize: theme.fontSize.base,
    fontWeight: "700",
    width: 100,
    color: "#222"
  },
  checkboxWrapper: {
    transform: [{ scale: 1.4 }],
    justifyContent: "center",
    alignItems: "center",
     marginRight: 10,
  },
  checkboxBox: {
    borderWidth: 1,
    borderRadius: 2,
    borderColor: '#dcdcdc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // 18 at the default size, growing by as much as the tick inside it.
  checkboxBoxSize: () => ({
    width: 18 + scaleIconBox(theme.iconSize.px12) - theme.iconSize.px12,
    height: 18 + scaleIconBox(theme.iconSize.px12) - theme.iconSize.px12,
  }),
  checkboxBoxChecked: {
    borderColor: Colors.blue7,
    backgroundColor: Colors.blue7,
  },
  // The input's border (1) + padding (6), drawn without a second border.
  costPlaceholderInset: {
    borderWidth: 0,
    paddingLeft: 7,
    paddingRight: 7,
  },
  error:{
    color: "red",
    fontSize: theme.fontSize.xs,
    marginTop: 5,
    marginLeft: 8
  }
});
