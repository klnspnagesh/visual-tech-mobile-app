import {InteractionManager} from 'react-native';
import db from '../SqliteMainDb';
const socketInsertBulkObjects = async (tableData, saveFlagForSocketRender) => {
  const indTable = Array.isArray(tableData) ? tableData : [tableData];

  try {
    // Move to background using InteractionManager
    InteractionManager.runAfterInteractions(async () => {
      try {
        await executeTransaction(async tx => {
          for (const {tableName, objects} of indTable) {
            if (objects !== null) {
              if (objects?.length) {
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
              }
            }
          }
        });
        if (typeof saveFlagForSocketRender === 'function') {
          await saveFlagForSocketRender({
            flag: true,
            data: indTable,
          });
        }
      } catch (error) {
        console.error('Error in socketInsertBulkObjects:', error);
      } finally {
      }
    });

    return true; // Immediately return to unblock UI
  } catch (error) {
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
const executeBatch = (tx, queries) => {
  return new Promise((resolve, reject) => {
    if (queries.length === 0) {
      resolve();
      return;
    }
    try {
      let remaining = queries.length;
      queries.forEach(({sql, args}) => {
        tx.executeSql(
          sql,
          args,
          () => {
            remaining--;
            if (remaining === 0) resolve();
          },
          () => {
            remaining--;
            if (remaining === 0) resolve();
            return false; // don't roll back the whole transaction on one bad row
          },
        );
      });
    } catch (error) {
      reject(error);
    }
  });
};

export default socketInsertBulkObjects;
