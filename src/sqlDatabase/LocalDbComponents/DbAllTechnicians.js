import db from '../SqliteMainDb';
import {getTechnicianAync} from '../../services/TechnicianService';

export const localdbAllTechnicians = async () => {
  const allTechnicians = await getTechnicianAync();
  console.log(allTechnicians, 'lineaksgdhasg');

  allTechnicians.data.forEach(item => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'INSERT OR REPLACE INTO technician(id, name, email,phone) VALUES (?, ?, ?,?)',
          [item?.id, item?.name, item?.email, item?.phone],
          (_tx, results) => {
            if (results.rowsAffected > 0) {
            } else {
            }
          },
          (_tx, error) => {
            console.error('Error inserting or updating technician:', error);
          },
        );
      });
    } catch (error) {
      console.error('Error inserting or updating technician:', error);
    }
  });
};
