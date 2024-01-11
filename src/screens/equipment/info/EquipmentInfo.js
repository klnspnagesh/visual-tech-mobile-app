import React from 'react';
import {View} from 'react-native';
import EquipmentInfoStyles from './EquipmentInfoStyles';
import EquipementUI from '../EquipementUI';

const EquipmentInfo = ({route}) => {
  console.log(route, 'roureeqip');
  const data = route?.params?.params ? route?.params?.params : route?.params;
  const equipmentTypeFun = async () => {
    try {
    } catch (err) {}
  };

  const getPartsNoFun = async () => {
    try {
    } catch (err) {}
  };

  const getManufacturDataFun = async () => {
    try {
    } catch (err) {}
  };

  React.useEffect(() => {
    equipmentTypeFun();
    getManufacturDataFun();
    getPartsNoFun();
  }, []);

  return (
    <View style={EquipmentInfoStyles.topMainView}>
      <EquipementUI data={data} />
      <View style={EquipmentInfoStyles.buttonSubView2} />
    </View>
  );
};

export default EquipmentInfo;
