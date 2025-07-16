import { MathTruncHandler } from '../../components/MathTruncHandler';
import db from '../SqliteMainDb';

export const updateOfflineStatus = (workOrderId, newStatus) => {
  const sql = 'UPDATE work_order SET status = ? WHERE work_order_id = ?';
  db.transaction(tx => {
    tx.executeSql(
      sql,
      [newStatus, MathTruncHandler(workOrderId)],
      () => {},
      (tx, error) => {},
    );
  });
};
