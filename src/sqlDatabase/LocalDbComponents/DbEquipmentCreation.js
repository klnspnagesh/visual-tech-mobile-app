import { MathTruncHandler, MathTruncStringHandler } from '../../components/MathTruncHandler';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import { useLoginDetailsStore } from '../../store/globalStore';
import Strings from '../../utils/Strings';
import sqliteDb from '../SqliteMainDb';
import {workflowDb, WORK_ORDER_PARENT} from '../../screens/workflow/WorkflowParent';

// Workflow / work order equipment tables follow the active Workflows screen
// (work order or estimate, see WorkflowParent.js); other tables are unaffected.
const db = workflowDb(sqliteDb);
// Called by the transaction uploader (background): always the work order tables
const workOrderDb = workflowDb(sqliteDb, WORK_ORDER_PARENT);

export const EQUIPMENT_SYNCED_EVENT = 'EQUIPMENT_SYNCED';

export const insertWorkorderEquipment = async (dataObj, workorder, transID) => {
  const sponcer_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const userId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  try {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO work_order_equipment (equipment_id, work_order_id, sponsor_id, created_date, modified_date, created_by, modified_by ,transaction_id)
          VALUES (?, ?, ?, ?, ?, ?, ? , ?)`,
        [
          dataObj?.equipment_id,
          MathTruncStringHandler(workorder),
          sponcer_id,
          dataObj?.created_date || 'not available',
          '',
          userId,
          0,
          transID,
        ],
        async (_tx, results) => {
          if (results.rowsAffected > 0) {
            const wequipmentdata = {
              equipment_id: dataObj?.equipment_id,
              work_order_id: Number(workorder),
              sponsor_id: sponcer_id,
              created_date: dataObj?.created_date,
              modified_date: '',
              created_by: userId,
              modified_by: 0,
            };
          }
        },
        (_err, error) => {},
      );
    });
  } catch (error) {
    // Handle any unexpected errors during insertion

    throw error; // Rethrow the error to propagate it upwards
  }
};

export const updateWorkorderEquipment = async (item, transID) => {
  try {
    workOrderDb.transaction(tx => {
      tx.executeSql(
        'UPDATE work_order_equipment SET equipment_id=? WHERE transaction_id =?',
        [item?.equipment_id, transID],
        async (_tx, results) => {
          if (results.rowsAffected > 0) {
          }
        },
        (_err, error) => {},
      );
    });
  } catch (error) {
    // Handle any unexpected errors during insertion
    throw error; // Rethrow the error to propagate it upwards
  }
};

export const updateWorkorderWorkFlowEquipment = async (equipId, clientId) => {
  try {
    workOrderDb.transaction(tx => {
      tx.executeSql(
        'UPDATE work_order_workflow SET equipment_id = ? WHERE equipment_id = ?',
        [equipId, clientId],
        async (_tx, results) => {
          if (results.rowsAffected > 0) {
          } else {
          }
        },
        (tx, error) => {
        }
      );
    });
  } catch (error) {
    throw error; // optional: propagate the error
  }
};

export const updateWorkFlowEquipment = async (
  equipmentId,
  woWorkflowId,
  workOrder,
) => {
  const network = await InternetConnectionCheck();
  try {
    await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE work_order_workflow SET equipment_id=? WHERE work_order_workflow_id=? AND work_order_id=?',
          [equipmentId, MathTruncStringHandler(woWorkflowId), MathTruncStringHandler(workOrder)],
          async (_, results) => {
            resolve(); // Resolve the Promise when the transaction is successful
          },
          (_, error) => {
            reject(error); // Reject the Promise if there's an error
          },
        );
      });
    });
  } catch (error) {
    // Handle any unexpected errors

    throw error; // Rethrow the error to propagate it upwards
  }
};

export const getEquipmentById = async (equipment_id, isConnected) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM equipment WHERE equipment_id = ?',
        [isConnected ? MathTruncStringHandler(equipment_id) : equipment_id],
        (_, results) => {
          if (results.rows.length > 0) {
            resolve(results.rows.item(0)); // equipment exists
          } else {
            resolve(null); // not found
          }
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const insertEquipment = async (
  item,
  transID,
  technician,
  workorder,
  workOrderWorkflowid,
) => {
  const sponcer_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `INSERT OR REPLACE INTO equipment (
      equipment_id,
      transaction_id,
      customer_id,
      equipment_type,
      install_date,
      manufacturer_code,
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
      interface_number,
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
      uuid_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
          [
            item.equipment_id || 0, // assuming item object has an equipment_id
            transID || 0, // client transation id
            item.customer_id || 0, // assuming item object has a customer_id property
            item.equipment_type || 0, // assuming item object has an equipment_type property
            item?.install_date || item?.installed_date || '', // assuming item object has an install_date property
            item?.manufacturer_code || 0, // assuming item object has a manufacturer_id property
            item.model_number || '', // assuming item object has a model_number property
            item.serial_number || '', // assuming item object has a serial_number property
            item.warranty_date || '', // assuming item object has a warranty_date property
            item.location || '', // assuming item object has a location property
            item.created_by || 0, // assuming item object has a created_by property
            item.modified_by || 0, // assuming item object has a modified_by property
            item.created_date || '', // assuming item object has a created_date property
            item.modified_date || '', // assuming item object has a modified_date property
            item.sequence_id || 0, // assuming item object has a sequence_id property
            sponcer_id || 0, // assuming item object has a sponsor_id property
            item.active, // assuming item object has an active property
            item.unit_reference || '', // assuming item object has a unit_reference property
            item?.interface_number || '',
            item?.additionalFieldsObj?.extra_field_1 || '', // extra_field_1
            item?.additionalFieldsObj?.extra_field_2 || '', // extra_field_2
            item?.additionalFieldsObj?.extra_field_3, // extra_field_3
            item?.additionalFieldsObj?.extra_field_4 || '', // extra_field_4
            item?.additionalFieldsObj?.extra_field_5 || '', // extra_field_5
            item?.additionalFieldsObj?.extra_field_6 || '', // extra_field_6
            item?.additionalFieldsObj?.extra_field_7 || '', // extra_field_7
            item?.additionalFieldsObj?.extra_field_8 || '', // extra_field_8
            item?.additionalFieldsObj?.extra_field_9 || '', // extra_field_9
            item?.additionalFieldsObj?.extra_field_10 || '', // extra_field_10
            item?.additionalFieldsObj?.extra_field_11 || '', // extra_field_11
            item?.additionalFieldsObj?.extra_field_12 || '', // extra_field_12
            item?.additionalFieldsObj?.extra_field_13 || '', // extra_field_13
            item?.additionalFieldsObj?.extra_field_14 || '', // extra_field_14
            item?.additionalFieldsObj?.extra_field_15 || '', // extra_field_15
            item?.additionalFieldsObj?.extra_field_16 || '', // extra_field_16
            item?.additionalFieldsObj?.extra_field_17 || '', // extra_field_17
            item?.additionalFieldsObj?.extra_field_18 || '', // extra_field_18
            item?.additionalFieldsObj?.extra_field_19 || '', // extra_field_19
            item?.additionalFieldsObj?.extra_field_20 || '', // extra_field_20
            item?.additionalFieldsObj?.extra_field_21 || '', // extra_field_21
            item?.additionalFieldsObj?.extra_field_22 || '', // extra_field_22
            item?.additionalFieldsObj?.extra_field_23 || '', // extra_field_23
            item?.additionalFieldsObj?.extra_field_24 || '', // extra_field_24
            item?.additionalFieldsObj?.extra_field_25 || '', // extra_field_25
            item?.additionalFieldsObj?.extra_field_26 || '', // extra_field_26
            item?.additionalFieldsObj?.extra_field_27 || '', // extra_field_27
            item?.additionalFieldsObj?.extra_field_28 || '', // extra_field_28
            item?.additionalFieldsObj?.extra_field_29 || '', // extra_field_29
            item?.additionalFieldsObj?.extra_field_30 || '', // extra_field_30
            item?.note || '', // assuming item object has a note property
            item.uuid_id || '',
          ],
          async (txx, results) => {
            if (results && results.insertId) {
              txx.executeSql(
                'select * from equipment',
                [],
                async (_tx, tes) => {
                  const dataObj = {
                    data: tes.rows.item(tes.rows.length - 1),
                    success: true,
                  };
                  if (workorder) {
                    await insertWorkorderEquipment(
                      item,
                      workorder,
                      transID,
                    );
                  }
                  if(workOrderWorkflowid){
                    await updateWorkFlowEquipment(
                      item.equipment_id,
                      workOrderWorkflowid,
                      workorder,
                    );
                  } 

                  resolve(dataObj);
                },
              );
              // Resolve with the inserted item
            } else {
              const error = new Error('eqpt insertion failed');
              reject(error); // Reject with an error if insertion failed
            }
          },
          error => {
            reject(error); // Reject with any SQL execution error
          },
        );
      });
    });
  } catch (error) {
    // Handle any unexpected errors during insertion

    throw error; // Rethrow the error to propagate it upwards
  }
};

