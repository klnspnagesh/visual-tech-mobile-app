import RNFetchBlob from 'rn-fetch-blob';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  ninePackUrl,
  TOKEN,
  action,
  equipement_type,
  manufacture_type,
  referenceType,
  notesTagsTypes,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';
import NetInfo from '@react-native-community/netinfo';
import {
  getEquipmentById,
  insertEquipment,
  updateEquipment,
} from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import db from '../sqlDatabase/SqliteMainDb';
import {
  UpdateTransactionIdInUUID,
  UpdateTransactionInUUID,
  addTransactionInUUID,
} from './uuidOperations';
import {
  UpdateTransactionFun,
  getTransactionIdFun,
  insertTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';

import Strings from '../utils/Strings';
import Environment from '../config/Environment';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import DeviceInfo from 'react-native-device-info';
import {Alert} from 'react-native';

export const addEquipmentFun = async (
  technician,
  workorder,
  workOrderWorkflowid,
  inpObj,
) => {
  try {
    await addTransactionInUUID(
      inpObj,
      isConnected ? inpObj?.uuid_id : inpObj?.equipment_id,
    );
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    let res = {};

    const token = await getUserFromStorageAsync(TOKEN);
    let onlineInpObj = {...inpObj};
    const {equipmentAdditionalFields, ...rest} = onlineInpObj;

    const additionalFieldsObj = inpObj?.equipmentAdditionalField?.reduce(
      (acc, field) => {
        acc[`extra_field_${field?.field_id}`] = field?.value || '';
        return acc;
      },
      {},
    );

    const updatedRest = {...rest, ...additionalFieldsObj};

    let obj = {
      device_local_db_id: 2, //client side transaction id
      device_id: referenceType?.device_id,
      action: action?.POST,
      uuid: isConnected ? updatedRest?.uuid_id : inpObj?.equipment_id,
      reference_type: referenceType?.EQUIPMENT,
      data: updatedRest,
    };

    const requestUrl = `${
      Environment.ninePackUrl
    }/equipment/trans/add/${technician}/${Math.trunc(
      workorder,
    )}/${workOrderWorkflowid}`;

    await insertTransactionFun(
      'equipment',
      inpObj.type === 'Add' ? 'Add' : 'Edit',
      0, //TODO: index id must  decide based on future requirement
      false,
      isConnected ? updatedRest?.uuid_id : inpObj?.equipment_id, // Client-UUID
      requestUrl,
      JSON.stringify(obj),
      isConnected,
    );

    // Fetch TransactionId from DB
    const transId = await getTransactionIdFun(obj.uuid);

    obj.device_local_db_id = transId[0].transaction_id;
    if (isConnected) {
      res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.POST,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },

          JSON.stringify(obj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          const isSuccess = resJson?.data?.success;
          if (isSuccess) {
            // Update Transaction if Success
            await UpdateTransactionFun(
              resJson?.data?.data != null ? true : false,
              resJson?.data?.data != null &&
                resJson?.data?.data?.equipmentResponse?.equipment_id != null
                ? Number(resJson?.data?.data?.equipmentResponse?.equipment_id)
                : 0, // zero
              obj.uuid, // Client-TransactionId
              resJson?.data?.data?.equipmentResponse
                ? JSON.stringify(resJson?.data?.data?.equipmentResponse)
                : null,
            );

            // Update Server UUID details based on Client UUID
            await UpdateTransactionInUUID(
              resJson?.data?.data,
              transId[0].transaction_id, // Client-TransactionId
              obj.uuid,
            );
          } else if (isSuccess === false) {
            await UpdateTransactionFun(
              resJson?.data != null ? true : false,
              resJson?.data != null && typeof resJson?.data?.reason === String
                ? 1
                : 0, // zero
              obj.uuid, // Client-TransactionId
              resJson?.data ? JSON.stringify(resJson?.data) : null,
            );
            // TODO : Ideally we should Update Transactions table for failure case also with error msg
          } else {
            Alert.alert('addEquipmentFun api call failed');
          }

          return resJson;
        })
        .catch(_err => {});
    } else {
      // Update Client TransactionId based on Client UUID
      await UpdateTransactionIdInUUID(
        transId[0].transaction_id, // Client-TransactionId
        obj.uuid,
      );
    }
    const getEquipType = key => {
      return equipement_type.find(item => item.equipment_code === key);
    };
    const getManufType = key => {
      return manufacture_type.find(item => item.manufacturer_id === key);
    };
    if (res?.data?.success === false) {
      return {
        success: false,
        reason: res?.data?.reason,
      };
    }
    const {equipmentResponse} = res?.data?.data || {};

    const {
      uuid_id,
      customer_id,
      equipment_type,
      location,
      manufacturer_id,
      manufacturer_code,
      model_number,
      note,
      sequence_id,
      serial_number,
      install_date,
      warranty_date,
      active,
      unit_reference,
      equipmentAdditionalField,
      equipment_id,
    } = inpObj || {};

    const offlineinpObj = {
      equipment_id: equipmentResponse?.equipment_id
        ? equipmentResponse?.equipment_id
        : equipment_id,
      customer_id: equipmentResponse?.customer_id || customer_id,
      equipment_type: equipmentResponse?.equipment_type || equipment_type,
      location: equipmentResponse?.location || location,
      manufacturer_id: equipmentResponse?.manufacturer_id || manufacturer_id,
      manufacturer_code:
        equipmentResponse?.manufacturer_code || manufacturer_code,
      model_number: equipmentResponse?.model_number || model_number,
      note,
      sequence_id: equipmentResponse?.sequence_id || sequence_id,
      serial_number: equipmentResponse?.serial_number || serial_number,
      installed_date: equipmentResponse?.install_date || install_date,
      warranty_date: equipmentResponse?.warranty_date || warranty_date,
      active: equipmentResponse?.active || active,
      unit_reference: equipmentResponse?.unit_reference || unit_reference,
      equip_name: getEquipType(equipment_type)?.equipment_code,
      manufacture: getManufType(manufacturer_id)?.manufacturer_code,
      equipmentAdditionalField,
      uuid_id: isConnected ? uuid_id : equipment_id,
    };
    const existing = await getEquipmentById(offlineinpObj.equipment_id);
    if (!existing) {
      // Safe to insert
      const resp = await insertEquipment(
        offlineinpObj,
        transId,
        technician,
        workorder,
        workOrderWorkflowid,
      );
      return resp;
    } else {
      // Already exists, update instead
      const resp = await updateEquipment(
        offlineinpObj,
        technician,
        workorder,
        workOrderWorkflowid,
      );
      return resp;
    }
    // Resolve with the result
  } catch (error) {
    throw error;
  }
};

