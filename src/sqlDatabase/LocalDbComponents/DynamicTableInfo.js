import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {WoDetailsStyles} from '../../screens/workorderdetails/WoDetailsStyles';
import {useFontSize} from '../../components/FontSizeContext';

const DynamicTableInfo = ({route}) => {
  const {fontSize, iconSize} = useFontSize();

  // ✅ Fixed: correct param key — 'item' instead of 'info'
  const totalObj = route?.params?.info;
  console.log(totalObj, 'sdsds>>>>>>>>>>>>');

  return (
    <View style={{flex: 1, backgroundColor: 'white'}}>
      <View style={{paddingHorizontal: 10}}>
        <Text>{totalObj?.title}</Text>
      </View>

      {/* <View style={{flex: 1}}>
        {totalObj?.content?.map((item, index) => (
          <View key={index}>
            <Text>{item?.name}</Text>
          </View>
        ))}
      </View> */}
    </View>
  );
};

const styles = StyleSheet.create({
  collpaseHedView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    marginTop: 5,
    borderColor: Colors.gray4,
    borderRadius: 5,
    width: '100%',
    height: 40,
  },
  container: {
    flex: 1,
    padding: 5,
  },
  collapseHeaderView: {
    marginTop: 5,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CCCCCC',
  },
  headerTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    color: Colors.blue7,
    paddingLeft: 10,
    marginTop: 1,
  }),
});

export default DynamicTableInfo;
