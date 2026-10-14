import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import db from '../sqlDatabase/SqliteMainDb';
import { useLoginDetailsStore } from '../store/globalStore';
import Strings from '../utils/Strings';
import { middlewareApi, ninePackApi } from './ApiClient';

export const getTechnicianAync = async () => {
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const response = await ninePackApi.get('/Maintenance/user/setup/getTechDetails');
      return response.data;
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
    if (network) {
      const response = await middlewareApi.get('/CommonData/TechWorkorders/Refresh');
      const resJson = response.data;

      return resJson;
    } else {
    }
  } catch (error) {
    throw error;
  }
};
