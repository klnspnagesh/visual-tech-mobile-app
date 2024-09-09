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

export const getWoTypeAync = async () => {
  // const network = await InternetConnectionCheck();

  try {
    // function getSponsorMaintenanceData() {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor_maintenance',
          [],
          (tx, result) => {
            const sponsorMaintenanceArray = [];
            for (let i = 0; i < result.rows.length; i++) {
              sponsorMaintenanceArray.push(result.rows.item(i));
            }

            resolve(sponsorMaintenanceArray);
          },
          error => {
            console.error(error);
            reject(error);
          },
        );
      });
    });
    // }

    // Usage
    // getSponsorMaintenanceData()
    //   .then(data => {

    //   })
    //   .catch(error => {
    //     console.error(error, 'error retrieving data');
    //   });

    // return new Promise((resolve, reject) => {
    //   db.transaction(tx => {
    //     tx.executeSql(
    //       'SELECT * FROM sponsor_maintenance',
    //       [],
    //       (tx, result) => {

    //         const sponsorMaintenanceArray = [];
    //         for (let i = 0; i < result.rows.length; i++) {
    //           sponsorMaintenanceArray.push(result.rows.item(i));
    //         }

    //         resolve(sponsorMaintenanceArray);
    //       },
    //       error => {
    //         console.error(error);
    //         reject(error);
    //       },
    //     );
    //   });
    // });
  } catch (error) {
    throw error;
  }
};

export const getSponsorMaintenanceData = async () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM sponsor_maintenance',
        [],
        (tx, result) => {
          const sponsorMaintenanceArray = [];
          for (let i = 0; i < result.rows.length; i++) {
            sponsorMaintenanceArray.push(result.rows.item(i));
          }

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

export const getStatusListAsync = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + '/maintenance/workorder/status/fetch';
    const response = await fetch(url, {
      method: 'GET',
      headers: headers,
      // body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('error');
    }
    const responseData = await response.json();

    return responseData;
  } catch (error) {
    throw error;
  }
};

export const getCallTypeListAsync = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + '/maintenance/call/type';
    const response = await fetch(url, {
      method: 'GET',
      headers: headers,
      // body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('error');
    }
    const responseData = await response.json();
    console.log(responseData, 'calltypesssss');
    return responseData;
  } catch (error) {
    throw error;
  }
};

// Usage
