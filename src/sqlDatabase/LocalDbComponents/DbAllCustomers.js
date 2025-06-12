import {getCustomersOnlineAsync} from '../../services/CustomerService';
import db from '../SqliteMainDb';

export const localdbAllCustomers = async () => {
  try {
    const allCustomers = await getCustomersOnlineAsync();
    const totalCustomers = allCustomers?.data?.[0]?.objects;

    if (!totalCustomers || !Array.isArray(totalCustomers)) {
      console.warn('No customer data found or data is not an array.');
      return;
    }

    totalCustomers.forEach(item => {
      db.transaction(tx => {
        tx.executeSql(
          `INSERT INTO customer (
              address, city, country, email, customer_id,
              latitude, longitude, name, sponsor_id,
              telephone, telephone_2, contact_id, state, zip_code,extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(customer_id) DO UPDATE SET
              address = excluded.address,
              city = excluded.city,
              country = excluded.country,
              email = excluded.email,
              latitude = excluded.latitude,
              longitude = excluded.longitude,
              name = excluded.name,
              sponsor_id = excluded.sponsor_id,
              telephone = excluded.telephone,
              telephone_2 = excluded.telephone_2,
              contact_id = excluded.contact_id,
              state = excluded.state,
              zip_code = excluded.zip_code,
              extra_field_1 = excluded.extra_field_1,
              extra_field_2 = excluded.extra_field_2,
              extra_field_3 = excluded.extra_field_3,
              extra_field_4 = excluded.extra_field_4,
              extra_field_5 = excluded.extra_field_5,
              extra_field_6 = excluded.extra_field_6,
              extra_field_7 = excluded.extra_field_7,
              extra_field_8 = excluded.extra_field_8,
              extra_field_9 = excluded.extra_field_9,
              extra_field_10 = excluded.extra_field_10,
              extra_field_11 = excluded.extra_field_11,
              extra_field_12 = excluded.extra_field_12,
              extra_field_13 = excluded.extra_field_13,
              extra_field_14 = excluded.extra_field_14,
              extra_field_15 = excluded.extra_field_15,
              extra_field_16 = excluded.extra_field_16,
              extra_field_17 = excluded.extra_field_17,
              extra_field_18 = excluded.extra_field_18,
              extra_field_19 = excluded.extra_field_19,
              extra_field_20 = excluded.extra_field_20,
              extra_field_21 = excluded.extra_field_21,
              extra_field_22 = excluded.extra_field_22,
              extra_field_23 = excluded.extra_field_23,
              extra_field_24 = excluded.extra_field_24,
              extra_field_25 = excluded.extra_field_25,
              extra_field_26 = excluded.extra_field_26,
              extra_field_27 = excluded.extra_field_27,
              extra_field_28 = excluded.extra_field_28,
              extra_field_29 = excluded.extra_field_29,
              extra_field_30 = excluded.extra_field_30
          `,
          [
            item?.address || '',
            item?.city || '',
            item?.country || '',
            item?.email || '',
            item?.customer_id,
            item?.latitude || '',
            item?.longitude || '',
            item?.name || '',
            item?.sponsor_id || '',
            item?.telephone || '',
            item?.telephone_2 || '',
            item?.contact_id || '',
            item?.state || '',
            item?.zip_code || '',
            item?.extra_field_1 || '',
            item?.extra_field_2 || '',
            item?.extra_field_3 || '',
            item?.extra_field_4 || '',
            item?.extra_field_5 || '',
            item?.extra_field_6 || '',
            item?.extra_field_7 || '',
            item?.extra_field_8 || '',
            item?.extra_field_9 || '',
            item?.extra_field_10 || '',
            item?.extra_field_11 || '',
            item?.extra_field_12 || '',
            item?.extra_field_13 || '',
            item?.extra_field_14 || '',
            item?.extra_field_15 || '',
            item?.extra_field_16 || '',
            item?.extra_field_17 || '',
            item?.extra_field_18 || '',
            item?.extra_field_19 || '',
            item?.extra_field_20 || '',
            item?.extra_field_21 || '',
            item?.extra_field_22 || '',
            item?.extra_field_23 || '',
            item?.extra_field_24 || '',
            item?.extra_field_25 || '',
            item?.extra_field_26 || '',
            item?.extra_field_27 || '',
            item?.extra_field_28 || '',
            item?.extra_field_29 || '',
            item?.extra_field_30 || '',
          ],
          (_tx, results) => {},
          (tx, error) => {
            return false;
          },
        );
      });
    });
  } catch (error) {}
};

