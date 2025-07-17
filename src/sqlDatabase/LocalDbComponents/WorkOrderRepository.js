import {MathTruncHandler} from '../../components/MathTruncHandler';
import db from '../SqliteMainDb';

export const updateOfflineStatus = (workOrderId, newStatus) => {
  const updateWorkOrderSql =
    'UPDATE work_order SET status = ? WHERE work_order_id = ?';
  const updateAssignmentSql =
    'UPDATE assignment SET status = ? WHERE work_order_id = ?';

  db.transaction(
    tx => {
      // Update work_order table
      tx.executeSql(
        updateWorkOrderSql,
        [newStatus, MathTruncHandler(workOrderId)],
        () => {
        },
        (tx, error) => {
          console.error('Failed to update work_order status:', error);
        },
      );

      // Update assignment table
      tx.executeSql(
        updateAssignmentSql,
        [newStatus, MathTruncHandler(workOrderId)],
        () => {
        },
        (tx, error) => {
          console.error('Failed to update assignment status:', error);
        },
      );
    },
    error => {
      console.error('Transaction error:', error);
    },
    () => {
    },
  );
};
