import React, { useState } from "react";
import { SafeAreaView, StyleSheet, View, Text, Pressable, Alert } from "react-native";
import Colors from "../../utils/Colors";

export default function SerialCatalogCard(serialsData, barcode) {
  const [checked, setChecked] = useState({});
  

  const toggleCheckbox = (id) => {
    setChecked((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <Pressable style={styles.card}>

        {serialsData?.serialsData?.map((item, index) => {
           const isChecked = checked[item?.serial_id] || item?.serial_number === barcode || false;
          
          return (
            <View
               key={item?.serial_id}
              style={[
                styles.rowContainer,
                index !== serialsData.length - 1 && styles.bottomBorder,
              ]}
            >
              <View style={styles.row}>
                <View style={styles.content}>
                  <Text style={styles.title}>{item?.serial_number} - {item?.serial_id}</Text>

                </View>

                {/* Checkbox */}
                <Pressable
                  onPress={() => {console.log(item);toggleCheckbox(item?.serial_id)}}
                  style={[
                    styles.checkbox,
                    isChecked && styles.checkboxChecked,
                  ]}
                >
                  {isChecked && <Text style={styles.tick}>✓</Text>}
                </Pressable>
              </View>
            </View>
          );
        })}

      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    margin: 8,
  },

  // YOUR CARD → unchanged
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 5,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },

  /* bottom border only */
  rowContainer: {
    // paddingVertical: 10,
  },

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
    padding:5
  },

  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#222",
  },

  subtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },

  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: Colors.blue7,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },

  checkboxChecked: {
    backgroundColor: Colors.blue7,
  },

  tick: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
