import NetInfo from '@react-native-community/netinfo';
import { middlewareApi } from './ApiClient';

import {
  action,
  notesTagsTypes,
  referenceType,
  tableName,
  transactionType,
} from '../utils/constants';

import {
  insertWorkOrderOfflineDb,
  createandUpdateWoFn,
} from '../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';
import db from '../sqlDatabase/SqliteMainDb';
import Strings from '../utils/Strings';
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
  UpdateTransactionInUUID,
} from './uuidOperations';
import {
  insertTransactionFromObject,
  priorityValc,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import Environment from '../config/Environment';
import { Alert } from 'react-native';
import { MathTruncHandler } from '../components/MathTruncHandler';
import { useLoginDetailsStore } from '../store/globalStore';


export const isWorkOrderContact = contact => {
  const value = contact?.is_work_order_contact;
  return value === true || value === 1 || value === '1' || String(value).toLowerCase() === 'true';
};


export const isExcludedFromWorkOrder = contact => {
  const value = contact?.is_work_order_contact;
  return value === false || value === 0 || value === '0' || String(value).toLowerCase() === 'false';
};


// Who the work-order Contact List (the + on Details / Create Work Order) offers:
// contacts flagged as work order contacts, plus contacts created on the phone,
// which never carry the flag: one still offline (its contact_id is a uuid) or one
// whose flag was never set (null / empty). A contact explicitly flagged off stays out.
export const canPickAsWorkOrderContact = contact => {
  if (isWorkOrderContact(contact)) return true;
  if (isExcludedFromWorkOrder(contact)) return false;
  const isOfflineContact = typeof contact?.contact_id === 'string' && !/^\d+(\.0+)?$/.test(contact.contact_id.trim());
  const flag = contact?.is_work_order_contact;
  return isOfflineContact || flag === null || flag === undefined || flag === '';
};


// One contact_list entry: a synced contact's numeric server id, or the uuid of a
// contact created offline and not synced yet (DbContactUpdate swaps it for the
// server id once that contact syncs). Anything else is dropped.
// OLD: numeric ids only, so an offline-created contact was silently left out:
// .map(contact => Number(contact?.contact_id))
// .filter(id => Number.isInteger(id) && id > 0);
export const toContactListId = rawId => {
  const id = Number(rawId);
  if (Number.isInteger(id) && id > 0) return id;
  const text = typeof rawId === 'string' ? rawId.trim() : '';
  return text && !/^\d+$/.test(text) ? text : null;
};

export const toContactIds = contacts =>
  (contacts || [])
    .map(contact => toContactListId(contact?.contact_id))
    .filter(id => id !== null);


export const saveLocalContactList = (contactList, uuidId, workOrderId) =>
  new Promise(resolve => {
    if (!Array.isArray(contactList)) {
      resolve(false);
      return;
    }
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE work_order SET contact_list = ? WHERE (uuid_id = ? AND uuid_id IS NOT NULL) OR (work_order_id = ? AND work_order_id IS NOT NULL)',
          [JSON.stringify(contactList), uuidId || null, workOrderId || null],
          () => resolve(true),
          () => {
            resolve(false);
            return false;
          },
        );
      },
      () => resolve(false),
    );
  });


export const createWorkOrderasync = async (
  createWorkOrderData,
  uuid,
  route,
  localContactId,
) => {
  let transaction_object;
  let isConnected;
  const localPrimaryId = Number(localContactId) > 0 ? Number(localContactId) : null;
  const withLocalContact = workOrder =>
    localPrimaryId && !(Number(workOrder?.contact_id) > 0)
      ? { ...workOrder, contact_id: localPrimaryId }
      : workOrder;
  try {
    isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const techId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

    const workOrderPath = '/CommonIntegrations/Workorder';
    const requestUrl = Environment.middleWareUrl + workOrderPath;

    const actionTypeAdd = route?.params?.type === transactionType?.TYPE_ADD || route?.params?.creation_type === 'Duplicate'
    const actionType = actionTypeAdd ? transactionType?.TYPE_ADD : transactionType?.TYPE_EDIT
    const activeUuid = !actionTypeAdd ? createWorkOrderData?.uuid_id : uuid;
    transaction_object = {
        table_name: tableName?.work_order,
        transaction_type: actionType,
        server_sync: false,
        client_id: activeUuid,
        request_uri: requestUrl,
        transaction_data: JSON.stringify(createWorkOrderData),
        priority: priorityValc(actionType),
      }
    let transactionResultId = 0;

    const obj = {
      device_local_db_id: transactionResultId,
      device_id: referenceType.device_id,
      action: action?.POST,
      uuid: activeUuid,
       reference_type: notesTagsTypes?.work_order,
      data: createWorkOrderData,
    };

    if (!isConnected) {
      transactionResultId = await insertTransactionFromObject(transaction_object, null, isConnected);
      const res = await insertWorkOrderOfflineDb(
        withLocalContact(createWorkOrderData),
        transactionResultId,
        createWorkOrderData?.scheduled,
        createWorkOrderData?.scheduled_time,
        createWorkOrderData?.technician_code,
         route?.params?.woObject?.assignmentId || route?.params?.assignmentId// assignment_id,
      );
      await saveLocalContactList(
        createWorkOrderData?.contact_list,
        createWorkOrderData?.uuid_id,
        createWorkOrderData?.work_order_id,
      );

      return res;
    } else {
      const response = await middlewareApi.post(workOrderPath, obj);

      const responseData = response.data;
      if (responseData?.success === true) {
          const response_assignment = responseData?.data?.workOrderResponse?.data?.assignmentData?.find((item)=>
        item?.technician_code == techId
      )
        await createandUpdateWoFn(
          withLocalContact(responseData?.data?.workOrderResponse?.data),
          createWorkOrderData.scheduled,
          createWorkOrderData.scheduled_time,
          createWorkOrderData.technician_code,
          response_assignment?.assignment_id,
          responseData?.data?.workOrderResponse?.data?.assignmentData
        );
        await saveLocalContactList(
          createWorkOrderData?.contact_list,
          createWorkOrderData?.uuid_id,
          responseData?.data?.workOrderResponse?.data?.work_order_id,
        );

        await insertTransactionFromObject({
          ...transaction_object,
          server_transaction_id: responseData?.data?.mobileTranslog?.transaction_id,
          server_sync: true,
          server_id: responseData?.data?.workOrderResponse?.data?.work_order_id,
          interface_number: responseData?.data?.workOrderResponse?.data?.interface_number,
        }, responseData?.data?.uuidResponse, isConnected);
      } else {
        // failed transaction
        await insertTransactionFromObject(transaction_object, null, isConnected);
      }

      return responseData;
    }
  } catch (error) {
    if (transaction_object) {
      await insertTransactionFromObject(transaction_object, null, isConnected);
    }
    throw error;
  }
};

