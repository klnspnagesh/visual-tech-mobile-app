import NetInfo from '@react-native-community/netinfo';
import {Alert} from 'react-native';

import {getUserFromStorageAsync} from './LocalStorage';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  TOKEN,
} from '../utils/constants';

import createandUpdateWoFn from '../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import db from '../sqlDatabase/SqliteMainDb';
import Strings from '../utils/Strings';

export const createWorkOrderasync = async createWorkOrderData => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      return new Promise((resolve, reject) => {
        let maxWoId = 0;

        //getmax Id
        db.transaction(tx => {
          tx.executeSql(
            'SELECT MAX(work_order_id) AS maxId FROM work_order',
            [],
            async (_tx, result) => {
              if (
                createWorkOrderData.work_order_id === 0 ||
                createWorkOrderData.work_order_id === undefined
              ) {
                console.log(createWorkOrderData.work_order_id, 'line897');
                maxWoId = result.rows.item(0).maxId + 1;
                createWorkOrderData.work_order_id = maxWoId;
                // createWorkOrderData.interface_id = maxWoId;
                createWorkOrderData.interface_number = maxWoId;
              } else {
                createWorkOrderData.interface_number =
                  createWorkOrderData.work_order_id;
              }
              createandUpdateWoFn(createWorkOrderData);
              resolve({success: true, data: createWorkOrderData});
            },
            error => {
              reject(error); // Reject if there's an error in the SQL execution
            },
          );
        });
      });
    } else {
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      };
      const url = DEV_NINEPACK_URL + '/workorder/add/workorder';
      const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(createWorkOrderData),
      });
      if (!response.ok) {
        throw new Error('line36');
      }
      const responseData = await response.json();
      console.log(responseData, 'line645');
      return responseData;
    }
  } catch (error) {
    console.log(error, 'errorcreation');
    throw error;
  }
};

