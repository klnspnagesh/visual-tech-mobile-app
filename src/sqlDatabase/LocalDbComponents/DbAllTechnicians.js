import db from '../SqliteMainDb';
import {getTechnicianAync} from '../../services/TechnicianService';

export const localdbAllTechnicians = async () => {
  const allTechnicians = await getTechnicianAync();

  allTechnicians.data.map(item => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'INSERT INTO technician(id, name, email) VALUES (?, ?, ?)',
          [item.id, item.name, item.email],
          (_tx, results) => {
            if (results.rowsAffected > 0) {
            } else {
            }
          },
          (_tx, error) => {},
        );
      });
    } catch (error) {}
  });
};
