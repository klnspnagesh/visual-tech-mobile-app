import RNFetchBlob from 'rn-fetch-blob';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  GETEQUIPMENTMANUF_TYPE,
  GETEQUIPMENT_TYPE,
  GETMANUFACTORER_TYPE,
  TOKEN,
  equipmentAssignArr,
  manufactureAssignArr,
} from '../../../utils/constants';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import NetInfo from '@react-native-community/netinfo';
import db from '../../../sqlDatabase/SqliteMainDb';
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';

export const localEquipAndManufactureTypes = async () => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);

  const token = await getUserFromStorageAsync(TOKEN);
  try {
    if (isConnected) {
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(APIMETHODS.GET, DEV_NINEPACK_URL + GETEQUIPMENTMANUF_TYPE, {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${token}`,
        })
        .then(resp => resp.json())
        .then(resJson => {
          console.log(resJson, 'resJsonresJson');
          return resJson;
        })
        .catch(_err => {
          console.log(_err, 'resJson_err');
        });
      await insertOrReplaceBulkObjects(res.data);
    }
  } catch (error) {
    throw error;
  }
};

export const selectAllEquipmentTypes = () => {
  return new Promise((resolve, reject) => {
    const selectQuery = 'SELECT * FROM equipment_type;';
    db.transaction(tx => {
      tx.executeSql(
        selectQuery,
        [],
        async (tx, results) => {
          const len = results.rows.length;
          const equipmentTypes = [];
          for (let i = 0; i < len; i++) {
            equipmentTypes.push(results.rows.item(i));
          }
          await equipmentAssignArr(equipmentTypes);
          console.log(equipmentTypes, 'equipmentTypes');
          resolve(equipmentTypes);
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const selectAllManufactureTypes = () => {
  return new Promise((resolve, reject) => {
    const selectQuery = 'SELECT * FROM manufacturer;';
    db.transaction(tx => {
      tx.executeSql(
        selectQuery,
        [],
        async (tx, results) => {
          const len = results.rows.length;
          const manufactureTypes = [];
          for (let i = 0; i < len; i++) {
            manufactureTypes.push(results.rows.item(i));
          }
          await manufactureAssignArr(manufactureTypes);
          console.log(manufactureTypes, 'manufactureTypes');
          resolve(manufactureTypes);
        },
        error => {
          reject(error);
        },
      );
    });
  });
};
