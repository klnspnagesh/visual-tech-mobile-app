// import {Alert} from 'react-native';
import db from './SqliteMainDb';

const insertOrReplaceBulkObjects = async tableData => {
  console.log(tableData, 'line234');
  try {
    // Start a transaction

    await executeSql('BEGIN TRANSACTION');

    // Loop through each table data object and insert or replace it in the table
    for (let i = 0; i < tableData.length; i++) {
      const {tableName, objects} = tableData[i];

      for (let j = 0; j < objects.length; j++) {
        if (objects[j]) {
          const object = objects[j];

          const columns = Object.keys(object).join(', ');

          const placeholders = Object.keys(object)
            .map(() => '?')
            .join(', ');

          // Prepare the INSERT OR REPLACE statement
          const insertOrReplaceQuery = `INSERT OR REPLACE INTO ${tableName} (${columns}) VALUES (${placeholders})`;

          // Execute the INSERT OR REPLACE statement with the object values
          try {
            if (tableName !== 'attachment') {
              await executeSql(insertOrReplaceQuery, Object.values(object));
              console.log(
                insertOrReplaceQuery,
                Object.values(object),
                'insertion',
              );
            }
          } catch (executionError) {
            console.error(
              'lOGGERR777 executionError BULKDATA ERROR',
              executionError.message,
            );
            // Rollback the transaction if an error occurs during execution
            await executeSql('ROLLBACK');
            return; // Exit function early if execution fails
          }
        }
      }
    }

    // Commit the transaction
    await executeSql('COMMIT');
  } catch (error) {
    // console.log('lOGGERR777 Error occurred BULKDATA ERROR', error.message);
    // Alert.alert('Error occurred', error.message);
  }
};

const executeSql = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        query,
        params,
        (_, result) => {
          console.log(result, 'line9898', query);
          resolve(result);
        },
        (_, error) => {
          // console.log(
          //   'lOGGERR777 error BULKDATA ERROR',
          //   error.message,
          //   'query',
          //   query,
          //   'params',
          //   params,
          // );
          console.log(error, 'line78');
          reject(error);
        },
      );
    });
  });
};

export default insertOrReplaceBulkObjects;
