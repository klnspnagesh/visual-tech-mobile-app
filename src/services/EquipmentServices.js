import ReactNativeBlobUtil from 'react-native-blob-util';
import {v4 as uuidv4} from 'uuid';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  action,
  equipement_type,
  manufacture_type,
  referenceType,
  notesTagsTypes,
  tableName,
  transactionType,
} from '../utils/constants';
import NetInfo from '@react-native-community/netinfo';
import {
  deleteEquipmentByIdLocal,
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
  insertTransactionFromObject,
  priorityValc,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';

import Strings from '../utils/Strings';
import Environment from '../config/Environment';
import {getVendorPrefix} from './WarrantyService';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import DeviceInfo from 'react-native-device-info';
import {generateUuidGlobal, generateUuiduuidv4, generateUuidV32} from './Uuid';
import {Alert} from 'react-native';
import {MathTruncHandler, MathTruncStringHandler} from '../components/MathTruncHandler';
import { getToken, useLoginDetailsStore } from '../store/globalStore';
import { createWorkflowEquipFun, deleteWorkflowEquipFun, uncheckCreateEquipmentStep } from '../screens/equipment/workflows/workflowEquipUtils';
import { getUUidBasedOnId } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';

export const addEquipmentFun = async (
  technician,
  workorder,
  workOrderWorkflowid,
  inpObj,
) => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    let res = {};
    if(!isConnected && inpObj.type === 'Add'){
      inpObj = {...inpObj, equipment_id: inpObj?.uuid_id}
    }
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

    let activeUuid = inpObj?.uuid_id;
    const actionType = inpObj.type === 'Add' ? 'Add' : 'Edit'
    if(inpObj.type != 'Add'){
      activeUuid = await getUUidBasedOnId('equipment', 'equipment_id', inpObj?.equipment_id);
    }

    let obj = {
      device_local_db_id: 0, //client side transaction id
      device_id: referenceType?.device_id,
      action: action?.POST,
      uuid: activeUuid,
      reference_type: referenceType?.EQUIPMENT,
      data: updatedRest,
    };

    const requestUrl = `${
      Environment.ninePackUrl
    }/equipment/trans/add/${technician}/${MathTruncStringHandler(
      workorder,
    )}/${workOrderWorkflowid}`;

    const transaction_object = {
      table_name: tableName?.equipment,
      transaction_type: actionType,
      server_sync: false,
      client_id: activeUuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(obj),
      priority: priorityValc(actionType),
    }

    // Fetch TransactionId from DB
    let transactionResultId;
    if (isConnected) {
      try {
        const response = await fetch(requestUrl, {
          method: APIMETHODS.POST,
          headers: {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
          },
          body: JSON.stringify(obj),
        });
        const resJson = await response.json();
        const isSuccess = resJson?.data?.success;

        if (isSuccess) {
          transactionResultId = await insertTransactionFromObject(
            {
              ...transaction_object,
              server_transaction_id: resJson?.data?.data?.mobileTranslog?.transaction_id,
              server_sync: true,
              server_id: resJson?.data?.data?.equipmentResponse?.equipment_id,
              interface_number: resJson?.data?.data?.equipmentResponse?.interface_number,
            },
            resJson?.data?.data?.uuidResponse
          )
        } else if (isSuccess === false) {
          transactionResultId = await insertTransactionFromObject(transaction_object, null)
        } else {
          Alert.alert('addEquipmentFun API call failed');
        }
        res = resJson;
      } catch (err) {
        Alert.alert('Network Error', err.message || 'Unexpected end of stream');
      }
    } else {
      transactionResultId = await insertTransactionFromObject(transaction_object, null)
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
    const offline_created_date = new Date().toISOString();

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
      uuid_id: activeUuid,
      interface_number: equipmentResponse?.interface_number,
      created_date: equipmentResponse?.created_date || offline_created_date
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
        transactionResultId,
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


export const equipmentDelete = async (eqid, woid, wowfid) => {
    const isConnected = await InternetConnectionCheck();
  const uuidNo = await generateUuidGlobal();
  const requestUrl =
    Environment.ninePackUrl + `/equipment/delete/${MathTruncHandler(eqid)}/${uuidNo}?workorder_id=${MathTruncHandler(woid)}&workorderworkflow_id=${wowfid}`;
  
  const actionType = transactionType.TYPE_DELETE
  const transactionData = { Equipment: `Delete${eqid}` }
  const transaction_object = {
    table_name: tableName?.TYPE_DELETE_EQUIPMENT,
    transaction_type: actionType,
    server_sync: false,
    client_id: uuidNo,
    request_uri: requestUrl,
    transaction_data: JSON.stringify(transactionData),
    priority: priorityValc(actionType),
  }
  if (isConnected) {
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    };
    await ReactNativeBlobUtil.fetch(APIMETHODS.DELETE, requestUrl, headers)
      .then(resp => resp.json())
      .then(async resJson => {
          if (resJson?.success) {
            await insertTransactionFromObject({
              ...transaction_object,
              server_sync: true,
              transaction_data: JSON.stringify(resJson)
            }, null, isConnected);
          } else {
            insertTransactionFromObject(transaction_object, null, isConnected);
          }
          return resJson;
        })
      .catch(_err => {});
  } else {
    insertTransactionFromObject(transaction_object, null, isConnected);
  }
};



export const updateWoWfEquipment = async inputObj => {
  try {
    const uuidNo = await generateUuiduuidv4();
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const requestUrl =
      Environment.ninePackUrl + `/equipment/equipments/upDateworkflowEquipment`;
    const actionType = transactionType.TYPE_PUT
    const transaction_object = {
      table_name: tableName?.update_workorder_workflow_equipment,
      transaction_type: actionType,
      server_sync: false,
      client_id: inputObj?.uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(inputObj),
      priority: priorityValc(actionType),
    }
    if (isConnected) {
      const res = await ReactNativeBlobUtil.fetch(
          APIMETHODS.PUT,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${getToken()}`,
          },
          JSON.stringify(inputObj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson?.success === true) {
            await insertTransactionFromObject({
              ...transaction_object,
              server_sync: true,
              server_id: inputObj?.equipmentid,
              transaction_data: JSON.stringify(resJson)
            }, null, isConnected);
          } else {
            insertTransactionFromObject(transaction_object, null, isConnected);
          }
          return resJson;
        })
        .catch(_err => { });
      return res;
    } else {
      insertTransactionFromObject(transaction_object, null, isConnected);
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
    const requestUrl = `${Environment.ninePackUrl}/equipment/equipmentsinsertanddelete`;
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const addAction = action === 'Add'
    const obj = {
      device_local_db_id: 2,
      device_id: 1,
      action: addAction ? 'post' : 'delete',
      uuid: uuidNo,
      reference_type: notesTagsTypes.equipment,
      work_order_id: MathTruncHandler(woId),
      equipments: eqipIds,
    };

    const actionType = addAction ? action : transactionType.TYPE_DELETE
    const transaction_object = {
        table_name: tableName?.work_order_equipment,
        transaction_type: actionType,
        server_sync: false,
        client_id: uuidNo,
        request_uri: requestUrl,
        transaction_data: JSON.stringify(obj),
        priority: priorityValc(actionType),
      }

    if (isConnected) {
      await ReactNativeBlobUtil.fetch(
          APIMETHODS.POST,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `${BEARER_VALUE} ${getToken()}`,
          },

          JSON.stringify(obj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (
            resJson?.success === true &&
            resJson?.data?.message === 'Deleted successfully'
          ) {
            insertTransactionFromObject({
          ...transaction_object,
          server_sync: true,
          transaction_data: JSON.stringify(resJson?.data)
        }, null, isConnected);
          } else if (resJson?.success === true) {
            for (let i = 0; i < resJson?.data?.workOrderEquipment?.length;  i++) {
              insertTransactionFromObject({
                ...transaction_object,
                server_transaction_id: resJson?.data?.mobileTransLog[i]?.transaction_id,
                server_sync: true,
                server_id: resJson?.data?.workOrderEquipment[i]?.work_order_equipment_id,
              }, null, isConnected);
            }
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
    const requestUrl = `${Environment.ninePackUrl}/equipment/equipmentsinsertanddelete`;

    // Run all operations in parallel using map + Promise.all
    await Promise.all(
      eqipIds.map(async equipmentId => {
        const uuidNo = await generateUuid();

        const addAction = action === 'Add'
        const actionType = addAction ? action : transactionType.TYPE_DELETE
        const obj = {
          device_local_db_id: 2,
          device_id: 1,
          action: addAction ? 'post' : 'delete',
          uuid: uuidNo,
          reference_type: notesTagsTypes.equipment,
          work_order_id: woId,
          equipments: [equipmentId], // single equipment
        };
        const transaction_object = {
          table_name: tableName?.work_order_equipment,
          transaction_type: actionType,
          server_sync: false,
          client_id: uuidNo,
          request_uri: requestUrl,
          transaction_data: JSON.stringify(obj),
          priority: priorityValc(actionType),
        }
      insertTransactionFromObject(transaction_object, null, isConnected);
      }),
    );
  } catch (error) {}
};

export const getEqptManualsAsync = async (manufacturecode, modalnumber, alt_mfg, manualPageNo) => {
  try {
    const response = await fetch(
      Environment.middleWareUrl +
        `/Manuals/ManualsSearch?modelCode=${modalnumber}&manufacturerName=${manufacturecode}&alt_mfg=${alt_mfg}&page=${manualPageNo}&count=${100}`,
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
  } catch (error) {
    throw error;
  }
};

export const getEqptManualsBase64 = async (manufacturecode, modalnumber, path, manualPageNo) => {
  try {
    const response = await fetch(
      Environment.middleWareUrl +
        `/Manuals/GetModelsBytes?path=${path}`,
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
    const response = await fetch(
      Environment.middleWareUrl +
        `/Manuals/ManualsDocument?manualCode=${manualCode}&manualName=${manualName}&manufacturerCode=${manufCode}`,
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
  } catch (error) {
    throw error;
  }
};

export const getManualCountAsync = async (manufacturecode, modalnumber) => {
  try {
    const response = await fetch(
      Environment.middleWareUrl +
        `/Manuals/ManualsCount?modelCode=${modalnumber}&manufacturerCode=${manufacturecode}`,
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

    const response = await fetch(
      Environment.middleWareUrl + url,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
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
    const url = `/Manuals/GetActiveBrandsAndEquipTypes`
    const response = await fetch(
      Environment.middleWareUrl + url,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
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

export const updateWorkorderflowEquipment = async (
  item,
  woWfId,
  sono,
) => {
    const userId =  useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // 1. UPDATE workflow
      tx.executeSql(
        `UPDATE work_order_workflow
         SET equipment_id = ?
         WHERE work_order_workflow_id = ?`,
        [MathTruncStringHandler(item?.equipment_id), MathTruncStringHandler(woWfId)],
        (tx, updateResults) => {
          if (updateResults.rowsAffected > 0) {
            // 2. CHECK if equipment already exists
            tx.executeSql(
              `SELECT * FROM work_order_equipment
               WHERE equipment_id = ? AND work_order_id = ?`,
              [
                MathTruncStringHandler(item?.equipment_id),
                MathTruncStringHandler(sono),
              ],
              (tx, selectResults) => {
                // 3. INSERT if not exists
                if (selectResults.rows.length <= 0) {
                  tx.executeSql(
                    `INSERT INTO work_order_equipment
                     (equipment_id, work_order_id, sponsor_id, created_date, modified_date, created_by, modified_by)
                     VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [
                      item?.equipment_id,
                      MathTruncStringHandler(sono),
                      item?.sponsor_id,
                      item?.created_date || '',
                      '',
                      userId,
                      0,
                    ],
                    () => resolve(),
                    (tx, error) => reject(error),
                  );
                } else {
                  resolve();
                }
              },
              (tx, error) => reject(error),
            );

          } else {
            resolve(); // nothing updated
          }
        },
        (tx, error) => reject(error),
      );
    });
  });
};

