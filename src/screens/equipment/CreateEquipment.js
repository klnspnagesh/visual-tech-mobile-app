import React from 'react';
import {Alert, BackHandler, View} from 'react-native';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import CreateEQHeader from './CreateEQHeader';
import EquipementUI from './EquipementUI';
import {addEquipmentFun} from '../../services/EquipmentServices';
import {
  CHANNEL_SOUND,
  CREATE_EQUIPMENT,
  CreateEquipPage_values,
  equipRequiredFields,
  fieldDisplayNames,
} from '../../utils/constants';

const CreateEquipment = ({route, navigation}) => {
  const [equipObj, setEquipObj] = React.useState({});

  React.useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      CreateEquipPage_values.hardwareBackPress,
      hardwareBackPressHandler,
    );

    return () => backHandler.remove();
  }, [hardwareBackPressHandler]);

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

  const validateNotNull = React.useCallback((obj, requiredFields) => {
    for (const field of requiredFields) {
      if (!obj[field]) {
        const errorMessage = CreateEquipPage_values.createErrorMessage(
          getDisplayName(field),
        );
        Alert.alert(errorMessage);
        return false;
      }
    }
    return true;
  }, []);

  const getDisplayName = field => {
    return fieldDisplayNames[field] || field;
  };

  const createEquipFun = React.useCallback(
    async (inpObj, user, sono, work_order_workflow_id) => {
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
    },
    [navigation, route?.params, validateNotNull],
  );

  const parametersFun = React.useCallback(
    inpObj => {
      setEquipObj(inpObj);
    },
    [setEquipObj],
  );
  const hardwareBackPressHandler = React.useCallback(() => {
    Alert.alert(
      CreateEquipPage_values.Alert_Title,
      CreateEquipPage_values.Alert_Msg,
      [
        {
          text: CreateEquipPage_values.Alert_Save,
          onPress: () => {
            const {user, sono, work_order_workflow_id} = route?.params;
            createEquipFun(equipObj, user, sono, work_order_workflow_id);
          },
        },
        {text: '', style: CHANNEL_SOUND},
        {
          text: CreateEquipPage_values.Alert_Back,
          onPress: () => {
            navigation.goBack();
          },
        },
      ],
      {cancelable: false},
    );

    return true;
  }, [createEquipFun, equipObj, navigation, route?.params]);

  React.useEffect(() => {
    equipmentTypeFun();
    getManufacturDataFun();
    getPartsNoFun();
  }, []);

  return (
    <View style={EquipmentInfoStyles.topMainView}>
      <CreateEQHeader
        title={CREATE_EQUIPMENT}
        route={route?.params}
        reload={''}
        handleBackFun={hardwareBackPressHandler}
      />
      <EquipementUI
        showSaveBtn={true}
        params={route?.params}
        navigation={navigation}
        createEquipFun={createEquipFun}
        parametersFun={parametersFun}
      />
    </View>
  );
};

export default CreateEquipment;
