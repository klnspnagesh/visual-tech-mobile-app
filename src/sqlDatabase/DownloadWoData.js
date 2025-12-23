import {InteractionManager} from 'react-native';
import db from './SqliteMainDb';
import {EventRegister} from 'react-native-event-listeners';

const insertOrReplaceBulkObjects = async tableData => {
  console.log(tableData,'tableDatatableData')
  const indTable = Array.isArray(tableData) ? tableData : [tableData];
  try {
    // Move to background using InteractionManager
    InteractionManager.runAfterInteractions(async () => {
      try {
        await executeTransaction(async tx => {
          for (const {tableName, objects} of indTable) {
            if (objects !== null) {
              if (
                objects?.length &&
                tableName !== 'attachment'
                //  &&
                // tableName !== 'master_field'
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
                console.log(insertOrReplaceQuery,'queriesqueriesqueries')
                // Execute queries in batch
                await executeBatch(tx, queries, tableName);
              }
            }
          }
        });
      } catch (error) {}
    });

    return true; // Immediately return to unblock UI
  } catch (error) {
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

// Execute multiple queries in batch
const executeBatch = (tx, queries, tableName) => {
  return new Promise((resolve, reject) => {
    try {
      queries.forEach(({sql, args}) => {
        tx.executeSql(
          sql,
          args,
          (tx, results) => {
            console.log(results,'executeBatch')
          },
          (tx, error) => {
console.log(error,'executeBatch')
          },
        );
      });
      resolve();
    } catch (error) {
      console.log('Error in executeBatch:', error);
      reject(error);
    }
  });
};

export default insertOrReplaceBulkObjects;
