import RNFetchBlob from 'rn-fetch-blob';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  GETALLCITIES,
  GETALLCOUNTRIES,
  GETALLSTATES,
  GETEQUIPMENTMANUF_TYPE,
  TOKEN,
  allCallTypesAssignArr,
  allReasonsAsssignArr,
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
import Strings from '../../../utils/Strings';

export const localEquipAndManufactureTypes = async manufactureTypes => {
  if (manufactureTypes === undefined) {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    const token = await getUserFromStorageAsync(TOKEN);
//     try {
//       if (isConnected) {
//         const res = await RNFetchBlob.config({
//           trusty: true,
//         })
//           .fetch(
//             APIMETHODS.GET,
//             Environment.ninePackUrl + GETEQUIPMENTMANUF_TYPE,
//             {
//               'Content-Type': CONTENT_TYPE,
//               Accept: ACCEPT,
//               Authorization: `${BEARER_VALUE} ${token}`,
//             },
//           )
//           .then(resp => resp.json())
//           .then(resJson => {
//             return resJson;
//           })
//           .catch(_err => {});
//         // await equipmentAssignArr(res.data[0]?.objects);
//         // await manufactureAssignArr(res.data[1]?.objects);
// console.log(res,'sdmfskdjfhskdj')
//         await insertOrReplaceBulkObjects(res.data[0]);
//         return res;
//       }
//     } 
try {
  if (isConnected) {
    const res = await RNFetchBlob.config({ trusty: true })
      .fetch(
        APIMETHODS.GET,
        Environment.ninePackUrl + GETEQUIPMENTMANUF_TYPE,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${token}`,
        },
      )
      .then(resp => resp.json());


    const EXCLUDED_TABLES = ['city', 'state', 'country'];

    const filteredData = res?.data?.filter(
      item => !EXCLUDED_TABLES.includes(item?.tableName?.toLowerCase())
    );

    await insertOrReplaceBulkObjects(filteredData);

    return res;
  }
} 
catch (error) {
      throw error;
    }
  } else {
    await manufactureAssignArr([]);
    await insertOrReplaceBulkObjects(manufactureTypes);
  }
};


export const getAllcountries = async countryTypes => {
  if (countryTypes === undefined) {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    const token = await getUserFromStorageAsync(TOKEN);
    try {
      if (isConnected) {
        const res = await RNFetchBlob.config({
          trusty: true,
        })
          .fetch(
            APIMETHODS.GET,
              Environment.middleWareUrl  + GETALLCOUNTRIES,
            {
              'Content-Type': CONTENT_TYPE,
              Accept: ACCEPT,
              Authorization: `${BEARER_VALUE} ${token}`,
            },
          )
          .then(resp => resp.json())
          .then(resJson => {
            console.log(resJson,'resJsonresJsoncountries')
            return resJson;
          })
          .catch(_err => {});
        // await equipmentAssignArr(res.data[0]?.objects);
        // await manufactureAssignArr(res.data[1]?.objects);
        const countryTable = {
          tableName : 'country',
          objects: res
        }
       await insertOrReplaceBulkObjects(countryTable);
        return res;
      }
    } catch (error) {
      console.log(error,'errorerrorerror')
      throw error;
    }
  } else {
    // await manufactureAssignArr([]);
    // await insertOrReplaceBulkObjects(manufactureTypes);
  }
};


export const getAllStates = async allStates => {
  if (allStates === undefined) {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    const token = await getUserFromStorageAsync(TOKEN);
    try {
      if (isConnected) {
        const res = await RNFetchBlob.config({
          trusty: true,
        })
          .fetch(
            APIMETHODS.GET,
                Environment.middleWareUrl + GETALLSTATES,
            {
              'Content-Type': CONTENT_TYPE,
              Accept: ACCEPT,
              Authorization: `${BEARER_VALUE} ${token}`,
            },
          )
          .then(resp => resp.json())
          .then(resJson => {
            console.log(resJson,'STATES')
            return resJson;
          })
          .catch(_err => {});
        const stateTable = {
          tableName : 'state',
          objects:res
        }
         await insertOrReplaceBulkObjects(stateTable);
        return res;
      }
    } catch (error) {
      throw error;
    }
  } else {
    // await manufactureAssignArr([]);
    // await insertOrReplaceBulkObjects(manufactureTypes);
  }
};


export const getAllCities = async allCities => {
  if (allCities === undefined) {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    const token = await getUserFromStorageAsync(TOKEN);
    try {
      if (isConnected) {
        const res = await RNFetchBlob.config({
          trusty: true,
        })
          .fetch(
            APIMETHODS.GET,
                Environment.middleWareUrl  + GETALLCITIES,
            {
              'Content-Type': CONTENT_TYPE,
              Accept: ACCEPT,
              Authorization: `${BEARER_VALUE} ${token}`,
            },
          )
          .then(resp => resp.json())
          .then(resJson => {
            console.log(resJson,'CITIES')
            return resJson;
          })
          .catch(_err => {});
        const cityTable = {
          tableName: 'city',
          objects: res
        }
         await insertOrReplaceBulkObjects(cityTable);
        return res;
      }
    } catch (error) {
      throw error;
    }
  } else {
    // await manufactureAssignArr([]);
    // await insertOrReplaceBulkObjects(manufactureTypes);
  }
};



export const selectAllEquipmentTypes = async () => {
  try {
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
    const selectQuery = 'SELECT * FROM equipment_type WHERE sponsor_id=?;';

    const equipmentTypes = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          selectQuery,
          [loggedInSponsor],
          async (_tx, results) => {
            const len = results.rows.length;
            let equipmentTypesArr = [];
            for (let i = 0; i < len; i++) {
              equipmentTypesArr.push(results.rows.item(i));
            }
            await equipmentAssignArr(equipmentTypesArr);
            equipmentTypesArr = equipmentTypesArr?.filter(
              it => it?.equipment_type_name?.trim() !== '',
            );
            equipmentTypesArr = equipmentTypesArr?.sort((a, b) =>
              a?.equipment_type_name
                ?.trim()
                .localeCompare(b?.equipment_type_name?.trim()),
            );
            resolve(equipmentTypesArr);
          },
          error => {
            reject(error);
          },
        );
      });
    });

    return equipmentTypes;
  } catch (error) {
    throw error;
  }
};

export const selectAllManufactureTypes = async () => {
  try {
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
    const selectQuery = 'SELECT * FROM manufacturer WHERE sponsor_id=?;';

    const manufactureTypes = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          selectQuery,
          [loggedInSponsor],
          async (_tx, results) => {
            const len = results.rows.length;
            let manufactureTypesArr = [];
            for (let i = 0; i < len; i++) {
              manufactureTypesArr.push(results.rows.item(i));
            }
            await manufactureAssignArr(manufactureTypesArr);
            manufactureTypesArr = manufactureTypesArr?.filter(
              it => it?.manufacturer_code?.trim() !== '',
            );
            manufactureTypesArr = manufactureTypesArr?.sort((a, b) =>
              a?.manufacturer_code
                ?.trim()
                .localeCompare(b?.manufacturer_code?.trim()),
            );
            resolve(manufactureTypesArr);
          },
          error => {
            reject(error);
          },
        );
      });
    });

    return manufactureTypes;
  } catch (error) {
    throw error;
  }
};

export const loadAllDropdownData = async () => {
  try {
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);

    const queries = {
      status: `
        SELECT * 
        FROM status 
        WHERE sponsor_id = ? 
        ORDER BY TRIM(status) ASC;
      `,
      callTypes: `
        SELECT * 
        FROM call_type 
        WHERE sponsor_id = ? 
        ORDER BY TRIM(call_type_code) ASC;
      `,
      woReasons: `
        SELECT DISTINCT reason, reason_id, sponsor_id, request_code
        FROM reason
        WHERE sponsor_id = ?
        ORDER BY reason ASC;
      `,
      workOrderTypes: `
        SELECT *
        FROM work_order_type
        WHERE sponsor_id = ?
        ORDER BY TRIM(work_order_type_code) ASC;
      `,
    };

    // Helper to execute a single query and return array
    const executeQuery = (sql) =>
      new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            sql,
            [loggedInSponsor],
            (_tx, results) => {
              const len = results.rows.length;
              const arr = new Array(len);
              for (let i = 0; i < len; i++) arr[i] = results.rows.item(i);
              resolve(arr);
            },
            (_, error) => reject(error)
          );
        });
      });

    const [allStatus, allCallTypes, woReasons, allWorkOrderTypes] = await Promise.all([
      executeQuery(queries.status),
      executeQuery(queries.callTypes),
      executeQuery(queries.woReasons),
      executeQuery(queries.workOrderTypes),
    ]);

    // Assign globally (if needed)
    await Promise.all([
      allStatusAssignArr(allStatus),
      allCallTypesAssignArr(allCallTypes),
      allReasonsAsssignArr(woReasons),
      allWorkOrderTypesAssignArr(allWorkOrderTypes),
    ]);

    return { allStatus, allCallTypes, woReasons, allWorkOrderTypes };
    
  } catch (error) {
    console.error('Error loading dropdown data:', error);
    throw error;
  }
};
