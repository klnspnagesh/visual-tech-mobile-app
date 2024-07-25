import {Alert} from 'react-native';
import db from '../SqliteMainDb';
import Strings from '../../utils/Strings';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import moment from 'moment';
import NetInfo from '@react-native-community/netinfo';
import {insertTransactionFun} from './CommonTransaction';

export const createandUpdateWoFn = async (woitem,transId) => {
  try {
    db.transaction(async tx => {
      tx.executeSql(
        'SELECT * FROM work_order WHERE work_order_id = ?',
        [woitem.work_order_id],
        // eslint-disable-next-line no-shadow
        async (tx, results) => {
          if (results.rows.length > 0) {
            tx.executeSql(
              'UPDATE work_order SET  name = ?, status = ?, description = ?, technician_id = ?, call_type_id = ?, customer_id = ?, telephone = ?, interface_number = ?, contact_id = ?, extra_field_1 = ?, extra_field_2 = ?, extra_field_3 = ?, extra_field_4 = ?, extra_field_5 = ?, extra_field_6 = ?, extra_field_7 = ?, extra_field_8 = ?, extra_field_9 = ?, extra_field_10 = ?, extra_field_11 = ?, extra_field_12 = ?, extra_field_13 = ?, extra_field_14 = ?, extra_field_15 = ?, extra_field_16 = ?, extra_field_17 = ?, extra_field_18 = ?, extra_field_19 = ?, extra_field_20 = ?, extra_field_21 = ?, extra_field_22 = ?, extra_field_23 = ?, extra_field_24 = ?, extra_field_25 = ?, extra_field_26 = ?, extra_field_27 = ?, extra_field_28 = ?, extra_field_29 = ?, extra_field_30 = ?, modified_date = ?, modified_by = ?, reason = ? WHERE  technician_id =  ?',
              [
                woitem.name,
                woitem.status,
                woitem.description,
                // woitem.user_id === null ? 0 : woitem.user_id,
                woitem.technician_id === null ? 0 : woitem.technician_id,
                woitem.call_type_id === null ? 0 : woitem.call_type_id,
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
                transId,
              ],
              async (innertx, results) => {
                if (results.rowsAffected > 0) {
                 console.log(results,'update createandUpdateWoFn');
                }
              },
              error => {},
            );
          } else {
            tx.executeSql(
              'INSERT INTO work_order (work_order_id, sponsor_id, name, status, description, technician_id, call_type_id, customer_id, work_order_date, telephone, interface_number, contact_id, extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30, created_date, created_by, modified_by, modified_date, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [
                woitem.work_order_id,
                woitem.sponsor_id,
                woitem.name,
                woitem.status,
                woitem.description,
                woitem.technician_id === null ? 0 : woitem.technician_id,
                woitem.call_type_id === null ? 0 : woitem.call_type_id,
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
                  console.log(results,'INSERT createandUpdateWoFn');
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

export const updateWorkOrderDb = (woitem) =>{
  try {
    return new Promise((resolve , reject)=>{
       db.transaction(async tx => {
         tx.executeSql(
          'UPDATE work_order SET  name = ?, status = ?, description = ?, technician_id = ?, call_type_id = ?, customer_id = ?, telephone = ?, interface_number = ?, contact_id = ?, extra_field_1 = ?, extra_field_2 = ?, extra_field_3 = ?, extra_field_4 = ?, extra_field_5 = ?, extra_field_6 = ?, extra_field_7 = ?, extra_field_8 = ?, extra_field_9 = ?, extra_field_10 = ?, extra_field_11 = ?, extra_field_12 = ?, extra_field_13 = ?, extra_field_14 = ?, extra_field_15 = ?, extra_field_16 = ?, extra_field_17 = ?, extra_field_18 = ?, extra_field_19 = ?, extra_field_20 = ?, extra_field_21 = ?, extra_field_22 = ?, extra_field_23 = ?, extra_field_24 = ?, extra_field_25 = ?, extra_field_26 = ?, extra_field_27 = ?, extra_field_28 = ?, extra_field_29 = ?, extra_field_30 = ?, modified_date = ?, modified_by = ?, reason = ? WHERE work_order_id = ?',
        [
          woitem.uuid_id,
          woitem.sponsor_id,
          woitem.name,
          woitem.status,
          woitem.description,
          woitem.technician_id === null ? 0 : woitem.technician_id,
          woitem.call_type_id === null ? 0 : woitem.call_type_id,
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
        (error) => {
          reject(error);
         console.log(error,'Error in insert offline create work order');
        },
      );
    });
    });
  } catch (error){
   console.log('Error in insertWorkOrderOfflineDb function',error);
  }
};



export const insertWorkOrderOfflineDb = (woitem,transID) =>{
  try {
    return new Promise((resolve , reject)=>{
       db.transaction(async tx => {
         tx.executeSql(
        'INSERT INTO work_order (work_order_id, sponsor_id, name, status, description, technician_id, call_type_id, customer_id, work_order_date, telephone, interface_number, contact_id, extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30, created_date, created_by, modified_by, modified_date, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          woitem.uuid_id,
          woitem.sponsor_id,
          woitem.name,
          woitem.status,
          woitem.description,
          woitem.technician_id === null ? 0 : transID,
          woitem.call_type_id === null ? 0 : woitem.call_type_id,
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
            innertx.executeSql(
                'select * from work_order',
                [],
                async (_tx, tes) => {
                  const dataObj = {
                    data:{
                      workOrderResponse:{
                        data: tes.rows.item(tes.rows.length - 1),
                      },
                    } ,
                    success: true,
                  };
                  resolve(dataObj);
                },
              );
          }
        },
        (error) => {
          reject(error);
         console.log(error,'Error in insert offline create work order');
        },
      );
    });
    });
  } catch (error){
   console.log('Error in insertWorkOrderOfflineDb function',error);
  }
};

