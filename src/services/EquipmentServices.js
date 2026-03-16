import RNFetchBlob from 'rn-fetch-blob';
import {v4 as uuidv4} from 'uuid';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  ninePackUrl,
  TOKEN,
  action,
  equipement_type,
  manufacture_type,
  referenceType,
  notesTagsTypes,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';
import NetInfo from '@react-native-community/netinfo';
import {
  getEquipmentById,
  insertEquipment,
  updateEquipment,
} from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import db from '../sqlDatabase/SqliteMainDb';
import {
  UpdateTransactionIdInUUID,
  UpdateTransactionInUUID,
  UpdateTransactionInUUIDForWOEquipment,
  addTransactionInUUID,
} from './uuidOperations';
import {
  UpdateTransactionFun,
  getTransactionIdFun,
  insertTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';

import Strings from '../utils/Strings';
import Environment from '../config/Environment';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import DeviceInfo from 'react-native-device-info';
import {generateUuidGlobal, generateUuiduuidv4, generateUuidV32} from './Uuid';
import {Alert} from 'react-native';
import {MathTruncHandler, MathTruncStringHandler} from '../components/MathTruncHandler';
import { useLoginDetailsStore } from '../store/globalStore';

export const addEquipmentFun = async (
  technician,
  workorder,
  workOrderWorkflowid,
  inpObj,
) => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    let res = {};

    await addTransactionInUUID(
      inpObj,
      isConnected ? inpObj?.uuid_id : inpObj?.equipment_id,
    );

    const token = await getUserFromStorageAsync(TOKEN);
    let onlineInpObj = {...inpObj};
    const {equipmentAdditionalField, ...rest} = onlineInpObj;
    const additionalFieldsObj = inpObj?.equipmentAdditionalField?.reduce(
      (acc, field) => {
        acc[field?.master_field] = field?.value || '';
        return acc;
      },
      {},
    );

    const updatedRest = {...rest, ...additionalFieldsObj};

    let obj = {
      device_local_db_id: 2, //client side transaction id
      device_id: referenceType?.device_id,
      action: action?.POST,
      uuid: isConnected ? updatedRest?.uuid_id : inpObj?.equipment_id,
      reference_type: referenceType?.EQUIPMENT,
      data: updatedRest,
    };

    const requestUrl = `${
      Environment.ninePackUrl
    }/equipment/trans/add/${technician}/${MathTruncStringHandler(
      workorder,
    )}/${workOrderWorkflowid}`;

    await insertTransactionFun(
      'equipment',
      inpObj.type === 'Add' ? 'Add' : 'Edit',
      0, //TODO: index id must  decide based on future requirement
      false,
      isConnected ? updatedRest?.uuid_id : inpObj?.equipment_id, // Client-UUID
      requestUrl,
      obj,
      isConnected,
    );

    // Fetch TransactionId from DB
    const transId = await getTransactionIdFun(obj.uuid);

    obj.device_local_db_id = transId[0].transaction_id;
    if (isConnected) {
      try {
        const response = await fetch(requestUrl, {
          method: APIMETHODS.POST,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },
          body: JSON.stringify(obj),
        });
        const resJson = await response.json();
        const isSuccess = resJson?.data?.success;

        if (isSuccess) {
          await UpdateTransactionFun(
            resJson?.data?.data != null,
            resJson?.data?.data?.equipmentResponse?.equipment_id ?? 0,
            obj.uuid,
            resJson?.data?.data?.equipmentResponse
              ? JSON.stringify(resJson?.data?.data?.equipmentResponse)
              : null,
          );

          // Update Server UUID details based on Client UUID
          await UpdateTransactionInUUID(
            resJson?.data?.data,
            transId[0].transaction_id,
            obj.uuid,
          );
        } else if (isSuccess === false) {
          await UpdateTransactionFun(
            resJson?.data != null,
            typeof resJson?.data?.reason === 'string' ? 1 : 0,
            obj.uuid,
            resJson?.data ? JSON.stringify(resJson?.data) : null,
          );
        } else {
          Alert.alert('addEquipmentFun API call failed');
        }
        res = resJson;
      } catch (err) {
        Alert.alert('Network Error', err.message || 'Unexpected end of stream');
      }
    } else {
      // Update Client TransactionId based on Client UUID
      await UpdateTransactionIdInUUID(
        transId[0].transaction_id, // Client-TransactionId
        obj.uuid,
      );
    }
    const getEquipType = key => {
      return equipement_type.find(item => item.equipment_code === key);
    };
    const getManufType = key => {
      return manufacture_type.find(item => item.manufacturer_id === key);
    };
    if (res?.data?.success === false) {
      return {
        success: false,
        reason: res?.data?.reason,
      };
    }
    const {equipmentResponse} = res?.data?.data || {};
    const {
      uuid_id,
      customer_id,
      equipment_type,
      location,
      manufacturer_id,
      manufacturer_code,
      model_number,
      note,
      sequence_id,
      serial_number,
      install_date,
      warranty_date,
      active,
      unit_reference,
      equipment_id,
    } = inpObj || {};

    const offlineinpObj = {
      equipment_id: equipmentResponse?.equipment_id
        ? equipmentResponse?.equipment_id
        : equipment_id,
      customer_id: equipmentResponse?.customer_id || customer_id,
      equipment_type: equipmentResponse?.equipment_type || equipment_type,
      location: equipmentResponse?.location || location,
      manufacturer_id: equipmentResponse?.manufacturer_id || manufacturer_id,
      manufacturer_code:
        equipmentResponse?.manufacturer_code || manufacturer_code,
      model_number: equipmentResponse?.model_number || model_number,
      note,
      sequence_id: equipmentResponse?.sequence_id || sequence_id,
      serial_number: equipmentResponse?.serial_number || serial_number,
      installed_date: equipmentResponse?.install_date || install_date,
      warranty_date: equipmentResponse?.warranty_date || warranty_date,
      active: equipmentResponse?.active || active,
      unit_reference: equipmentResponse?.unit_reference || unit_reference,
      equip_name: getEquipType(equipment_type)?.equipment_code,
      manufacture: getManufType(manufacturer_id)?.manufacturer_code,
      additionalFieldsObj,
      uuid_id: isConnected ? uuid_id : equipment_id,
    };
    // Check if equipment exists locally before deciding to update
    const existingEquipment = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM equipment WHERE equipment_id = ? AND customer_id = ?',
          [offlineinpObj.equipment_id, MathTruncHandler(inpObj?.customer_id)],
          (_tx, results) => {
            resolve(results.rows.length > 0);
          },
          error => {
            resolve(false);
          }
        );
      });
    });
    if (!existingEquipment || inpObj?.type === 'Add') {
      const resp = await insertEquipment(
        offlineinpObj,
        transId,
        technician,
        workorder,
        workOrderWorkflowid,
      );
      return resp;
    } else {
      // Already exists, update instead
      const resp = await updateEquipment(
        offlineinpObj,
        technician,
        workorder,
        workOrderWorkflowid,
      );
      return resp;
    }
    // Resolve with the result
  } catch (error) {
    throw error;
  }
};

