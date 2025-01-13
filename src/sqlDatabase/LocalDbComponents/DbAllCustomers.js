import {getCustomersOnlineAsync} from '../../services/CustomerService';
import db from '../SqliteMainDb';

export const localdbAllCustomers = async () => {
  try {
    const allCustomers = await getCustomersOnlineAsync();
    const totalCustomers = allCustomers?.data[0].objects;

    totalCustomers?.forEach(item => {
      db.transaction(tx => {
        tx.executeSql(
          `INSERT INTO customer (address, city, country, email, customer_id, latitude, longitude, name, sponsor_id, telephone, telephone_2,contact_id,state,zip_code)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?,?,?)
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
            item?.state,
            item?.zip_code,
          ],
          (_tx, results) => {},
          (tx, error) => {
            console.error('Error inserting or updating customer:', error);
            return false;
          },
        );
      });
    });
  } catch (error) {
    console.error('Error fetching customers:', error);
  }
};
