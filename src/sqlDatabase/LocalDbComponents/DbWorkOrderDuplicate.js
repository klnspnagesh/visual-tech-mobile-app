import React from 'react';
import db from '../SqliteMainDb';

export const DbWorkOrderDuplicate = (data) => {
    return new Promise((resolve, reject) => {
        db.transaction(
            (tx) => {
                tx.executeSql(
                    'INSERT INTO work_order (call_type_id,contact_id,created_by,created_date,customer_id,extra_field_1,extra_field_2,extra_field_3,extra_field_4,extra_field_5,extra_field_6,extra_field_7,extra_field_8,extra_field_9,extra_field_10,extra_field_11,extra_field_12,extra_field_13,extra_field_14,extra_field_15,extra_field_16,extra_field_17,extra_field_18,extra_field_19,extra_field_20,extra_field_21,extra_field_22,extra_field_23,extra_field_24,extra_field_25,extra_field_26,extra_field_27,extra_field_28,extra_field_29,extra_field_30,interface_number,modified_by,modified_date,name,note,reason,sponsor_id,status,technician_id,telephone,work_order_date,work_order_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [
                        data.call_type_id,
                        data.contact_id,
                        data.created_by,
                        data.created_date,
                        data.customer_id,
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
                        data.interface_number,
                        data.modified_by,
                        data.modified_date,
                        data.name,
                        data.note,
                        data.reason,
                        data.sponsor_id,
                        data.status,
                        data.technician_id,
                        data.telephone,
                        data.work_order_date,
                        data.work_order_id,
                    ],

                    (_, results) => {
                        resolve(results);
                    },
                    (_, error) => {
                        reject(error);
                    } // Removed the extra comma here
                );
            },
            (error) => {
                reject(error);
            }
        );
    });
};

