import RNFetchBlob from 'rn-fetch-blob';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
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
            console.log(resJson,'reasdasd>>>>>>>>>>')
            return resJson;
          })
          .catch(_err => {});
        // await equipmentAssignArr(res.data[0]?.objects);
        // await manufactureAssignArr(res.data[1]?.objects);

        await insertOrReplaceBulkObjects(res.data);
        return res;
      }
    } catch (error) {
      throw error;
    }
  } else {
    await manufactureAssignArr([]);
    await insertOrReplaceBulkObjects(manufactureTypes);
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

export const selectAllStatus = async () => {
  try {
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
    const selectQuery = 'SELECT * FROM status where sponsor_id=?;';

    const allStatus = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          selectQuery,
          [loggedInSponsor],
          (_tx, results) => {
            const len = results.rows.length;
            let allStatusArr = [];
            for (let i = 0; i < len; i++) {
              allStatusArr.push(results.rows.item(i));
            }
            allStatusArr = allStatusArr?.sort((a, b) =>
              a?.status?.trim().localeCompare(b?.status?.trim()),
            );
            resolve(allStatusArr);
          },
          error => {
            reject(error);
          },
        );
      });
    });

    await allStatusAssignArr(allStatus);

    return allStatus;
  } catch (error) {
    throw error;
  }
};

export const selectAllCallTypes = async () => {
  try {
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
    const selectQuery = 'SELECT * FROM call_type WHERE sponsor_id=?;';

    const allCallTypes = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          selectQuery,
          [loggedInSponsor],
          (_tx, results) => {
            const len = results.rows.length;
            let allCallTypesArr = [];
            for (let i = 0; i < len; i++) {
              allCallTypesArr.push(results.rows.item(i));
            }
            allCallTypesArr = allCallTypesArr?.sort((a, b) =>
              a?.call_type_code
                ?.trim()
                .localeCompare(b?.call_type_code?.trim()),
            );
            resolve(allCallTypesArr);
          },
          error => {
            reject(error);
          },
        );
      });
    });

    await allCallTypesAssignArr(allCallTypes);

    return allCallTypes;
  } catch (error) {
    throw error;
  }
};


export const selectWoReasonTypes = async () => {
  try {
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
    console.log(typeof loggedInSponsor,'loggedInSponsor>>>>>>>')
    const selectQuery = 'SELECT * FROM reason WHERE sponsor_id=?';
console.log(selectQuery,'selectQuery>>>>>>>>')
    const woReasons = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          selectQuery,
          [loggedInSponsor],
          (_tx, results) => {
            console.log(results,'results>>>>>>>>>')
            const len = results.rows.length;
            let allReasonArr = [];
            for (let i = 0; i < len; i++) {
              allReasonArr.push(results.rows.item(i));
              console.log(results.rows.item(i),'akjsdha>>>>>')
            }
            allReasonArr = allReasonArr?.sort((a, b) =>
              a?.reason
                ?.trim()
                .localeCompare(b?.reason?.trim()),
            );
            console.log(allReasonArr,'allReasonArr>>>>>>>>>')
            resolve(allReasonArr);
          },
          error => {
            reject(error);
          },
        );
      });
    });

    await allReasonsAsssignArr(woReasons);
console.log(woReasons,'woReasons>>>>>')
    return woReasons;
  } catch (error) {
    throw error;
  }
};

export const selectAllWorkOrderTypes = async () => {
  try {
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
    const selectQuery = 'SELECT * FROM work_order_type WHERE sponsor_id=?;';

    const allWorkOrderTypes = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          selectQuery,
          [loggedInSponsor],
          async (_tx, results) => {
            const len = results.rows.length;
            let allWorkOrderTypesArr = [];
            for (let i = 0; i < len; i++) {
              allWorkOrderTypesArr.push(results.rows.item(i));
            }
            await allWorkOrderTypesAssignArr(allWorkOrderTypesArr);
            allWorkOrderTypesArr = allWorkOrderTypesArr?.sort((a, b) =>
              a?.work_order_type_code
                ?.trim()
                .localeCompare(b?.work_order_type_code?.trim()),
            );
            resolve(allWorkOrderTypesArr);
          },
          error => {
            reject(error);
          },
        );
      });
    });

    return allWorkOrderTypes;
  } catch (error) {
    throw error;
  }
};
