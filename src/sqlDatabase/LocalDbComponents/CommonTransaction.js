import db from '../SqliteMainDb';

export const insertTransactionFun = (
  tablename,
  type,
  indexId,
  serversync,
  severId,
  transaction_data,
) => {
  db.transaction(tx => {
    tx.executeSql(
      'INSERT INTO Transactions(table_name, transaction_type, index_id, server_sync, server_id, transaction_data) VALUES (?, ?, ?, ?, ?, ?)',
      [tablename, type, indexId, serversync, severId, transaction_data],
      (tx, results) => {
     console.log('#AddEquipmentCheckPoint','#Transactions',results);
      },
      error => {},
    );
  });
};
