import {InteractionManager} from 'react-native';
import db from './SqliteMainDb';
import {EventRegister} from 'react-native-event-listeners';

const insertOrReplaceBulkObjects = async tableData => {
  console.log(tableData, 'tabledata');
  try {
    // Move to background using InteractionManager
    InteractionManager.runAfterInteractions(async () => {
      try {
        await executeTransaction(async tx => {
          for (const {tableName, objects} of tableData) {
            console.log(tableName, objects, 'line15555');

            if (objects !== null) {
              if (
                objects?.length &&
                tableName !== 'attachment' &&
                tableName !== 'master_field'
              ) {
                const columns = Object.keys(objects[0]).join(', ');
                const placeholders = Object.keys(objects[0])
                  .map(() => '?')
                  .join(', ');
                const insertOrReplaceQuery = `INSERT OR REPLACE INTO ${tableName} (${columns}) VALUES (${placeholders})`;

                console.log(`Executing query for ${tableName}`);

                // Prepare batch execution
                const queries = objects.map(object => ({
                  sql: insertOrReplaceQuery,
                  args: Object.values(object),
                }));

                // Execute queries in batch
                await executeBatch(tx, queries);
              }
            }
          }
        });
      } catch (error) {
        console.error('Error in bulk insert', error.message);
      } finally {
        EventRegister.emit('LASTWORKORDER', false);
      }
    });

    return true; // Immediately return to unblock UI
  } catch (error) {
    console.error('Bulk insert start error', error.message);
    return false;
  }
};

// Execute multiple SQL statements in a single transaction
const executeTransaction = callback => {
  return new Promise((resolve, reject) => {
    db.transaction(
      async tx => {
        try {
          await callback(tx); // Execute all queries in a single transaction
          resolve();
        } catch (error) {
          console.error('Transaction error:', error.message);
          reject(error);
        }
      },
      error => {
        console.error('Transaction failed:', error.message);
        reject(error);
      },
    );
  });
};

// Execute multiple queries in batch
const executeBatch = (tx, queries) => {
  return new Promise((resolve, reject) => {
    try {
      queries.forEach(({sql, args}) => {
        tx.executeSql(sql, args);
      });
      resolve();
    } catch (error) {
      console.error('Batch execution error:', error.message);
      reject(error);
    }
  });
};

export default insertOrReplaceBulkObjects;