export const insertOneCustomerOnSelect = async (item) => {
  try {

    if (!item) {
      console.warn('No customer data');
      return;
    }

      db.transaction(tx => {
        tx.executeSql(
          `INSERT INTO customer (
              address, city, country, email, customer_id,
              latitude, longitude, name, sponsor_id,
              telephone, telephone_2, contact_id, state, zip_code,extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(customer_id) DO UPDATE SET
              address = excluded.address,
              city = excluded.city,
              country = excluded.country,
              email = excluded.email,
              latitude = excluded.latitude,
              longitude = excluded.longitude,
              name = excluded.name,
              sponsor_id = excluded.sponsor_id,
              telephone = excluded.telephone,
              telephone_2 = excluded.telephone_2,
              contact_id = excluded.contact_id,
              state = excluded.state,
              zip_code = excluded.zip_code,
              extra_field_1 = excluded.extra_field_1,
              extra_field_2 = excluded.extra_field_2,
              extra_field_3 = excluded.extra_field_3,
              extra_field_4 = excluded.extra_field_4,
              extra_field_5 = excluded.extra_field_5,
              extra_field_6 = excluded.extra_field_6,
              extra_field_7 = excluded.extra_field_7,
              extra_field_8 = excluded.extra_field_8,
              extra_field_9 = excluded.extra_field_9,
              extra_field_10 = excluded.extra_field_10,
              extra_field_11 = excluded.extra_field_11,
              extra_field_12 = excluded.extra_field_12,
              extra_field_13 = excluded.extra_field_13,
              extra_field_14 = excluded.extra_field_14,
              extra_field_15 = excluded.extra_field_15,
              extra_field_16 = excluded.extra_field_16,
              extra_field_17 = excluded.extra_field_17,
              extra_field_18 = excluded.extra_field_18,
              extra_field_19 = excluded.extra_field_19,
              extra_field_20 = excluded.extra_field_20,
              extra_field_21 = excluded.extra_field_21,
              extra_field_22 = excluded.extra_field_22,
              extra_field_23 = excluded.extra_field_23,
              extra_field_24 = excluded.extra_field_24,
              extra_field_25 = excluded.extra_field_25,
              extra_field_26 = excluded.extra_field_26,
              extra_field_27 = excluded.extra_field_27,
              extra_field_28 = excluded.extra_field_28,
              extra_field_29 = excluded.extra_field_29,
              extra_field_30 = excluded.extra_field_30
          `,
          [
            item?.address || '',
            item?.city || '',
            item?.country || '',
            item?.email || '',
            item?.customer_id,
            item?.latitude || '',
            item?.longitude || '',
            item?.name || '',
            item?.sponsor_id || '',
            item?.telephone || '',
            item?.telephone_2 || '',
            item?.contact_id || '',
            item?.state || '',
            item?.zip_code || '',
            item?.extra_field_1 || '',
            item?.extra_field_2 || '',
            item?.extra_field_3 || '',
            item?.extra_field_4 || '',
            item?.extra_field_5 || '',
            item?.extra_field_6 || '',
            item?.extra_field_7 || '',
            item?.extra_field_8 || '',
            item?.extra_field_9 || '',
            item?.extra_field_10 || '',
            item?.extra_field_11 || '',
            item?.extra_field_12 || '',
            item?.extra_field_13 || '',
            item?.extra_field_14 || '',
            item?.extra_field_15 || '',
            item?.extra_field_16 || '',
            item?.extra_field_17 || '',
            item?.extra_field_18 || '',
            item?.extra_field_19 || '',
            item?.extra_field_20 || '',
            item?.extra_field_21 || '',
            item?.extra_field_22 || '',
            item?.extra_field_23 || '',
            item?.extra_field_24 || '',
            item?.extra_field_25 || '',
            item?.extra_field_26 || '',
            item?.extra_field_27 || '',
            item?.extra_field_28 || '',
            item?.extra_field_29 || '',
            item?.extra_field_30 || '',
          ],
          (_tx, results) => {
            console.log(results,'primaryjgdvhhvd')
          },
          (tx, error) => {
            return false;
          },
        );
      });

  } catch (error) {}
};

export const getAllExistedCustomers = async () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer',
        [],
        (_, results) => {
          if (results.rows.length > 0) {
            const customerAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              customerAllData.push(results.rows.item(i));
            }
            console.log(customerAllData, 'customerAllData');
            resolve(customerAllData); 
          } else {
            resolve([]);
          }
        },
        (_, error) => {
          console.error('SQL error fetching customers:', error);
          reject(error);
        }
      );
    });
  });
};
