import React from 'react';
import db from '../SqliteMainDb';
import {insertWOinAssignmentTable} from './DbAssignmentTable';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';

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