export const getWoAdditionalFieldsAync = async () => {
  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor WHERE sponsor_id = ?',
          [sponsor_id],
          async (_, result) => {
            const sponsorArray = [];

            for (let i = 0; i < result.rows.length; i++) {
              sponsorArray.push(result.rows.item(i));
            }

            const AdditionalFields =
              sponsorArray[0]?.wo_extra_mapping !== 'null'
                ? sponsorArray[0]?.wo_extra_mapping
                : [];
            const workordersAdditionalField =
              AdditionalFields.length > 0
                ? JSON.parse(
                    //after enable this
                    AdditionalFields || [],
                    // '[]',
                  ).map(field => ({
                    field_id: field.field_id,
                    control_type: field.control_type,
                    name: field.packcolumn,
                    value: '',
                    required: field.required,
                    order: field.order,
                  }))
                : [];

            resolve(workordersAdditionalField);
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

export const getcustomerWoAdditionalFieldsAync = async () => {
  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor WHERE sponsor_id = ?',
          [sponsor_id],
          async (_, result) => {
            const sponsorArray = [];
            for (let i = 0; i < result.rows.length; i++) {
              sponsorArray.push(result.rows.item(i));
            }
            const AdditionalFields = sponsorArray[0]?.customer_extra_mapping;

            const customerAdditionalField = JSON.parse(
              // AdditionalFields || '[]',
              //after enable this
              AdditionalFields || '[]',
              // '[]',
            ).map(field => ({
              field_id: field.field_id,
              control_type: field.control_type,
              name: field.packcolumn,
              value: field?.value || '',
              required: field.required,
              order: field.order,
            }));

            resolve(customerAdditionalField);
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

export const geteqptAdditionalFieldsAync = async () => {
  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor WHERE sponsor_id = ?',
          [sponsor_id],
          async (_, result) => {
            const sponsorArray = [];
            for (let i = 0; i < result.rows.length; i++) {
              sponsorArray.push(result.rows.item(i));
            }
            const EqptAdditionalFields =
              sponsorArray[0]?.equipment_extra_mapping;
            const AdditionalFieldForEqpt = JSON.parse(
              EqptAdditionalFields || '[]',
            ).map(field => ({
              field_id: field.field_id,
              control_type: field.control_type,
              name: field.name,
              value: '',
              required: field.required,
              order: field.order,
            }));

            resolve(AdditionalFieldForEqpt);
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

// export const getWoAdditionalFieldsAync = async () => {
// const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

//   try {
//     // const isConnected = await NetInfo.fetch().then(state => state.isConnected);
//     // if () {
//     return new Promise((resolve, reject) => {
//       db.transaction(tx => {
//         tx.executeSql(
//           'SELECT * FROM sponsor WHERE sponsor_id = ?',
//           [sponsor_id],
//           async (_tx, result) => {

//             const sponsorArray = [];
//             for (let i = 0; i < result.rows.length; i++) {
//               sponsorArray.push(result.rows.item(i));
//             }
//             let AdditionalFields = sponsorArray[0]?.wo_extra_mapping;
//             let workordersAdditionalField = [];
//             const dataArray = JSON.parse(AdditionalFields);
//             dataArray.forEach(field => {
//               workordersAdditionalField.push({
//                 field_id: field.field_id,
//                 control_type: field.control_type,
//                 name: field.name,
//                 value: '',
//                 required: field.required,
//                 order: field.order,
//               });
//             });

//             resolve(workordersAdditionalField);
//           },
//           error => {
//             reject(error);
//           },
//         );
//       });
//     });
//     // }
//     //  else {
//     //   const token = await getUserFromStorageAsync(TOKEN);
//     //   const response = await fetch(
//     //     DEV_NINEPACK_URL + '/workorder/additional/fields',
//     //     {
//     //       method: APIMETHODS.GET,
//     //       headers: {
//     //         'Content-Type': CONTENT_TYPE,
//     //         Accept: ACCEPT,
//     //         Authorization: `${BEARER_VALUE} ${token}`,
//     //       },
//     //     },
//     //   );
//     //   if (!response.ok) {
//     //     throw new Error('Failed to fetch contacts');
//     //   }
//     //   const resJson = await response.json();
//     //   return resJson;
//     // }
//   } catch (error) {
//     throw error;
//   }
// };

// export const getContactList = async cusID => {
//   try {
//     const token = await getUserFromStorageAsync('Token');
//     const headers = {
//       'Content-Type': 'application/json',
//       Accept: 'application/json',
//       Authorization: `Bearer ${token}`,
//     };
//     const url = `https://dev-api.9packsoftware.com/customer/contact/${cusID}/fetch`;
//     const response = await fetch(url, {
//       method: 'GET',
//       headers: headers,
//     });

//     if (!response.ok) {
//       throw new Error('error create contact');
//     }
//     const responseData = await response.json();

//     let res = responseData?.data.reverse();
//     return res;
//   } catch (error) {

//     throw error;
//   }
// };

export const getContactList = async cusID => {
  // const network = await InternetConnectionCheck();
  try {
    // if (network) {
    //   const token = await getUserFromStorageAsync(TOKEN);
    //   const response = await fetch(DEV_NINEPACK_URL + '/customer', {
    //     method: APIMETHODS.GET,
    //     headers: {
    //       'Content-Type': CONTENT_TYPE,
    //       Accept: ACCEPT,
    //       Authorization: `${BEARER_VALUE} ${token}`,
    //     },
    //   });
    //   if (!response.ok) {
    //     throw new Error('Failed to fetch contacts');
    //   }
    //   const resJson = await response.json();
    //   return resJson;
    // } else {

    return new Promise(async (resolve, reject) => {
      const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
      console.log(sponsor_id, 'linecontact');
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM contact where sponsor_id = ?',
          [sponsor_id],
          (_, {rows}) => {
            const data = rows.raw();
            console.log(data, 'line90898');
            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
    // }
  } catch (error) {
    throw error;
  }
};

export const getWODuplicateList = async () => {
  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order where sponsor_id = ?',
        [sponsor_id],
        (_, {rows}) => {
          const data = rows.raw();

          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const getWorkOrderWorkFlow = sono => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT flow.workflow_name,woflow.work_order_workflow_id,woflow.workflow_id FROM work_order_workflow woflow inner join work_Flows flow on woflow.workflow_id=flow.workflow_id where woflow.work_order_id=?',
        [sono],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const getWorkOrderTech = sono => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT us.first_name,us.user_id,us.last_name FROM work_order wo inner join users us on wo.technician_id=us.user_id where wo.work_order_id=? ',
        [sono],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const getWorkOrderEquip = sono => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT equip.equipment_id,equip.equipment_type FROM work_order_equipment woequp inner join equipment equip on woequp.equipment_id=equip.equipment_id where woequp.work_order_id=?',
        [sono],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
