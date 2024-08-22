import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {UpdateTransactionInUUID} from '../../services/uuidOperations';
import Strings from '../../utils/Strings';
import db from '../SqliteMainDb';

export const insertWorkorderEquipment = async (dataObj, workorder, transID) => {
  console.log(dataObj,"work_order_equipment")
  console.log(workorder,"work_order_equipment")
  console.log(transID,"work_order_equipment")
  const sponcer_id = await getUserFromStorageAsync(Strings.SPONSOR);
  const userId = await getUserFromStorageAsync(Strings.TECH_ID);
  try {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO work_order_equipment (equipment_id, work_order_id, sponsor_id, created_date, modified_date, created_by, modified_by ,transaction_id)
          VALUES (?, ?, ?, ?, ?, ?, ? , ?)`,
        [
          dataObj?.equipment_id,
          workorder,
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
            // await insertTransactionFun(
            //   'work_order_equipment',
            //   'add',
            //   wequipmentdata.equipment_id,
            //   network ? true : false,
            //   wequipmentdata.equipment_id,
            //   JSON.stringify(wequipmentdata),
            // );
          }
        },
        (_err, error) => console.error('Error inserting data: ', error.message),
      );
    });
  } catch (error) {
    // Handle any unexpected errors during insertion
    console.log('Error in work_order_equipment table insert', error);
    throw error; // Rethrow the error to propagate it upwards
  }
};

export const updateWorkorderEquipment = async (item, transID) => {
  try {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE work_order_equipment SET equipment_id=? WHERE transaction_id =?',
        [item?.equipment_id, transID],
        async (_tx, results) => {
          if (results.rowsAffected > 0) {
            console.log(results, 'updateWorkorderEquipment');
          }
        },
        (_err, error) => console.error('Error inserting data: ', error.message),
      );
    });
  } catch (error) {
    // Handle any unexpected errors during insertion
    console.error('Error in updateWorkorderEquipment:', error);
    throw error; // Rethrow the error to propagate it upwards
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
          [equipmentId, woWorkflowId, workOrder],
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

export const insertEquipment = async (
  item,
  transID,
  technician,
  workorder,
  workOrderWorkflowid,
) => {
  console.log(item, 'linekhfjyf');
  const sponcer_id = await getUserFromStorageAsync(Strings.SPONSOR);
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `INSERT INTO equipment (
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
      note
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
          [
            item.equipment_id || 0, // assuming item object has an equipment_id
            transID[0].transaction_id || 0, // client transation id
            item.customer_id || 0, // assuming item object has a customer_id property
            item.equipment_type || 0, // assuming item object has an equipment_type property
            item.install_date || '', // assuming item object has an install_date property
            item.manufacturer_code || 0, // assuming item object has a manufacturer_id property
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

                  await insertWorkorderEquipment(
                    item,
                    workorder,
                    transID[0].transaction_id,
                  );
                  if (workOrderWorkflowid > 0) {
                    await updateWorkFlowEquipment(
                      item.equipment_id,
                      workOrderWorkflowid,
                      workorder,
                    );
                  }

                  // TO DO: Update UUID Table with server UUID info, based on Client-UUID

                  // UpdateTransactionInUUID(JSON.stringify(item));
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

  // }),
  // );
};

export const updateEquipment = async (
  item,
  technician,
  workorder,
  workOrderWorkflowid,
) => {
  const sponcer_id = await getUserFromStorageAsync(Strings.SPONSOR);
  const userId = await getUserFromStorageAsync(Strings.TECH_ID);
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE equipment SET location = ?, customer_id = ?, equipment_type = ?, install_date = ?, note = ?,warranty_date = ?,manufacturer_code = ?, model_number = ?,serial_number = ?,created_by = ?, modified_by = ?, created_date = ?, modified_date = ?, sequence_id = ?, sponsor_id = ?, extra_field_1 = ?, extra_field_2 = ?, extra_field_3 = ?, extra_field_4 = ?, extra_field_5 = ?, extra_field_6 = ?, extra_field_7 = ?, extra_field_8 = ?, extra_field_9 = ?, extra_field_10 = ?, extra_field_11 = ?, extra_field_12 = ?, extra_field_13 = ?, extra_field_14 = ?, extra_field_15 = ?, extra_field_16 = ?, extra_field_17 = ?, extra_field_18 = ?, extra_field_19 = ?, extra_field_20 = ?, extra_field_21 = ?, extra_field_22 = ?, extra_field_23 = ?, extra_field_24 = ?, extra_field_25 = ?, extra_field_26 = ?, extra_field_27 = ?, extra_field_28 = ?, extra_field_29 = ?, extra_field_30 = ? WHERE equipment_id = ?',
          [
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
            item.equipment_id, // equipment_id for WHERE clause
          ],
          async (ttx, results) => {
            if (results.rowsAffected > 0) {
              // await insertTransactionFun(
              //   'equipment',
              //   'update',
              //   item.equipment_id,
              //   network ? true : false,
              //   item.equipment_id,
              //   JSON.stringify(item),
              // );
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

export const updateEquipmentAfterSync = async (item, clientId) => {
  const sponcer_id = await getUserFromStorageAsync(Strings.SPONSOR);
  const userId = await getUserFromStorageAsync(Strings.TECH_ID);
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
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
            clientId, // equipment_id for WHERE clause
          ],
          async (ttx, results) => {
            if (results.rowsAffected > 0) {
              // await insertTransactionFun(
              //   'equipment',
              //   'update',
              //   item.equipment_id,
              //   network ? true : false,
              //   item.equipment_id,
              //   JSON.stringify(item),
              // );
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

export const updateEquipmentAfterSyncEdit = async item => {
  const sponcer_id = await getUserFromStorageAsync(Strings.SPONSOR);
  const userId = await getUserFromStorageAsync(Strings.TECH_ID);
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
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
              // await insertTransactionFun(
              //   'equipment',
              //   'update',
              //   item.equipment_id,
              //   network ? true : false,
              //   item.equipment_id,
              //   JSON.stringify(item),
              // );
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