export const equipAdditionalFieldFun = async () => {
  const sponsor_id =  useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor WHERE sponsor_id =?',
          [sponsor_id],
          async (_tx, result) => {
            const sponsorArray = [];
            for (let i = 0; i < result.rows.length; i++) {
              sponsorArray.push(result.rows.item(i));
            }
            let AdditionalFields = sponsorArray[0]?.equipment_preferences;
            let n = [];
            const dataArray = JSON.parse(AdditionalFields);

            dataArray.forEach(field => {
              n.push({
                field_id: field.field_id,
                control_type: field.control_type,
                name: field.name,
                value: '',
                required: field.required,
                order: field.order,
                active: field.active,
                browse: field.browse,
                browsecheck: field.browsecheck,
                packcolumn: field.packcolumn,
              });
            });
            resolve(n);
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

export const equipmentDelete = async (eqid, woid, wowfid) => {
    const isConnected = await InternetConnectionCheck();
  const uuidNo = await generateUuidGlobal();
  const requestUrl =
    Environment.ninePackUrl + `/equipment/delete/${MathTruncHandler(eqid)}/${uuidNo}?workorder_id=${MathTruncHandler(woid)}&workorderworkflow_id=${wowfid}`;

  await addTransactionInUUID('', uuidNo);
  await insertTransactionFun(
    'Equipment Delete',
    'Delete',
    eqid,
    false,
    uuidNo,
    requestUrl,
    { Equipment: `Delete${eqid}` },
    isConnected,
  );
  if (isConnected) {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.DELETE, requestUrl, headers)
      .then(resp => resp.json())
      .then(async resJson => {
          if (resJson?.success) {
            await UpdateTransactionFun(
              isConnected,
              eqid,
              uuidNo,
              JSON.stringify(resJson),
            );
          }
          return resJson;
        })
      .catch(_err => {});
  }
};

// export const updateWoWfEquipment = async request_body => {
//   try {
//     const token = await getUserFromStorageAsync(TOKEN);
//     const res = await RNFetchBlob.config({
//       trusty: true,
//     })
//       .fetch(
//         APIMETHODS.PUT,
//         Environment.ninePackUrl +
//           `/equipment/equipments/upDateworkflowEquipment`,
//         {
//           'Content-Type': CONTENT_TYPE,
//           Accept: ACCEPT,
//           Authorization: `Bearer ${token}`,
//         },
//         JSON.stringify(request_body),
//       )
//       .then(resp => resp.json())
//       .then(resJson => {
//         return resJson;
//       })
//       .catch(_err => {});
//     return res;
//   } catch (error) {}
// };

export const updateWoWfEquipment = async inputObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const uuidNo = await generateUuiduuidv4();
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    addTransactionInUUID(inputObj, uuidNo);
    const requestUrl =
      Environment.ninePackUrl + `/equipment/equipments/upDateworkflowEquipment`;
    insertTransactionFun(
      'updateWoWfEquipment',
      'Put',
      0, // Zero
      isConnected,
      isConnected ? uuidNo : inputObj?.equipmentid, // Client-UUID
      requestUrl,
      inputObj,
      isConnected,
    );

    const transId = await getTransactionIdFun(uuidNo);

    UpdateTransactionIdInUUID(
      transId[0].transaction_id, // Client-TransactionId
      uuidNo,
    );
    if (isConnected) {
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.PUT,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${token}`,
          },
          JSON.stringify(inputObj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson?.success === true) {
            await UpdateTransactionFun(
              isConnected ? true : false,
              0, // zero
              uuidNo, // Client-TransactionId
              resJson ? JSON.stringify(resJson) : null,
            );
          }
          return resJson;
        })
        .catch(_err => { });
      return res;
    } else {
      return {};
    }
  } catch (error) {}
};

export const handleBulkEquipmentSaveDelete = async (
  action,
  uuidNo,
  woId,
  eqipIds,
  interfacenumber,
) => {
  try {
    let res = {};
    const deviceToken = await DeviceInfo.getUniqueId();
    const token = await getUserFromStorageAsync(TOKEN);
    const requestUrl = `${Environment.ninePackUrl}/equipment/equipmentsinsertanddelete`;
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const obj = {
      device_local_db_id: 2,
      device_id: 1,
      action: action === 'Add' ? 'post' : 'delete',
      uuid: uuidNo,
      reference_type: notesTagsTypes.equipment,
      work_order_id: MathTruncHandler(woId),
      equipments: eqipIds,
    };

    const request_body = {
      sponsor_id: loggedInSponsor,
      interface_number: interfacenumber,
    };

    await addTransactionInUUID(request_body, uuidNo);

    await insertTransactionFun(
      'work_order_equipment',
      action === 'Add' ? 'Add' : 'Delete',
      0, //TODO: index id must  decide based on future requirement
      false,
      uuidNo, // Client-UUID
      requestUrl,
      obj,
      isConnected,
    );

    const transId = await getTransactionIdFun(uuidNo);
    await UpdateTransactionIdInUUID(
      transId[0].transaction_id, // Client-TransactionId
      uuidNo,
    );

    if (isConnected) {
      res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.POST,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${token}`,
          },

          JSON.stringify(obj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (
            resJson?.success === true &&
            resJson?.data === 'Deleted successfully'
          ) {
            await UpdateTransactionFun(
              isConnected ? true : false,
              null, // zero
              uuidNo, // Client-TransactionId
              JSON.stringify({
                equipmentsinsertanddelete: 'Deleted successfully',
              }),
            );
          } else if (resJson?.success === true) {
            await UpdateTransactionFun(
              isConnected ? true : false,
              resJson?.data?.workOrderEquipment[0] != null &&
                resJson?.data?.workOrderEquipment[0]?.work_order_equipment_id !=
                  null
                ? Number(
                    resJson?.data?.workOrderEquipment[0]
                      ?.work_order_equipment_id,
                  )
                : 0, // zero
              uuidNo, // Client-TransactionId
              resJson?.data ? JSON.stringify(resJson?.data) : null,
            );

            await UpdateTransactionInUUIDForWOEquipment(
              resJson?.data?.uuidEntries,
              transId[0].transaction_id, // Client-TransactionId
              uuidNo,
            );
          } else {
          }
          return resJson;
        })
        .catch(_err => {});
    }
  } catch (error) {}
};

