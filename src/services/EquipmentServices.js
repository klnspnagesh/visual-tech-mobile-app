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
import Strings from '../utils/Strings';

export const addEquipmentFun = async (
  technician,
  workorder,
  workOrderWorkflowid,
  inpObj,
) => {
  console.log(inpObj, 'line289898', technician, workorder);
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    let res = {};
    if (isConnected) {
      try {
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

        console.log(DEV_NINEPACK_URL, 'linerrr');
        console.log(updatedRest, 'line60eqptt');

        const response = await RNFetchBlob.config({
          trusty: true,
        }).fetch(
          APIMETHODS.POST,
          DEV_NINEPACK_URL +
            `/equipment/add/${technician}/${workorder}/${workOrderWorkflowid}`,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },
          JSON.stringify(updatedRest),
        );

        const resJson = await response.json();
        console.log(resJson, 'line64equipmentd');

        // return resJson; // Assuming this is returned to handle further processing
      } catch (error) {
        console.error('Error during equipment data POST request:', error);
        throw error; // Rethrow or handle as per your application's error handling strategy
      }
    }
    // return res;
    const getEquipType = key => {
      return equipement_type.find(item => item.equipment_code === key);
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
            console.log(result, 'line9000');
            maxNoteId =
              inpObj?.equipment_id === 0
                ? result.rows.item(0).maxId + 1
                : inpObj.equipment_id;

            const offlineinpObj = {
              equipment_id: res?.data?.equipment_id
                ? Number(res?.data?.equipment_id)
                : maxNoteId,
              customer_id: res?.data?.customer_id || inpObj.customer_id,
              equipment_type:
                res?.data?.equipment_type || inpObj.equipment_type,
              location: res?.data?.location || inpObj.location,
              manufacturer_code:
                res?.data?.manufacturer_code || inpObj.manufacturer_code,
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
              manufacture: getManufType(inpObj?.manufacturer_code)
                ?.manufacturer_code,
              equipmentAdditionalField: inpObj?.equipmentAdditionalField,
            };
            console.log(offlineinpObj, 'line11555');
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
              console.log(resp, 'linieiu');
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
            let equipmentAdditionalField = [];
            const dataArray = JSON.parse(AdditionalFields);
            dataArray.forEach(field => {
              equipmentAdditionalField.push({
                field_id: field.field_id,
                control_type: field.control_type,
                name: field.packcolumn,
                value: '',
                required: field.required,
                order: field.order,
              });
            });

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
