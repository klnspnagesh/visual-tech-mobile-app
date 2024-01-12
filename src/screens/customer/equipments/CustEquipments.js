import React from 'react';
import {View, Text} from 'react-native';
import Equipment from '../../equipment/Equipment';

const CustEquipments = ({route, navigation, data}) => {
  console.log(data, 'line5');
  return (
    <View style={{flex: 1, backgroundColor: 'white'}}>
      <Equipment
        route={route}
        navigation={navigation}
        dynamicHeader={true}
        eqptData={data?.Equipments}
      />
    </View>
  );
};
export default CustEquipments;
