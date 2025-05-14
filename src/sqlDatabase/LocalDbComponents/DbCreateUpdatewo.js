import db from '../SqliteMainDb';
import {insertWOinAssignmentTable} from './DbAssignmentTable';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';

export const createandUpdateWoFn = async (
  woitem,
  scheduled,
  scheduled_time,
  technicinan_code,
) => {
  const techId = await getUserFromStorageAsync(Strings.TECH_ID);
console.log(woitem, 'woitemwoitemwoitemwoitemwoitemwoitem');
console.log(technicinan_code,'woitemwoitemwoitemwoitemwoitemwoitem')
  try {
    db.transaction(async tx => {
      tx.executeSql(
        'SELECT * FROM work_order WHERE work_order_id = ?',
        [woitem.work_order_id],
        // eslint-disable-next-line no-shadow
        async (tx, results) => {
          if (results.rows.length > 0) {
            tx.executeSql(
              'UPDATE work_order SET  name = ?, status = ?, description = ?, call_type_code = ?, customer_id = ?, telephone = ?, interface_number = ?, contact_id = ?, extra_field_1 = ?, extra_field_2 = ?, extra_field_3 = ?, extra_field_4 = ?, extra_field_5 = ?, extra_field_6 = ?, extra_field_7 = ?, extra_field_8 = ?, extra_field_9 = ?, extra_field_10 = ?, extra_field_11 = ?, extra_field_12 = ?, extra_field_13 = ?, extra_field_14 = ?, extra_field_15 = ?, extra_field_16 = ?, extra_field_17 = ?, extra_field_18 = ?, extra_field_19 = ?, extra_field_20 = ?, extra_field_21 = ?, extra_field_22 = ?, extra_field_23 = ?, extra_field_24 = ?, extra_field_25 = ?, extra_field_26 = ?, extra_field_27 = ?, extra_field_28 = ?, extra_field_29 = ?, extra_field_30 = ?, modified_date = ?, modified_by = ?, reason = ?, work_order_type = ? WHERE work_order_id = ?',
              [
                woitem.name,
                woitem.status,
                woitem.description,
                woitem.call_type_code === null ? 0 : woitem.call_type_code,
                woitem.customer_id === null ? 0 : woitem.customer_id,
                woitem.telephone,
                woitem.interface_number,
                woitem.contact_id === null ? 0 : woitem.contact_id,
                woitem.extra_field_1,
                woitem.extra_field_2,
                woitem.extra_field_3,
                woitem.extra_field_4,
                woitem.extra_field_5,
                woitem.extra_field_6,
                woitem.extra_field_7,
                woitem.extra_field_8,
                woitem.extra_field_9,
                woitem.extra_field_10,
                woitem.extra_field_11,
                woitem.extra_field_12,
                woitem.extra_field_13,
                woitem.extra_field_14,
                woitem.extra_field_15,
                woitem.extra_field_16,
                woitem.extra_field_17,
                woitem.extra_field_18,
                woitem.extra_field_19,
                woitem.extra_field_20,
                woitem.extra_field_21,
                woitem.extra_field_22,
                woitem.extra_field_23,
                woitem.extra_field_24,
                woitem.extra_field_25,
                woitem.extra_field_26,
                woitem.extra_field_27,
                woitem.extra_field_28,
                woitem.extra_field_29,
                woitem.extra_field_30,
                woitem.modified_date,
                woitem.user_id === null ? 0 : woitem.user_id,
                woitem.reason,
                woitem.work_order_type,
                woitem.work_order_id,
              ],
              async (innertx, results) => {
                if (results.rowsAffected > 0) {
                  const selectQuery =
                    'SELECT * FROM work_order WHERE work_order_id = ?';
                  tx.executeSql(
                    selectQuery,
                    [woitem.work_order_id],
                    async (tx, results) => {
                      if (results.rows.length > 0) {
                        const presentWorkOrder = results.rows.item(0);

                        // Pass presentWorkOrder to another function
                        const reswo = await insertWOinAssignmentTable(
                          presentWorkOrder,
                          scheduled,
                          scheduled_time,
                          technicinan_code,
                        );

                        const updatedWorkOrder = {
                          ...presentWorkOrder,
                          scheduled,
                          scheduled_time,
                        };
                      } else {
                      }
                    },
                    error => {},
                  );
                }
              },
              error => {},
            );
          } else {
            tx.executeSql(
              'INSERT INTO work_order (work_order_id, sponsor_id, name, status, description, call_type_code, customer_id, work_order_date, telephone, interface_number, contact_id, extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30, created_date, created_by, modified_by, modified_date, reason,work_order_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [
                woitem.work_order_id,
                woitem.sponsor_id,
                woitem.name,
                woitem.status,
                woitem.description,
                // woitem?.technician_code === null ? 0 : woitem?.technician_code,
                woitem.call_type_code === null ? 0 : woitem.call_type_code,
                woitem.customer_id === null ? 0 : woitem.customer_id,
                woitem.created_date,
                woitem.telephone,
                woitem.interface_number,
                woitem.contact_id === null ? 0 : woitem.contact_id,
                woitem.extra_field_1,
                woitem.extra_field_2,
                woitem.extra_field_3,
                woitem.extra_field_4,
                woitem.extra_field_5,
                woitem.extra_field_6,
                woitem.extra_field_7,
                woitem.extra_field_8,
                woitem.extra_field_9,
                woitem.extra_field_10,
                woitem.extra_field_11,
                woitem.extra_field_12,
                woitem.extra_field_13,
                woitem.extra_field_14,
                woitem.extra_field_15,
                woitem.extra_field_16,
                woitem.extra_field_17,
                woitem.extra_field_18,
                woitem.extra_field_19,
                woitem.extra_field_20,
                woitem.extra_field_21,
                woitem.extra_field_22,
                woitem.extra_field_23,
                woitem.extra_field_24,
                woitem.extra_field_25,
                woitem.extra_field_26,
                woitem.extra_field_27,
                woitem.extra_field_28,
                woitem.extra_field_29,
                woitem.extra_field_30,
                woitem.created_date,
                woitem.user_id,
                0,
                woitem.created_date,
                woitem.reason,
                woitem.work_order_type,
              ],
              async (innertx, results) => {
                // SELECT query after insertion
                const selectQuery =
                  'SELECT * FROM work_order WHERE work_order_id = ?';
                tx.executeSql(
                  selectQuery,
                  [woitem.work_order_id],
                  async (tx, results) => {
                    if (results.rows.length > 0) {
                      const presentWorkOrder = results.rows.item(0);

                      // Pass presentWorkOrder to another function
                      const reswo = await insertWOinAssignmentTable(
                        presentWorkOrder,
                        scheduled,
                        scheduled_time,
                        technicinan_code,
                      );
                    } else {
                    }
                  },
                  error => {},
                );
              },

              error => {
                // Log any errors
              },
            );
          }
        },
        error => {},
      );
    });
  } catch (error) {
    throw error; // Rethrow the error to be caught by the caller
  }
};

