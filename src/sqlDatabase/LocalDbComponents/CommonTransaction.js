import db from '../SqliteMainDb';

export const insertTransactionFun = (
  tablename,
  type,
  indexId,
  serversync,
  severId,
) => {
  db.transaction(tx => {
    tx.executeSql(
      'INSERT INTO transactions(table_name, transaction_type, index_id, server_sync, server_id) VALUES (?,?, ?, ?, ?)',
      [tablename, type, indexId, serversync, severId],
      (tx, results) => {
        // tx.executeSql(
        //   'SELECT wrk_ord_nbr, owner, customer_name, email_address, phone, description from technician',
        //   [],
        //   function (_tx, res) {
        //     if (res.rows.length > 0) {
        //       const techData = res.rows.item(0); // Get the first row as an object
        console.log('transaction inserted succefully line15');
        //       resolve(techData); // Resolve with the inserted technician data object
        //     } else {
        //       resolve({}); // Resolve with an empty object if no data was found
        //     }
        //   },
        // );
      },
      error => {
        console.log('Error inserting technician', error);
      },
    );
  });
};
