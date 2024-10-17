// import {Alert} from 'react-native';
import db from './SqliteMainDb';

const insertOrReplaceBulkObjects = async tableData => {
  console.log(tableData, 'line098');

  try {
    // Start a transaction

    // await executeSql('BEGIN TRANSACTION');

    // Loop through each table data object and insert or replace it in the table
    for (let i = 0; i < tableData.length; i++) {
      const {tableName, objects} = tableData[i];
      console.log(tableName, objects, 'tabledata');
      if (objects) {
        for (let j = 0; j < objects.length; j++) {
          console.log(objects, 'lengthobj');
          if (objects[j]) {
            const object = objects[j];

            const columns = Object.keys(object).join(', ');

            const placeholders = Object.keys(object)
              .map(() => '?')
              .join(', ');

            // Prepare the INSERT OR REPLACE statement
            const insertOrReplaceQuery = `INSERT OR REPLACE INTO ${tableName} (${columns}) VALUES (${placeholders})`;
            console.log(
              insertOrReplaceQuery,
              'insertOrReplaceQueryinsertOrReplaceQuery',
            );
            // Execute the INSERT OR REPLACE statement with the object values
            try {
              if (tableName !== 'attachment') {
                await executeSql(insertOrReplaceQuery, Object.values(object));

                console.log(insertOrReplaceQuery, 'line35555');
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
    }

    // Commit the transaction
    await executeSql('COMMIT');
    return true;
  } catch (error) {
    console.log(error, 'Error occurred');
    return false;
    // Alert.alert('Error occurred', error.message);
  }
};

const executeSql = (query, params = []) => {
  console.log(query, 'query', params);
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        query,
        params,
        (_, result) => {
          console.log(result, 'line6565');
          resolve(result);
        },
        (_, error) => {
          console.log(error, 'executionerror', query, params);
          reject(error);
        },
      );
    });
  });
};

export default insertOrReplaceBulkObjects;
