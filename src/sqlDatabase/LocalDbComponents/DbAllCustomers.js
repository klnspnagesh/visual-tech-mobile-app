import {getCustomersOnlineAsync} from '../../services/CustomerService';
import db from '../SqliteMainDb';

export const localdbAllCustomers = async () => {
  const allCustomers = await getCustomersOnlineAsync();
  const totalCustomers = allCustomers?.data[0].objects;

  totalCustomers?.map(item => {
    try {
      db.transaction(tx => {
        // Check if customer_id already exists
        tx.executeSql(
          'SELECT * FROM customer WHERE customer_id = ?',
          [item.customer_id],
          (_tx, results) => {
            if (results.rows.length > 0) {
              // Show alert or handle the situation accordingly
            } else {
              // If customer_id doesn't exist, insert the record
              tx.executeSql(
                'INSERT INTO customer(address,city,country,email,customer_id,latitude,longitude,name,sponsor_id,telephone,telephone_2) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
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
                  item.telephone,
                  item.telephone_2,
                ],
                (_tx, results) => {},
              );
            }
          },
        );
      });
    } catch (error) {
      // Handle errors
    }
  });
};
