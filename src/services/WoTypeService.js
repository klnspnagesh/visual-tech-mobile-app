import db from '../sqlDatabase/SqliteMainDb';
import {
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';
import Environment from '../config/Environment';

export const getWoTypeAync = async () => {

  try {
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
            reject(error);
          },
        );
      });
    });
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
    const url = Environment.DEV_NINEPACK_URL + '/maintenance/workorder/status/fetch';
    const response = await fetch(url, {
      method: 'GET',
      headers: headers,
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
    const url = Environment.DEV_NINEPACK_URL + '/maintenance/call/type';
    const response = await fetch(url, {
      method: 'GET',
      headers: headers,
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

// Usage
