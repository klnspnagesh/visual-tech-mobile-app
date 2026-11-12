import {v4 as uuidv4} from 'uuid';
import {
  APIMETHODS,
  LINK_RELATION_BULK,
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
import sqliteDb from '../sqlDatabase/SqliteMainDb';
import {isEstimateParent, workflowDb} from '../screens/workflow/WorkflowParent';
import {saveEstimateEquipment} from './EstimateWorkflowSync';

// Workflow / work order equipment tables follow the active Workflows screen
// (work order or estimate, see WorkflowParent.js); other tables are unaffected.
const db = workflowDb(sqliteDb);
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
import { ninePackApi, middlewareApi } from './ApiClient';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import DeviceInfo from 'react-native-device-info';
import {generateUniqueUuid32, generateUuidGlobal, generateUuiduuidv4, generateUuidV32} from './Uuid';
import {Alert} from 'react-native';
import {MathTruncHandler, MathTruncStringHandler} from '../components/MathTruncHandler';
import { useLoginDetailsStore } from '../store/globalStore';
import { createWorkflowEquipFun, deleteWorkflowEquipFun, uncheckCreateEquipmentStep } from '../screens/equipment/workflows/workflowEquipUtils';
import { getUUidBasedOnId } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {
  cancelQueuedLinkAdd,
  deleteLinkRelation,
  getMissingEquipmentIds,
  getNextLinkRelationId,
  getQueuedLinkAdd,
  hasPendingLinkRelationTransactions,
  isLinkPayloadReady,
  isPendingLinkRelationId,
  isServerLinkId,
  replaceLinkRelationsForSource,
  saveLinkRelation,
  updateLinkRelationRelatedId,
  updateQueuedLinkTransactionData,
} from '../sqlDatabase/LocalDbComponents/DbLinkRelation';
import { getCustOriginalEquip } from './AuthService';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {
  deleteLinkRelationsMissingFromServer,
  deleteReferenceRecordsMissingFromServer,
} from '../sqlDatabase/LocalDbComponents/DbSyncMaintenance';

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

    // Equipment created from an estimate workflow: the server must not link it to a work
    // order, so it goes up unlinked and is then linked with the estimate equipment save.
    const linkToEstimate = isEstimateParent();
    let obj = {
      device_local_db_id: 0, //client side transaction id
      device_id: "0",
      action: action?.POST,
      uuid: activeUuid,
      reference_type: referenceType?.EQUIPMENT,
      data: updatedRest,
      work_order_id: linkToEstimate ? 0 : MathTruncStringHandler(
      workorder ??  0),
      work_order_workflow_id: linkToEstimate ? 0 : MathTruncStringHandler(workOrderWorkflowid ?? 0),
    };

    const requestPath = `/CommonIntegrations/Equipment`;
    const requestUrl = Environment.middleWareUrl + requestPath;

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
        const response = await middlewareApi.post(requestPath, obj);
        const resJson = response.data;
        const isSuccess = resJson?.success;

        if (isSuccess) {
          transactionResultId = await insertTransactionFromObject(
            {
              ...transaction_object,
              server_transaction_id: resJson?.mobileTranslog?.[0]?.transaction_id,
              server_sync: true,
              server_id: resJson?.data?.equipment_id,
              interface_number: resJson?.data?.interface_number,
            },
            resJson?.uuidResponse
          )
          if (linkToEstimate && workorder && resJson?.data?.equipment_id) {
            await saveEstimateEquipment({
              estimateId: workorder,
              equipmentId: resJson.data.equipment_id,
              workflowId: Number(workOrderWorkflowid) > 0 ? workOrderWorkflowid : undefined,
            });
          }
        } else if (isSuccess === false) {
          transactionResultId = await insertTransactionFromObject(transaction_object, null)
        } else {
          Alert.alert('addEquipmentFun API call failed');
        }
        res = resJson;
      } catch (err) {
        await insertTransactionFromObject(transaction_object, null);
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
    if (res?.success === false) {
      return {
        success: false,
        reason: res?.reason,
      };
    }
    const equipmentResponse = res?.data;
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
  if (isEstimateParent()) {
    return saveEstimateEquipment({estimateId: woid, equipmentId: eqid, workflowId: wowfid, remove: true});
  }
    const isConnected = await InternetConnectionCheck();
  const uuidNo = await generateUuidGlobal();
  const requestPath = `/equipment/delete/${MathTruncHandler(eqid)}/${uuidNo}?workorder_id=${MathTruncHandler(woid)}&workorderworkflow_id=${wowfid}`;
  const requestUrl = Environment.ninePackUrl + requestPath;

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
    await ninePackApi.delete(requestPath)
      .then(resp => resp.data)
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
      .catch(async _err => {
        await insertTransactionFromObject(transaction_object, null, isConnected);
      });
  } else {
    insertTransactionFromObject(transaction_object, null, isConnected);
  }
};