export const updateEquipmentForExistedWorkorderWorkflows = async (allWorkflows, sono, assignmentId, custNo) => {
  // const hasWorkorderWorkflowId = allWorkflows?.some(wf => wf?.work_order_workflow_id)
  // if(!hasWorkorderWorkflowId) return;
  try {
    allWorkflows?.map(async (workflow) => {
      if (workflow?.work_order_workflow_id) {

        if (workflow?.selected_equipment?.equipment_id && workflow?.equipmentResultValue !== workflow?.selected_equipment?.equipment_id) {
          const uuidNo = await generateUuiduuidv4();
          const request_body = {
            device_local_db_id: 0,
            device_id: '',
            action: APIMETHODS.PUT,
            uuid: uuidNo,
            work_order_id: MathTruncStringHandler(sono),
            work_order_woworkflowid: MathTruncStringHandler(workflow?.work_order_workflow_id),
            equipmentid: MathTruncStringHandler(workflow?.selected_equipment?.equipment_id),
            reference_type: notesTagsTypes.work_order_work_flow,
          };
          updateWoWfEquipment(request_body);
          await updateWorkorderflowEquipment(
            workflow?.selected_equipment,
            workflow?.work_order_workflow_id,
            sono
          );
          await createWorkflowEquipFun(
            MathTruncStringHandler(workflow?.work_order_workflow_id),
            workflow?.selected_equipment,
            sono,
            assignmentId
          );

        } else if (workflow?.equipmentResultValue && !workflow?.selected_equipment?.equipment_id) {
          await equipmentDelete(
            workflow?.equipmentResultValue,
            sono,
            workflow?.work_order_workflow_id,
          );
          await deleteWorkflowEquipFun(
            MathTruncStringHandler(workflow?.equipmentResultValue),
            workflow?.work_order_workflow_id,
            sono,
            assignmentId
          );
          await uncheckCreateEquipmentStep(workflow?.work_order_workflow_id, sono, assignmentId);
          await deleteEquipmentByIdLocal(
            String(workflow?.equipmentResultValue),
            workflow?.work_order_workflow_id,
            [workflow?.work_order_workflow_id],
            sono,
            custNo,
          );
        }
      }
    })
  } catch (err) {

  }
}

