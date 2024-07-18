import db from '../SqliteMainDb';
import {getTechnicianAync} from '../../services/TechnicianService';

export const localdbAllTechnicians = async () => {
  const allTechnicians = await getTechnicianAync();

  // Assuming you have access to the SQLite database instance `db`

  // Inserting data into the technician table
  allTechnicians.data.forEach(item => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'INSERT INTO technician(id, name, email) VALUES (?, ?, ?)',
          [item.id, item.name, item.email],
          (_tx, results) => {
            if (results.rowsAffected > 0) {
              // Insert successful
            } else {
              // Insert failed
            }
          },
          (_tx, error) => {
            console.error('Error inserting technician:', error);
          },
        );
      });
    } catch (error) {
      console.error('Error inserting technician:', error);
    }
  });

  // Selecting all records from the technician table
  // try {
  //   db.transaction(tx => {
  //     tx.executeSql(
  //       'SELECT * FROM technician',
  //       [],
  //       (_tx, results) => {
  //         const len = results.rows.length;
  //         const technicians = [];
  //         for (let i = 0; i < len; i++) {
  //           let row = results.rows.item(i);
  //           technicians.push(row);
  //         }
  //         console.log('Technicians:', technicians);
  //         // Process technicians array as needed
  //       },
  //       (_tx, error) => {
  //         console.error('Error selecting technicians:', error);
  //       },
  //     );
  //   });
  // } catch (error) {
  //   console.error('Error selecting technicians:', error);
  // }
};