export const updateWoWfEquipment = async inputObj => {
  if (isEstimateParent()) {
    return saveEstimateEquipment({
      estimateId: inputObj?.work_order_id,
      equipmentId: inputObj?.equipmentid,
      workflowId: inputObj?.work_order_woworkflowid,
    });
  }
  try {
    const uuidNo = await generateUuiduuidv4();
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const requestPath = `/equipment/equipments/upDateworkflowEquipment`;
    const requestUrl = Environment.ninePackUrl + requestPath;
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
      const res = await ninePackApi.put(requestPath, inputObj)
        .then(resp => resp.data)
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
        .catch(async _err => {
          await insertTransactionFromObject(transaction_object, null, isConnected);
        });
      return res;
    } else {
      insertTransactionFromObject(transaction_object, null, isConnected);
      return {};
    }
  } catch (error) {
    console.error('[EquipmentServices] updateWoWfEquipment failed:', error);
  }
};

export const handleBulkEquipmentSaveDelete = async (
  action,
  uuidNo,
  woId,
  eqipIds,
  interfacenumber,
) => {
  if (isEstimateParent()) {
    // Estimate equipment: one save per piece of equipment, online only (never queued)
    const ids = Array.isArray(eqipIds) ? eqipIds : [eqipIds];
    const results = await Promise.all(
      ids.filter(id => id != null).map(id =>
        saveEstimateEquipment({estimateId: woId, equipmentId: id, remove: action !== 'Add'}),
      ),
    );
    return {success: results.every(r => r.success)};
  }
  try {
    const requestPath = `/equipment/equipmentsinsertanddelete`;
    const requestUrl = `${Environment.ninePackUrl}${requestPath}`;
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
      await ninePackApi.post(requestPath, obj)
        .then(resp => resp.data)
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
                server_transaction_id: resJson?.data?.mobileTransLog?.[i]?.transaction_id,
                server_sync: true,
                server_id: resJson?.data?.workOrderEquipment[i]?.work_order_equipment_id,
              }, null, isConnected);
            }
          } else {
          }
          return resJson;
        })
        .catch(async _err => {
          await insertTransactionFromObject(transaction_object, null, isConnected);
        });
    }
  } catch (error) {
    console.error('[EquipmentServices] handleBulkEquipmentSaveDelete failed:', error);
  }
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
  if (isEstimateParent()) {
    // Estimate equipment: one save per piece of equipment, online only (never queued)
    const ids = Array.isArray(eqipIds) ? eqipIds : [eqipIds];
    const results = await Promise.all(
      ids.filter(id => id != null).map(id =>
        saveEstimateEquipment({estimateId: woId, equipmentId: id, remove: action !== 'Add'}),
      ),
    );
    return {success: results.every(r => r.success)};
  }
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
  } catch (error) {
    console.error('[EquipmentServices] handleBulkEquipmentSaveDeleteOfline failed:', error);
  }
};

