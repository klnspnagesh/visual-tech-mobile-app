import React from 'react';
import db from '../SqliteMainDb';
import {insertWOinAssignmentTable} from './DbAssignmentTable';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {error} from 'pdf-lib';

export const DbWorkOrderDuplicate = (data, cID) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        // Perform the INSERT operation
        tx.executeSql(
          'INSERT INTO work_order (work_order_id, sponsor_id, name, status, description, call_type_code, customer_id, work_order_date, telephone, interface_number, contact_id, extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30, created_date, created_by, modified_by, modified_date, reason , transaction_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            data.work_order_id,
            data.sponsor_id,
            data.name,
            data.status,
            data.description,
            // data.technician_code,
            data.call_type_code,
            data.customer_id,
            data.work_order_date,
            data.telephone,
            data.interface_number,
            data.contact_id,
            data.extra_field_1,
            data.extra_field_2,
            data.extra_field_3,
            data.extra_field_4,
            data.extra_field_5,
            data.extra_field_6,
            data.extra_field_7,
            data.extra_field_8,
            data.extra_field_9,
            data.extra_field_10,
            data.extra_field_11,
            data.extra_field_12,
            data.extra_field_13,
            data.extra_field_14,
            data.extra_field_15,
            data.extra_field_16,
            data.extra_field_17,
            data.extra_field_18,
            data.extra_field_19,
            data.extra_field_20,
            data.extra_field_21,
            data.extra_field_22,
            data.extra_field_23,
            data.extra_field_24,
            data.extra_field_25,
            data.extra_field_26,
            data.extra_field_27,
            data.extra_field_28,
            data.extra_field_29,
            data.extra_field_30,
            data.created_date,
            data.created_by,
            data.modified_by,
            data.modified_date,
            data.reason,
            data.transaction_id,
          ],
          // Success callback for INSERT
          (_, results) => {
            // Perform the SELECT operation to retrieve the inserted row
            if (results.rowsAffected > 0) {
              tx.executeSql(
                'SELECT * FROM assignment WHERE work_order_id=?',
                [Number(cID)],
                async (_, {rows}) => {
                  const insertedData = rows.raw(); // Get the fetched data

                  if (insertedData.length > 0) {
                    const techId = await getUserFromStorageAsync(
                      Strings.TECH_ID,
                    );

                    const reswo = insertWOinAssignmentTable(
                      data,
                      insertedData[0]?.scheduled,
                      insertedData[0]?.scheduled_time,
                      techId,
                    );
                  }

                  // presentWorkOrder,
                  // scheduled,
                  // scheduled_time,
                  // technician,

                  resolve(data);
                },
                (_, error) => {
                  console.error(
                    'Error fetching data from work_order table:',
                    error,
                  );
                },
              );
            }
          },
          // Error callback for INSERT
          (_, error) => {
            console.error('Error inserting data:', error);
            reject(error); // Reject if there's an error inserting data
          },
        );
      },
      // Error callback for transaction
      error => {
        console.error('Transaction error:', error);
        reject(error); // Reject if there's a transaction error
      },
    );
  });
};

