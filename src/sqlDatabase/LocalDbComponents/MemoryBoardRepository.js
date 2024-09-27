import {Alert} from 'react-native';
import {equipement_type} from '../../utils/constants';
import db from '../SqliteMainDb';
const fetchSingeResultSet = request => {
  const refType = [
    {id: 10, return: 'CUSTOMER'}, //customer
    {id: 100, return: 'WORKORDER'}, //workorder
    {id: 11, return: 'EQUIPMENT'}, //eqpt
    {id: 101, return: 'WORKFLOW'}, //workflow
  ];
  const getEquipType = value => {
    return equipement_type.find(item => item.equipment_type_id === value);
  };

  return new Promise((resolve, reject) => {
    const results = [];
    db.transaction(tx => {
      const promises = request
        .filter(
          item =>
            item?.view_type !== null &&
            item?.reference_id !== null &&
            item?.reference_type !== null,
        )
        ?.map(requestBody => {
          return new Promise((innerResolve, innerReject) => {
            let query = '';
            let parameters = [];

            const referenceType = refType.find(
              it => it?.id === requestBody?.reference_type,
            )?.return;

            if (referenceType === 'WORKFLOW') {
              query =
                'SELECT wow.work_order_id, wow.label_workflow, wow.notes, wo.customer_id,wo.status,wo.interface_number, c.name AS customer_name FROM work_order_workflow wow LEFT JOIN work_order wo ON wow.work_order_id = wo.work_order_id LEFT JOIN customer c ON wo.customer_id = c.customer_id WHERE wow.work_order_workflow_id = ?';
            } else if (referenceType === 'EQUIPMENT') {
              query =
                'SELECT rv.*, eq.* FROM recent_view rv LEFT JOIN equipment eq ON rv.reference_id = eq.equipment_id WHERE rv.reference_id = ?';
            } else if (referenceType === 'WORKORDER') {
              query = `
                SELECT work_order.work_order_id,work_order.interface_number,work_order.status, work_order.customer_id, customer.name AS customer_name
                FROM work_order
                LEFT JOIN customer ON work_order.customer_id = customer.customer_id
                WHERE work_order.work_order_id=?
              `;
            } else if (referenceType === 'CUSTOMER') {
              query = `
                SELECT address,address_2,city,country,name
                FROM customer
                WHERE customer_id=?
              `;
            } else {
              innerReject(new Error('Invalid reference type'));
            }

            parameters.push(requestBody?.reference_id);

            tx.executeSql(
              query,
              parameters,
              (_tx, res) => {
                if (res.rows.length > 0) {
                  const rowItem = res.rows.item(0);
                  let response = {...requestBody}; // Copying requestBody object
                  if (referenceType === 'WORKORDER') {
                    response.customer_id = rowItem.customer_id;
                    response.customer_name = rowItem.customer_name;
                    response.interface_number = rowItem.interface_number;
                    response.status = rowItem.status;
                    response.type = 'WORKORDER';
                  } else if (referenceType === 'WORKFLOW') {
                    response.label = rowItem.label_workflow;
                    response.desc = rowItem.notes;
                    response.work_order_id = rowItem.work_order_id;
                    response.customer_id = rowItem.customer_id;
                    response.customer_name = rowItem.customer_name;
                    response.status = rowItem.status;
                    response.interface_number = rowItem.interface_number;
                    response.type = 'WORKFLOW';
                  } else if (referenceType === 'EQUIPMENT') {
                    response.equipment_name = getEquipType(
                      rowItem.equipment_type,
                    )?.equipment_type_name;
                    response.model_number = rowItem.model_number;
                    response.serial_number = rowItem.serial_number;
                    response.type = 'EQUIPMENT';
                    response = {...response, ...rowItem};
                  } else if (referenceType === 'CUSTOMER') {
                    response.customer_name = rowItem?.name;
                    response.address = `${rowItem?.address}, ${rowItem?.address_2} ${rowItem?.city} ${rowItem?.country}`;
                    response.type = 'CUSTOMER';
                  }
                  results.push(response);
                  innerResolve();
                } else {
                  results.push(null);
                  innerResolve();
                }
              },
              (_tx, error) => {
                innerReject(error);
              },
            );
          });
        });

      Promise.all(promises)
        .then(() => {
          resolve(
            results?.filter(result => result !== null && result !== undefined),
          );
        })
        .catch(error => {
          reject(error);
        });
    });
  });
};

