import {getCustomersOnlineAsync} from '../../services/CustomerService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import db from '../SqliteMainDb';

export const localdbAllCustomers = async () => {
  try {
    const allCustomers = await getCustomersOnlineAsync();
    const totalCustomers = allCustomers?.data[0].objects;

    totalCustomers?.forEach(item => {
      console.log(item, 'linesds');
      db.transaction(tx => {
        tx.executeSql(
          `INSERT INTO customer (address, city, country, email, customer_id, latitude, longitude, name, sponsor_id, telephone, telephone_2,contact_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)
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
             contact_id = excluded.contact_id`,
          [
            item.address,
            item.city,
            item.country,
            item.email,
            item.customer_id,
            item.latitude,
            item.longitude,
            item.name,
            item.sponsor_id,
            item.telephone ? item.telephone : '',
            item.telephone_2 ? item.telephone_2 : '',
            item?.contact_id,
          ],
          (_tx, results) => {},
          (tx, error) => {
            // Handle error
            console.error('Error inserting or updating customer:', error);
            return false; // Rollback the current transaction only
          },
        );
      });
    });
  } catch (error) {
    // Handle errors from getCustomersOnlineAsync
    console.error('Error fetching customers:', error);
  }
};
