import {transactionTypePriority} from '../../utils/constants';
import db from '../SqliteMainDb';

export const getTransactionIdFun = clientId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT transaction_id FROM Transactions WHERE client_id = ?',
        [clientId],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
          return true;
        },
      );
    });
  });
};

export const insertTransactionFun = (
  tablename,
  type,
  indexId,
  serversync,
  clientId,
  requestUri,
  transaction_data,
  exchangeId,
) => {
  console.log(tablename,"insertTransactionFuntablename",typeof tablename);
  console.log(type,"insertTransactionFunType",typeof type);
  console.log(indexId,"insertTransactionFunindexId",typeof indexId);
  console.log(serversync,"insertTransactionFunserversync",typeof serversync);
  console.log(clientId,"insertTransactionFunclientId",typeof clientId);
  console.log(requestUri,"insertTransactionFunrequestUri",typeof requestUri);
  console.log(transaction_data,"insertTransactionFuntransaction_data",typeof transaction_data);
  console.log(exchangeId,"insertTransactionFunexchangeId",typeof exchangeId);
  const priorityValc = typeData => {
    switch (typeData) {
      case 'Add':
        return transactionTypePriority.Add;

      case 'Edit':
        return transactionTypePriority.Edit;

      case 'Delete':
        return transactionTypePriority.Delete;

      default:
        return null;
    }
  };

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'INSERT INTO Transactions(table_name, transaction_type, index_id, server_sync, client_id, request_uri, transaction_data , priority , exchangeId) VALUES (?, ?, ?, ?, ?, ?, ? , ? , ?)',
        [
          tablename,
          type,
          indexId,
          serversync,
          clientId,
          requestUri,
          transaction_data,
          priorityValc(type),
          exchangeId,
        ],
        (tx, results) => {
          resolve(results); // Resolve the promise with the results
          console.log('INSERT INTO Transactions Success',results); // Reject the promise with the error
        },
        error => {
          reject(error);
          console.log('INSERT INTO Transactions Error',error) // Reject the promise with the error
        },
      );
    });
  });
};

// Update Columns sponsor_id,uuid_uuid, created_date, modified_date, created_by, modified_by,  reference_id, reference_type,interface_number,interface_sub_number,transaction_id
// Based Server UUID Data received
export const UpdateTransactionFun = (
  serversync,
  severId,
  clientId,
  transData,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET index_id=?, server_sync=?, server_id=? , transaction_data = ? WHERE client_id = ?',
          [severId, serversync, severId, transData, clientId],
          (_, results) => {
            resolve(results);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
    );
  });
};


export const UpdateReqBodyInTransaction = (transaction_id,transData) =>{
  console.log('transaction_id999t',transaction_id)
  console.log('transData999t',transData)
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET transaction_data = ? WHERE transaction_id = ?',
          [transData,transaction_id ],
          (_, results) => {
            console.error('Transactions Update Successfull:', results);
            resolve(results);
          },
          (_, error) => {
            console.error('Transactions Update error:', error);
            reject(error);
          },
        );
      },
      error => {
        console.error('Transaction error:', error);
        reject(error);
      },
    );
  });
}
