import {
  GETEQUIPMENTMANUF_TYPE,
  GET_ALL_TAG_MAINTANACE,
  GET_MAINTENANCE_DATA,
  allCallTypesAssignArr,
  allCitiesAssignArr,
  allCountriesAssignArr,
  allReasonsAsssignArr,
  allStatesAssignArr,
  allStatusAssignArr,
  allWorkOrderTypesAssignArr,
  equipmentAssignArr,
  manufactureAssignArr,
} from '../../../utils/constants';
import NetInfo from '@react-native-community/netinfo';
import db from '../../../sqlDatabase/SqliteMainDb';
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';
import Strings from '../../../utils/Strings';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { ninePackApi, middlewareApi } from '../../../services/ApiClient';


export const localEquipAndManufactureTypes = async manufactureTypes => {
  if (manufactureTypes === undefined) {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    try {
      if (isConnected) {
        const res = await ninePackApi.get(GETEQUIPMENTMANUF_TYPE)
          .then(resp => resp.data);

        await insertOrReplaceBulkObjects(res.data);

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

export const getMaintenanceData = async () => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  if (!isConnected) return;
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  try {

    const res = await middlewareApi.get(`${GET_MAINTENANCE_DATA}?sponsor_id=${sponsor_id}`)
      .then(resp => resp.data);
    await insertOrReplaceBulkObjects(res.data);

    return res;

  }
  catch (error) {
    throw error;
  }
};

export const getEquipmentTypesAndPreferences = async () => {
  try {
    const response = await middlewareApi.get('/Maintenance/equipment/typepreference');

    const resJson = response.data;
    await insertOrReplaceBulkObjects(resJson);

    return resJson;
  } catch (error) {
    console.error('getEquipmentTypesAndPreferences failed:', error);
    return [];
  }
};




export const selectAllEquipmentTypes = async () => {
  try {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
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
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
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
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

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
       allCountries: `
        SELECT *
        FROM country
        WHERE sponsor_id = ?
        ORDER BY country_name  ASC;
      `,
      allCities: `
        SELECT *
        FROM city
        WHERE sponsor_id = ?
        ORDER BY city_name  ASC;
      `,
       allStates: `
        SELECT *
        FROM state
        WHERE sponsor_id = ?
        ORDER BY state_name  ASC;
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

    const [allStatus, allCallTypes, woReasons, allWorkOrderTypes,allCountries,allCities,allStates] = await Promise.all([
      executeQuery(queries.status),
      executeQuery(queries.callTypes),
      executeQuery(queries.woReasons),
      executeQuery(queries.workOrderTypes),
      executeQuery(queries.allCountries),
      executeQuery(queries.allCities),
      executeQuery(queries.allStates),
    ]);

    // Assign globally (if needed)
    await Promise.all([
      allStatusAssignArr(allStatus),
      allCallTypesAssignArr(allCallTypes),
      allReasonsAsssignArr(woReasons),
      allWorkOrderTypesAssignArr(allWorkOrderTypes),
      allCountriesAssignArr(allCountries),
      allCitiesAssignArr(allCities),
      allStatesAssignArr(allStates),
  
    ]);
    return { allStatus, allCallTypes, woReasons, allWorkOrderTypes,allCountries,allCities,allStates };
    
  } catch (error) {
    console.error('Error loading dropdown data:', error);
    throw error;
  }
};


export const getStatesByCountry = (countryId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM state WHERE country_id = ?`,
        [countryId],
        (_, results) => {
          let temp = [];
          for (let i = 0; i < results.rows.length; i++) {
            temp.push(results.rows.item(i));
          }
          resolve(temp);
        },
        (error) => {
          reject(error);
        },
      );
    });
  });
};



export const getCitiesByStateId = (stateId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        "SELECT * FROM city WHERE state_id = ?", 
        [stateId],
        (tx, results) => {
          let cityArray = [];
          for (let i = 0; i < results.rows.length; i++) {
            cityArray.push(results.rows.item(i));
          }
          resolve(cityArray);
        },
        error => {
          reject(error);
        }
      );
    });
  });
};


export const getCountryById = (countryId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM country WHERE country_id = ?`,
        [countryId],
        (_, results) => {
          let temp = [];
          for (let i = 0; i < results.rows.length; i++) {
            temp.push(results.rows.item(i));
          }
          resolve(temp);
        },
        (error) => {
          reject(error);
        },
      );
    });
  });
};

export const getStateById = (stateId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        "SELECT * FROM state WHERE state_id = ?",
        [stateId],
        (tx, results) => {
         let temp = [];
          for (let i = 0; i < results.rows.length; i++) {
            temp.push(results.rows.item(i));
          }
          resolve(temp);
        },
        error => reject(error)
      );
    });
  });
};

export const getAllTagMaintanceData = async () => {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
 try {
      if (isConnected) {
        const res = await middlewareApi.get(GET_ALL_TAG_MAINTANACE)
          .then(resp => resp.data);

        await insertOrReplaceBulkObjects(res);
        return res;
      }
    }
    catch (error) {
      throw error;
    }
};


