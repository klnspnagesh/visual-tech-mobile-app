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
        // Check if customer_id already exists
        tx.executeSql(
          'SELECT * FROM customer WHERE customer_id = ?',
          [item.customer_id],
          (_tx, results) => {
            console.log(results, item.customer_id, 'highestis');
            if (results.rows.length > 0) {
              // Handle case where customer_id already exists
              console.log(
                `Customer with ID ${item.customer_id} already exists.`,
              );
            } else {
              // If customer_id doesn't exist, insert the record
              tx.executeSql(
                'INSERT INTO customer(address,city,country,email,customer_id,latitude,longitude,name,sponsor_id,telephone,telephone_2) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
                [
                  item.address,
                  item.city,
                  item.country,
                  item.email ? item.email : 'default',
                  item.customer_id,
                  item.latitude,
                  item.longitude,
                  item.name ? item.name : 'default',
                  item.sponsor_id,
                  item.telephone ? item.telephone : 'default',
                  item.telephone_2 ? item.telephone_2 : 'default',
                ],
                (_tx, results) => {
                  console.log(results, 'line9898', item);
                },
                (tx, error) => {
                  // Handle insertion error
                  console.error('Error inserting customer:', error);
                  return false; // Rollback the current transaction only
                },
              );
            }
          },
          (tx, error) => {
            // Handle selection error
            console.error('Error checking customer existence:', error);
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
