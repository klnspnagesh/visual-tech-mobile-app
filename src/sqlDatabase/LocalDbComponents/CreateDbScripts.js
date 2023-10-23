import {
  transactionqueries,
  maintenancequeries,
  dropqueries,
} from '../Script.json';
import db from '../../sqlDatabase/SqliteMainDb';
import {SubNavigation} from '../../navigation/SubNavigation';

const createTable = async (username, navigation) => {
  console.log('line10', username, navigation);
  try {
    db.transaction(tx => {
      // dropqueries.forEach(query => {
      //   tx.executeSql(query, [], (_, resultSet) => {
      //     console.log(`Drop All Query executed: ${query}`);
      //   });
      // });

      transactionqueries.forEach(query => {
        tx.executeSql(query, {}, (_, resultSet) => {
          console.log(resultSet, 'line76');
          console.log(`transactionQuery executed: ${query}`);
          SubNavigation({
            to: 'Homepage',
            params: username,
            navigation: navigation,
          });
        });
      });
      maintenancequeries.forEach(query => {
        tx.executeSql(query, [], (_, resultSet) => {
          console.log(`maintenanceQuery executed: ${query}`);
        });
      });
    });
  } catch (error) {
    console.error('Error executing queries:', error);
  }
};
export default createTable;