const generateUuid = () => {
  return uuidv4().replace(/-/g, '');
};

export const handleBulkEquipmentSaveDeleteOfline = async (
  action,
  uuid,
  woId,
  eqipIds,
  interfacenumber,
) => {
  if (!Array.isArray(eqipIds)) {
    try {
      eqipIds = JSON.parse(eqipIds);
    } catch (e) {
      console.warn('⚠️ eqipIds is not an array and cannot be parsed:', eqipIds);
      return;
    }
  }

  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const loggedInSponsor =  useLoginDetailsStore.getState()?.[Strings.SPONSOR]
    const requestUrl = `${Environment.ninePackUrl}/equipment/equipmentsinsertanddelete`;

    // Run all operations in parallel using map + Promise.all
    await Promise.all(
      eqipIds.map(async equipmentId => {
        const uuidNo = await generateUuid();

        const request_body = {
          sponsor_id: loggedInSponsor,
          interface_number: interfacenumber,
        };

        await addTransactionInUUID(request_body, uuidNo);

        const obj = {
          device_local_db_id: 2,
          device_id: 1,
          action: action === 'Add' ? 'post' : 'delete',
          uuid: uuidNo,
          reference_type: notesTagsTypes.equipment,
          work_order_id: woId,
          equipments: [equipmentId], // single equipment
        };

        await insertTransactionFun(
          'work_order_equipment',
          action === 'Add' ? 'Add' : 'Delete',
          0,
          false,
          uuidNo,
          requestUrl,
          obj,
          isConnected,
        );

        const transId = await getTransactionIdFun(uuidNo);
        await UpdateTransactionIdInUUID(transId[0].transaction_id, uuidNo);
      }),
    );
  } catch (error) {}
};

