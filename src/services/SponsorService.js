import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
// import db from '../sqlDatabase/SqliteMainDb';

import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';

export const getSponsorAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const token = await getUserFromStorageAsync(TOKEN);
      const response = await fetch(
        DEV_NINEPACK_URL + '/company/details/fetch',
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch contacts');
      }
      const resJson = await response.json();
      console.log(resJson, 'line234');
      return resJson;
    } else {
      //   return new Promise((resolve, reject) => {
      //     db.transaction(tx => {
      //       tx.executeSql(
      //         'SELECT * FROM technician',
      //         [],
      //         (_, {rows}) => {
      //           const data = rows.raw();
      //           resolve(data);
      //         },
      //         (_, error) => {
      //           reject(error);
      //         },
      //       );
      //     });
      //   });
    }
  } catch (error) {
    throw error;
  }
};

export const getSponsorMaintenanceAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const token = await getUserFromStorageAsync(TOKEN);
      const response = await fetch(
        DEV_NINEPACK_URL + '/company/companymaintanancedetails/fetch',
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch contacts');
      }

      const resJson = await response.json();
      console.log(resJson, 'maintenanvce');
      return resJson;
    } else {
      //   return new Promise((resolve, reject) => {
      //     db.transaction(tx => {
      //       tx.executeSql(
      //         'SELECT * FROM technician',
      //         [],
      //         (_, {rows}) => {
      //           const data = rows.raw();
      //           resolve(data);
      //         },
      //         (_, error) => {
      //           reject(error);
      //         },
      //       );
      //     });
      //   });
    }
  } catch (error) {
    throw error;
  }
};
