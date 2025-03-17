import NetInfo from '@react-native-community/netinfo';
import {Alert} from 'react-native';

import {getUserFromStorageAsync} from './LocalStorage';
import {
  ACCEPT,
  action,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  referenceType,
  TOKEN,
} from '../utils/constants';

import {
  insertWorkOrderOfflineDb,
  createandUpdateWoFn,
} from '../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';
import db from '../sqlDatabase/SqliteMainDb';
import Strings from '../utils/Strings';
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
  UpdateTransactionInUUID,
} from './uuidOperations';
import {
  getTransactionIdFun,
  insertTransactionFun,
  UpdateTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';

export const createWorkOrderasync = async (
  createWorkOrderData,
  uuid,
  route,
) => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    await addTransactionInUUID(
      createWorkOrderData,
      route.params.uuid_id ? route.params.uuid_id : uuid,
    );

    const requestUrl = DEV_NINEPACK_URL + '/workorder/add/workorderwithuuid';
  

    await insertTransactionFun(
      'work_order',
      route.params.type === 'Add' ? 'Add' : 'Edit',
      route.params.type === 'Add' ? 0 : createWorkOrderData.work_order_id, // Zero
      isConnected,
      route.params.uuid_id ? route.params.uuid_id : uuid, // Client-UUID
      requestUrl,
      JSON.stringify(createWorkOrderData),
      isConnected,
    );

    const transId = await getTransactionIdFun(
      route.params.uuid_id ? route.params.uuid_id : uuid,
    );

    const obj = {
      device_local_db_id:transId[0]?.transaction_id, //client side transaction id
      device_id: referenceType.device_id,
      action: action?.POST,
      uuid: route.params.uuid_id ? route.params.uuid_id : uuid,
      reference_type: referenceType.WORK_ORDER,
      data: createWorkOrderData,
    };

    await UpdateTransactionIdInUUID(
      transId[0].transaction_id, // Client-TransactionId
      route.params.uuid_id ? route.params.uuid_id : uuid,
    );

    if (!isConnected) {
      const res = await insertWorkOrderOfflineDb(
        createWorkOrderData,
        transId[0].transaction_id,
        createWorkOrderData?.scheduled,
        createWorkOrderData?.scheduled_time,
        createWorkOrderData.technician_code,
      );

      return res;
    } else {
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      };
      const response = await fetch(requestUrl, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(obj),
      });

      const responseData = await response.json();

      if (responseData?.success === true) {
        await createandUpdateWoFn(
          responseData?.data?.workOrderResponse?.data,
          createWorkOrderData.scheduled,
          createWorkOrderData.scheduled_time,
          createWorkOrderData.technician_code,
        );
        await UpdateTransactionFun(
          responseData?.data?.workOrderResponse?.data != null ? true : false,
          responseData?.data?.workOrderResponse != null &&
            responseData?.data?.workOrderResponse?.data?.work_order_id != null
            ? Number(responseData?.data?.workOrderResponse?.data?.work_order_id)
            : 0, // zero
          route.params.uuid_id ? route.params.uuid_id : uuid, // Client-TransactionId
          responseData?.data ? JSON.stringify(responseData?.data) : null,
        );

        await UpdateTransactionInUUID(
          responseData?.data,
          transId[0].transaction_id, // Client-TransactionId
          route.params.uuid_id ? route.params.uuid_id : uuid,
        );
      } else {
      }
      return responseData;
    }
  } catch (error) {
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
                    // name: field.packcolumn,
                    name: field.name,
                    value: '',
                    required: field.required,
                    order: field.order,
                    active: field.active,
                    browse: field.browse,
                    browsecheck: field.browsecheck,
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
              // name: field.packcolumn,
              name: field.name,
              value: field?.value || '',
              required: field.required,
              order: field.order,
              active: field.active,
              browse: field.browse,
              browsecheck: field.browsecheck,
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

      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM contact where sponsor_id = ? and customer_id=?',
          [sponsor_id, cusID],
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
    // }
  } catch (error) {
    throw error;
  }
};

export const getDbContactdata = async contactId => {
  // const network = await InternetConnectionCheck();
  try {
    return new Promise(async (resolve, reject) => {
      const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM contact where sponsor_id = ? and contact_id = ?',
          [sponsor_id, contactId],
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
//added technician_code
export const getWorkOrderTech = sono => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT DISTINCT us.name, us.id FROM assignment assign INNER JOIN technician us ON assign.technician_code = us.id WHERE assign.work_order_id = ?',
        [sono],
        (_, {rows}) => {
          const data = rows.raw();

          resolve(data);
        },
        (_, error) => {
          console.error('SQL Error:', error.message || error);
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
        [String(sono)],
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
