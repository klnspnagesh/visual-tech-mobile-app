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
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor_maintenance',
          [],
          async (_tx, result) => {
            const sponsorMaintananceArray = [];
            for (let i = 0; i < result.rows.length; i++) {
              sponsorMaintananceArray.push(result.rows.item(i));
            }
            resolve(sponsorMaintananceArray);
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
