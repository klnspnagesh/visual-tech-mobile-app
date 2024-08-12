import db from '../SqliteMainDb';

export const createandUpdateWoFn = async woitem => {
  console.log(woitem, 'CREATEWO999T');
  try {
    db.transaction(async tx => {
      tx.executeSql(
        'SELECT * FROM work_order WHERE work_order_id = ?',
        [woitem.work_order_id],
        // eslint-disable-next-line no-shadow
        async (tx, results) => {
          if (results.rows.length > 0) {
            tx.executeSql(
              'UPDATE work_order SET  name = ?, status = ?, description = ?, technician_code = ?, call_type_code = ?, customer_id = ?, telephone = ?, interface_number = ?, contact_id = ?, extra_field_1 = ?, extra_field_2 = ?, extra_field_3 = ?, extra_field_4 = ?, extra_field_5 = ?, extra_field_6 = ?, extra_field_7 = ?, extra_field_8 = ?, extra_field_9 = ?, extra_field_10 = ?, extra_field_11 = ?, extra_field_12 = ?, extra_field_13 = ?, extra_field_14 = ?, extra_field_15 = ?, extra_field_16 = ?, extra_field_17 = ?, extra_field_18 = ?, extra_field_19 = ?, extra_field_20 = ?, extra_field_21 = ?, extra_field_22 = ?, extra_field_23 = ?, extra_field_24 = ?, extra_field_25 = ?, extra_field_26 = ?, extra_field_27 = ?, extra_field_28 = ?, extra_field_29 = ?, extra_field_30 = ?, modified_date = ?, modified_by = ?, reason = ? WHERE work_order_id = ?',
              [
                woitem.name,
                woitem.status,
                woitem.description,
                // woitem.user_id === null ? 0 : woitem.user_id,
                woitem.technician_code === null ? 0 : woitem.technician_code,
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
                woitem.work_order_id,
              ],
              async (innertx, results) => {
                if (results.rowsAffected > 0) {
                  console.log(results, 'update createandUpdateWoFn');
                }
              },
              error => {},
            );
          } else {
            tx.executeSql(
              'INSERT INTO work_order (work_order_id, sponsor_id, name, status, description, technician_code, call_type_code, customer_id, work_order_date, telephone, interface_number, contact_id, extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30, created_date, created_by, modified_by, modified_date, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [
                woitem.work_order_id,
                woitem.sponsor_id,
                woitem.name,
                woitem.status,
                woitem.description,
                woitem.technician_code === null ? 0 : woitem.technician_code,
                woitem.call_type_code === null ? 0 : woitem.call_type_code,
                woitem.customer_id === null ? 0 : woitem.customer_id,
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
              ],
              async (innertx, results) => {
                if (results.rowsAffected > 0) {
                  // await insertTransactionFun(
                  //   'work_order',
                  //   'add',
                  //   woitem.work_order_id,
                  //   network ? true : false,
                  //   woitem.work_order_id,
                  //   'https://dev-api.9packsoftware.com/workorder/add/workorder',
                  //   JSON.stringify(woitem),
                  // );
                  console.log(results, 'INSERT createandUpdateWoFn');
                }
              },
              error => {},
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
  console.log(woitem, clientId, 'addddddddddd');
  try {
    return new Promise((resolve, reject) => {
      db.transaction(async tx => {
        tx.executeSql(
          'UPDATE work_order SET  work_order_id = ? , sponsor_id = ?, name = ?, status = ?, description = ?, technician_code = ?, call_type_code = ?, customer_id = ?, telephone = ?, interface_number = ?, contact_id = ?, extra_field_1 = ?, extra_field_2 = ?, extra_field_3 = ?, extra_field_4 = ?, extra_field_5 = ?, extra_field_6 = ?, extra_field_7 = ?, extra_field_8 = ?, extra_field_9 = ?, extra_field_10 = ?, extra_field_11 = ?, extra_field_12 = ?, extra_field_13 = ?, extra_field_14 = ?, extra_field_15 = ?, extra_field_16 = ?, extra_field_17 = ?, extra_field_18 = ?, extra_field_19 = ?, extra_field_20 = ?, extra_field_21 = ?, extra_field_22 = ?, extra_field_23 = ?, extra_field_24 = ?, extra_field_25 = ?, extra_field_26 = ?, extra_field_27 = ?, extra_field_28 = ?, extra_field_29 = ?, extra_field_30 = ?, modified_date = ?, modified_by = ?, reason = ? WHERE  work_order_id =  ?',
          [
            woitem.work_order_id,
            woitem.sponsor_id,
            woitem.name,
            woitem.status,
            woitem.description || '',
            woitem.technician_code === null ? 0 : woitem.technician_code,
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
            console.log(error, 'Error in insert offline create work order');
          },
        );
      });
    });
  } catch (error) {
    console.log('Error in insertWorkOrderOfflineDb function', error);
  }
};

export const insertWorkOrderOfflineDb = (woitem, transID) => {
  console.log(woitem, 'line230000');
  try {
    return new Promise((resolve, reject) => {
      db.transaction(async tx => {
        // Step 1: Check if work_order_id exists
        tx.executeSql(
          'SELECT COUNT(*) AS count FROM work_order WHERE work_order_id = ?',
          [woitem.work_order_id],
          async (_tx, result) => {
            const count = result.rows.item(0).count;

            if (count > 0) {
              // Step 2a: If exists, update the work order
              tx.executeSql(
                'UPDATE work_order SET sponsor_id=?, name=?, status=?, description=?, technician_code=?, call_type_code=?, customer_id=?, work_order_date=?, telephone=?, interface_number=?, contact_id=?, extra_field_1=?, extra_field_2=?, extra_field_3=?, extra_field_4=?, extra_field_5=?, extra_field_6=?, extra_field_7=?, extra_field_8=?, extra_field_9=?, extra_field_10=?, extra_field_11=?, extra_field_12=?, extra_field_13=?, extra_field_14=?, extra_field_15=?, extra_field_16=?, extra_field_17=?, extra_field_18=?, extra_field_19=?, extra_field_20=?, extra_field_21=?, extra_field_22=?, extra_field_23=?, extra_field_24=?, extra_field_25=?, extra_field_26=?, extra_field_27=?, extra_field_28=?, extra_field_29=?, extra_field_30=?, created_date=?, created_by=?, modified_by=?, modified_date=?, reason=?, transaction_id=? WHERE work_order_id=?',
                [
                  woitem.sponsor_id,
                  woitem.name,
                  woitem.status,
                  woitem.description,
                  woitem.technician_code,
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
                        resolve(dataObj);
                      },
                    );
                  }
                },
                error => {
                  reject(error);
                  console.log('Error in updating offline work order', error);
                },
              );
            } else {
              // Step 2b: If not exists, insert the work order
              tx.executeSql(
                'INSERT INTO work_order (work_order_id, sponsor_id, name, status, description, technician_code, call_type_code, customer_id, work_order_date, telephone, interface_number, contact_id, extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30, created_date, created_by, modified_by, modified_date, reason , transaction_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ?)',
                [
                  woitem.work_order_id,
                  woitem.sponsor_id,
                  woitem.name,
                  woitem.status,
                  woitem.description,
                  woitem.technician_code,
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
                        resolve(dataObj);
                      },
                    );
                  }
                },
                error => {
                  reject(error);
                  console.log('Error in inserting offline work order', error);
                },
              );
            }
          },
          error => {
            reject(error);
            console.log('Error in checking work order existence', error);
          },
        );
      });
    });
  } catch (error) {
    console.log('Error in insertOrUpdateWorkOrderOfflineDb function', error);
  }
};

