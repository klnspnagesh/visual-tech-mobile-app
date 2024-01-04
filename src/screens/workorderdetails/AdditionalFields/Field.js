import React from 'react';
import {View, Text, TextInput, StyleSheet} from 'react-native';
import {WINDOWWIDTH} from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {FontsFamily} from '../../../utils/Values';

const Field = ({field}) => {
  // const [keyFieldValue, setKeyFieldValue] = React.useState(field?.value);

  const handleKeyFieldValChange = text => {
    // setKeyFieldValue(text);
  };

  return (
    // <View style={{flex: 1, paddingHorizontal: 10}}>
    //   <View style={{flexDirection: 'row'}}>
    //     <View style={{padding: 10}}>
    //       <Text style={{width: 80}} numberOfLines={2}>
    //         {field?.name}
    //       </Text>
    //     </View>

    //     <View style={{padding: 10}}>
    //       <TextInput
    //         style={styles.keyFieldInput}
    //         placeholder="No value here..."
    //         placeholderTextColor="#CCCCCC"
    //         onChangeText={handleKeyFieldValChange}
    //         value={field?.value}
    //       />
    //     </View>
    //   </View>
    // </View>
    <View style={styles.autoLayout}>
      <View style={styles.extraField}>
        <Text style={styles.subTitle} numberOfLines={3}>
          {field?.name}
        </Text>
      </View>
      <View style={styles.selfTextField}>
        <TextInput
          style={styles.keyFieldInput}
          placeholder="No value here..."
          placeholderTextColor="#CCCCCC"
          onChangeText={handleKeyFieldValChange}
          value={field?.value}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  autoLayout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: (WINDOWWIDTH * 98) / 100,
    height: 40,
  },
  extraField: {
    width: 133,
    height: 64,
    fontFamily: 'Sofia Pro',
    fontStyle: 'normal',
    fontWeight: '400',
    fontSize: 14,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    letterSpacing: 0.01,
    color: '#585A5B',
  },
  selfTextField: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: 200,
    height: 33, // Reduced height
    // borderWidth: 1,
    backgroundColor: '#F4F4F4',
    // borderColor: '#CCCCCC',
    borderRadius: 5,
  },

  keyFieldInput: {
    fontFamily: 'Sofia Pro',
    fontStyle: 'normal',
    fontWeight: '500',
    fontSize: 12,
    borderRadius: 5,
    letterSpacing: 0.01,

    // color: '#3A3D41',
    width: (WINDOWWIDTH * 50) / 100,
    height: 33,
    // backgroundColor: '#F4F4F4', // Gray background color
    padding: 7, // Adjust padding as needed
  },
  subTitle: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 14,
    color: '#585A5B',
  },
});

export default Field;