export const insertEquipmentDuplicateWoCreate = async (
  items, // Expecting `items` to be an array
  transID,
  technician,
  workorder,
  workOrderWorkflowid,
) => {
  console.log('Starting equipment insert process...', items); // Log at the start

  const sponcer_id = await getUserFromStorageAsync(Strings.SPONSOR);
  console.log('Sponsor ID fetched:', sponcer_id); // Log sponsor ID

  try {
    const promises = items.map(
      item =>
        new Promise((resolve, reject) => {
          console.log('Inserting item:', item); // Log each item being processed
          console.log('Inserting item:', item?.equipmentData?.equipment_id); // Log each item being processed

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
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                item?.equipmentData?.equipment_id || 0,
                transID[0].transaction_id || 0,
                item?.equipmentData?.customer_id || 0,
                item?.equipmentData?.equipment_type || 0,
                item?.equipmentData?.install_date ||
                  item?.equipmentData?.installed_date ||
                  '',
                item?.equipmentData?.manufacturer_code || 0,
                item?.equipmentData?.model_number || '',
                item?.equipmentData?.serial_number || '',
                item?.equipmentData?.warranty_date || '',
                item?.equipmentData?.location || '',
                item?.equipmentData?.created_by || 0,
                item?.equipmentData?.modified_by || 0,
                item?.equipmentData?.created_date || '',
                item?.equipmentData?.modified_date || '',
                item?.equipmentData?.sequence_id || 0,
                sponcer_id || 0,
                item?.equipmentData?.active === '0' ? 0 : 1,
                item?.equipmentData?.unit_reference || '',
                item?.equipmentData?.extra_field_1 || '',
                item?.equipmentData?.extra_field_2 || '',
                item?.equipmentData?.extra_field_3 || '',
                item?.equipmentData?.extra_field_4 || '',
                item?.equipmentData?.extra_field_5 || '',
                item?.equipmentData?.extra_field_6 || '',
                item?.equipmentData?.extra_field_7 || '',
                item?.equipmentData?.extra_field_8 || '',
                item?.equipmentData?.extra_field_9 || '',
                item?.equipmentData?.extra_field_10 || '',
                item?.equipmentData?.extra_field_11 || '',
                item?.equipmentData?.extra_field_12 || '',
                item?.equipmentData?.extra_field_13 || '',
                item?.equipmentData?.extra_field_14 || '',
                item?.equipmentData?.extra_field_15 || '',
                item?.equipmentData?.extra_field_16 || '',
                item?.equipmentData?.extra_field_17 || '',
                item?.equipmentData?.extra_field_18 || '',
                item?.equipmentData?.extra_field_19 || '',
                item?.equipmentData?.extra_field_20 || '',
                item?.equipmentData?.extra_field_21 || '',
                item?.equipmentData?.extra_field_22 || '',
                item?.equipmentData?.extra_field_23 || '',
                item?.equipmentData?.extra_field_24 || '',
                item?.equipmentData?.extra_field_25 || '',
                item?.equipmentData?.extra_field_26 || '',
                item?.equipmentData?.extra_field_27 || '',
                item?.equipmentData?.extra_field_28 || '',
                item?.equipmentData?.extra_field_29 || '',
                item?.equipmentData?.extra_field_30 || '',
                item?.equipmentData?.note || '',
              ],
              async (txx, results) => {
                console.log(results, 'name999t');
                if (results && results.insertId) {
                  console.log(
                    `Inserted equipment with ID: ${results.insertId}`,
                  ); // Log successful insert
                  await insertWorkorderEquipment(
                    item,
                    workorder,
                    transID[0].transaction_id,
                  );
                  console.log(
                    `Workorder equipment inserted for equipment ID: ${item.equipment_id}`,
                  ); // Log workorder equipment insertion

                  if (workOrderWorkflowid > 0) {
                    await updateWorkFlowEquipment(
                      item.equipment_id,
                      workOrderWorkflowid,
                      workorder,
                    );
                    console.log(
                      `Workflow equipment updated for workflow ID: ${workOrderWorkflowid}`,
                    ); // Log workflow update
                  }

                  resolve({
                    data: item,
                    success: true,
                  });
                } else {
                  console.error('Insert failed for item:', item); // Log insert failure
                  reject(new Error('Insert failed'));
                }
              },
              error => {
                console.error('Transaction error for item:', item, error); // Log transaction error
                reject(error);
              },
            );
          });
        }),
    );

    const results = await Promise.all(promises); // Wait for all inserts to complete
    console.log('All items inserted successfully:', results); // Log when all items are inserted
    return results;
  } catch (error) {
    console.error('Error during equipment insert:', error); // Log any error during the insert process
    throw error; // Propagate errors
  }
};

export const insertWorkorderEquipment = async (dataObj, workorder, transID) => {
  const sponcer_id = await getUserFromStorageAsync(Strings.SPONSOR);
  const userId = await getUserFromStorageAsync(Strings.TECH_ID);
  console.log(dataObj, 'lll999t');
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          `INSERT INTO work_order_equipment (equipment_id, work_order_id, sponsor_id, created_date, modified_date, created_by, modified_by, transaction_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            dataObj?.work_order_equipmentData?.equipment_id || 0,
            dataObj?.work_order_equipmentData?.work_order_id || 0,
            sponcer_id || 0,
            dataObj?.work_order_equipmentData?.created_date || 'not available',
            dataObj?.work_order_equipmentData?.modified_date || '',
            dataObj?.work_order_equipmentData?.created_by || 0,
            dataObj?.work_order_equipmentData?.modified_by || '',
            dataObj?.work_order_equipmentData?.transaction_id || 0,
          ],
          (_tx, results) => {
            if (results.rowsAffected > 0) {
              resolve(true); // Resolve success
            } else {
              resolve(false); // Resolve no rows affected
            }
          },
          (_tx, error) => {
            console.error('Error inserting data: ', error.message);
            reject(error); // Reject on SQL error
          },
        );
      });
    } catch (error) {
      console.error('Unexpected error: ', error.message);
      reject(error); // Reject on unexpected errors
    }
  });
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
