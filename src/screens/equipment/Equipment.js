import React from 'react';
import {Text, View, SafeAreaView} from 'react-native';
import EquipmentStyles from '../../screens/equipment/EquipmentStyles';

const Equipment = ({navigation}) => {
  return (
    <SafeAreaView>
      <View>
        <Text style={EquipmentStyles.header1}>This is Equipment</Text>
      </View>
    </SafeAreaView>
  );
};

export default Equipment;
