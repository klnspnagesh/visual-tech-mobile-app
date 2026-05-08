import db from '../sqlDatabase/SqliteMainDb';

export const getCustomerNamesBatch = async customerIds => {
  if (!customerIds?.length) return {};
  const uniqueIds = [...new Set(customerIds.filter(Boolean))];
  if (!uniqueIds.length) return {};
  const placeholders = uniqueIds.map(() => '?').join(', ');
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT customer_id, name FROM customer WHERE customer_id IN (${placeholders})`,
          uniqueIds,
          (_tx, results) => {
            const map = {};
            for (let i = 0; i < results.rows.length; i++) {
              const row = results.rows.item(i);
              map[row.customer_id] = row.name;
            }
            resolve(map);
          },
          (_tx, error) => reject(error),
        );
      });
    } catch (error) {
      reject(error);
    }
  });
};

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

            reject(error);
          },
        );
      });
    } catch (error) {
      // Reject the promise if there is an unexpected error

      reject(error);
    }
  });
};
