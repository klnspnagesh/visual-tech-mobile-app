import SQLite from 'react-native-sqlite-storage';

SQLite.DEBUG(true);
// SQLite.enablePromise(true);

const openDatabase = () => {
  return SQLite.openDatabase({
    name: '9packapp.db',
    location: 'default',
  });
};

const db = openDatabase();

export default db;
