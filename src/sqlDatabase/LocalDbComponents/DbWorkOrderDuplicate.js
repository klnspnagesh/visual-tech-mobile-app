import React from 'react';
import db from '../SqliteMainDb';
import {insertWOinAssignmentTable} from './DbAssignmentTable';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';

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

                    console.log(techId,"anish999t")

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
  const sponcer_id = await getUserFromStorageAsync(Strings.SPONSOR);
  try {
    // Map over the items array to insert each item into the database
    const results = await Promise.all(
      items.map(item => {
        return new Promise((resolve, reject) => {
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
                item.equipment_id || 0,
                transID[0].transaction_id || 0,
                item.customer_id || 0,
                item.equipment_type || 0,
                item?.install_date || item?.installed_date || '',
                item.manufacturer_code || 0,
                item.model_number || '',
                item.serial_number || '',
                item.warranty_date || '',
                item.location || '',
                item.created_by || 0,
                item.modified_by || 0,
                item.created_date || '',
                item.modified_date || '',
                item.sequence_id || 0,
                sponcer_id || 0,
                item.active === '0' ? 0 : 1,
                item.unit_reference || '',
                ...Array(30)
                  .fill('')
                  .map((_, idx) => item?.equipmentAdditionalField[idx]?.value || ''), // Extra fields
                item.note || '',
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

                      resolve(dataObj);
                    },
                  );
                } else {
                  const error = new Error('Equipment insertion failed');
                  reject(error);
                }
              },
              error => {
                reject(error); // Reject with any SQL execution error
              },
            );
          });
        });
      }),
    );

    // All items have been processed, return the results
    return results;
  } catch (error) {
    throw error; // Propagate any errors
  }
};


export const insertWorkorderEquipment = async (dataObj, workorder, transID) => {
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
          transID ? transID : 0 ,
        ],
        async (_tx, results) => {
          if (results.rowsAffected > 0) {

          }
        },
        (_err, error) => console.error('Error inserting data: ', error.message),
      );
    });
  } catch (error) {
    // Handle any unexpected errors during insertion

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

