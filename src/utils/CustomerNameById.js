import db from '../sqlDatabase/SqliteMainDb';

export const getCustomerDataFromDb = async customerId => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM customer WHERE customer_id = ?',
          [customerId],
          (_tx, results) => {
            const len = results.rows.length;
            if (len > 0) {
              // Assuming you want to return a single row of data
              const row = results.rows.item(0);

              // Resolve the promise with the row object
              resolve(row);
            } else {
              // No data found
              resolve(null);
            }
          },
          (_tx, error) => {
            // Reject the promise if there is an error
            console.error('Error selecting customer data:', error);
            reject(error);
          },
        );
      });
    } catch (error) {
      // Reject the promise if there is an unexpected error
      console.error('Unexpected error:', error);
      reject(error);
    }
  });
};
