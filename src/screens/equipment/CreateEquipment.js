import React from 'react';
import {ToastAndroid, View} from 'react-native';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import CreateEQHeader from './CreateEQHeader';
import EquipementUI from './EquipementUI';
import {addEquipmentFun} from '../../services/EquipmentServices';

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

  const validateNotNull = (obj, requiredFields) => {
    for (const field of requiredFields) {
      if (!obj[field]) {
        const errorMessage = `Validation failed: Field ${field} is empty`;
        ToastAndroid.showWithGravity(
          errorMessage,
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
        );
        return false;
      }
    }

    return true;
  };

  const createEquipFun = async (
    inpObj,
    equipRequiredFields,
    user,
    sono,
    work_order_workflow_id,
  ) => {
    const isValidationPassed = validateNotNull(inpObj, equipRequiredFields);
    if (isValidationPassed) {
      const resOfAddEquip = await addEquipmentFun(
        user,
        sono,
        work_order_workflow_id,
        inpObj,
      );
      if (resOfAddEquip.success) {
        route?.params?.refreshnewEquipment(resOfAddEquip);
        navigation.goBack({resOfAddEquip});
      }
    }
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
        createEquipFun={createEquipFun}
      />
    </View>
  );
};

export default CreateEquipment;
