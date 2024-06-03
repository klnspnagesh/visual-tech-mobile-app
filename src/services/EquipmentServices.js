import RNFetchBlob from 'rn-fetch-blob';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  EQUIPADDFIELDS_API,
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


export const addEquipmentFun = async (
  technician,
  workorder,
  workOrderWorkflowid,
  inpObj,
) => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    let res = {};
    if (isConnected) {
      // } else {
      const token = await getUserFromStorageAsync(TOKEN);
      let onlineInpObj = {...inpObj};
      const {equipmentAdditionalField, ...rest} = onlineInpObj;

      const additionalFieldsObj = inpObj?.equipmentAdditionalField?.reduce(
        (acc, field) => {
          acc[`extra_field_${field?.field_id}`] = field?.value || '';
          return acc;
        },
        {},
      );

      const updatedRest = {...rest, ...additionalFieldsObj};

      res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.POST,
          DEV_NINEPACK_URL +
            `/equipment/add/${technician}/${workorder}/${workOrderWorkflowid}`,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },

          JSON.stringify(updatedRest),
        )
        .then(resp => resp.json())
        .then(resJson => {
          return resJson;
        })
        .catch(_err => {
          console.log(_err, 'resJson_err');
        });
    }

    // return res;
    const getEquipType = key => {
      return equipement_type.find(item => item.equipment_type_id === key);
    };

    const getManufType = key => {
      return manufacture_type.find(item => item.manufacturer_id === key);
    };
    return new Promise((resolve, reject) => {
      let maxNoteId = 0;
      //getmax Id
      db.transaction(tx => {
        tx.executeSql(
          'SELECT MAX(equipment_id) AS maxId FROM equipment',
          [],
          async (_tx, result) => {
            maxNoteId =
              inpObj?.equipment_id === 0
                ? result.rows.item(0).maxId + 1
                : inpObj.equipment_id;
            console.log(
              getEquipType(inpObj?.equipment_type),
              'nageshsh',
              inpObj,
              res,
            );
            const offlineinpObj = {
              equipment_id: res?.data?.equipment_id
                ? Number(res?.data?.equipment_id)
                : maxNoteId,
              customer_id: res?.data?.customer_id || inpObj.customer_id,
              equipment_type:
                res?.data?.equipment_type || inpObj.equipment_type,
              location: res?.data?.location || inpObj.location,
              manufacturer_id:
                res?.data?.manufacturer_id || inpObj.manufacturer_id,
              model_number: res?.data?.model_number || inpObj.model_number,
              note: inpObj.note,
              sequence_id: res?.data?.sequence_id || inpObj.sequence_id,
              serial_number: res?.data?.serial_number || inpObj.serial_number,
              installed_date:
                res?.data?.installed_date || inpObj.installed_date,
              warranty_date: res?.data?.warranty_date || inpObj.warranty_date,
              active: res?.data?.active || inpObj.active,
              unit_reference:
                res?.data?.unit_reference || inpObj.unit_reference,
              equip_name: getEquipType(inpObj?.equipment_type)?.equipment_code,
              manufacture: getManufType(inpObj?.manufacturer_id)
                ?.manufacturer_code,
              equipmentAdditionalField: inpObj?.equipmentAdditionalField,
            };
            if (inpObj?.equipment_id === 0) {
              const resp = await insertEquipment(
                offlineinpObj,
                technician,
                workorder,
                workOrderWorkflowid,
              );

              resolve(resp);
            } else {
              const resp = await updateEquipment(
                offlineinpObj,
                technician,
                workorder,
                workOrderWorkflowid,
              );

              resolve(resp);
            }
            // Resolve with the result
          },
          error => {
            reject(error); // Reject if there's an error in the SQL execution
          },
        );
      });
    });
    // }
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
  try {
    // const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    // if () {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor WHERE sponsor_id =?',
          [1],
          async (_tx, result) => {
            const sponsorArray = [];
            for (let i = 0; i < result.rows.length; i++) {
              sponsorArray.push(result.rows.item(i));
            }
            let AdditionalFields = sponsorArray[0]?.equipment_extra_mapping;
            let equipmentAdditionalField = [];
            const dataArray = JSON.parse(AdditionalFields);
            dataArray.forEach(field => {
              equipmentAdditionalField.push({
                field_id: field.field_id,
                control_type: field.control_type,
                name: field.name,
                value: '',
                required: field.required,
                order: field.order,
              });
            });
            console.log(equipmentAdditionalField, 'kafjdsfjasd');
            resolve(equipmentAdditionalField);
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


export const saveEquipment = (item) =>{
  console.log(item,'dada0');
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          `INSERT INTO equipment_data (
            equipment_id,
            customer_id,
            equipment_type,
            install_date,
            manufacturer_id,
            model_number,
            serial_number,
            warranty_date,
            location,
            created_by,
            modified_by,
            created_date,
            modified_date,
            sequence_id,
            sponsor_id,
            active,
            unit_reference,
            extra_field_1,
            extra_field_2,
            extra_field_3,
            extra_field_4,
            extra_field_5,
            extra_field_6,
            extra_field_7,
            extra_field_8,
            extra_field_9,
            extra_field_10,
            extra_field_11,
            extra_field_12,
            extra_field_13,
            extra_field_14,
            extra_field_15,
            extra_field_16,
            extra_field_17,
            extra_field_18,
            extra_field_19,
            extra_field_20,
            extra_field_21,
            extra_field_22,
            extra_field_23,
            extra_field_24,
            extra_field_25,
            extra_field_26,
            extra_field_27,
            extra_field_28,
            extra_field_29,
            extra_field_30,
            note,
            uuid_id,
            isSync
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ? , ?)
        ` ,
          [
            item.uuid_id || 0, // assuming item object has an equipment_id
            item.customer_id || 0, // assuming item object has a customer_id property
            item.equipment_type || 0, // assuming item object has an equipment_type property
            item.install_date || '', // assuming item object has an install_date property
            item.manufacturer_id || 0, // assuming item object has a manufacturer_id property
            item.model_number || '', // assuming item object has a model_number property
            item.serial_number || '', // assuming item object has a serial_number property
            item.warranty_date || '', // assuming item object has a warranty_date property
            item.location || '', // assuming item object has a location property
            item.created_by || 0, // assuming item object has a created_by property
            item.modified_by || 0, // assuming item object has a modified_by property
            item.created_date || '', // assuming item object has a created_date property
            item.modified_date || '', // assuming item object has a modified_date property
            item.sequence_id || 0, // assuming item object has a sequence_id property
            item?.sponcer_id || 0, // assuming item object has a sponsor_id property
            item.active || false, // assuming item object has an active property
            item.unit_reference || '', // assuming item object has a unit_reference property
            item?.equipmentAdditionalField[0]?.value || '', // extra_field_1
            item?.equipmentAdditionalField[1]?.value || '', // extra_field_2
            item?.equipmentAdditionalField[2]?.value || '', // extra_field_3
            item?.equipmentAdditionalField[3]?.value || '', // extra_field_4
            item?.equipmentAdditionalField[4]?.value || '', // extra_field_5
            item?.equipmentAdditionalField[5]?.value || '', // extra_field_6
            item?.equipmentAdditionalField[6]?.value || '', // extra_field_7
            item?.equipmentAdditionalField[7]?.value || '', // extra_field_8
            item?.equipmentAdditionalField[8]?.value || '', // extra_field_9
            item?.equipmentAdditionalField[9]?.value || '', // extra_field_10
            item?.equipmentAdditionalField[10]?.value || '', // extra_field_11
            item?.equipmentAdditionalField[11]?.value || '', // extra_field_12
            item?.equipmentAdditionalField[12]?.value || '', // extra_field_13
            item?.equipmentAdditionalField[13]?.value || '', // extra_field_14
            item?.equipmentAdditionalField[14]?.value || '', // extra_field_15
            item?.equipmentAdditionalField[15]?.value || '', // extra_field_16
            item?.equipmentAdditionalField[16]?.value || '', // extra_field_17
            item?.equipmentAdditionalField[17]?.value || '', // extra_field_18
            item?.equipmentAdditionalField[18]?.value || '', // extra_field_19
            item?.equipmentAdditionalField[19]?.value || '', // extra_field_20
            item?.equipmentAdditionalField[20]?.value || '', // extra_field_21
            item?.equipmentAdditionalField[21]?.value || '', // extra_field_22
            item?.equipmentAdditionalField[22]?.value || '', // extra_field_23
            item?.equipmentAdditionalField[23]?.value || '', // extra_field_24
            item?.equipmentAdditionalField[24]?.value || '', // extra_field_25
            item?.equipmentAdditionalField[25]?.value || '', // extra_field_26
            item?.equipmentAdditionalField[26]?.value || '', // extra_field_27
            item?.equipmentAdditionalField[27]?.value || '', // extra_field_28
            item?.equipmentAdditionalField[28]?.value || '', // extra_field_29
            item?.equipmentAdditionalField[29]?.value || '', // extra_field_30
            item.note || '', // assuming item object has a note property
            item?.uuid_id,
            false,
          ],
          (_, results) => {
            console.log('Insert successfulani:', results);
            resolve(results);
          },
          (_, error) => {
            console.error('Insert error999:', error);
            reject(error);
          }
        );
      },
      (error) => {
        console.error('Transaction error999:', error);
        reject(error);
      }
    );
  });
}


