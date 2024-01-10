import React from 'react';
import {View} from 'react-native';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import CreateEQHeader from './CreateEQHeader';
import EquipementUI from './EquipementUI';

const CreateEquipment = ({route, navigation}) => {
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
      <CreateEQHeader
        title={'Create Equipement'}
        route={route?.params}
        navigation={navigation}
        reload={''}
      />
      <EquipementUI
        showSaveBtn={true}
        params={route?.params}
        navigation={navigation}
      />
    </View>
  );
};

export default CreateEquipment;