export {fetchSingeResultSet};

export const findByRecordeRcentViewExists = async (
  viewType,
  referenceId,
  referenceType,
  workorderId,
) => {
  console.log(viewType, referenceId, referenceType, workorderId, 'linehgjhgh');
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT COUNT(*) AS count FROM recent_view WHERE view_type = ? AND reference_id = ? AND reference_type = ? AND work_order_id = ?',
          [viewType, referenceId, referenceType, workorderId],
          (tx2, results) => {
            const count = results.rows.item(0).count;

            resolve(count > 0);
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

export const findByCustomerRcentViewExists = async (
  viewType,
  referenceId,
  referenceType,
) => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT COUNT(*) AS count FROM recent_view WHERE view_type = ? AND reference_id = ? AND reference_type = ?',
          [viewType, referenceId, referenceType],
          (tx2, results) => {
            const count = results.rows.item(0).count;

            resolve(count > 0);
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

export const findByEquipmentRcentViewExists = async (
  viewType,
  referenceId,
  referenceType,
) => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT COUNT(*) AS count FROM recent_view WHERE view_type = ? AND reference_id = ? AND reference_type = ?',
          [viewType, referenceId, referenceType],
          (tx2, results) => {
            const count = results.rows.item(0).count;

            resolve(count > 0);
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

export const findAndRemoveIfExists = async (woId, recentViewId) => {
  // console.log(typeof woId, typeofrecentViewId, 'line2857');

  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT COUNT(*) AS count FROM recent_view WHERE work_order_id = ? AND recent_view_id=?',
          [Number(woId), recentViewId],
          (tx2, results) => {
            const count = results.rows.item(0).count;
            console.log(count, 'line18999');
            if (count > 0) {
              tx.executeSql(
                'DELETE FROM recent_view WHERE work_order_id = ? AND  recent_view_id = ?',
                [Number(woId), recentViewId],
                () => {
                  resolve(true);
                },
                error => {
                  reject(error);
                },
              );
            } else {
              resolve(false);
            }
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

// export const findAndRemoveIfExists = async (woId, recentViewId) => {

//   try {
//     return new Promise((resolve, reject) => {
//       db.transaction(tx => {
//         tx.executeSql(
//           'SELECT * FROM recent_view WHERE work_order_id = ? AND recent_view_id = ?',
//           [woId, recentViewId],
//           (tx2, results) => {

//             for (let i = 0; i < results.rows.length; i++) {
//               const row = results.rows.item(i);

//             }

//             if (results.rows.length > 0) {
//               tx.executeSql(
//                 'DELETE FROM recent_view WHERE work_order_id = ? AND recent_view_id = ?',
//                 [woId, recentViewId],
//                 () => {

//                   resolve(true);
//                 },
//                 (tx3, error) => {
//                   console.error('Error executing DELETE:', error);
//                   reject(error);
//                 },
//               );
//             } else {
//               resolve(false);
//             }
//           },
//           (tx2, error) => {
//             console.error('Error executing SELECT:', error);
//             reject(error);
//           },
//         );
//       });
//     });
//   } catch (error) {
//     console.error('Error in transaction:', error);
//     throw error;
//   }
// };

// export const findAndRemoveIfExists = async (woId, recentViewId) => {

//   try {
//     return await new Promise((resolve, reject) => {
//       return new Promise((resolve, reject) => {
//         db.transaction(tx => {
//           tx.executeSql(
//             'SELECT * FROM recent_view',
//             [],
//             (tx2, results) => {

//               for (let i = 0; i < results.rows.length; i++) {
//                 const row = results.rows.item(i);

//               }
//               resolve(results.rows);
//               // const count = results.rows.item(0).count;

//               // if (count > 0) {
//               //   tx.executeSql(
//               //     'DELETE FROM recent_view WHERE reference_id = ? AND recent_view_id = ?',
//               //     [woId, recentViewId],
//               //     () => {

//               //       resolve(true);
//               //     },
//               //     error => {

//               //       reject(error);
//               //     },
//               //   );
//               // } else {

//               //   resolve(false);
//               // }
//             },
//             error => {

//               reject(error);
//             },
//           );
//         });
//       });
//     });
//   } catch (error) {
//     throw error;
//   }
// };
