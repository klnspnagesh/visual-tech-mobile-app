import React from "react";
import { StyleSheet, View, Text, TextInput } from "react-native";
import Colors from "../../utils/Colors";
import { Checkbox } from "react-native-paper";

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
  costErrorMsg
}) {
  return (
    <View style={[!isLastItem && styles.bottomBorder]}>
      <View style={styles.row}>
        <View style={styles.content}>
          <Text style={styles.title}>{serialNo}</Text>
        </View>

        <Checkbox
          color={Colors.blue7}
          uncheckedColor="#dcdcdc"
          status={checked ? "checked" : "unchecked"}
          onPress={onPress}
        />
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
    padding: 5,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#222",
  },
  textInputContainer: {
    margin: 8,
    flexDirection: "row",
    alignItems: "center"
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#dcdcdc",
    borderRadius: 8,
    fontSize: 16,
    fontWeight: "500", width: 100,
    color: "#222",
    padding:6,
    
  },
  cost: {
    fontSize: 16,
    fontWeight: "700",
    width: 100,
    color: "#222"
  },
  error:{
    color: "red",
    fontSize: 12,
    marginTop: 5,
    marginLeft: 8
  }
});
