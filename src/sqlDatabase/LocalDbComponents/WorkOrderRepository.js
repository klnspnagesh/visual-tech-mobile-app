import {MathTruncHandler} from '../../components/MathTruncHandler';
import db from '../SqliteMainDb';

export const updateOfflineStatus = (workOrderId, newStatus) => {
  try {
    console.log(workOrderId, newStatus, 'workOrderId, newStatus)>>>>>>>');
    const sql = 'UPDATE work_order SET status = ? WHERE work_order_id = ?';
    db.transaction(
      tx => {
        tx.executeSql(
          sql,
          [newStatus, MathTruncHandler(workOrderId)],
          () => {
            // Success callback
          },
          (tx, error) => {
            console.error('SQL Error:>>>>>', error);
            throw error; // Rethrow to be caught by outer catch
          },
        );
      },
      error => {
        console.error('Transaction Error:>>>>', error);
      },
    );
  } catch (err) {
    console.error('Caught Error:<>>>>>>>', err);
    // Optional: Handle error, send to monitoring, etc.
  }
};
