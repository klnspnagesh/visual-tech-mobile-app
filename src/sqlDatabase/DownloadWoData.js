// import {Alert} from 'react-native';
import db from './SqliteMainDb';

const insertOrReplaceBulkObjects = async tableData => {
  try {
    // Start a transaction

    // await executeSql('BEGIN TRANSACTION');

    // Loop through each table data object and insert or replace it in the table
    for (let i = 0; i < tableData.length; i++) {
      const {tableName, objects} = tableData[i];

      if (objects) {
        for (let j = 0; j < objects.length; j++) {
          if (objects[j]) {
            const object = objects[j];

            const columns = Object.keys(object).join(', ');

            const placeholders = Object.keys(object)
              .map(() => '?')
              .join(', ');

            const insertOrReplaceQuery = `INSERT OR REPLACE INTO ${tableName} (${columns}) VALUES (${placeholders})`;

            console.log(insertOrReplaceQuery, 'lineQuery');

            try {
              if (tableName !== 'attachment' && tableName !== 'master_field') {
                await executeSql(insertOrReplaceQuery, Object.values(object));
              }
            } catch (executionError) {
              console.error(
                'lOGGERR777 executionError BULKDATA ERROR',
                executionError.message,
              );

              await executeSql('ROLLBACK');
              return;
            }
          }
        }
      }
    }

    // Commit the transaction
    await executeSql('COMMIT');
    return true;
  } catch (error) {
    return false;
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
          resolve(result);
        },
        (_, error) => {
          console.log(error.message, 'line88787');
          reject(error);
        },
      );
    });
  });
};

export default insertOrReplaceBulkObjects;
