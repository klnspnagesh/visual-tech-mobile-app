import {
  transactionqueries,
  maintenancequeries,
  dropqueries,
} from '../Script.json';
import db from '../../sqlDatabase/SqliteMainDb';
import {SubNavigation} from '../../navigation/SubNavigation';

const createTable = async (username, navigation) => {
  try {
    db.transaction(tx => {
      dropqueries.forEach(query => {
        tx.executeSql(query, [], (_, resultSet) => {
        });
      });

      transactionqueries.forEach(query => {
        tx.executeSql(query, {}, (_, resultSet) => {
          SubNavigation({
            to: 'Homepage',
            params: username,
            navigation: navigation,
          });
        });
      });
      maintenancequeries.forEach(query => {
        tx.executeSql(query, [], (_, resultSet) => {
        });
      });
    });
  } catch (error) {
  }
};
export default createTable;
