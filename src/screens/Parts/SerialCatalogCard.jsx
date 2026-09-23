import React from "react";
import { StyleSheet, View, Text, TextInput, Pressable } from "react-native";
import Colors from "../../utils/Colors";
import Icon from "react-native-vector-icons/Ionicons";
import { scale } from "../../utils/Responsive";
import { parts_test_ids } from "../../utils/AutomationTestId";
import { getRolePermission } from "../../utils/rolePermissions";
import {theme} from '../../theme';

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
}) {
  const isChecked = checked || (costMethod === "7" && !!editCost);
  const canEditCart = getRolePermission('parts.cart.edit') && !isWoCompleted;

  return (
    <View style={[!isLastItem && styles.bottomBorder]}>
      <View style={styles.row}>
        <View style={styles.content}>
          <Text style={styles.title}>{serialNo}</Text>
        </View>

        <View style={styles.checkboxWrapper}>
          <Pressable
            testID={parts_test_ids.parts_serial_card_checkbox(serialNo)}
            accessible={true}
            accessibilityLabel={parts_test_ids.parts_serial_card_checkbox(serialNo)}
            onPress={onPress}
            disabled={!canEditCart}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <View style={[styles.checkboxBox, isChecked && styles.checkboxBoxChecked]}>
              {isChecked && <Icon name="checkmark" size={theme.iconSize.px12} color="#fff" />}
            </View>
          </Pressable>
        </View>
      </View>
      {costMethod === "7" && (
        <>
        <View style={styles.textInputContainer}>
          <TextInput
            value={String(editCost)}
            maxLength={10}
            onChangeText={onChangeText}
            placeholder="Enter Cost"
            style={styles.textInput}
            placeholderTextColor={"#ccc"}
            keyboardType={"decimal-pad"}
            editable={canEditCart}
          />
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
    width: 18,
    height: 18,
    borderWidth: 1,
    borderRadius: 2,
    borderColor: '#dcdcdc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxBoxChecked: {
    borderColor: Colors.blue7,
    backgroundColor: Colors.blue7,
  },
  error:{
    color: "red",
    fontSize: theme.fontSize.xs,
    marginTop: 5,
    marginLeft: 8
  }
});
