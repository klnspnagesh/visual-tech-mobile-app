import {InteractionManager} from 'react-native';
import db from './SqliteMainDb';
import {EventRegister} from 'react-native-event-listeners';
import {getUserFromStorageAsync} from './yourStorageHelper'; // Import your async storage function

const insertOrReplaceBulkObjects = async tableData => {
  try {
    // Move to background using InteractionManager
    InteractionManager.runAfterInteractions(async () => {
      try {
        await executeTransaction(async tx => {
          for (let i = 0; i < tableData.length; i++) {
            const {tableName, objects} = tableData[i];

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

                // Prepare batch execution
                const queries = objects.map(object => ({
                  sql: insertOrReplaceQuery,
                  args: Object.values(object),
                }));

                // Execute queries in batch
                await executeBatch(tx, queries);
                if (i === tableData.length - 1) {
                  console.log(i === tableData.length - 1, 'countload12');
                  EventRegister.emit('LASTWORKORDER', false);
                }
              }
            }
          }
        });
        // EventRegister.emit('LASTWORKORDER', false); // Emit after all tables processed
      } catch (error) {
        console.error('Transaction Error:', error);
        // EventRegister.emit('LASTWORKORDER', false); //Emit also on error.
      }
    });

    return true; // Immediately return to unblock UI
  } catch (error) {
    console.error('Error:', error);
    return false;
  }
};

// Function to execute multiple SQL statements in a single transaction
const executeTransaction = callback => {
  return new Promise((resolve, reject) => {
    db.transaction(
      async tx => {
        try {
          await callback(tx); // Execute all queries in a single transaction
          resolve();
        } catch (error) {
          reject(error);
        }
      },
      error => {
        reject(error);
      },
    );
  });
};

// Function to execute multiple queries in batch
const executeBatch = (tx, queries) => {
  return new Promise((resolve, reject) => {
    try {
      queries.forEach(({sql, args}) => {
        tx.executeSql(sql, args);
      });
      resolve();
    } catch (error) {

      console.log( 'error insert :::::', error)
      reject(error);
    }
  });
};

export default insertOrReplaceBulkObjects;
