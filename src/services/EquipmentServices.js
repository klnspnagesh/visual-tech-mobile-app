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
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';
import NetInfo from '@react-native-community/netinfo';
import {Alert} from 'react-native';
import {insertEquipment} from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import db from '../sqlDatabase/SqliteMainDb';

export const addEquipmentFun = async (
  technician,
  workorder,
  workOrderWorkflowid,
  inpObj,
) => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      return new Promise((resolve, reject) => {
        let maxNoteId = 0;
        //getmax Id
        db.transaction(tx => {
          tx.executeSql(
            'SELECT MAX(equipment_id) AS maxId FROM equipment',
            [],
            async (_tx, result) => {
              maxNoteId = result.rows.item(0).maxId + 1;
              const offlineinpObj = {
                equipment_id: maxNoteId,
                customer_id: inpObj.customer_id,
                equipment_type: inpObj.equipment_type,
                location: inpObj.location,
                manufacturer_id: inpObj.manufacturer_id,
                model_number: inpObj.model_number,
                note: inpObj.note,
                sequence_id: inpObj.sequence_id,
                serial_number: inpObj.serial_number,
                installed_date: inpObj.installed_date,
                warranty_date: inpObj.warranty_date,
                active: inpObj.active,
                unit_reference: inpObj.unit_reference,
              };
              const res = await insertEquipment(
                offlineinpObj,
                technician,
                workorder,
                workOrderWorkflowid,
              );
              resolve(res); // Resolve with the result
            },
            error => {
              reject(error); // Reject if there's an error in the SQL execution
            },
          );
        });
      });
    } else {
      const token = await getUserFromStorageAsync(TOKEN);
      const res = await RNFetchBlob.config({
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

          JSON.stringify(inpObj),
        )
        .then(resp => resp.json())
        .then(resJson => {
          return resJson;
        })
        .catch(_err => {});

      return res;
    }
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
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      return new Promise((resolve, reject) => {
        db.transaction(
          tx => {
            tx.executeSql(
              'SELECT * FROM equipment',
              [],
              (_, res) => {
                const equipments = [];
                for (let i = 0; i < res.rows.length; i++) {
                  equipments.push(res.rows.item(i));
                }

                resolve(equipments);
              },
              (_, error) => {
                reject(error);
              },
            );
          },
          error => {
            reject(error);
          },
          () => {
            // Transaction completed successfully if needed
          },
        );
      });

      // Handle offline scenario
      // You can add your offline handling logic here
      // For example: showing an alert or loading cached data
      // console.log('No internet connection. Fetching cached data or showing alert...');
    }

    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.GET, DEV_NINEPACK_URL + EQUIPADDFIELDS_API, {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${token}`,
      })
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {
    throw error;
  }
};
