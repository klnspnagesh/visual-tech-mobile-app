import RNFetchBlob from 'rn-fetch-blob';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  TOKEN,
  equipement_type,
  manufacture_type,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';
import NetInfo from '@react-native-community/netinfo';
import {
  insertEquipment,
  updateEquipment,
} from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import db from '../sqlDatabase/SqliteMainDb';
import { UpdateTransactionIdInUUID, UpdateTransactionInUUID, addTransactionInUUID } from './uuidOperations';
import { UpdateTransactionFun, getTransactionIdFun, insertTransactionFun } from '../sqlDatabase/LocalDbComponents/CommonTransaction';

import Strings from '../utils/Strings';

export const addEquipmentFun = async (
  technician,
  workorder,
  workOrderWorkflowid,
  inpObj,
) => {
  try {
    addTransactionInUUID(inpObj);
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
    const obj  = {
      device_local_db_id: 2, //client side transaction id
      device_id: 12,
      action: 'post',
      uuid: updatedRest?.uuid_id,
      data:updatedRest,
    };


 const requestUrl = `${DEV_NINEPACK_URL}/equipment/trans/add/${technician}/${workorder}/${workOrderWorkflowid}`;

    await insertTransactionFun(
      'equipment',
      'add',
      0, // Zero
      false,
      obj.uuid, // Client-UUID
      requestUrl,
      JSON.stringify(obj),
    );

    // Fetch TransactionId from DB
    const transId = await getTransactionIdFun(obj.uuid);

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
        .then(async (resJson) => {
          const isSuccess = resJson != null && resJson?.success;

          if (isSuccess){
            // Update Transaction if Success
            await UpdateTransactionFun(
              resJson.data != null ? true : false,
              (resJson.data != null && resJson.data?.equipmentResponse?.equipment_id != null ? Number(resJson.data?.equipmentResponse?.equipment_id) : 0), // zero
              transId[0].transaction_id, // Client-TransactionId
            );

            // Update Server UUID details based on Client UUID
            await UpdateTransactionInUUID(
              resJson?.data,
              transId[0].transaction_id, // Client-TransactionId
              obj.uuid,
              );
          } else {
            // TODO : Ideally we should Update Transactions table for failure case also with error msg
          }
          return resJson;
        })
        .catch(_err => {
          console.log(_err, 'resJson_err');
        });
    } else {

      // Update Client TransactionId based on Client UUID
      await UpdateTransactionIdInUUID(
        transId[0].transaction_id, // Client-TransactionId
        obj.uuid,
        );
    }
    const getEquipType = key => {
      return equipement_type.find(item => item.equipment_type_id === key);
    };
    const getManufType = key => {
      return manufacture_type.find(item => item.manufacturer_id === key);
    };

    const { equipmentResponse } = res?.data || {};
    const {
      uuid_id,
      customer_id,
      equipment_type,
      location,
      manufacturer_id,
      model_number,
      note,
      sequence_id,
      serial_number,
      installed_date,
      warranty_date,
      active,
      unit_reference,
      equipmentAdditionalField,
      equipment_id,
    } = inpObj || {};


    const offlineinpObj = {
      equipment_id: equipmentResponse?.equipment_id ? Number(equipmentResponse.equipment_id) : equipment_id ? equipment_id : uuid_id,
      customer_id: equipmentResponse?.customer_id || customer_id,
      equipment_type: equipmentResponse?.equipment_type || equipment_type,
      location: equipmentResponse?.location || location,
      manufacturer_id: equipmentResponse?.manufacturer_id || manufacturer_id,
      model_number: equipmentResponse?.model_number || model_number,
      note,
      sequence_id: equipmentResponse?.sequence_id || sequence_id,
      serial_number: equipmentResponse?.serial_number || serial_number,
      installed_date: equipmentResponse?.installed_date || installed_date,
      warranty_date: equipmentResponse?.warranty_date || warranty_date,
      active: equipmentResponse?.active || active,
      unit_reference: equipmentResponse?.unit_reference || unit_reference,
      equip_name: getEquipType(equipment_type)?.equipment_code,
      manufacture: getManufType(manufacturer_id)?.manufacturer_code,
      equipmentAdditionalField,
    };

    if (inpObj?.equipment_id === 0 ) {
      const resp = await insertEquipment(
        offlineinpObj,
        transId,
        technician,
        workorder,
        workOrderWorkflowid,
      );
      return resp;
    } else {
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


export const editEquipmentFun = async (
  technician,
  workorder,
  workOrderWorkflowid,
  inpObj,
) => {
  try {
    addTransactionInUUID(inpObj);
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
    const obj  = {
      device_local_db_id: 2, //client side transaction id
      device_id: 12,
      action: 'post',
      uuid: updatedRest?.uuid_id,
      data:updatedRest,
    };


 const requestUrl = `${DEV_NINEPACK_URL}/equipment/trans/add/${technician}/${workorder}/${workOrderWorkflowid}`;

    await insertTransactionFun(
      'equipment',
      'add',
      0, // Zero
      false,
      obj.uuid, // Client-UUID
      requestUrl,
      JSON.stringify(obj),
    );

    // Fetch TransactionId from DB
    const transId = await getTransactionIdFun(obj.uuid);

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
        .then(async (resJson) => {
          const isSuccess = resJson != null && resJson?.success;

          if (isSuccess){
            // Update Transaction if Success
            await UpdateTransactionFun(
              resJson.data != null ? true : false,
              (resJson.data != null && resJson.data?.equipmentResponse?.equipment_id != null ? Number(resJson.data?.equipmentResponse?.equipment_id) : 0), // zero
              transId[0].transaction_id, // Client-TransactionId
            );

            // Update Server UUID details based on Client UUID
            await UpdateTransactionInUUID(
              resJson?.data,
              transId[0].transaction_id, // Client-TransactionId
              obj.uuid,
              );
          } else {
            // TODO : Ideally we should Update Transactions table for failure case also with error msg
          }
          return resJson;
        })
        .catch(_err => {
          console.log(_err, 'resJson_err');
        });
    } else {

      // Update Client TransactionId based on Client UUID
      await UpdateTransactionIdInUUID(
        transId[0].transaction_id, // Client-TransactionId
        obj.uuid,
        );
    }
    const getEquipType = key => {
      return equipement_type.find(item => item.equipment_type_id === key);
    };
    const getManufType = key => {
      return manufacture_type.find(item => item.manufacturer_id === key);
    };

    const { equipmentResponse } = res?.data || {};
    const {
      uuid_id,
      customer_id,
      equipment_type,
      location,
      manufacturer_id,
      model_number,
      note,
      sequence_id,
      serial_number,
      installed_date,
      warranty_date,
      active,
      unit_reference,
      equipmentAdditionalField,
    } = inpObj || {};

    const offlineinpObj = {
      equipment_id: equipmentResponse?.equipment_id ? Number(equipmentResponse.equipment_id) : uuid_id,
      customer_id: equipmentResponse?.customer_id || customer_id,
      equipment_type: equipmentResponse?.equipment_type || equipment_type,
      location: equipmentResponse?.location || location,
      manufacturer_id: equipmentResponse?.manufacturer_id || manufacturer_id,
      model_number: equipmentResponse?.model_number || model_number,
      note,
      sequence_id: equipmentResponse?.sequence_id || sequence_id,
      serial_number: equipmentResponse?.serial_number || serial_number,
      installed_date: equipmentResponse?.installed_date || installed_date,
      warranty_date: equipmentResponse?.warranty_date || warranty_date,
      active: equipmentResponse?.active || active,
      unit_reference: equipmentResponse?.unit_reference || unit_reference,
      equip_name: getEquipType(equipment_type)?.equipment_code,
      manufacture: getManufType(manufacturer_id)?.manufacturer_code,
      equipmentAdditionalField,
    };

    if (inpObj?.equipment_id === 0 ) {
      const resp = await insertEquipment(
        offlineinpObj,
        transId,
        technician,
        workorder,
        workOrderWorkflowid,
      );
      return resp;
    } else {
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

// export const addEquipmentFun = async (
//   technician,
//   workorder,
//   workOrderWorkflowid,
//   inpObj,
// ) => {
//   const token = await getUserFromStorageAsync(TOKEN);
//   const res = await RNFetchBlob.config({
//     trusty: true,
//   })
//     .fetch(
//       APIMETHODS.POST,
//       DEV_NINEPACK_URL +
//         `/equipment/add/${technician}/${workorder}/${workOrderWorkflowid}`,
//       {
//         'Content-Type': CONTENT_TYPE,
//         Accept: ACCEPT,
//         Authorization: `${BEARER_VALUE} ${token}`,
//       },
//       JSON.stringify(inpObj),
//     )
//     .then(resp => resp.json())
//     .then(resJson => {
//       return resJson;
//     })
//     .catch(_err => {});
//   return res;
// };

export const equipAdditionalFieldFun = async () => {
  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
  try {
    // const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    // if () {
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
    // }
    //  else {
    //   const token = await getUserFromStorageAsync(TOKEN);
    //   const response = await fetch(
    //     DEV_NINEPACK_URL + '/workorder/additional/fields',
    //     {
    //       method: APIMETHODS.GET,
    //       headers: {
    //         'Content-Type': CONTENT_TYPE,
    //         Accept: ACCEPT,
    //         Authorization: `${BEARER_VALUE} ${token}`,
    //       },
    //     },
    //   );
    //   if (!response.ok) {
    //     throw new Error('Failed to fetch contacts');
    //   }
    //   const resJson = await response.json();
    //   return resJson;
    // }
  } catch (error) {
    throw error;
  }
};

// export const equipAdditionalFieldFun = async () => {
//   try {
//     const isConnected = await NetInfo.fetch().then(state => state.isConnected);
//     if (!isConnected) {
//       return new Promise((resolve, reject) => {
//         db.transaction(
//           tx => {
//             tx.executeSql(
//               'SELECT * FROM equipment',
//               [],
//               (_, res) => {
//                 const equipments = [];
//                 for (let i = 0; i < res.rows.length; i++) {
//                   equipments.push(res.rows.item(i));
//                 }

//                 resolve(equipments);
//               },
//               (_, error) => {
//                 reject(error);
//               },
//             );
//           },
//           error => {
//             reject(error);
//           },
//           () => {
//             // Transaction completed successfully if needed
//           },
//         );
//       });

//       // Handle offline scenario
//       // You can add your offline handling logic here
//       // For example: showing an alert or loading cached data
//     }

//     const token = await getUserFromStorageAsync(TOKEN);
//     const res = await RNFetchBlob.config({
//       trusty: true,
//     })
//       .fetch(APIMETHODS.GET, DEV_NINEPACK_URL + EQUIPADDFIELDS_API, {
//         'Content-Type': CONTENT_TYPE,
//         Accept: ACCEPT,
//         Authorization: `${BEARER_VALUE} ${token}`,
//       })
//       .then(resp => resp.json())
//       .then(resJson => {
//         return resJson;
//       })
//       .catch(_err => {});

//     return res;
//   } catch (error) {
//     throw error;
//   }
// };



