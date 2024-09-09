import {
  transactionqueries,
  maintenancequeries,
  dropqueries,
} from '../Script.json';
import db from '../../sqlDatabase/SqliteMainDb';
import {SubNavigation} from '../../navigation/SubNavigation';
import { StackActions } from '@react-navigation/native';

const createTable = async (username, navigation) => {
  try {
    db.transaction(tx => {
      dropqueries.forEach(query => {
        tx.executeSql(query, [], (_, resultSet) => {
        });
      });

      transactionqueries.forEach(query => {
        tx.executeSql(query, {}, (_, resultSet) => {
          navigation.dispatch(
            StackActions.replace('Homepage', username)
        )
          // SubNavigation({
          //   to: 'Homepage',
          //   params: username,
          //   navigation: navigation,
          // });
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
