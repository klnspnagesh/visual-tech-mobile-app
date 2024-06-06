import {Alert} from 'react-native';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import db from '../sqlDatabase/SqliteMainDb';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';

// export const getWoTypeAync = async () => {
//   // const network = await InternetConnectionCheck();

//   try {
//     // function getSponsorMaintenanceData() {
//     return new Promise((resolve, reject) => {
//       db.transaction(tx => {
//         tx.executeSql(
//           'SELECT * FROM sponsor_maintenance',
//           [],
//           (tx, result) => {
//             console.log(result, 'sponsorline237676');
//             const sponsorMaintenanceArray = [];
//             for (let i = 0; i < result.rows.length; i++) {
//               sponsorMaintenanceArray.push(result.rows.item(i));
//             }
//             console.log(sponsorMaintenanceArray, 'line876');
//             resolve(sponsorMaintenanceArray);
//           },
//           error => {
//             console.error(error);
//             reject(error);
//           },
//         );
//       });
//     });
//     // }

//     // Usage
//     // getSponsorMaintenanceData()
//     //   .then(data => {
//     //     console.log(data, 'data retrieved successfully');
//     //   })
//     //   .catch(error => {
//     //     console.error(error, 'error retrieving data');
//     //   });

//     // return new Promise((resolve, reject) => {
//     //   db.transaction(tx => {
//     //     tx.executeSql(
//     //       'SELECT * FROM sponsor_maintenance',
//     //       [],
//     //       (tx, result) => {
//     //         console.log(result, 'sponsorline237676');
//     //         const sponsorMaintenanceArray = [];
//     //         for (let i = 0; i < result.rows.length; i++) {
//     //           sponsorMaintenanceArray.push(result.rows.item(i));
//     //         }
//     //         console.log(sponsorMaintenanceArray, 'line876rtr');
//     //         resolve(sponsorMaintenanceArray);
//     //       },
//     //       error => {
//     //         console.error(error);
//     //         reject(error);
//     //       },
//     //     );
//     //   });
//     // });
//   } catch (error) {
//     throw error;
//   }
// };

export const getSponsorMaintenanceData = async () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM sponsor_maintenance',
        [],
        (tx, result) => {
          console.log(result, 'sponsorline237676');
          const sponsorMaintenanceArray = [];
          for (let i = 0; i < result.rows.length; i++) {
            sponsorMaintenanceArray.push(result.rows.item(i));
          }
          console.log(sponsorMaintenanceArray, 'line876');
          resolve(sponsorMaintenanceArray);
        },
        error => {
          console.error(error);
          reject(error);
        },
      );
    });
  });
};

// Usage