export const addEquipmentForNewWorkorderWorkflows = async (allWorkflows, workflow_response, sono, assignmentId) => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  try {
    allWorkflows?.map(async (workflow) => {
      if (!workflow?.work_order_workflow_id) {
        if (isConnected) {
          const matchedWorkflow = workflow_response?.workflow?.workflowData.find((item) =>
            workflow?.line_number == item?.WoWorkflow?.line_number &&
            workflow?.workflow_id == item?.WoWorkflow?.workflow_id &&
            Object.keys(workflow?.selected_equipment || {}).length > 0
          )
          if (matchedWorkflow) {
            await processEquipmentForMatchedWorkflow(
              matchedWorkflow.WoWorkflow?.work_order_workflow_id,
              workflow?.selected_equipment,
              sono,
              assignmentId
            );
          }
        } else {
          if (workflow?.uuid_id && Object.keys(workflow?.selected_equipment || {}).length > 0) {
            await processEquipmentForMatchedWorkflow(
              workflow?.uuid_id,
              workflow?.selected_equipment,
              sono,
              assignmentId
            );
          }
        }
      }
    })
  } catch (err) {

  }
}

export const processEquipmentForMatchedWorkflow = async (woWorkflowId, selectedEquipment, sono, assignmentId) => {
  const uuidNo = await generateUuiduuidv4();
  const request_body = {
    device_local_db_id: 0,
    device_id: '',
    action: APIMETHODS.PUT,
    uuid: uuidNo,
    work_order_id: MathTruncStringHandler(sono),
    work_order_woworkflowid: MathTruncStringHandler(woWorkflowId),
    equipmentid: MathTruncStringHandler(selectedEquipment?.equipment_id),
    reference_type: notesTagsTypes.work_order_work_flow,
  };
  updateWoWfEquipment(request_body);
  await updateWorkorderflowEquipment(selectedEquipment, woWorkflowId, sono);
  await createWorkflowEquipFun(woWorkflowId, selectedEquipment, sono, assignmentId);
};