export const equipAdditionalFieldFun = async () => {
  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor WHERE sponsor_id =?',
          [sponsor_id],
          async (_tx, result) => {
            const sponsorArray = [];
            for (let i = 0; i < result.rows.length; i++) {
              sponsorArray.push(result.rows.item(i));
            }
            let AdditionalFields = sponsorArray[0]?.equipment_extra_mapping;
            let n = [];
            const dataArray = JSON.parse(AdditionalFields);

            dataArray.forEach(field => {
              n.push({
                field_id: field.field_id,
                control_type: field.control_type,
                name: field.name,
                value: '',
                required: field.required,
                order: field.order,
                active: field.active,
                browse: field.browse,
                browsecheck: field.browsecheck,
                packcolumn: field.packcolumn,
              });
            });
            resolve(n);
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const equipmentDelete = async (eqid, woid) => {
  const requestUrl =
    ninePackUrl +
    `/equipment/delete/${Math.trunc(eqid)}?workorder_id=${Math.trunc(woid)}`;
  const isConnected = await InternetConnectionCheck();

  if (isConnected) {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.DELETE, requestUrl, headers)
      .then(resp => resp.json())
      .then({})
      .catch(_err => {});
  }
};

export const updateWoWfEquipment = async (sono, woWfId, equipment_id) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.PUT,
        Environment.ninePackUrl +
          `/equipment/equipments/${sono}/${woWfId}/${equipment_id}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});
    return res;
  } catch (error) {}
};

export const handleBulkEquipmentSaveDelete = async (
  action,
  uuidNo,
  woId,
  eqipIds,
) => {
  try {
    const deviceToken = await DeviceInfo.getUniqueId();
    const obj = {
      device_local_db_id: 2,
      device_id: 1,
      action: action,
      uuid: uuidNo,
      reference_type: notesTagsTypes.equipment,
      work_order_id: woId,
      equipments: eqipIds,
    };
    let res = {};
    const requestUrl = `${Environment.ninePackUrl}/equipment/equipmentsinsertanddelete`;
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    const token = await getUserFromStorageAsync(TOKEN);
    if (isConnected) {
      res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.POST,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },

          JSON.stringify(obj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          return resJson;
        })
        .catch(_err => {});
    }
  } catch (error) {}
};
