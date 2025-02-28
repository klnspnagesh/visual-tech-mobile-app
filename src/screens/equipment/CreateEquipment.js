import React, {useEffect, useState} from 'react';
import {Alert, BackHandler, View} from 'react-native';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import CreateEQHeader from './CreateEQHeader';
import EquipementUI from './EquipementUI';
import {
  addEquipmentFun,
  handleEqpDataDbApi,
  handleEqpDataDbSave,
  saveEquipment,
  saveEquipmentData,
} from '../../services/EquipmentServices';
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
import {Uuid} from '../../services/Uuid';
import {types} from 'react-native-document-picker';
import {SubNavigation} from '../../navigation/SubNavigation';
import db from '../../sqlDatabase/SqliteMainDb';
import useIsConnected from '../../components/atoms/useIsConnected';
import {SafeAreaView} from 'react-native-safe-area-context';

const CreateEquipment = ({route, navigation}) => {
  const [equipObj, setEquipObj] = React.useState({});
  const [highlightedFields, setHighlightedFields] = React.useState([]);
  const [isVisible, setVisible] = React.useState(false);
  const [emptyRequiredFields, setEmptyRequiredFields] = React.useState([]);
  const [spinnerSave, setSpinnerSave] = React.useState(false);
  const [cusNo, setCusNo] = useState(null);
  const [interFaceNo, setInterFaceNo] = useState(null);
  const [clientID, setClientID] = useState('');
  const [cameraVisible, setCameraVisible] = React.useState(false);
  const uuid = Uuid();
  const isConnected = useIsConnected();

  useEffect(() => {
    setCusNo(route?.params?.custNo);
    setInterFaceNo(route?.params?.interfacenumber);
  }, [route]);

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
    // const missingFields = requiredFields.filter(field => !obj[field]);
    const missingFields = requiredFields.filter(
      field =>
        obj[field] === undefined || obj[field] === null || obj[field] === '', // Exclude 0 from being flagged as missing
    );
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

  useEffect(() => {
    const getId = async () => {
      try {
        if(route?.params?.screen !== "Duplicate_Equipment"){
          const res = await getClientID(route.params?.equipObj?.equipment_id); // Passing data as an argument to getClientID
          setClientID(res);
        }else{
          return;
        }
        // setUuid(res);
      } catch (error) {
        console.error('Error fetching Client ID:', error);
      }
    };

    getId();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  const getClientID = async equipmentData => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT client_id FROM Transactions WHERE server_sync = 0 AND transaction_type = 'Add' AND client_id = ? `,
          [equipmentData],
          async (_, {rows}) => {
            try {
              const transactionClientId = await rows.item(0);
              resolve(transactionClientId?.client_id);
            } catch (err) {
              reject(err);
            }
          },
          (_, error) => {
            console.error('SQL Error:', error);
            reject(error);
          },
        );
      });
    });
  };

  const handleSaveFun = async () => {
    setSpinnerSave(true);
    const user = await getUserFromStorageAsync(Strings.TECH_ID);
    const {sono, work_order_workflow_id} = route?.params;
    let inpObj = {...equipObj};
    // inpObj = {...equipObj, type:route?.params?.type,uuid_id: uuid};
    inpObj = {
      ...equipObj,
      type: route?.params?.type,
      uuid_id:
        isConnected === false &&
        clientID !== '' &&
        clientID !== undefined &&
        clientID !== null
          ? clientID
          : uuid,
    };
    if (
      route?.params?.type !== 'Add' &&
      (equipObj?.equipment_id === null || equipObj?.equipment_id === '')
    ) {
      return;
    }
    await createEquipFun(inpObj, user, sono, work_order_workflow_id);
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
            pageName: route?.params?.pageName
              ? route?.params?.pageName
              : 'workorder',
            interfacenumber: route?.params?.interfacenumber
              ? route?.params?.interfacenumber
              : interFaceNo,
            customerDesc: route?.params?.customerDesc
              ? route?.params?.customerDesc
              : '',
            // mBoardProps,
            status: route?.params?.jobStatus
              ? route?.params?.jobStatus
              : 'TO DO',
            custName: route?.params?.custName
              ? route?.params?.custName
              : route.params.customerName,
          },
        });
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

  // const handleScanDataFun = () => {
  //   Alert.alert('clikde');
  //   // setScanDataCameraModal(true);
  // };

  const handleScanDataFun = React.useCallback(() => {
    // setScanDataCameraModal(true);
    // Alert.alert('clicked');
    setCameraVisible(!cameraVisible);
    // Alert.alert('clicked');
    // return true;
  }, [cameraVisible]);

  const handleclose = () => {
    setCameraVisible(!cameraVisible);
  };

  React.useEffect(() => {
    equipmentTypeFun();
    getManufacturDataFun();
    getPartsNoFun();
  }, []);

  const getEquipType = key => {
    return equipement_type.find(item => item.equipment_type_id === key);
  };
  return (
    <SafeAreaView style={{flex: 1}}>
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
          handleScanDataFun={handleScanDataFun}
          spinnerSave={spinnerSave}
        />
        <EquipementUI
          data={
            route?.params?.equipObj ? {equipObj: route?.params?.equipObj} : {}
          }
          params={route?.params}
          parametersFun={parametersFun}
          highlightedFields={highlightedFields}
          setHighlightedFields={setHighlightedFields}
          emptyRequiredFields={emptyRequiredFields}
          setEmptyRequiredFields={setEmptyRequiredFields}
          clientID={clientID}
          navigation={navigation}
          handleScanDataFun={handleScanDataFun}
          openCamera={cameraVisible}
          handleclose={handleclose}
          // closeCamera={setCameraVisible(!cameraVisible)}
          createEquipFun={createEquipFun}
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
    </SafeAreaView>
  );
};

export default CreateEquipment;
