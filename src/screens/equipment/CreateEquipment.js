import React, { useEffect ,useState} from 'react';
import {BackHandler, View} from 'react-native';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import CreateEQHeader from './CreateEQHeader';
import EquipementUI from './EquipementUI';
import {addEquipmentFun, handleEqpDataDbApi, handleEqpDataDbSave, saveEquipment, saveEquipmentData} from '../../services/EquipmentServices';
import {
  ADD_EQUIPMENT,
  CREATE_EQUIPMENT,
  CreateEquipPage_values,
  EDIT_EQUIPMENT,
  equipRequiredFields,
  equipement_type,
  fieldDisplayNames,
} from '../../utils/constants';
import EquipmentAlert from './EquipmentAlert';
import EquipmentCannotBeSavedModal from './modals/EquipmentCannotBeSavedModal';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import { Uuid } from '../../services/Uuid';
import { addTransactionInUUID, insertUUIDTransactionFunc } from '../../services/UuidDemo2';

const CreateEquipment = ({route, navigation}) => {
  const [equipObj, setEquipObj] = React.useState({});
  const [isModalVisible, setModalVisible] = React.useState(false);
  const [modalMessage, setModalMessage] = React.useState('');
  const [highlightedFields, setHighlightedFields] = React.useState([]);
  const [isVisible, setVisible] = React.useState(false);
  const [emptyRequiredFields, setEmptyRequiredFields] = React.useState([]);
  const [spinnerSave, setSpinnerSave] = React.useState(false);
  const uuid = Uuid();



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
    const missingFields = requiredFields.filter(field => !obj[field]);
    const emptyFields = obj?.equipmentAdditionalField?.filter(
      field => field.required && !field.value,
    );

    if (missingFields?.length > 0 || emptyFields?.length > 0) {
      const missingFieldNames = missingFields.map(
        field => fieldDisplayNames[field] || field,
      );
      setHighlightedFields(missingFieldNames);
      setEmptyRequiredFields(emptyFields.map(field => field.field_id));
      if (missingFields?.length > 0) {
        const errorMessage = `${missingFieldNames.join(',' + '\n')}`;
        setModalMessage(errorMessage);
        setModalVisible(true);
      }
      return false;
    }

    // if (emptyFields.length > 0) return false;

    return true;
  }, []);

  const handleSaveFun = async () => {
    setSpinnerSave(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const {sono, work_order_workflow_id} = route?.params;
    let inpObj = {...equipObj};
    if (route?.params?.type === 'Add') {
      inpObj = {...equipObj, equipment_id: 0,uuid_id:uuid};
    } else {
      inpObj = {...equipObj, equipment_id: equipObj?.equipment_id};
    }
    console.log(inpObj,"inp999t");
    createEquipFun(inpObj, user, sono, work_order_workflow_id);
  };



  const createEquipFun = React.useCallback(
    async (inpObj, user, sono, work_order_workflow_id) => {
      const isValidationPassed = validateNotNull(inpObj, equipRequiredFields);
      if (!isValidationPassed) {
        setSpinnerSave(false);
        return;
      }
      addTransactionInUUID(inpObj?.uuid,11);
      // saveEquipment(inpObj);
        const resOfAddEquip = await addEquipmentFun(
          user,
          sono,
          work_order_workflow_id,
          inpObj,
        );
       console.log(resOfAddEquip,'add999t');
        if (resOfAddEquip.success) {
          handleEqpDataDbApi(resOfAddEquip,inpObj.uuid_id);
          route?.params?.screenName !== 'workflows' &&
            route?.params?.refreshnewEquipment(resOfAddEquip);
          navigation.goBack({resOfAddEquip});
          setSpinnerSave(false);
        }
    },
    [navigation, route, validateNotNull],
  );

  const parametersFun = React.useCallback(inpObj => {
    setEquipObj(inpObj);
  }, []);

  const backBtnFun = selected => {};

  const hardwareBackPressHandler = React.useCallback(() => {
    setVisible(true);
    return true;
  }, []);

  React.useEffect(() => {
    equipmentTypeFun();
    getManufacturDataFun();
    getPartsNoFun();
  }, []);

  const getEquipType = key => {
    return equipement_type.find(item => item.equipment_type_id === key);
  };
  return (
    <View style={EquipmentInfoStyles.topMainView}>
      <CreateEQHeader
        title={
          route?.params?.type === 'Add'
            ? ADD_EQUIPMENT
            : getEquipType(route?.params?.equipObj?.equipment_type)
                ?.equipment_description
            ? getEquipType(route?.params?.equipObj?.equipment_type)
                ?.equipment_description
            : ''
        }
        route={route?.params}
        reload={''}
        handleBackFun={hardwareBackPressHandler}
        handleSaveFun={handleSaveFun}
        type={route?.params?.type}
        spinnerSave={spinnerSave}
      />
      <EquipementUI
        showSaveBtn={true}
        data={
          route?.params?.equipObj ? {equipObj: route?.params?.equipObj} : {}
        }
        params={route?.params}
        navigation={navigation}
        createEquipFun={createEquipFun}
        parametersFun={parametersFun}
        highlightedFields={highlightedFields}
        setHighlightedFields={setHighlightedFields}
        emptyRequiredFields={emptyRequiredFields}
        setEmptyRequiredFields={setEmptyRequiredFields}
      />
      <EquipmentAlert
        isVisible={isModalVisible}
        message={modalMessage}
        onClose={() => setModalVisible(false)}
      />
      <EquipmentCannotBeSavedModal
        isVisible={isVisible}
        backButtonFun={backBtnFun}
        onClose={() => setVisible(false)}
        onCloseAlert={() => setModalVisible(false)}
        equipObj={equipObj}
        setEquipObj={setEquipObj}
        createEquipFun={createEquipFun}
        route={route}
        navigation={navigation}
      />
    </View>
  );
};

export default CreateEquipment;
