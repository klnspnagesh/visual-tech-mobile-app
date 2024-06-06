import {getCustomersOnlineAsync} from '../../services/CustomerService';
import db from '../SqliteMainDb';

export const localdbAllCustomers = async () => {
  try {
    const allCustomers = await getCustomersOnlineAsync();
    const totalCustomers = allCustomers?.data[0].objects;

    console.log(allCustomers, 'allcust');
    console.log(totalCustomers, 'toteal');

    totalCustomers?.forEach(item => {
      db.transaction(tx => {
        tx.executeSql(
          `INSERT INTO customer (address, city, country, email, customer_id, latitude, longitude, name, sponsor_id, telephone, telephone_2)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
             telephone_2 = excluded.telephone_2`,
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
          ],
          (_tx, results) => {
            console.log('Customer inserted or updated successfully', results);
          },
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
