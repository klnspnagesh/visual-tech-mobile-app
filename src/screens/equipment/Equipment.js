import React from 'react';
import {Text, View} from 'react-native';
import EquipmentStyles from '../../screens/equipment/EquipmentStyles';
import Strings from '../../utils/Strings';

const Equipment = () => {
  return (
    <View style={EquipmentStyles.mainView}>
      <Text style={EquipmentStyles.header1}>{Strings.hi}</Text>
    </View>
  );
};
export default Equipment;
