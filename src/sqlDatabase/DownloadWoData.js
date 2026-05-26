import { InteractionManager } from 'react-native';
import db from './SqliteMainDb';

const insertOrReplaceBulkObjects = async tableData => {
  if (!tableData) return
  const indTable = Array.isArray(tableData) ? tableData : [tableData];
  try {
    // Move to background using InteractionManager
    InteractionManager.runAfterInteractions(async () => {
      try {
        await executeTransaction(async tx => {
          for (const { tableName, objects } of indTable) {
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
                // Execute queries in batch
                await executeBatch(tx, queries, tableName);
              }
            }
          }
        });
      } catch (error) { }
    });

    return true; // Immediately return to unblock UI
  } catch (error) {
    return false;
  }
};

export const insertOrReplaceCrticalData = async (tableName, objects) => {
  if (!objects || objects.length === 0) return;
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
  await executeTransaction(async tx => {
    await executeBatch(tx, queries, tableName);
  });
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
          console.error(error, 'Error executing transaction');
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
      queries.forEach(({ sql, args }) => {
        tx.executeSql(
          sql,
          args,
          (tx, results) => {
          },
          (tx, error) => {
            console.error(error,tableName,'SQL Script Error')
          },
        );
      });
      resolve();
    } catch (error) {
      reject(error);
    }
  });
};

export default insertOrReplaceBulkObjects;