export const handleEqpDataDbApi = (item,uuid) =>{
  console.log(item?.data?.equipment_id,'dada0',uuid);
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql('UPDATE equipment_data SET  equipment_id = ?,customer_id = ?,equipment_type = ?,install_date = ?,manufacturer_id = ?,model_number = ?,serial_number = ?,warranty_date = ?,location = ?, created_by = ?,modified_by = ?,created_date = ?,modified_date = ?,sequence_id=?,sponsor_id = ?,active = ?,unit_reference = ?,extra_field_1 = ?,extra_field_2 = ?,extra_field_3 = ?,extra_field_4 = ?,extra_field_5 = ?,extra_field_6 = ?,extra_field_7 = ?,extra_field_8 = ?,extra_field_9 = ?,extra_field_10 = ?,extra_field_11 = ?,extra_field_12 = ?,extra_field_13 = ?,extra_field_14 = ?,extra_field_15 = ?,extra_field_16 = ?,extra_field_17 = ?,extra_field_18 = ?,extra_field_19 = ?,extra_field_20 = ?,extra_field_21 = ?,extra_field_22 = ? ,extra_field_23 = ?,extra_field_24 = ?,extra_field_25= ?,extra_field_26 = ?,extra_field_27 = ?,extra_field_28 = ?,extra_field_29 = ?,extra_field_30 = ?,note = ?,uuid_id = ?,isSync = ? WHERE uuid_id = ?'
         ,
          [
            item?.data?.equipment_id, // assuming item object has an equipment_id
            item?.data?.customer_id || 0, // assuming item? object has a customer_id property
            item?.data?.equipment_type || 0, // assuming item object has an equipment_type property
            item?.data?.install_date || '', // assuming item object has an install_date property
            item?.data?.manufacturer_id || 0, // assuming item object has a manufacturer_id property
            item?.data?.model_number || '', // assuming item object has a model_number property
            item?.data?.serial_number || '', // assuming item object has a serial_number property
            item?.data?.warranty_date || '', // assuming item object has a warranty_date property
            item?.data?.location || '', // assuming item object has a location property
            item?.data?.created_by || 0, // assuming item object has a created_by property
            item?.data?.modified_by || 0, // assuming item object has a modified_by property
            item?.data?.created_date || '', // assuming item object has a created_date property
            item?.data?.modified_date || '', // assuming item object has a modified_date property
            item?.data?.sequence_id || 0, // assuming item object has a sequence_id property
            item?.data?.sponcer_id || 0, // assuming item object has a sponsor_id property
            item?.data?.active || false, // assuming item object has an active property
            item?.data?.unit_reference || '', // assuming item object has a unit_reference property
            item?.data?.extra_field_1[0] || '', // extra_field_1
            item?.data?.extra_field_2[1] || '', // extra_field_2
            item?.data?.extra_field_3[2] || '', // extra_field_3
            item?.data?.extra_field_4[3] || '', // extra_field_4
            item?.data?.extra_field_5[4] || '', // extra_field_5
            item?.data?.extra_field_6[5] || '', // extra_field_6
            item?.data?.extra_field_7[6] || '', // extra_field_7
            item?.data?.extra_field_8[7] || '', // extra_field_8
            item?.data?.extra_field_9[8] || '', // extra_field_9
            item?.data?.extra_field_10[9] || '', // extra_field_10
            item?.data?.extra_field_11[10] || '', // extra_field_11
            item?.data?.extra_field_12[11] || '', // extra_field_12
            item?.data?.extra_field_13[12] || '', // extra_field_13
            item?.data?.extra_field_14[13] || '', // extra_field_14
            item?.data?.extra_field_15[14] || '', // extra_field_15
            item?.data?.extra_field_16[15] || '', // extra_field_16
            item?.data?.extra_field_17[16] || '', // extra_field_17
            item?.data?.extra_field_18[17] || '', // extra_field_18
            item?.data?.extra_field_19[18] || '', // extra_field_19
            item?.data?.extra_field_20[19] || '', // extra_field_20
            item?.data?.extra_field_21[20] || '', // extra_field_21
            item?.data?.extra_field_22[21] || '', // extra_field_22
            item?.data?.extra_field_23[22] || '', // extra_field_23
            item?.data?.extra_field_24[23] || '', // extra_field_24
            item?.data?.extra_field_25[24] || '', // extra_field_25
            item?.data?.extra_field_26[25] || '', // extra_field_26
            item?.data?.extra_field_27[26] || '', // extra_field_27
            item?.data?.extra_field_28[27] || '', // extra_field_28
            item?.data?.extra_field_29[28] || '', // extra_field_29
            item?.data?.extra_field_30[29] || '', // extra_field_30
            item?.data?.note || '', // assuming item object has a note property
            uuid ,
            true,
            uuid ,
          ],
          (_, results) => {
            console.log('Insert successful999updated:', results);
            resolve(results);
          },
          (_, error) => {
            console.error('Insert error999updated:', error);
            reject(error);
          }
        );
      },
      (error) => {
        console.error('Transaction error999updated:', error);
        reject(error);
      }
    );
  });
};