export const getEqptManualsAsync = async (manufacturecode, modalnumber, alt_mfg, manualPageNo) => {
  try {
    const response = await middlewareApi.get(
      `/Manuals/ManualsSearch?modelCode=${modalnumber}&manufacturerName=${manufacturecode}&alt_mfg=${alt_mfg}&page=${manualPageNo}&count=${100}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getEqptManualsBase64 = async (manufacturecode, modalnumber, path, manualPageNo) => {
  try {
    const response = await middlewareApi.get(`/Manuals/GetModelsBytes?path=${path}`);
    return response.data;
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
    const response = await middlewareApi.get(
      `/Manuals/ManualsDocument?manualCode=${manualCode}&manualName=${manualName}&manufacturerCode=${manufCode}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getManualCountAsync = async (manufacturecode, modalnumber) => {
  try {
    const response = await middlewareApi.get(
      `/Manuals/ManualsCount?modelCode=${modalnumber}&manufacturerCode=${manufacturecode}`,
    );
    return response.data;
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

export const getEquipmentModelNumers = async (url, { reportError = false } = {}) => {
  try {
    const response = await middlewareApi.get(url);
    // Empty/no-content responses come back as '' from axios; non-2xx throws below.
    return response.data || [];
  } catch (error) {
    console.error('getEquipmentModelNumers failed:', error);
    return reportError ? null : [];
  }
};

export const getEquipmentTypesAndManufacturers = async () => {
  try {
    const url = `/Manuals/GetActiveBrandsAndEquipTypes`
    const response = await middlewareApi.get(url);
    // Empty/no-content responses come back as '' from axios; non-2xx throws below.
    return response.data || [];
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
  for (const workflow of allWorkflows ?? []) {
    try {
      if (workflow?.work_order_workflow_id) {

        if (workflow?.selected_equipment?.equipment_id && workflow?.equipmentResultValue !== workflow?.selected_equipment?.equipment_id) {
          const uuidNo = generateUniqueUuid32();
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

        } else if (workflow?.equipmentResultValue && workflow?.initialSelectedEquipId && !workflow?.selected_equipment?.equipment_id) {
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
    } catch (err) {

    }
  }
}

export const addEquipmentForNewWorkorderWorkflows = async (allWorkflows, workflow_response, sono, assignmentId) => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  for (const workflow of allWorkflows ?? []) {
    try {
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
    } catch (err) {

    }
  }
}

export const processEquipmentForMatchedWorkflow = async (woWorkflowId, selectedEquipment, sono, assignmentId) => {
  const uuidNo = generateUniqueUuid32();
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
    // The middleware binds InterfaceNumber as a string and rejects a JSON number with a 400;
    // on iOS MathTruncHandler turns ids into numbers, so always send it as a string.
    const interfaceNumber = value === null || value === undefined ? value : String(value);
    const apiObj = searchTerm
      ? {
          InterfaceNumber: interfaceNumber,
          Search: searchTerm,
        }
      : {
          InterfaceNumber: interfaceNumber,
          pageNo: pageNo,
          pageSize: pageSize,
        };
    const response = await middlewareApi.post('/CommonData/GetWorkordersByEquipment', apiObj);
    return response.data;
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





export const getEquipmentClaimsBySerialNumber = async serialNumber => {
  try {
    const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const response = await middlewareApi.post('/warranty/Records/Fetch', {
      serial_number: serialNumber,
      sponsor_id: sponsorId,
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Numeric ids become numbers; uuids (equipment created offline) are kept as-is so the
// queued payload can have them swapped for server ids once that equipment syncs.
const toLinkId = id => {
  if (id === null || id === undefined || id === '') return null;
  const num = Number(id);
  return Number.isFinite(num) ? Math.trunc(num) : id;
};

// action 'A' links related_id to source_id, 'U' repoints link_relation_id at
// new_related_id (replace), 'D' removes link_relation_id; link_type is the reference
// type (11 = equipment). Same payload as the web Linked Equipment section.
const buildLinkPayload = ({
  action,
  link_type = notesTagsTypes.equipment,
  source_id,
  related_id,
  link_relation_id = null,
  new_related_id = null,
}) => ({
  action,
  link_type,
  source_id: toLinkId(source_id),
  related_id: toLinkId(related_id),
  link_relation_id: toLinkId(link_relation_id),
  new_related_id: toLinkId(new_related_id),
});

const linkActionType = linkAction =>
  linkAction === 'A'
    ? transactionType.TYPE_ADD
    : linkAction === 'U'
    ? transactionType.TYPE_EDIT
    : transactionType.TYPE_DELETE;

// One link change per transaction, so a queued add can still be changed or cancelled on
// its own; the uploader sends all queued ones together to /Maintenance/LinkRelation/Bulk.
const buildLinkTransaction = (payload, clientId) => {
  const actionType = linkActionType(payload.action);
  return {
    table_name: tableName.link_relation,
    transaction_type: actionType,
    server_sync: false,
    client_id: clientId,
    request_uri: Environment.middleWareUrl + LINK_RELATION_BULK,
    transaction_data: JSON.stringify(payload),
    priority: priorityValc(actionType),
  };
};

// The link's add is still queued (temporary id): the server has never seen it, so
// change the queued add instead of sending a D / U for a row that doesn't exist.
const applyToQueuedLink = async payload => {
  const {link_relation_id} = payload;
  if (payload.action === 'U') {
    const queuedAdd = await getQueuedLinkAdd(link_relation_id);
    if (queuedAdd) {
      let queuedPayload = {};
      try {
        queuedPayload = JSON.parse(queuedAdd.transaction_data || '{}');
      } catch (_) {}
      await updateQueuedLinkTransactionData(
        queuedAdd.transaction_id,
        JSON.stringify({...queuedPayload, related_id: payload.new_related_id}),
      );
    }
    await updateLinkRelationRelatedId(link_relation_id, payload.new_related_id);
    return {
      success: true,
      reason: '',
      data: {...payload, related_id: payload.new_related_id},
    };
  }
  await cancelQueuedLinkAdd(link_relation_id);
  await deleteLinkRelation(link_relation_id);
  return {success: true, reason: '', data: payload};
};
// OLD: cancelled via DeleteTransactionTransactionUploader(String(link_relation_id)),
// which matched any table's unsynced transaction with that client_id.

// Queues the change for the uploader and updates the local table right away. An offline
// add gets a temporary negative link_relation_id, used as the transaction's client_id so
// the uploader can replace it with the server's id after sync.
const queueLinkChange = async payload => {
  const {link_relation_id} = payload;
  if (payload.action === 'A') {
    const tempId = await getNextLinkRelationId();
    await insertTransactionFromObject(buildLinkTransaction(payload, String(tempId)), null, false);
    const localRow = {
      link_relation_id: tempId,
      link_type: payload.link_type,
      source_id: payload.source_id,
      related_id: payload.related_id,
      created_by: useLoginDetailsStore.getState()?.[Strings.TECH_ID] ?? null,
    };
    await saveLinkRelation(localRow);
    return {success: true, reason: '', data: localRow};
  }
  await insertTransactionFromObject(
    buildLinkTransaction(payload, await generateUuidGlobal()),
    null,
    false,
  );
  if (payload.action === 'U') {
    await updateLinkRelationRelatedId(link_relation_id, payload.new_related_id);
    return {
      success: true,
      reason: '',
      data: {...payload, related_id: payload.new_related_id},
    };
  }
  await deleteLinkRelation(link_relation_id);
  return {success: true, reason: '', data: payload};
};

// Records a change the server accepted and mirrors it into the local link_relation table.
const applyServerLinkChange = async (payload, data) => {
  const isAdd = payload.action === 'A';
  await insertTransactionFromObject(
    {
      ...buildLinkTransaction(payload, await generateUuidGlobal()),
      server_sync: true,
      server_id: isAdd ? data?.link_relation_id : payload.link_relation_id,
    },
    null,
    true,
  );
  if (isAdd) {
    await saveLinkRelation(data);
  } else if (payload.action === 'U') {
    await updateLinkRelationRelatedId(
      data?.link_relation_id ?? payload.link_relation_id,
      data?.related_id ?? payload.new_related_id,
    );
  } else if (payload.link_relation_id != null) {
    await deleteLinkRelation(payload.link_relation_id);
  }
};

// Several link changes (see buildLinkPayload) in one /Maintenance/LinkRelation/Bulk
// request. Returns one {success, reason, data} per change, in the same order.
// A change on a still-queued link is applied to the queue, and one that can't be sent
// (offline, or an equipment id that is still a uuid) is queued; the rest are sent.
// Response items are matched to the request by `index`; one counts as saved only when
// both the item and its `result` report success.
// When the request never reached the server, the sent changes are queued. A server
// rejection (HTTP error with a response) fails them all with its reason and is never
// queued - retrying it would only fail again.
export const bulkLinkAndUnlinkEquipment = async changes => {
  const payloads = (changes || []).map(buildLinkPayload);
  const results = new Array(payloads.length);
  const toSend = [];
  const network = await InternetConnectionCheck();
  for (let i = 0; i < payloads.length; i++) {
    const payload = payloads[i];
    if (payload.action !== 'A' && isPendingLinkRelationId(payload.link_relation_id)) {
      results[i] = await applyToQueuedLink(payload);
    } else if (!network || !isLinkPayloadReady(payload)) {
      results[i] = await queueLinkChange(payload);
    } else {
      toSend.push(i);
    }
  }
  if (!toSend.length) return results;

  let resJson;
  try {
    const response = await middlewareApi.post(
      LINK_RELATION_BULK,
      toSend.map(i => payloads[i]),
    );
    resJson = response.data;
  } catch (error) {
    if (error?.response) {
      // The server answered and refused (validation, "Link not found", ...).
      const body = error.response.data;
      const reason = body?.reason || body?.message || error?.message;
      toSend.forEach(i => {
        results[i] = {success: false, reason, data: null};
      });
      return results;
    }
    // The request didn't go through: keep the changes locally and let the uploader send them.
    console.error('bulkLinkAndUnlinkEquipment error, queued for sync:', error?.message || error);
    for (const i of toSend) {
      results[i] = await queueLinkChange(payloads[i]);
    }
    return results;
  }

  const rows = Array.isArray(resJson?.data) ? resJson.data : [];
  for (let n = 0; n < toSend.length; n++) {
    const i = toSend[n];
    const row = rows.find(r => Number(r?.index) === n);
    const data = row?.result?.data ?? null;
    if (!(row?.success && row?.result?.success)) {
      results[i] = {
        success: false,
        reason: row?.result?.reason || row?.message || resJson?.message || '',
        data,
      };
      continue;
    }
    try {
      await applyServerLinkChange(payloads[i], data);
    } catch (err) {
      // Saved on the server; the next Equipment Info refresh brings the local table in line.
      console.error('bulkLinkAndUnlinkEquipment local update error:', err?.message || err);
    }
    results[i] = {success: true, reason: '', data};
  }
  return results;
};

// A single link change (Equipment Info link / unlink), sent through the bulk endpoint.
export const linkAndUnlinkEquipment = async change =>
  (await bulkLinkAndUnlinkEquipment([change]))[0];


export const getEquipDetailsOnRefresh = async equipId => {
  try {
    const response = await middlewareApi.get(`/Maintenance/Equipment/Details/Mobile?equipment_id=${equipId}`);
    return response.data;
  } catch (error) {
    console.error('getEquipDetailsOnRefresh error:', error?.message || error);
    throw error;
  }
};

const readEquipmentRows = (sql, params = []) =>
  new Promise(resolve => {
    sqliteDb.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_, {rows}) => resolve(rows.raw()),
        (_, error) => {
          console.error('readEquipmentRows error:', error);
          resolve([]);
          return false;
        },
      );
    });
  });

// Server rows can carry fields that are not columns of the local table (e.g.
// interface_sub_number); one unknown column makes SQLite reject the whole insert.
const pickLocalColumns = async (table, objects) => {
  const columns = new Set(
    (await readEquipmentRows(`PRAGMA table_info(${table})`)).map(col => col.name),
  );
  if (!columns.size) return [];
  return objects.map(obj =>
    Object.fromEntries(Object.entries(obj || {}).filter(([key]) => columns.has(key))),
  );
};

// An equipment edit made offline is still waiting to upload: the queued row names the
// equipment in client_id or inside transaction_data. Errs towards "pending".
const hasPendingEquipmentTransaction = async equipmentId => {
  const id = String(MathTruncHandler(equipmentId));
  const rows = await readEquipmentRows(
    `SELECT COUNT(*) AS cnt FROM Transactions
      WHERE server_sync = 0 AND table_name IN ('equipment', 'work_order_equipment')
        AND (CAST(client_id AS TEXT) IN (?, ?)
             OR transaction_data LIKE ? OR transaction_data LIKE ?)`,
    [id, `${id}.0`, `%"equipment_id":${id}%`, `%"equipment_id":"${id}%`],
  );
  return Number(rows?.[0]?.cnt) > 0;
};

// Pull-to-refresh on Equipment Info: downloads the equipment and its linked
// equipment, links, tags, notes and memory board into SQLite.
//  - equipment: server values laid over the local row (columns the response leaves out
//    keep their value); a row with an unsynced offline edit is left as it is.
//  - link_relation: skipped while link changes are queued; links removed on web are
//    deleted.
//  - tag / note / recent_view: rows deleted on web are removed, offline rows kept.
//  - customer is not written.
// Resolves true when the response was applied.
export const syncEquipmentDetailsFromServer = async equipmentId => {
  const sourceId = toLinkId(equipmentId);
  if (sourceId == null || !isServerLinkId(sourceId)) return false;
  if (!(await InternetConnectionCheck())) return false;

  const response = await getEquipDetailsOnRefresh(sourceId);
  console.log(response,'yveftfwgvdtfvwydh')
  const serverData = Array.isArray(response?.data) ? response.data : null;
  if (!response?.success || !serverData) return false;

  const section = name => {
    const objects = serverData.find(t => t?.tableName === name)?.objects;
    return Array.isArray(objects) ? objects : null;
  };

  // equipment
  const serverEquipments = section('equipment');
  if (serverEquipments?.length) {
    const filtered = await pickLocalColumns('equipment', serverEquipments);
    const rows = [];
    for (const serverRow of filtered) {
      if (serverRow?.equipment_id == null) continue;
      if (await hasPendingEquipmentTransaction(serverRow.equipment_id)) continue;
      const [localRow] = await readEquipmentRows(
        'SELECT * FROM equipment WHERE equipment_id = ?',
        [serverRow.equipment_id],
      );
      rows.push({...localRow, ...serverRow});
    }
    if (rows.length) {
      await insertOrReplaceBulkObjects({tableName: 'equipment', objects: rows});
    }
  }

  // link_relation
  const serverLinks = section('link_relation');
  if (serverLinks && !(await hasPendingLinkRelationTransactions())) {
    const sourceLinks = serverLinks.filter(
      rel =>
        Number(rel?.link_type) === Number(notesTagsTypes.equipment) &&
        String(toLinkId(rel?.source_id)) === String(sourceId),
    );
    await deleteLinkRelationsMissingFromServer(sourceId, notesTagsTypes.equipment, sourceLinks)
      .catch(error => console.error('Error removing links deleted on server:', error));
    // A link queued while the cleanup ran wins over the server's answer.
    if (serverLinks.length && !(await hasPendingLinkRelationTransactions())) {
      await insertOrReplaceBulkObjects({
        tableName: tableName.link_relation,
        objects: await pickLocalColumns(tableName.link_relation, serverLinks),
      });
    }
  }

  // tag / note / recent_view
  const referenceData = ['tag', 'note', 'recent_view']
    .map(name => ({tableName: name, objects: section(name)}))
    .filter(item => item.objects);
  await deleteReferenceRecordsMissingFromServer(sourceId, notesTagsTypes.equipment, referenceData)
    .catch(error => console.error('Error removing equipment records deleted on server:', error));
  const bulkInserts = referenceData.filter(item => item.objects.length);
  if (bulkInserts.length) {
    await insertOrReplaceBulkObjects(bulkInserts);
  }

  return true;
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
  const response = await middlewareApi.get(`/VTSWorkOrders/Equipment/History?${query}`);
  return response.data;
};



