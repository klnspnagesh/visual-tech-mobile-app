import db from '../SqliteMainDb';
import {getTechnicianAync} from '../../services/TechnicianService';
import {
  getCallTypeListAsync,
  getStatusListAsync,
} from '../../services/WoTypeService';

export const localdbAllCallTypes = async () => {
  const allCallTyeps = await getCallTypeListAsync();

  console.log(allCallTyeps, 'line089898');

  //   allWoStatus.data.forEach(item => {
  //     try {
  //       db.transaction(tx => {
  //         tx.executeSql(
  //           'INSERT OR REPLACE INTO status(sponsor_id,status_id,status,complete_status) VALUES (?, ?, ?,?)',
  //           [
  //             item?.sponsor_id,
  //             item?.status_id,
  //             item?.status,
  //             item?.complete_status,
  //           ],
  //           (_tx, results) => {
  //             if (results.rowsAffected > 0) {
  //             } else {
  //             }
  //           },
  //           (_tx, error) => {
  //             console.error('Error inserting or updating technician:', error);
  //           },
  //         );
  //       });
  //     } catch (error) {
  //       console.error('Error inserting or updating technician:', error);
  //     }
  //   });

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

// export const getAllStatusFromdb = async () => {
//   return new Promise((resolve, reject) => {
//     try {
//       db.transaction(tx => {
//         tx.executeSql(
//           'SELECT * FROM status',
//           [],
//           (_tx, results) => {
//             const len = results.rows.length;
//             const finalResult = [];
//             for (let i = 0; i < len; i++) {
//               let row = results.rows.item(i);
//               finalResult.push(row);
//             }

//             // Resolve the promise with the finalResult array
//             resolve(finalResult);
//           },
//           (_tx, error) => {
//             // Reject the promise if there is an error
//             console.error('Error selecting statuses:', error);
//             reject(error);
//           },
//         );
//       });
//     } catch (error) {
//       // Reject the promise if there is an unexpected error
//       console.error('Unexpected error:', error);
//       reject(error);
//     }
//   });
// };