export const updateWorkOrderDb = (woitem, clientId) => {
  try {
    return new Promise((resolve, reject) => {
      db.transaction(async tx => {
        tx.executeSql(
          'UPDATE work_order SET  work_order_id = ? , sponsor_id = ?, name = ?, status = ?, description = ?, call_type_code = ?, customer_id = ?, telephone = ?, interface_number = ?, contact_id = ?, extra_field_1 = ?, extra_field_2 = ?, extra_field_3 = ?, extra_field_4 = ?, extra_field_5 = ?, extra_field_6 = ?, extra_field_7 = ?, extra_field_8 = ?, extra_field_9 = ?, extra_field_10 = ?, extra_field_11 = ?, extra_field_12 = ?, extra_field_13 = ?, extra_field_14 = ?, extra_field_15 = ?, extra_field_16 = ?, extra_field_17 = ?, extra_field_18 = ?, extra_field_19 = ?, extra_field_20 = ?, extra_field_21 = ?, extra_field_22 = ?, extra_field_23 = ?, extra_field_24 = ?, extra_field_25 = ?, extra_field_26 = ?, extra_field_27 = ?, extra_field_28 = ?, extra_field_29 = ?, extra_field_30 = ?, modified_date = ?, modified_by = ?, reason = ?,work_order_type=? WHERE  work_order_id =  ?',
          [
            woitem.work_order_id,
            woitem.sponsor_id,
            woitem.name,
            woitem.status,
            woitem.description || '',
            woitem.call_type_code === null ? 0 : woitem.call_type_code,
            woitem.customer_id === null ? 0 : woitem.customer_id,
            woitem.telephone,
            woitem.interface_number,
            woitem.contact_id === null ? 0 : woitem.contact_id,
            woitem.extra_field_1,
            woitem.extra_field_2,
            woitem.extra_field_3,
            woitem.extra_field_4,
            woitem.extra_field_5,
            woitem.extra_field_6,
            woitem.extra_field_7,
            woitem.extra_field_8,
            woitem.extra_field_9,
            woitem.extra_field_10,
            woitem.extra_field_11,
            woitem.extra_field_12,
            woitem.extra_field_13,
            woitem.extra_field_14,
            woitem.extra_field_15,
            woitem.extra_field_16,
            woitem.extra_field_17,
            woitem.extra_field_18,
            woitem.extra_field_19,
            woitem.extra_field_20,
            woitem.extra_field_21,
            woitem.extra_field_22,
            woitem.extra_field_23,
            woitem.extra_field_24,
            woitem.extra_field_25,
            woitem.extra_field_26,
            woitem.extra_field_27,
            woitem.extra_field_28,
            woitem.extra_field_29,
            woitem.extra_field_30,
            woitem.modified_date,
            woitem.user_id === null ? 0 : woitem.user_id,
            woitem.reason,
            woitem.work_order_type,
            clientId,
          ],
          async (innertx, results) => {
            if (results.rowsAffected > 0) {
              innertx.executeSql(
                'select * from work_order',
                [],
                async (_tx, tes) => {
                  const dataObj = {
                    data: tes.rows.item(tes.rows.length - 1),
                    success: true,
                  };
                  resolve(dataObj);
                },
              );
            }
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {}
};

// export const insertWorkOrderOfflineDb = (
//   woitem,
//   transID,
//   scheduled,
//   scheduled_time,
//   technician_code,
// ) => {
//   console.log(technician_code, 'woitemwoitemwoitemwoitemwoitemwoitem');
//   try {
//     return new Promise((resolve, reject) => {
//       db.transaction(async tx => {
//         const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
//         // Step 1: Check if work_order_id exists
//         tx.executeSql(
//           'SELECT COUNT(*) AS count FROM work_order WHERE work_order_id = ?',
//           [woitem.work_order_id],
//           async (_tx, result) => {
//             const count = result.rows.item(0).count;

//             if (count > 0) {
//               // Step 2a: If exists, update the work order
//               tx.executeSql(
//                 'UPDATE work_order SET sponsor_id=?, name=?, status=?, description=?, call_type_code=?, customer_id=?, contact_id=?, extra_field_1=?, extra_field_2=?, extra_field_3=?, extra_field_4=?, extra_field_5=?, extra_field_6=?, extra_field_7=?, extra_field_8=?, extra_field_9=?, extra_field_10=?, extra_field_11=?, extra_field_12=?, extra_field_13=?, extra_field_14=?, extra_field_15=?, extra_field_16=?, extra_field_17=?, extra_field_18=?, extra_field_19=?, extra_field_20=?, extra_field_21=?, extra_field_22=?, extra_field_23=?, extra_field_24=?, extra_field_25=?, extra_field_26=?, extra_field_27=?, extra_field_28=?, extra_field_29=?, extra_field_30=?,  reason=?, transaction_id=?, work_order_type=? WHERE work_order_id=?',
//                 [
//                   loggedInSponsor,
//                   woitem.name,
//                   woitem.status,
//                   woitem.description,
//                   woitem.call_type_code,
//                   woitem.customer_id,
//                   woitem.contact_id === null ? 0 : woitem.contact_id,
//                   woitem.extra_field_1,
//                   woitem.extra_field_2,
//                   woitem.extra_field_3,
//                   woitem.extra_field_4,
//                   woitem.extra_field_5,
//                   woitem.extra_field_6,
//                   woitem.extra_field_7,
//                   woitem.extra_field_8,
//                   woitem.extra_field_9,
//                   woitem.extra_field_10,
//                   woitem.extra_field_11,
//                   woitem.extra_field_12,
//                   woitem.extra_field_13,
//                   woitem.extra_field_14,
//                   woitem.extra_field_15,
//                   woitem.extra_field_16,
//                   woitem.extra_field_17,
//                   woitem.extra_field_18,
//                   woitem.extra_field_19,
//                   woitem.extra_field_20,
//                   woitem.extra_field_21,
//                   woitem.extra_field_22,
//                   woitem.extra_field_23,
//                   woitem.extra_field_24,
//                   woitem.extra_field_25,
//                   woitem.extra_field_26,
//                   woitem.extra_field_27,
//                   woitem.extra_field_28,
//                   woitem.extra_field_29,
//                   woitem.extra_field_30,
//                   woitem.reason,
//                   transID,
//                   woitem.work_order_type,
//                   woitem.work_order_id,
//                 ],
//                 async (innertx, results) => {
//                   if (results.rowsAffected > 0) {
//                     innertx.executeSql(
//                       'SELECT * FROM work_order WHERE work_order_id = ?',
//                       [woitem.work_order_id],
//                       async (_tx, tes) => {
//                         const dataObj = {
//                           data: {
//                             workOrderResponse: {
//                               data: tes.rows.item(0),
//                             },
//                           },
//                           success: true,
//                         };
//                     const reswo = insertWOinAssignmentTable(
//                                         woitem,
//                                         scheduled,
//                                         scheduled_time,
//                                         technician_code
//                                       );
//                         resolve(dataObj);
//                       },
//                     );
//                   }
//                 },
//                 error => {
//                   reject(error);
//                   console.log(error, 'errorerrorerrorerrorerrorerror999tttt');
//                 },
//               );
//             } else {
//               // Step 2b: If not exists, insert the work order
//               tx.executeSql(
//                 'INSERT INTO work_order (work_order_id, sponsor_id, name, status, description, call_type_code, customer_id, work_order_date, telephone, interface_number, contact_id, extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30, created_date, created_by, modified_by, modified_date, reason , transaction_id,work_order_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ?)',
//                 [
//                   woitem.work_order_id,
//                   loggedInSponsor,
//                   woitem.name,
//                   woitem.status,
//                   woitem.description,

//                   woitem.call_type_code,
//                   woitem.customer_id,
//                   woitem.created_date,
//                   woitem.telephone,
//                   woitem.work_order_id,
//                   woitem.contact_id === null ? 0 : woitem.contact_id,
//                   woitem.extra_field_1,
//                   woitem.extra_field_2,
//                   woitem.extra_field_3,
//                   woitem.extra_field_4,
//                   woitem.extra_field_5,
//                   woitem.extra_field_6,
//                   woitem.extra_field_7,
//                   woitem.extra_field_8,
//                   woitem.extra_field_9,
//                   woitem.extra_field_10,
//                   woitem.extra_field_11,
//                   woitem.extra_field_12,
//                   woitem.extra_field_13,
//                   woitem.extra_field_14,
//                   woitem.extra_field_15,
//                   woitem.extra_field_16,
//                   woitem.extra_field_17,
//                   woitem.extra_field_18,
//                   woitem.extra_field_19,
//                   woitem.extra_field_20,
//                   woitem.extra_field_21,
//                   woitem.extra_field_22,
//                   woitem.extra_field_23,
//                   woitem.extra_field_24,
//                   woitem.extra_field_25,
//                   woitem.extra_field_26,
//                   woitem.extra_field_27,
//                   woitem.extra_field_28,
//                   woitem.extra_field_29,
//                   woitem.extra_field_30,
//                   woitem.created_date,
//                   woitem.user_id,
//                   0,
//                   woitem.created_date,
//                   woitem.reason,
//                   transID,
//                   woitem.work_order_type,
//                 ],
//                 async (innertx, results) => {
//                   if (results.rowsAffected > 0) {
//                     try {
//                       innertx.executeSql(
//                         'SELECT * FROM work_order WHERE work_order_id = ?',
//                         [woitem.work_order_id],
//                         async (_tx, tes) => {
//                           const dataObj = {
//                             data: {
//                               workOrderResponse: {
//                                 data: tes.rows.item(0),
//                               },
//                             },
//                             success: true,
//                           };

//                              const reswo = await insertWOinAssignmentTable(
//                       woitem,
//                       scheduled,
//                       scheduled_time,
//                       technician_code,
//                     );
//                           resolve(dataObj);
//                         },
//                         error => {
//                           // This code runs on SQL execution error
//                           reject({
//                             success: false,
//                             error: 'SQL execution failed',
//                           });
//                         },
//                       );
//                     } catch (error) {
//                       // This catch block will handle any errors not related to SQL execution
//                       reject({
//                         success: false,
//                         error: 'Failed to fetch work order',
//                       });
//                     }
//                   }
//                 },
//                 error => {
//                   reject(error);
//                 },
//               );
//             }
//           },
//           error => {
//             reject(error);
//           },
//         );
//       });
//     });
//   } catch (error) {}
// };


export const insertWorkOrderOfflineDb = (
  woitem,
  transID,
  scheduled,
  scheduled_time,
  technician_code,
) => {
  try {
    return new Promise(async(resolve, reject) => {
      const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
      db.transaction(async tx => {
        tx.executeSql(
          'SELECT COUNT(*) AS count FROM work_order WHERE work_order_id = ?',
          [woitem?.work_order_id],
          async (_tx, result) => {
            const count = result.rows.item(0).count;
            if (count > 0) {
              tx.executeSql(
                'UPDATE work_order SET sponsor_id=?, name=?, status=?, description=?, call_type_code=?, customer_id=?, contact_id=?, extra_field_1=?, extra_field_2=?, extra_field_3=?, extra_field_4=?, extra_field_5=?, extra_field_6=?, extra_field_7=?, extra_field_8=?, extra_field_9=?, extra_field_10=?, extra_field_11=?, extra_field_12=?, extra_field_13=?, extra_field_14=?, extra_field_15=?, extra_field_16=?, extra_field_17=?, extra_field_18=?, extra_field_19=?, extra_field_20=?, extra_field_21=?, extra_field_22=?, extra_field_23=?, extra_field_24=?, extra_field_25=?, extra_field_26=?, extra_field_27=?, extra_field_28=?, extra_field_29=?, extra_field_30=?,  reason=?, transaction_id=?, work_order_type=? WHERE work_order_id=?',
                [
                  loggedInSponsor,
                  woitem.name,
                  woitem.status,
                  woitem.description,
                  woitem.call_type_code,
                  woitem.customer_id,
                  woitem.contact_id === null ? 0 : woitem.contact_id,
                  woitem.extra_field_1,
                  woitem.extra_field_2,
                  woitem.extra_field_3,
                  woitem.extra_field_4,
                  woitem.extra_field_5,
                  woitem.extra_field_6,
                  woitem.extra_field_7,
                  woitem.extra_field_8,
                  woitem.extra_field_9,
                  woitem.extra_field_10,
                  woitem.extra_field_11,
                  woitem.extra_field_12,
                  woitem.extra_field_13,
                  woitem.extra_field_14,
                  woitem.extra_field_15,
                  woitem.extra_field_16,
                  woitem.extra_field_17,
                  woitem.extra_field_18,
                  woitem.extra_field_19,
                  woitem.extra_field_20,
                  woitem.extra_field_21,
                  woitem.extra_field_22,
                  woitem.extra_field_23,
                  woitem.extra_field_24,
                  woitem.extra_field_25,
                  woitem.extra_field_26,
                  woitem.extra_field_27,
                  woitem.extra_field_28,
                  woitem.extra_field_29,
                  woitem.extra_field_30,
                  woitem.reason,
                  transID,
                  woitem.work_order_type,
                  woitem.work_order_id,
                ],
                async (innertx, results) => {
                  if (results.rowsAffected > 0) {
                    innertx.executeSql(
                      'SELECT * FROM work_order WHERE work_order_id = ?',
                      [woitem.work_order_id],
                      async (_tx, tes) => {
                        const dataObj = {
                          data: {
                            workOrderResponse: {
                              data: tes.rows.item(0),
                            },
                          },
                          success: true,
                        };
                        const reswo = await insertWOinAssignmentTable(
                          woitem,
                          scheduled,
                          scheduled_time,
                          technician_code,
                        );
                        resolve(dataObj);
                      },
                    );
                  } else {
                    console.log('No rows updated');
                    reject({ success: false, error: 'No rows updated' });
                  }
                },
                error => {
                  console.log('Update error:', error);
                  reject(error);
                },
              );
            } else {
              tx.executeSql(
                'INSERT INTO work_order (work_order_id, sponsor_id, name, status, description, call_type_code, customer_id, work_order_date, telephone, interface_number, contact_id, extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30, created_date, created_by, modified_by, modified_date, reason , transaction_id,work_order_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ?)',
                [
                  woitem.work_order_id,
                  loggedInSponsor,
                  woitem.name,
                  woitem.status,
                  woitem.description,
                  woitem.call_type_code,
                  woitem.customer_id,
                  woitem.created_date,
                  woitem.telephone,
                  woitem.work_order_id,
                  woitem.contact_id === null ? 0 : woitem.contact_id,
                  woitem.extra_field_1,
                  woitem.extra_field_2,
                  woitem.extra_field_3,
                  woitem.extra_field_4,
                  woitem.extra_field_5,
                  woitem.extra_field_6,
                  woitem.extra_field_7,
                  woitem.extra_field_8,
                  woitem.extra_field_9,
                  woitem.extra_field_10,
                  woitem.extra_field_11,
                  woitem.extra_field_12,
                  woitem.extra_field_13,
                  woitem.extra_field_14,
                  woitem.extra_field_15,
                  woitem.extra_field_16,
                  woitem.extra_field_17,
                  woitem.extra_field_18,
                  woitem.extra_field_19,
                  woitem.extra_field_20,
                  woitem.extra_field_21,
                  woitem.extra_field_22,
                  woitem.extra_field_23,
                  woitem.extra_field_24,
                  woitem.extra_field_25,
                  woitem.extra_field_26,
                  woitem.extra_field_27,
                  woitem.extra_field_28,
                  woitem.extra_field_29,
                  woitem.extra_field_30,
                  woitem.created_date,
                  woitem.user_id,
                  0,
                  woitem.created_date,
                  woitem.reason,
                  transID,
                  woitem.work_order_type,
                ],
                async (innertx, results) => {
                  if (results.rowsAffected > 0) {
                    try {
                      innertx.executeSql(
                        'SELECT * FROM work_order WHERE work_order_id = ?',
                        [woitem.work_order_id],
                        async (_tx, tes) => {
                          const dataObj = {
                            data: {
                              workOrderResponse: {
                                data: tes.rows.item(0),
                              },
                            },
                            success: true,
                          };
                          const reswo = await insertWOinAssignmentTable(
                            woitem,
                            scheduled,
                            scheduled_time,
                            technician_code,
                          );
                          resolve(dataObj);
                        },
                        error => {
                          console.log('Error fetching inserted work order:', error);
                          reject({
                            success: false,
                            error: 'SQL execution failed',
                          });
                        },
                      );
                    } catch (error) {
                      console.log('General try/catch error after insert:', error);
                      reject({
                        success: false,
                        error: 'Failed to fetch work order',
                      });
                    }
                  } else {
                    console.log('No rows inserted');
                    reject({ success: false, error: 'Insert failed' });
                  }
                },
                error => {
                  console.log('Insert error:', error);
                  reject(error);
                },
              );
            }
          },
          error => {
            console.log('Error checking existing work_order_id:', error);
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    console.log('Outer try/catch error:', error);
    return Promise.reject(error);
  }
};
