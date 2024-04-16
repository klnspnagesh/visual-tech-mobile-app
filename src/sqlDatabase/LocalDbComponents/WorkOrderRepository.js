import db from '../SqliteMainDb';

export const updateOfflineStatus = (workOrderId, newStatus) => {
  const sql = 'UPDATE work_order SET status = ? WHERE work_order_id = ?';

  // Start a new database transaction
  db.transaction(tx => {
    // Execute the SQL statement with parameters
    tx.executeSql(
      sql,
      [newStatus, workOrderId],
      // Success callback
      () => {},
      // Error callback
      (tx, error) => {},
    );
  });
};
