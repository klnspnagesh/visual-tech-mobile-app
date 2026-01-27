import React, { useEffect, useState } from "react";
import { StyleSheet, View, Text } from "react-native";
import Colors from "../../utils/Colors";
import { Checkbox } from "react-native-paper";

export default function SerialCatalogCard({
  item,
  isLastItem,
  barcode,
  onCheckboxPress,
}) {
  const [checked, setChecked] = useState(false);

  console.log(barcode,'barcode in serial card')
  // Auto-check when barcode matches serialNo
  useEffect(() => {
    if (barcode && item?.serialNo && barcode === item.serialNo) {
      setChecked(true);
    }
  }, [barcode, item?.serialNo]);

  const handlePress = () => {
    const newValue = !checked;
    setChecked(newValue);

    if (onCheckboxPress) {
      onCheckboxPress(item, newValue);
    }
  };

  return (
    <View style={[!isLastItem && styles.bottomBorder]}>
      <View style={styles.row}>
        <View style={styles.content}>
          <Text style={styles.title}>{item?.serialNo}</Text>
        </View>

        <Checkbox
          color={Colors.blue7}
          uncheckedColor="#dcdcdc"
          status={checked ? "checked" : "unchecked"}
          onPress={handlePress}
        />
      </View>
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
});
