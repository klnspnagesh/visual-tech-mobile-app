import db from '../SqliteMainDb';

export const createLocalTables = (transactionqueries, maintenancequeries) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      const executeQuery = query =>
        new Promise((resolveQuery, rejectQuery) => {
          tx.executeSql(
            query,
            [],
            (_, resultSet) => resolveQuery(resultSet),
            (_, error) => rejectQuery(error),
          );
        });

      const queryPromises = [
        ...maintenancequeries.map(executeQuery),
        ...transactionqueries.map(executeQuery),
      ];
      Promise.all(queryPromises).then(resolve).catch(reject);
    });
  });
