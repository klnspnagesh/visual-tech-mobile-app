import db from '../SqliteMainDb';
import {getTechnicianAync} from '../../services/TechnicianService';
import Strings from '../../utils/Strings';
import {getUserFromStorageAsync} from '../../services/LocalStorage';

// export const localdbAllTechnicians = async () => {
//   const allTechnicians = await getTechnicianAync();
//   const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
//   allTechnicians.data.forEach(item => {
//     console.log(item, 'lineasda'); // To confirm item data

//     try {
//       db.transaction(tx => {
//         tx.executeSql(
//           `INSERT INTO technician (id, name, email, phone,sponsor_id)
//            VALUES (?, ?, ?, ?,?)`,
//           [item?.id, item?.name, item?.email, item?.phone, loggedInSponsor],
//           (_tx, results) => {
//             console.log(results, 'LINEAKSJDHAS');
//             if (results.rowsAffected > 0) {
//               console.log(`Technician inserted/updated successfully`, results);
//             }
//           },
//           (_tx, error) => {
//             console.error(`SQL Error for technician`, error.message);
//           },
//         );
//       });
//     } catch (error) {
//       console.error(
//         `Transaction error for technician ${item?.id}:`,
//         error.message,
//       );
//     }
//   });
// };

export const localdbAllTechnicians = async () => {
  try {
    const allTechnicians = await getTechnicianAync();
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);

    allTechnicians.data.forEach(item => {
      db.transaction(
        tx => {
          tx.executeSql(
            `INSERT OR REPLACE INTO technician (id, name, email, phone, sponsor_id)
             VALUES (?, ?, ?, ?, ?)`,
            [item?.id, item?.name, item?.email, item?.phone, loggedInSponsor],
            (_tx, results) => {
              if (results.rowsAffected > 0) {
              } else {
              }
            },
            (_tx, error) => {
              console.error(
                `SQL Error for technician: ${item?.id}`,
                error.message,
              );
            },
          );
        },
        error => {
          console.error(
            `Transaction error for technician ${item?.id}:`,
            error.message,
          );
        },
      );
    });
  } catch (error) {
    console.error('Error in localdbAllTechnicians:', error.message);
  }
};
