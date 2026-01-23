import React from "react";
import { StyleSheet, View, Text, Pressable } from "react-native";
import Colors from "../../utils/Colors";
import { Checkbox } from 'react-native-paper';

export default function SerialCatalogCard({ item, isChecked, onCheckboxPress,isLastItem }) {
const [checked, setChecked] = React.useState(false);
  return (
            <View
              style={[
                !isLastItem && styles.bottomBorder,
              ]}
            >
              <View style={styles.row}>
                <View style={styles.content}>
                  <Text style={styles.title}>
                    {item.serialNo}
                  </Text>
                </View>

                {/* <Pressable
                  onPress={()=> onSerialSelect(item)}
                  style={[
                    styles.checkbox,
                     styles.checkboxChecked,
                  ]}
                >
                  <Text style={styles.tick}>✓</Text>
                </Pressable> */}
                  <Checkbox
                    color={Colors.blue7}
                    uncheckedColor="#dcdcdc"
                    status={checked ? 'checked' : 'unchecked'}
                    onPress={onCheckboxPress}
                  />
              </View>
            </View>
          
        
  );
}

const styles = StyleSheet.create({
  container: {
    // // margin: 8,
    // backgroundColor: "#fff",
    // borderRadius: 12,
    // // padding: 5,
    // elevation: 4,
    // shadowColor: "#000",
    // shadowOpacity: 0.15,
    // shadowRadius: 5,
    // shadowOffset: { width: 0, height: 2 },
    
  },
  
  bottomBorder: {
    // borderWidth:2
    borderBottomWidth: 1,
    borderBottomColor: "#dcdcdc",
    // borderLeftWidth: 2 ,
    // borderRightWidth: 2 ,
    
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
