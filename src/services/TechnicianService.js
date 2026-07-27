import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import Environment from '../config/Environment';
import db from '../sqlDatabase/SqliteMainDb';
import { getToken, useLoginDetailsStore } from '../store/globalStore';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
} from '../utils/constants';
import Strings from '../utils/Strings';

export const getTechnicianAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await fetch(
        Environment.ninePackUrl + '/Maintenance/user/setup/getTechDetails',
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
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
          const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR]
          db.transaction(tx => {
            tx.executeSql(
              'SELECT DISTINCT technician_code, name, email, phone FROM technician WHERE sponsor_id = ?',
              [loggedInSponsor],
              (_, {rows}) => {
                try {
                  const data = rows.raw();
                  resolve(data);
                } catch (dataError) {
                  reject(dataError);
                }
              },
              (_, error) => {
                reject(error);
              },
            );
          });
        } catch (transactionError) {
          reject(transactionError);
        }
      });
    }
  } catch (error) {
    throw error;
  }
};




export const getTechWoRefreshAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {      const response = await fetch(
        Environment.middleWareUrl + '/CommonData/TechWorkorders/Refresh',
        {
          method: APIMETHODS.GET,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to fetch contacts');
      }
      const resJson = await response.json();
      console.log(resJson,'TechWoAsync')

      return resJson;
    } else {
    }
  } catch (error) {
    throw error;
  }
};
