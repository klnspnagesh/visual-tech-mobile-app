import {MathTruncHandler, MathTruncStringHandler} from '../../components/MathTruncHandler';
import db from '../SqliteMainDb';

export const updateOfflineStatus = (workOrderId, newStatus, assignmentId) => {
  return new Promise((resolve, reject) => {
    const updateWorkOrderSql =
      'UPDATE work_order SET status = ? WHERE work_order_id = ?';

    const updateAssignmentSql =
      'UPDATE assignment SET status = ? WHERE work_order_id = ? AND assignment_id = ?';

    let woStatusUpdated = false;
    let assignmentStatusUpdated = false;

    db.transaction(
      tx => {
        // Update work_order
        tx.executeSql(
          updateWorkOrderSql,
          [newStatus, MathTruncStringHandler(workOrderId)],
          (_, results) => {
            if (results?.rowsAffected > 0) {
              woStatusUpdated = true;
            }
          },
          (tx, error) => {
            console.error('Failed to update work_order status:', error);
            reject(error);
          }
        );

        // Update assignment
        tx.executeSql(
          updateAssignmentSql,
          [newStatus, MathTruncStringHandler(workOrderId), MathTruncStringHandler(assignmentId)],
          (_, results) => {
            if (results?.rowsAffected > 0) {
              assignmentStatusUpdated = true;
            }
          },
          (tx, error) => {
            console.error('Failed to update assignment status:', error);
            reject(error);
          }
        );
      },
      error => {
        console.error('Transaction error:', error);
        reject(error);
      },
      () => {
        if (woStatusUpdated && assignmentStatusUpdated) {
          resolve({
              success: true,
              data: {wrk_ord_nbr: workOrderId, status: newStatus},
              reason: '',
            });
        } else {
          resolve({
            success: false,
            message: 'One or both updates failed',
          });
        }
      }
    );
  });
};
