import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import Environment from '../config/Environment';
import db from '../sqlDatabase/SqliteMainDb';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  TOKEN,
} from '../utils/constants';
import Strings from '../utils/Strings';
import {getUserFromStorageAsync} from './LocalStorage';

export const getTechnicianAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const token = await getUserFromStorageAsync(TOKEN);
      const response = await fetch(
        Environment.ninePackUrl + '/technician/list',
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

      return resJson;
    } else {
      return new Promise(async (resolve, reject) => {
        try {
          const loggedInSponsor = await getUserFromStorageAsync(
            Strings.SPONSOR,
          );
          db.transaction(tx => {
            tx.executeSql(
              'SELECT DISTINCT id, name, email, phone FROM technician WHERE sponsor_id = ?',
              [loggedInSponsor],
              (_, {rows}) => {
                try {
                  const data = rows.raw();
                  resolve(data);
                } catch (dataError) {
                  console.error('Error while processing data:', dataError);
                  reject(dataError);
                }
              },
              (_, error) => {
                console.error('SQL error:', error);
                reject(error);
              },
            );
          });
        } catch (transactionError) {
          console.error('Transaction error:', transactionError);
          reject(transactionError);
        }
      });
    }
  } catch (error) {
    throw error;
  }
};