export const getWoAdditionalFieldsAync = async () => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR]


  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor WHERE sponsor_id = ?',
          [MathTruncHandler(sponsor_id)],

          async (_, result) => {
            const sponsorArray = [];

            for (let i = 0; i < result.rows.length; i++) {
              sponsorArray.push(result.rows.item(i));
            }

            const AdditionalFields =
              sponsorArray[0]?.work_order_preferences !== 'null'
                ? sponsorArray[0]?.work_order_preferences
                : [];
            const workordersAdditionalField =
              AdditionalFields?.length > 0
                ? JSON.parse(
                    //after enable this
                    AdditionalFields || [],
                  ).map(field => ({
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
                  }))
                : [];

            resolve(workordersAdditionalField);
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


export const getContactList = async cusID => {
  try {
    return new Promise(async (resolve, reject) => {
      const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM contact where sponsor_id = ? and customer_id=?',
          [Number(sponsor_id), cusID],
          (_, {rows}) => {
            const data = rows.raw();
            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
    // }
  } catch (error) {
    throw error;
  }
};


export const getWorkOrderContacts = woId =>
  new Promise(resolve => {
    const sponsor_id = Number(useLoginDetailsStore.getState()?.[Strings.SPONSOR]);
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT contact_list FROM work_order WHERE (work_order_id = ? OR interface_number = ?) AND sponsor_id = ? LIMIT 1',
          [woId, String(woId), sponsor_id],
          (_, {rows}) => {
            let ids = [];
            try {
              const raw = rows.raw()[0]?.contact_list;
              const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
              // OLD: ids = Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : [];
              // (dropped the uuid of a contact created offline)
              ids = Array.isArray(parsed) ? parsed.map(toContactListId).filter(id => id !== null) : [];
            } catch {
              ids = [];
            }
            if (ids.length === 0) {
              resolve([]);
              return;
            }
            // A synced contact's id is matched as a number (as before); an offline
            // contact's uuid as text.
            const numericIds = ids.filter(id => typeof id === 'number');
            const uuidIds = ids.filter(id => typeof id === 'string');
            const placeholders = list => list.map(() => '?').join(', ');
            const matchers = [
              ...(numericIds.length ? [`contact_id IN (${placeholders(numericIds)})`] : []),
              ...(uuidIds.length ? [`CAST(contact_id AS TEXT) IN (${placeholders(uuidIds)})`] : []),
            ];
            const keyOf = id => (Number.isFinite(Number(id)) ? String(Number(id)) : String(id));
            tx.executeSql(
              `SELECT * FROM contact WHERE sponsor_id = ? AND (${matchers.join(' OR ')})`,
              [sponsor_id, ...numericIds, ...uuidIds],
              (__, result) => {
                const byId = new Map(result.rows.raw().map(contact => [keyOf(contact.contact_id), contact]));
                resolve(ids.map(id => byId.get(keyOf(id))).filter(Boolean));
              },
              () => {
                resolve([]);
                return false;
              },
            );
          },
          () => {
            resolve([]);
            return false;
          },
        );
      },
      () => resolve([]),
    );
  });

export const getDbContactdata = async contactId => {
  try {
    return new Promise(async (resolve, reject) => {
      const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM contact where sponsor_id = ? and contact_id = ?',
          [sponsor_id, contactId],
          (_, {rows}) => {
            const data = rows.raw();

            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
    // }
  } catch (error) {
    throw error;
  }
};


export const getWorkOrderWorkFlow = sono => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT flow.workflow_name,woflow.work_order_workflow_id,woflow.workflow_id FROM work_order_workflow woflow inner join work_Flows flow on woflow.workflow_id=flow.workflow_id where woflow.work_order_id=?',
        [Number(sono)],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
//added technician_code
export const getWorkOrderTech = sono => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT DISTINCT us.name, us.technician_code FROM assignment assign INNER JOIN technician us ON assign.technician_code = us.technician_code WHERE assign.work_order_id = ?',
        [Number(sono)],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const getWorkOrderEquip = sono => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT equip.equipment_id,equip.equipment_type,equip.serial_number,equip.model_number FROM work_order_equipment woequp inner join equipment equip on woequp.equipment_id=equip.equipment_id where woequp.work_order_id=?',
        [Number(sono)],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
