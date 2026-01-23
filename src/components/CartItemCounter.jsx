import React from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  Pressable,
} from 'react-native';
import { FontsFamily, JustifyContentProps } from '../utils/Values';
import Colors from '../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';

const CartItemCounter = ({ handleAddPress, handleDecrement, handleIncrement,  handleManualChange, handleDelete, value, item, disable   }) => {
  



  const onAddPress = (item) => {
    // if (item?.cost_method === "4") {
    //   handleSerialAddPress(item);   // Call special API
    // } else {
    // }
    handleAddPress(item);          // Normal add
  };

  return (
    <View style={styles.container}>
      <View style={styles.floatingContainer}>

          {value === 0 ? (
            <Pressable
              disabled={disable}
   onPress={()=>onAddPress(item)} 
                style={styles.animatedWrapper}>
              <Icon name="add" size={35} color={Colors.white}  />
            </Pressable>
          ) : (
          <View
            style={styles.qtyInner}
          >
              <Pressable
                disabled={disable}
                onPress={() => handleDelete(item)}
                style={styles.qtyButtonFull}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 0 }}
              >
              <Icon name="trash-outline" size={18} color={Colors.blue7}  />
            </Pressable>
            <Pressable
              disabled={disable}
              onPress={()=>handleDecrement(item)}
              style={styles.qtyButtonFull}
               hitSlop={{ top: 10, bottom: 10, left: 0, right: 0 }}
            >
              <Icon name="remove" size={22} color={Colors.blue7} />
            </Pressable>
            <TextInput
              style={styles.qtyInput}
              value={value?.toString()}
              onChangeText={(text)=>handleManualChange(item, text)}
              keyboardType="number-pad"
              maxLength={3}
              returnKeyType='done'
              editable={!disable}
            />
            <Pressable
              onPress={()=>handleIncrement(item)}
              style={styles.qtyButtonFull}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              disabled={disable}
            >
              <Icon name="add" size={22} color={Colors.blue7} />
            </Pressable>
          </View>

          )}
      </View>
    </View>
  );
};

export default React.memo(CartItemCounter);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  floatingContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
  },
  animatedWrapper: {
    overflow: 'hidden',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: 'center',
    width: 42,
    height: 42,
    borderRadius: 24,
    backgroundColor: Colors.blue7,
    borderColor: "transparent",
    borderWidth: 1.5,
  },
  qtyInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.white,
    borderRadius:10,
    borderColor: Colors.blue7,
    borderWidth: 1.5,
  },
  qtyInput: {
    width: 32,
    textAlign: 'center',
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: 16,
    justifyContent:'center',
    paddingVertical: 5,
    flex: 1
  },
  qtyButtonFull: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    paddingVertical: 8,
    paddingHorizontal:2,
  },

});