export const updateEquipment = async (
  item,
  technician,
  workorder,
  workOrderWorkflowid,
) => {
  const sponcer_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const userId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE equipment SET location = ?, customer_id = ?, equipment_type = ?, install_date = ?, note = ?,warranty_date = ?,manufacturer_code = ?, model_number = ?,serial_number = ?,created_by = ?, modified_by = ?, created_date = ?, modified_date = ?, sequence_id = ?, sponsor_id = ?, extra_field_1 = ?, extra_field_2 = ?, extra_field_3 = ?, extra_field_4 = ?, extra_field_5 = ?, extra_field_6 = ?, extra_field_7 = ?, extra_field_8 = ?, extra_field_9 = ?, extra_field_10 = ?, extra_field_11 = ?, extra_field_12 = ?, extra_field_13 = ?, extra_field_14 = ?, extra_field_15 = ?, extra_field_16 = ?, extra_field_17 = ?, extra_field_18 = ?, extra_field_19 = ?, extra_field_20 = ?, extra_field_21 = ?, extra_field_22 = ?, extra_field_23 = ?, extra_field_24 = ?, extra_field_25 = ?, extra_field_26 = ?, extra_field_27 = ?, extra_field_28 = ?, extra_field_29 = ?, extra_field_30 = ?,active=? WHERE equipment_id = ?',
          [
            item.location,
            item.customer_id || 0,
            item.equipment_type,
            item?.install_date || item?.installed_date || '', // installed_date
            item.note,
            item.warranty_date,
            item.manufacturer_code,
            item.model_number,
            item.serial_number,
            userId, // created_by
            0, // modified_by
            item.created_date || '', // created_date
            item.modified_date || '', // modified_date
            item.sequence_id || 0, // local_id
            sponcer_id || 0, // server_id
            item?.additionalFieldsObj?.extra_field_1 || '', // extra_field_1
            item?.additionalFieldsObj?.extra_field_2 || '', // extra_field_2
            item?.additionalFieldsObj?.extra_field_3, // extra_field_3
            item?.additionalFieldsObj?.extra_field_4 || '', // extra_field_4
            item?.additionalFieldsObj?.extra_field_5 || '', // extra_field_5
            item?.additionalFieldsObj?.extra_field_6 || '', // extra_field_6
            item?.additionalFieldsObj?.extra_field_7 || '', // extra_field_7
            item?.additionalFieldsObj?.extra_field_8 || '', // extra_field_8
            item?.additionalFieldsObj?.extra_field_9 || '', // extra_field_9
            item?.additionalFieldsObj?.extra_field_10 || '', // extra_field_10
            item?.additionalFieldsObj?.extra_field_11 || '', // extra_field_11
            item?.additionalFieldsObj?.extra_field_12 || '', // extra_field_12
            item?.additionalFieldsObj?.extra_field_13 || '', // extra_field_13
            item?.additionalFieldsObj?.extra_field_14 || '', // extra_field_14
            item?.additionalFieldsObj?.extra_field_15 || '', // extra_field_15
            item?.additionalFieldsObj?.extra_field_16 || '', // extra_field_16
            item?.additionalFieldsObj?.extra_field_17 || '', // extra_field_17
            item?.additionalFieldsObj?.extra_field_18 || '', // extra_field_18
            item?.additionalFieldsObj?.extra_field_19 || '', // extra_field_19
            item?.additionalFieldsObj?.extra_field_20 || '', // extra_field_20
            item?.additionalFieldsObj?.extra_field_21 || '', // extra_field_21
            item?.additionalFieldsObj?.extra_field_22 || '', // extra_field_22
            item?.additionalFieldsObj?.extra_field_23 || '', // extra_field_23
            item?.additionalFieldsObj?.extra_field_24 || '', // extra_field_24
            item?.additionalFieldsObj?.extra_field_25 || '', // extra_field_25
            item?.additionalFieldsObj?.extra_field_26 || '', // extra_field_26
            item?.additionalFieldsObj?.extra_field_27 || '', // extra_field_27
            item?.additionalFieldsObj?.extra_field_28 || '', // extra_field_28
            item?.additionalFieldsObj?.extra_field_29 || '', // extra_field_29
            item?.additionalFieldsObj?.extra_field_30 || '', // extra_field_30
            item?.active,
            item.equipment_id, // equipment_id for WHERE clause
          ],
          async (ttx, results) => {
            if (results.rowsAffected > 0) {
              ttx.executeSql(
                'SELECT * FROM equipment WHERE equipment_id = ?',
                [item.equipment_id],
                (_tx, tes) => {
                  const dataObj = {
                    data: tes.rows.item(0),
                    success: true,
                  };
                  resolve(dataObj);
                },
              );
            } else {
              const error = new Error('Equipment update failed');
              reject(error);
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

// export const updateEquipmentAfterSync = async (item, clientId) => {
//   const sponcer_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
//   const userId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
//   try {
//     return await new Promise((resolve, reject) => {
//       db.transaction(tx => {
//         tx.executeSql(
//           'UPDATE equipment SET equipment_id = ? , location = ?, customer_id = ?, equipment_type = ?, install_date = ?, note = ?,warranty_date = ?,manufacturer_code = ?, model_number = ?,serial_number = ?,created_by = ?, modified_by = ?, created_date = ?, modified_date = ?, sequence_id = ?, sponsor_id = ?, extra_field_1 = ?, extra_field_2 = ?, extra_field_3 = ?, extra_field_4 = ?, extra_field_5 = ?, extra_field_6 = ?, extra_field_7 = ?, extra_field_8 = ?, extra_field_9 = ?, extra_field_10 = ?, extra_field_11 = ?, extra_field_12 = ?, extra_field_13 = ?, extra_field_14 = ?, extra_field_15 = ?, extra_field_16 = ?, extra_field_17 = ?, extra_field_18 = ?, extra_field_19 = ?, extra_field_20 = ?, extra_field_21 = ?, extra_field_22 = ?, extra_field_23 = ?, extra_field_24 = ?, extra_field_25 = ?, extra_field_26 = ?, extra_field_27 = ?, extra_field_28 = ?, extra_field_29 = ?, extra_field_30 = ? WHERE uuid_id  = ?',
//           [
//             item.equipment_id,
//             item.location,
//             item.customer_id || 0,
//             item.equipment_type,
//             item.install_date || '', // installed_date
//             item.note,
//             item.warranty_date,
//             item.manufacturer_code,
//             item.model_number,
//             item.serial_number,
//             userId, // created_by
//             0, // modified_by
//             item.created_date || '', // created_date
//             item.modified_date || '', // modified_date
//             item.sequence_id || 0, // local_id
//             sponcer_id || 0, // server_id
//             item?.extra_field_1 || '', // extra_field_1
//             item?.extra_field_2 || '', // extra_field_2
//             item?.extra_field_3 || '', // extra_field_3
//             item?.extra_field_4 || '', // extra_field_4
//             item?.extra_field_5 || '', // extra_field_5
//             item?.extra_field_6 || '', // extra_field_6
//             item?.extra_field_7 || '', // extra_field_7
//             item?.extra_field_8 || '', // extra_field_8
//             item?.extra_field_9 || '', // extra_field_9
//             item?.extra_field_10 || '', // extra_field_10
//             item?.extra_field_11 || '', // extra_field_11
//             item?.extra_field_12 || '', // extra_field_12
//             item?.extra_field_13 || '', // extra_field_13
//             item?.extra_field_14 || '', // extra_field_14
//             item?.extra_field_15 || '', // extra_field_15
//             item?.extra_field_16 || '', // extra_field_16
//             item?.extra_field_17 || '', // extra_field_17
//             item?.extra_field_18 || '', // extra_field_18
//             item?.extra_field_19 || '', // extra_field_19
//             item?.extra_field_20 || '', // extra_field_20
//             item?.extra_field_21 || '', // extra_field_21
//             item?.extra_field_22 || '', // extra_field_22
//             item?.extra_field_23 || '', // extra_field_23
//             item?.extra_field_24 || '', // extra_field_24
//             item?.extra_field_25 || '', // extra_field_25
//             item?.extra_field_26 || '', // extra_field_26
//             item?.extra_field_27 || '', // extra_field_27
//             item?.extra_field_28 || '', // extra_field_28
//             item?.extra_field_29 || '', // extra_field_29
//             item?.extra_field_30 || '', // extra_field_30
//             clientId, // equipment_id for WHERE clause
//           ],
//           async (ttx, results) => {
//             if (results.rowsAffected > 0) {
//               ttx.executeSql(
//                 'SELECT * FROM equipment WHERE equipment_id = ?',
//                 [item.equipment_id],
//                 (_tx, tes) => {
//                   const dataObj = {
//                     data: tes.rows.item(0),
//                     success: true,
//                   };
//                   resolve(dataObj);
//                 },
//               );
//             } else {
//               const error = new Error('Equipment update failed');
//               reject(error);
//             }
//           },
//           error => {
//             reject(error);
//           },
//         );
//       });
//     });
//   } catch (error) {
//     throw error;
//   }
// };

// wrote this function to handle the error getting because of sync triggered to the own device.
export const updateEquipmentAfterSync = async (item, clientId) => {
  const sponcer_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const userId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

  const extraFields = Array.from({ length: 30 }, (_, i) => item?.[`extra_field_${i + 1}`] || '');

  try {
    return await new Promise((resolve, reject) => {
      workOrderDb.transaction(
        tx => {
          // 1. Remove the stale local-only row if it was keyed by the old
          //    (pre-sync) equipment_id and the server assigned a different one.
          //    Without this, the upsert below leaves a duplicate orphan row.
          tx.executeSql(
            'DELETE FROM equipment WHERE uuid_id = ? AND equipment_id != ?',
            [clientId, MathTruncStringHandler(item?.equipment_id)],
            (_tx, res) => {
            },
          );

          // 2. Upsert on the real primary key (equipment_id). If a row from
          //    a sync-pull already landed with this id, merge into it instead
          //    of colliding with it.
          tx.executeSql(
            `INSERT INTO equipment (
              equipment_id, uuid_id, location, customer_id, equipment_type,
              install_date, note, warranty_date, manufacturer_code, model_number,
              serial_number, created_by, modified_by, created_date, modified_date,
              sequence_id, sponsor_id, unit_reference, interface_number,
              extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5,
              extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10,
              extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15,
              extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20,
              extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25,
              extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30
            ) VALUES (
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            )
            ON CONFLICT(equipment_id) DO UPDATE SET
              uuid_id = excluded.uuid_id,
              location = excluded.location,
              customer_id = excluded.customer_id,
              equipment_type = excluded.equipment_type,
              install_date = excluded.install_date,
              note = excluded.note,
              warranty_date = excluded.warranty_date,
              manufacturer_code = excluded.manufacturer_code,
              model_number = excluded.model_number,
              serial_number = excluded.serial_number,
              created_by = excluded.created_by,
              modified_by = excluded.modified_by,
              created_date = excluded.created_date,
              modified_date = excluded.modified_date,
              sequence_id = excluded.sequence_id,
              sponsor_id = excluded.sponsor_id,
              unit_reference = excluded.unit_reference,
              interface_number = COALESCE(excluded.interface_number, equipment.interface_number),
              extra_field_1 = excluded.extra_field_1, extra_field_2 = excluded.extra_field_2,
              extra_field_3 = excluded.extra_field_3, extra_field_4 = excluded.extra_field_4,
              extra_field_5 = excluded.extra_field_5, extra_field_6 = excluded.extra_field_6,
              extra_field_7 = excluded.extra_field_7, extra_field_8 = excluded.extra_field_8,
              extra_field_9 = excluded.extra_field_9, extra_field_10 = excluded.extra_field_10,
              extra_field_11 = excluded.extra_field_11, extra_field_12 = excluded.extra_field_12,
              extra_field_13 = excluded.extra_field_13, extra_field_14 = excluded.extra_field_14,
              extra_field_15 = excluded.extra_field_15, extra_field_16 = excluded.extra_field_16,
              extra_field_17 = excluded.extra_field_17, extra_field_18 = excluded.extra_field_18,
              extra_field_19 = excluded.extra_field_19, extra_field_20 = excluded.extra_field_20,
              extra_field_21 = excluded.extra_field_21, extra_field_22 = excluded.extra_field_22,
              extra_field_23 = excluded.extra_field_23, extra_field_24 = excluded.extra_field_24,
              extra_field_25 = excluded.extra_field_25, extra_field_26 = excluded.extra_field_26,
              extra_field_27 = excluded.extra_field_27, extra_field_28 = excluded.extra_field_28,
              extra_field_29 = excluded.extra_field_29, extra_field_30 = excluded.extra_field_30`,
            [
              item.equipment_id,
              clientId,
              item.location,
              item.customer_id || 0,
              item.equipment_type,
              item.install_date || '',
              item.note,
              item.warranty_date,
              item.manufacturer_code,
              item.model_number,
              item.serial_number,
              userId,
              0,
              item.created_date || '',
              item.modified_date || '',
              item.sequence_id || 0,
              sponcer_id || 0,
              item?.unit_reference || 0,
              item?.interface_number || null,
              ...extraFields,
            ],
            (_tx, res) => {

            },
          );

          // 3. Fetch the merged row to return to the caller
          tx.executeSql(
            'SELECT * FROM equipment WHERE equipment_id = ?',
            [MathTruncStringHandler(item?.equipment_id)],
            (_tx, tes) => {
              if (tes.rows.length > 0) {
                resolve({ data: tes.rows.item(0), success: true });
              } else {
                reject(new Error('Equipment upsert failed'));
              }
            },
          );
        },
        error => reject(error),
      );
    });
  } catch (error) {
    throw error;
  }
};

export const updateEquipmentAfterSyncEdit = async item => {
  const sponcer_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const userId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  try {
    return await new Promise((resolve, reject) => {
      workOrderDb.transaction(tx => {
        tx.executeSql(
          'UPDATE equipment SET equipment_id = ? , location = ?, customer_id = ?, equipment_type = ?, install_date = ?, note = ?,warranty_date = ?,manufacturer_code = ?, model_number = ?,serial_number = ?,created_by = ?, modified_by = ?, created_date = ?, modified_date = ?, sequence_id = ?, sponsor_id = ?, extra_field_1 = ?, extra_field_2 = ?, extra_field_3 = ?, extra_field_4 = ?, extra_field_5 = ?, extra_field_6 = ?, extra_field_7 = ?, extra_field_8 = ?, extra_field_9 = ?, extra_field_10 = ?, extra_field_11 = ?, extra_field_12 = ?, extra_field_13 = ?, extra_field_14 = ?, extra_field_15 = ?, extra_field_16 = ?, extra_field_17 = ?, extra_field_18 = ?, extra_field_19 = ?, extra_field_20 = ?, extra_field_21 = ?, extra_field_22 = ?, extra_field_23 = ?, extra_field_24 = ?, extra_field_25 = ?, extra_field_26 = ?, extra_field_27 = ?, extra_field_28 = ?, extra_field_29 = ?, extra_field_30 = ? WHERE equipment_id = ?',
          [
            item.equipment_id,
            item.location,
            item.customer_id || 0,
            item.equipment_type,
            item.install_date || '', // installed_date
            item.note,
            item.warranty_date,
            item.manufacturer_code,
            item.model_number,
            item.serial_number,
            userId, // created_by
            0, // modified_by
            item.created_date || '', // created_date
            item.modified_date || '', // modified_date
            item.sequence_id || 0, // local_id
            sponcer_id || 0, // server_id
            item?.extra_field_1 || '', // extra_field_1
            item?.extra_field_2 || '', // extra_field_2
            item?.extra_field_3 || '', // extra_field_3
            item?.extra_field_4 || '', // extra_field_4
            item?.extra_field_5 || '', // extra_field_5
            item?.extra_field_6 || '', // extra_field_6
            item?.extra_field_7 || '', // extra_field_7
            item?.extra_field_8 || '', // extra_field_8
            item?.extra_field_9 || '', // extra_field_9
            item?.extra_field_10 || '', // extra_field_10
            item?.extra_field_11 || '', // extra_field_11
            item?.extra_field_12 || '', // extra_field_12
            item?.extra_field_13 || '', // extra_field_13
            item?.extra_field_14 || '', // extra_field_14
            item?.extra_field_15 || '', // extra_field_15
            item?.extra_field_16 || '', // extra_field_16
            item?.extra_field_17 || '', // extra_field_17
            item?.extra_field_18 || '', // extra_field_18
            item?.extra_field_19 || '', // extra_field_19
            item?.extra_field_20 || '', // extra_field_20
            item?.extra_field_21 || '', // extra_field_21
            item?.extra_field_22 || '', // extra_field_22
            item?.extra_field_23 || '', // extra_field_23
            item?.extra_field_24 || '', // extra_field_24
            item?.extra_field_25 || '', // extra_field_25
            item?.extra_field_26 || '', // extra_field_26
            item?.extra_field_27 || '', // extra_field_27
            item?.extra_field_28 || '', // extra_field_28
            item?.extra_field_29 || '', // extra_field_29
            item?.extra_field_30 || '', // extra_field_30
            item.equipment_id, // equipment_id for WHERE clause
          ],
          async (ttx, results) => {
            if (results.rowsAffected > 0) {
              ttx.executeSql(
                'SELECT * FROM equipment WHERE equipment_id = ?',
                [item.equipment_id],
                (_tx, tes) => {
                  const dataObj = {
                    data: tes.rows.item(0),
                    success: true,
                  };
                  resolve(dataObj);
                },
              );
            } else {
              const error = new Error('Equipment update failed');
              reject(error);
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

export const updateWorkorderEquipmentOffline = async (
  dataObjArray,
  workorder,
  transID,
) => {
  const sponcer_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const userId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  try {
    const updatePromises = dataObjArray.map(dataObj => {
      return new Promise((resolve, reject) => {
        workOrderDb.transaction(tx => {
          tx.executeSql(
            `UPDATE work_order_equipment 
             SET 
               sponsor_id = ?, 
               created_date = ?, 
               modified_date = ?, 
               created_by = ?, 
               modified_by = ?, 
               transaction_id = ?,
               work_order_id = ?
             WHERE equipment_id = ? AND work_order_id = ?`,
            [
              sponcer_id,
              dataObj?.created_date || 'not available',
              dataObj?.modified_date, // modified_date
              userId,
              dataObj?.modified_by, // modified_by
              transID,
              MathTruncStringHandler(workorder),
              dataObj?.equipment_id,
              MathTruncStringHandler(workorder),
            ],
            (_tx, results) => {
              if (results.rowsAffected > 0) {
              } else {
              }
              resolve();
            },
            (_tx, error) => {
              reject(error);
            },
          );
        });
      });
    });

    // Wait for all updates to finish
    await Promise.all(updatePromises);
  } catch (error) {
    throw error;
  }
};

export const getTagsByReferenceId = id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM tag WHERE reference_id = ?`,
        [id],
        (tx, selectResults) => {
          if (selectResults?.rows?.length > 0) {
            let items = [];
            for (let i = 0; i < selectResults?.rows?.length; i++) {
              items.push(selectResults?.rows.item(i));
            }
            resolve(items);
          } else {
            resolve([]);
          }
        },
        (tx, error) => ({}),
      );
    });
  });
};

export const getWoWfIdsByEquipmentId = (eqpId,sono) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM work_order_workflow WHERE equipment_id = ? AND work_order_id = ?`,
        [eqpId, MathTruncStringHandler(sono)],
        (tx, selectResults) => {
          if (selectResults?.rows?.length > 0) {
            let wowfids = [];
            let wowfnames = [];
            for (let i = 0; i < selectResults?.rows?.length; i++) {
              const attribute = JSON.parse(selectResults?.rows.item(i)?.attribute);
              wowfids.push(selectResults?.rows.item(i).work_order_workflow_id);
              wowfnames.push(attribute[0].name);
            }
            resolve({
              ids: wowfids,
              woWfNames: wowfnames,
            });
          } else {
            resolve({
              ids: [],
              woWfNames: [],
            });
          }
        },
        (tx, error) => ({}),
      );
    });
  });
};

export const getEquipmentBasedOnWoWfId = (wowfid, woid) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM work_order_workflow WHERE work_order_workflow_id = ? AND work_order_id = ?`,
        [MathTruncStringHandler(wowfid), MathTruncStringHandler(woid)],
        (tx, selectResults) => {
          if (selectResults?.rows?.length > 0) {

            const eqpId = selectResults?.rows.item(0).equipment_id
            if (eqpId) {
              tx.executeSql(
                `SELECT * FROM equipment WHERE equipment_id = ?`,
                [MathTruncHandler(eqpId)],
                (tx, selectResults) => {
                  if (selectResults?.rows?.length > 0) {

                    const item = [];
                    item?.push(selectResults?.rows.item(0));

                    resolve(item);
                  } else {
                    resolve([]);
                  }
                },
                (tx, error) => ({}),
              );
            } else {
              resolve([]);
            }
          } else {
            resolve([]);
          }
        },
        (tx, error) => ({}),
      );
    });
  });
};

export const deleteEquipmentByIdLocal = (
  equipmentId,
  workOrderWorkflowId,
  woWfIds,
  woid,
  custid,
) => {
  return new Promise((resolve, reject) => {
    const workOrderId = woid;
    const custId = custid;
    if (!equipmentId || !workOrderId) {
      return reject({
        success: false,
        message: 'Missing equipmentId or workOrderId',
      });
    }

    db.transaction(tx => {
      const isNumeric = /^\d+$/.test(MathTruncHandler(equipmentId));
      if (!isNumeric) {
        tx.executeSql(
          'DELETE FROM equipment WHERE equipment_id = ? AND customer_id = ?',
          [equipmentId, custId],
          (tx, deleteResults) => {
            const equipmentDeleted = deleteResults.rowsAffected > 0;
          },
        );
      }

      for (let i = 0; i < woWfIds?.length; i++) {
        tx.executeSql(
          `UPDATE work_order_workflow
               SET equipment_id = ?
               WHERE work_order_workflow_id = ?`,
          ['', MathTruncStringHandler(woWfIds[i])],
          () => {
            resolve({
              success: true,
              message: 'workflow updated',
            });
          },
          (tx, error) => {
            console.error('workflow Update failed:', error);
            reject({
              success: false,
              message: 'workflow update failed',
              error,
            });
          },
        );
      }
      if (workOrderWorkflowId) {
        return;
      }

      tx.executeSql(
        'DELETE FROM work_order_equipment WHERE equipment_id = ? AND work_order_id = ?',
        [equipmentId, MathTruncStringHandler(workOrderId)],
        (tx, deleteResults) => {
            resolve({
              success: true,
              message: 'Equipment Removed',
            });
        },
        (tx, error) => {
          console.error('Remove failed:', error);
          reject({
            success: false,
            message: 'Failed to remove equipment',
            error,
          });
        },
      );
    });
  });
};

export const getManufacturerItem = async (manfCode) => {
    const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    return new Promise((resolve, reject) => {
      db.transaction(tx => {

          tx.executeSql(
            `SELECT * FROM manufacturer WHERE sponsor_id = ? AND manufacturer_code = ?`,
            [sponsorId, manfCode],
            (tx, selectResults) => {
              if (selectResults?.rows?.length > 0) {
                resolve(selectResults.rows.item(0));
              }else{
                resolve('');
              }
            },
            (tx, error) => rej(error)
          );
      });
    });
  };

