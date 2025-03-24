import RNFetchBlob from 'rn-fetch-blob';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  GETEQUIPMENTMANUF_TYPE,
  TOKEN,
  allCallTypesAssignArr,
  allStatusAssignArr,
  allWorkOrderTypesAssignArr,
  equipmentAssignArr,
  manufactureAssignArr,
} from '../../../utils/constants';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import NetInfo from '@react-native-community/netinfo';
import db from '../../../sqlDatabase/SqliteMainDb';
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';
import Environment from '../../../config/Environment';

export const localEquipAndManufactureTypes = async manufactureTypes => {
  if (manufactureTypes === undefined) {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    const token = await getUserFromStorageAsync(TOKEN);
    try {
      if (isConnected) {
        const res = await RNFetchBlob.config({
          trusty: true,
        })
          .fetch(
            APIMETHODS.GET,
            Environment.ninePackUrl + GETEQUIPMENTMANUF_TYPE,
            {
              'Content-Type': CONTENT_TYPE,
              Accept: ACCEPT,
              Authorization: `${BEARER_VALUE} ${token}`,
            },
          )
          .then(resp => resp.json())
          .then(resJson => {
            return resJson;
          })
          .catch(_err => {});
        await insertOrReplaceBulkObjects(res.data);
      }
    } catch (error) {
      throw error;
    }
  } else {
    await insertOrReplaceBulkObjects(manufactureTypes);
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

          resolve(manufactureTypes);
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const selectAllStatus = () => {
  return new Promise((resolve, reject) => {
    const selectQuery = 'SELECT * FROM status;';
    db.transaction(tx => {
      tx.executeSql(
        selectQuery,
        [],
        async (tx, results) => {
          const len = results.rows.length;
          const allStatus = [];
          for (let i = 0; i < len; i++) {
            allStatus.push(results.rows.item(i));
          }
          await allStatusAssignArr(allStatus);

          resolve(allStatus);
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const selectAllCallTypes = () => {
  return new Promise((resolve, reject) => {
    const selectQuery = 'SELECT * FROM call_type;';
    db.transaction(tx => {
      tx.executeSql(
        selectQuery,
        [],
        async (tx, results) => {
          const len = results.rows.length;
          const allCallTypes = [];
          for (let i = 0; i < len; i++) {
            allCallTypes.push(results.rows.item(i));
          }
          await allCallTypesAssignArr(allCallTypes);

          resolve(allCallTypes);
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const selectAllWorkOrderTypes = () => {
  return new Promise((resolve, reject) => {
    const selectQuery = 'SELECT * FROM work_order_type;';
    db.transaction(tx => {
      tx.executeSql(
        selectQuery,
        [],
        async (tx, results) => {
          const len = results.rows.length;
          const allWorkOrderTypes = [];
          for (let i = 0; i < len; i++) {
            allWorkOrderTypes.push(results.rows.item(i));
          }
          await allWorkOrderTypesAssignArr(allWorkOrderTypes);

          resolve(allWorkOrderTypes);
        },
        error => {
          reject(error);
        },
      );
    });
  });
};