// export const insertWorkOrderOfflineDb = (woitem,transID) =>{
//   try {
//     return new Promise((resolve , reject)=>{
//        db.transaction(async tx => {
//          tx.executeSql(
//         'INSERT INTO work_order (work_order_id, sponsor_id, name, status, description, technician_code, call_type_code, customer_id, work_order_date, telephone, interface_number, contact_id, extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30, created_date, created_by, modified_by, modified_date, reason , transaction_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ?)',
//         [
//           woitem.work_order_id,
//           woitem.sponsor_id,
//           woitem.name,
//           woitem.status,
//           woitem.description,
//           woitem.technician_code ,
//           woitem.call_type_code ,
//           woitem.customer_id ,
//           woitem.created_date,
//           woitem.telephone,
//           woitem.work_order_id,
//           woitem.contact_id === null ? 0 : woitem.contact_id,
//           woitem.extra_field_1,
//           woitem.extra_field_2,
//           woitem.extra_field_3,
//           woitem.extra_field_4,
//           woitem.extra_field_5,
//           woitem.extra_field_6,
//           woitem.extra_field_7,
//           woitem.extra_field_8,
//           woitem.extra_field_9,
//           woitem.extra_field_10,
//           woitem.extra_field_11,
//           woitem.extra_field_12,
//           woitem.extra_field_13,
//           woitem.extra_field_14,
//           woitem.extra_field_15,
//           woitem.extra_field_16,
//           woitem.extra_field_17,
//           woitem.extra_field_18,
//           woitem.extra_field_19,
//           woitem.extra_field_20,
//           woitem.extra_field_21,
//           woitem.extra_field_22,
//           woitem.extra_field_23,
//           woitem.extra_field_24,
//           woitem.extra_field_25,
//           woitem.extra_field_26,
//           woitem.extra_field_27,
//           woitem.extra_field_28,
//           woitem.extra_field_29,
//           woitem.extra_field_30,
//           woitem.created_date,
//           woitem.user_id,
//           0,
//           woitem.created_date,
//           woitem.reason,
//           transID,
//         ],
//         async (innertx, results) => {
//           if (results.rowsAffected > 0) {
//             innertx.executeSql(
//                 'select * from work_order',
//                 [],
//                 async (_tx, tes) => {
//                   const dataObj = {
//                     data:{
//                       workOrderResponse:{
//                         data: tes.rows.item(tes.rows.length - 1),
//                       },
//                     } ,
//                     success: true,
//                   };
//                   resolve(dataObj);
//                 },
//               );
//           }
//         },
//         (error) => {
//           reject(error);
//          console.log(error,'Error in insert offline create work order');
//         },
//       );
//     });
//     });
//   } catch (error){
//    console.log('Error in insertWorkOrderOfflineDb function',error);
//   }
// };
