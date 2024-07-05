import React, { useEffect ,useState} from 'react';
import {Alert, BackHandler, View} from 'react-native';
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
import EquipmentCannotBeSavedModal from './modals/EquipmentCannotBeSavedModal';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {SubNavigation} from '../../navigation/SubNavigation';
import { Uuid } from '../../services/Uuid';
import { types } from 'react-native-document-picker';


const CreateEquipment = ({route, navigation}) => {
  const [equipObj, setEquipObj] = React.useState({});
  const [highlightedFields, setHighlightedFields] = React.useState([]);
  const [isVisible, setVisible] = React.useState(false);
  const [emptyRequiredFields, setEmptyRequiredFields] = React.useState([]);
  const [spinnerSave, setSpinnerSave] = React.useState(false);
  const [cusNo,setCusNo] = useState(null);
  const [interFaceNo,setInterFaceNo] = useState(null);
  const uuid = Uuid();

  useEffect(()=>{
    setCusNo(route?.params?.custNo);
    setInterFaceNo(route?.params?.interfacenumber);
  },[route]);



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
      return false;
    }
    return true;
  }, []);


  const handleSaveFun = async () => {
    setSpinnerSave(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const {sono, work_order_workflow_id} = route?.params;
    let inpObj = {...equipObj};
    // if (route?.params?.type === 'Add') {
    //   inpObj = {...equipObj, equipment_id: 0,uuid_id:uuid};
    // } else {
    //   inpObj = {...equipObj, equipment_id: equipObj?.equipment_id,uuid_id:route?.params?.uuid};
    // }
    inpObj = {...equipObj, type:route?.params?.type, equipment_id:(  route?.params?.type === 'Add' ? 0 : equipObj?.equipment_id ),uuid_id:uuid};
    if (route?.params?.type === 'Edit' && (equipObj?.equipment_id === null || equipObj?.equipment_id === '')){
      console.log('Cannot edit Equipment with invalid Id');
      return;
    }
    createEquipFun(inpObj, user, sono, work_order_workflow_id);
  };



  const createEquipFun = React.useCallback(
    async (inpObj, user, sono, work_order_workflow_id) => {
      const isValidationPassed = validateNotNull(inpObj, equipRequiredFields);
      if (!isValidationPassed) {
        setSpinnerSave(false);
        return;
      }

        const resOfAddEquip = await addEquipmentFun(
          user,
          sono,
          work_order_workflow_id,
          inpObj,
        );
        if (resOfAddEquip.success) {
          const item = resOfAddEquip?.data;
          SubNavigation({
            to: Strings.TOP_EQUIP_TABS_NAVIGATION,
            screen: Strings.EQUIPMENT_INFO,
            navigation: navigation,
            params: {
              equipmentName: item?.equipment_type,
              equipmentId: item?.equipment_id,
              custNo: route?.params?.custNo ? route?.params?.custNo : cusNo,
              id: item?.id,
              route: route,
              equipObj: item,
              editable: false,
              sono: route?.params?.sono,
              pageName: route?.params?.pageName ? route?.params?.pageName : 'workorder',
              interfacenumber: route?.params?.interfacenumber ? route?.params?.interfacenumber : interFaceNo ,
              customerDesc: route?.params?.customerDesc ? route?.params?.customerDesc : '',
              // mBoardProps,
              status: route?.params?.jobStatus ? route?.params?.jobStatus : 'TO DO',
              custName: route?.params?.custName
                ? route?.params?.custName
                : route.params.customerName,
            },
          });
          // navigation.navigate(Strings.TOP_EQUIP_TABS_NAVIGATION, {
          //   screen: Strings.EQUIPMENT_INFO,
          //   params: {
          //     equipmentName: item?.equipment_type,
          //     equipmentId: item?.equipment_id,
          //     id: item?.id,
          //     route: route,
          //     equipObj: item,
          //     editable: false,
          //     sono: route?.params?.sono,
          //     pageName: route?.params?.pageName,
          //     interfacenumber: route?.params?.interfacenumber,
          //     customerDesc: route?.params?.customerDesc,
          //     // mBoardProps,
          //     status: route?.params?.jobStatus
          //       ? route?.params?.jobStatus
          //       : route?.params?.status,
          //     custName: route?.params?.custName
          //       ? route?.params?.custName
          //       : route.params.customerName,
          //   },
          // });
          setSpinnerSave(false);
        } else {
          Alert.alert(resOfAddEquip.reason);
          setSpinnerSave(false);
        }
    },
    [cusNo, interFaceNo, navigation, route, validateNotNull],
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
                ?.equipment_type_name
            ? getEquipType(route?.params?.equipObj?.equipment_type)
                ?.equipment_type_name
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
      <EquipmentCannotBeSavedModal
        isVisible={isVisible}
        backButtonFun={backBtnFun}
        onClose={() => setVisible(false)}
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