export const getWorkordersByEquipment = async ({ value, pageNo=1, pageSize=10, searchTerm}) => {
  try {

    const apiObj = searchTerm
      ? {
          InterfaceNumber: value,
          Search: searchTerm,
        }
      : {
          InterfaceNumber : value,
          pageNo: pageNo,
          pageSize: pageSize,
        };
    const response = await fetch(
      `${Environment.middleWareUrl}/CommonData/GetWorkordersByEquipment`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
        body: JSON.stringify(apiObj),
      },
    );
 
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to fetch customers: ${response.status} ${errorText}`,
      );
    }
    const resJson = await response.json();
    return resJson;
  } catch (error) {
    console.error('getAllEqptWorkOrders error:', error);
    throw error;
  }
};

// export const getEquipmentClaimsBySerialNumber = async serialNumber => {
//   try {
//     const baseUrl = Environment.middleWareUrl.replace(/\/api\/?$/, '');
//     const url = `${baseUrl}/claims/${serialNumber}`;
//     console.log('getEquipmentClaimsBySerialNumber URL:', url);

//     const response = await fetch(url, {
//       method: APIMETHODS.GET,
//       headers: {
//         'Content-Type': CONTENT_TYPE,
//         Accept: ACCEPT,
//         Authorization: `${BEARER_VALUE} ${getToken()}`,
//       },
//     });

//     if (!response.ok) {
//       throw new Error(`Failed to fetch claims: ${response.status}`);
//     }

//     const resJson = await response.json();
//     console.log('getEquipmentClaimsBySerialNumber response:', resJson);
//     return resJson;
//   } catch (error) {
//     console.error('getEquipmentClaimsBySerialNumber failed:', error);
//     throw error;
//   }
// };





export const getEquipmentClaimsBySerialNumber = async (serialNumber, warrantyName) => {
  try {
     const baseUrl = Environment.middleWareUrl
     const url = baseUrl + `${getVendorPrefix(warrantyName)}/claims/${serialNumber}`;
     console.log('getEquipmentClaimsBySerialNumber URL:', url);
    const response = await fetch(url,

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
      const errorText = await response.text();
      console.log(
        'getEquipmentClaimsBySerialNumber error response:',
        response.status,
        errorText,
      );
      throw new Error(
        `Failed to fetch claims: ${response.status} ${errorText}`,
      );
    }

    const resJson = await response.json();
    console.log('getEquipmentClaimsBySerialNumber response:', resJson);
    return resJson;
  } catch (error) {
    console.log('getEquipmentClaimsBySerialNumber failed:', error);
    throw error;
  }
};





export const getEquipInterfaceNumber = equipId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM equipment WHERE equipment_id = ?',
        [equipId],
        (_, results) => {
          if (results.rows.length > 0) {
            const equipment = results.rows.item(0);
            resolve(equipment);
          } else {
            resolve({});
          }
        },
        (_, error) => {
          console.error('Error executing query:', error);
        },
      );
    });
  });
};


export const getEqptReportsHistoryAsync = async (equipmentId, options = {}) => {
  const {
    type = 'initial',
    fromDate,
    toDate,
    specificDates = [],
    fromWo,
    toWo,
    specificWos = [],
  } = options;

  const eqId = MathTruncStringHandler(equipmentId);
  const toStr = d => {
    if (!(d instanceof Date)) return d || '';
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const today = new Date();
  const params = {equipmentId: eqId};

  switch (type) {
    case 'specificdate':
      params.specific_dates = specificDates.map(toStr).join(',');
      if (fromDate) params.from_date = toStr(fromDate);
      if (toDate) params.to_date = toStr(toDate);
      break;
    case 'daterange':
      if (fromDate) params.from_date = toStr(fromDate);
      if (toDate) params.to_date = toStr(toDate);
      break;
    case 'workorder':
      params.workorderIds = specificWos.map(w => String(w?.work_order_id ?? w)).join(',');
      break;
    case 'workorderrange':
      if (fromWo) params.from_workorder_id = fromWo;
      if (toWo) params.to_workorder_id = toWo;
      break;
    default:
      params.to_date = toStr(today);
      params.from_date = toStr(new Date(today.getFullYear() - 1, today.getMonth(), today.getDate()));
  }

  const query = new URLSearchParams(params).toString();
  const response = await fetch(
    `${Environment.middleWareUrl}/VTSWorkOrders/Equipment/History?${query}`,
    {
      method: APIMETHODS.GET,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${getToken()}`,
      },
    },
  );
  const x = await response.json();
  if (!response.ok) throw new Error('Failed to fetch reports');
  return x
};