export const getEqptManualsAsync = async (manufacturecode, modalnumber, alt_mfg, manualPageNo) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.middleWareUrl +
        `/Manuals/ManualsSearch?modelCode=${modalnumber}&manufacturerName=${manufacturecode}&alt_mfg=${alt_mfg}&page=${manualPageNo}&count=${100}`,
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
  } catch (error) {
    throw error;
  }
};

export const getEqptManualsBase64 = async (manufacturecode, modalnumber, path, manualPageNo) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.middleWareUrl +
        `/Manuals/GetModelsBytes?path=${path}`,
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
  } catch (error) {
    throw error;
  }
};

export const getViewEqptManualsAsync = async (
  manualCode,
  manualName,
  manufCode,
) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.middleWareUrl +
        `/Manuals/ManualsDocument?manualCode=${manualCode}&manualName=${manualName}&manufacturerCode=${manufCode}`,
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
  } catch (error) {
    throw error;
  }
};

export const getManualCountAsync = async (manufacturecode, modalnumber) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.middleWareUrl +
        `/Manuals/ManualsCount?modelCode=${modalnumber}&manufacturerCode=${manufacturecode}`,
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
  } catch (error) {
    throw error;
  }
};

export const getCustomerEquipmentCount = custId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT COUNT(*) as count FROM equipment WHERE customer_id = ?',
        [custId],
        (_, results) => {
          if (results.rows.length > 0) {
            const equipmentCount = results.rows.item(0).count;
            resolve(equipmentCount);
          } else {
            resolve(0);
          }
        },
        (_, error) => {
          console.error('Error executing query:', error);
        },
      );
    });
  });
};

export const getEquipmentModelNumers = async url => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const response = await fetch(
      Environment.middleWareUrl + url,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${token}`,
        },
      },
    );

    // Read raw text FIRST
    const rawText = await response.text();

    // Handle empty or no-content responses
    if (!rawText || !rawText.trim()) {
      return [];
    }

    // Optional: handle non-2xx responses
    if (!response.ok) {
      console.error('API error:', response.status, rawText);
      return [];
    }

    try {
      return JSON.parse(rawText);
    } catch (parseError) {
      console.error('Invalid JSON from getEquipmentModelNumers:', rawText);
      return [];
    }
  } catch (error) {
    console.error('getEquipmentModelNumers failed:', error);
    return [];
  }
};

export const getEquipmentTypesAndManufacturers = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const url = `/Manuals/GetActiveBrandsAndEquipTypes`
    const response = await fetch(
      Environment.middleWareUrl + url,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${token}`,
        },
      },
    );

    // Read raw text FIRST
    const rawText = await response.text();

    // Handle empty or no-content responses
    if (!rawText || !rawText.trim()) {
      return [];
    }

    // Optional: handle non-2xx responses
    if (!response.ok) {
      console.error('API error:', response.status, rawText);
      return [];
    }

    try {
      return JSON.parse(rawText);
    } catch (parseError) {
      console.error('Invalid JSON from getEquipmentModelNumers:', rawText);
      return [];
    }
  } catch (error) {
    console.error('getEquipmentModelNumers failed:', error);
    return [];
  }
};

export const getManfAndEquipTypesFromDb = async () => {
  try {
    const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

    if (!sponsorId) {
      return { equipTypes: [], manufacturers: [] };
    }

    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        let equipTypes = [];
        let manufacturers = [];

        const equipTypesPromise = new Promise((res, rej) => {
          tx.executeSql(
            `SELECT * FROM equipment_type WHERE sponsor_id = ?`,
            [sponsorId],
            (_, result) => {
              for (let i = 0; i < result.rows.length; i++) {
                equipTypes.push(result.rows.item(i));
              }
              res();
            },
            (_, error) => rej(error),
          );
        });

        const manufacturersPromise = new Promise((res, rej) => {
          tx.executeSql(
            `SELECT * FROM manufacturer WHERE sponsor_id = ?`,
            [sponsorId],
            (_, result) => {
              for (let i = 0; i < result.rows.length; i++) {
                manufacturers.push(result.rows.item(i));
              }
              res();
            },
            (_, error) => rej(error),
          );
        });

        Promise.all([equipTypesPromise, manufacturersPromise])
          .then(() => {
            resolve({
              equipTypes: equipTypes
                .filter(it => it?.equipment_code?.trim())
                .sort((a, b) =>
                  a.equipment_code.localeCompare(b.equipment_code),
                ),
              manufacturers: manufacturers
                .filter(it => it?.manufacturer_code?.trim())
                .sort((a, b) =>
                  a.manufacturer_code.localeCompare(b.manufacturer_code),
                ),
            });
          })
          .catch(reject);
      });
    });
  } catch (e) {
    console.error('getManfAndEquipTypesFromDb failed:', e);
    return { equipTypes: [], manufacturers: [] };
  }
};

export const getEquipmentAddPreferencesBasedOnEquipType = async equipCode => {
  try {
    const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    if (!sponsorId) return [];

    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT equipment_preferences 
           FROM equipment_type 
           WHERE equipment_code = ? AND sponsor_id = ?`,
          [equipCode, sponsorId],
          (_, result) => {
            if (result.rows.length > 0) {
              const additionalFields = JSON.parse(result?.rows?.item(0)?.equipment_preferences)
              resolve(additionalFields);
            } else {
              resolve([]);
            }
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  } catch (e) {
    console.error('getEquipmentAddPreferencesBasedOnEquipType failed:', e);
    return [];
  }
};


