import {
  APIMETHODS,
  notesTagsTypes,
  tableName,
  transactionType,
} from '../utils/constants';
import db from '../sqlDatabase/SqliteMainDb';
import NetInfo from '@react-native-community/netinfo';
import {updateCustomerInLocal} from '../sqlDatabase/LocalDbComponents/DbCustomer';
import Strings from '../utils/Strings';
import {generateUuiduuidv4} from './Uuid';
import {insertStepsCommon} from './WorkFlowServicesDemo';
import Environment from '../config/Environment';
import { ninePackApi, middlewareApi } from './ApiClient';
import { Alert } from 'react-native';
import { useLoginDetailsStore } from '../store/globalStore';
import { MathTruncStringHandler } from '../components/MathTruncHandler';
import { insertTransactionFromObject, priorityValc } from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { insertOneCustomerOnSelect } from '../sqlDatabase/LocalDbComponents/DbAllCustomers';
import { deleteCustomerRecordsMissingFromServer } from '../sqlDatabase/LocalDbComponents/DbSyncMaintenance';
import { renameText } from '../Hooks/usePageNames';


export const getCustomersOnlineAsync = async () => {
  try {
    const response = await ninePackApi.get('/customer');
    return response.data;
  } catch (error) {
    throw error;
  }
};


export const getAllCustomersSearch = async (
  value,
  pageNo = 1,
  pageSize = 30,
) => {
  try {
 
    const apiObj = {
      pageNo: pageNo,
      pageSize: pageSize,     
       search : value,  
    };
    const response = await middlewareApi.post('/VTSCustomer/searchcustomer', apiObj);
    return response.data;
  } catch (error) {
    console.error('getAllCustomersSearch error:', error);
    throw error;
  }
};



export const getCustomerContactsOnlineAsync = async custId => {
  try {
    if (!custId) {
      throw new Error('Customer ID is required');
    }

    const response = await middlewareApi.get(`/VTSCustomer/GetCustomerContactList?customer_id=${custId}`);
    return response.data;
  } catch (error) {
    console.error('getCustomerContactsOnlineAsync error:', error);
    throw error;
  }
};

const CONTACT_COLUMNS = [
  'sponsor_id',
  'contact_id',
  'name',
  'created_date',
  'modified_date',
  'created_by',
  'modified_by',
  'telephone',
  'email',
  'note',
  'telephone_2',
  'active',
  'picture',
  'customer_id',
  'first_name',
  'last_name',
  'primary_contact',
  'uuid_id',
];

const pickContactColumns = contact =>
  Object.fromEntries(
    Object.entries(contact).filter(
      ([key, value]) => CONTACT_COLUMNS.includes(key) && !(key === 'uuid_id' && value == null),
    ),
  );

const readRows = (sql, params) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_, {rows}) => resolve(rows.raw()),
        () => {
          resolve([]);
          return false;
        },
      );
    });
  });

export const syncCustomerContactsFromServer = async customerId => {
  try {
    const custId = Number(customerId);
    if (!custId) {
      return null;
    }
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      return null;
    }
    const response = await getCustomerContactsOnlineAsync(custId);
    const contacts = (Array.isArray(response?.data) ? response.data : [])
      .filter(contact => contact?.contact_id != null)
      .map(pickContactColumns);
    if (contacts.length > 0) {
      await insertOrReplaceBulkObjects({tableName: 'contact', objects: contacts});
    }
    return contacts;
  } catch (error) {
    console.error('syncCustomerContactsFromServer error:', error);
    return null;
  }
};

export const refreshWorkOrderContacts = async (workOrderId, customerId) => {
  const contacts = await syncCustomerContactsFromServer(customerId);
  if (!contacts) {
    return;
  }
  const store = useWorkOrderListStore.getState();
  store.mergeContacts(contacts);
  const woId = MathTruncStringHandler(workOrderId);
  if (!woId) {
    return;
  }
  const [workOrder] = await readRows(
    'SELECT contact_id FROM work_order WHERE work_order_id = ?',
    [woId],
  );
  const primary = contacts.find(
    contact => String(contact.contact_id) === String(workOrder?.contact_id),
  );
  if (primary) {
    store.upsertContactById(primary, woId);
  }
};

export const refreshWorkOrderContactsIfMissing = async (workOrderId, customerId, contactId) => {
  if (contactId == null || !customerId) {
    return;
  }
  const rows = await readRows('SELECT contact_id FROM contact WHERE contact_id = ?', [
    String(MathTruncStringHandler(contactId)),
  ]);
  if (rows.length > 0) {
    return;
  }
  await refreshWorkOrderContacts(workOrderId, customerId);
};

// removeMissing: also delete this customer's local tags/notes/recent views that the
// server no longer returns (deleted elsewhere). Used by the Customer Info refresh only.
export const syncCustomerTagsNotesFromServer = async (customerId, { removeMissing = false } = {}) => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  if (!isConnected) {
    return null;
  }
  const tagNoteMemoryData = await getTagsNotesRecentViewsByReferenceId(customerId);
  const serverData = [
    { tableName: 'tag', objects: tagNoteMemoryData?.tags },
    { tableName: 'note', objects: tagNoteMemoryData?.notes },
    { tableName: 'recent_view', objects: tagNoteMemoryData?.recent_views },
  ];
  if (removeMissing) {
    await deleteCustomerRecordsMissingFromServer(customerId, notesTagsTypes.customer, serverData)
      .catch(error => console.error('Error removing customer records deleted on server:', error));
  }
  const bulkInserts = serverData.filter(item => item.objects?.length);
  if (bulkInserts.length > 0) {
    await insertOrReplaceBulkObjects(bulkInserts);
  }
  return tagNoteMemoryData;
};

export const getCustomerOnlineAsync = async customerId => {
  try {
    if (!customerId) {
      throw new Error('Customer ID is required');
    }
    const response = await middlewareApi.get(`/VTSCustomer/GetCustomer?customer_id=${customerId}`);
    return response.data;
  } catch (error) {
    console.error('getCustomerOnlineAsync error:', error);
    throw error;
  }
};

// An offline edit of this customer still waiting in the upload queue.
const hasPendingCustomerEdit = async custId => {
  const rows = await readRows(
    'SELECT transaction_data FROM Transactions WHERE server_sync = 0 AND table_name = ?',
    [tableName.customer],
  );
  return rows.some(row => {
    try {
      return Number(JSON.parse(row.transaction_data)?.data?.customer_id) === custId;
    } catch {
      return false;
    }
  });
};

// Downloads the customer record and upserts it into the local customer table.
// The server row is laid over the existing local row so columns the API does not
// return keep their local values instead of being blanked by the upsert.
export const syncCustomerRecordFromServer = async customerId => {
  try {
    const custId = Number(customerId);
    if (!custId) {
      return null;
    }
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      return null;
    }
    // The server still holds the pre-edit values until the queued edit uploads;
    // writing them now would undo the technician's offline edit on this device.
    if (await hasPendingCustomerEdit(custId)) {
      return null;
    }
    const response = await getCustomerOnlineAsync(custId);
    const payload = response?.data ?? response;
    const serverCustomer = Array.isArray(payload) ? payload[0] : payload;
    if (!serverCustomer || Number(serverCustomer.customer_id) !== custId) {
      return null;
    }
    const definedFields = Object.fromEntries(
      Object.entries(serverCustomer).filter(([, value]) => value !== undefined && value !== null),
    );
    const [localCustomer] = await readRows('SELECT * FROM customer WHERE customer_id = ?', [custId]);
    const merged = {
      ...localCustomer,
      ...definedFields,
      name: definedFields.name ?? definedFields.customer_name ?? localCustomer?.name,
      customer_id: custId,
      sponsor_id: localCustomer?.sponsor_id || useLoginDetailsStore.getState()?.[Strings.SPONSOR],
    };
    await insertOneCustomerOnSelect(merged);
    return merged;
  } catch (error) {
    console.error('syncCustomerRecordFromServer error:', error);
    return null;
  }
};

export const getTagsNotesRecentViewsByReferenceId = async referenceId => {
  try {
    if (!referenceId) {
      throw new Error('Reference ID is required');
    }


    const response = await middlewareApi.get(`/VTSCustomer/TagsRecentViewNotes/{reference_id}?reference_id=${referenceId}`);
    return response.data;
  } catch (error) {
    console.error('getTagsNotesRecentViewsByReferenceId error:', error);
    throw error;
  }
};

export const getCustomerPrimaryContactbyId = async Id => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM customer where customer_id=?',
          [Id],
          async (_, {rows}) => {
            const customersContactArray = [];
            for (let i = 0; i < rows.length; i++) {
              customersContactArray.push(rows.item(i));
            }
            if (customersContactArray.length > 0) {
              resolve(customersContactArray);
            } else {
              if (isConnected) {
                const response = await ninePackApi.get(`/customer/${Id}`);
                resolve(response.data);
              }
            }
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const CustomerContactAsyn = async data => {
  try {
    const response = await middlewareApi.post('/CommonIntegrations/Contact', data);
    return response.data;
  } catch (error) {
    throw error;
  }
};


export const CreateWoDuplicate = async data => {
  try {
    const response = await ninePackApi.put('/workorder/workorder/update/equipment/workflows', data);
    return response.data;
  } catch (error) {
    throw error;
  }
};




export const updateWoPrimaryContact= async (woId, contactId, isConnected, contactList) => {
  let transaction_object;
  try {
    const uuidNo = await generateUuiduuidv4();
    const requestPath = `/workorder/primarycontactupdate/${MathTruncStringHandler(woId)}/${MathTruncStringHandler(contactId)}`;
    const url = Environment.ninePackUrl + requestPath;
    const body = Array.isArray(contactList) ? { contact_list: contactList } : {};
    transaction_object = {
      table_name: tableName?.update_workorder_primary_contact,
      transaction_type: transactionType.TYPE_PUT,
      server_sync: false,
      client_id: uuidNo,
      request_uri: url,
      transaction_data: JSON.stringify(body),
      priority: priorityValc(transactionType.TYPE_PUT),
    }
    if (isConnected) {
      const response = await ninePackApi.put(requestPath, Array.isArray(contactList) ? body : undefined);
      const responseData = response.data;
      if (responseData?.success) {
        await insertTransactionFromObject(
          {
            ...transaction_object,
            server_sync: true,
            server_id: responseData?.data?.contact_id,
          },
          null
        );
      } else {
        await insertTransactionFromObject(transaction_object, null);
      }
      return responseData;
    } else {
      await insertTransactionFromObject(transaction_object, null);
      return {};
    }
  } catch (error) {
    if (transaction_object) {
      await insertTransactionFromObject(transaction_object, null);
    }
    throw error;
  }
};

export const updateCustomerPrimaryContact= async (data, isConnected) => {
  let transaction_object;
  try {

    const requestPath = `/customer/primaryContactUpdate`;
    const url = Environment.ninePackUrl + requestPath;
    const uuidNo = await generateUuiduuidv4();
    transaction_object = {
      table_name: tableName?.update_customer_primary_contact,
      transaction_type: transactionType.TYPE_ADD,
      server_sync: false,
      client_id: uuidNo,
      request_uri: url,
      transaction_data: JSON.stringify(data),
      priority: priorityValc(transactionType.TYPE_ADD),
    }
    if (isConnected) {
      const response = await ninePackApi.post(requestPath, data);
      const responseData = response.data;
      if(responseData?.success){
        await insertTransactionFromObject(
          {
            ...transaction_object,
            server_sync: true,
            transaction_data: responseData,
          },
          null
        );
      } else {
        await insertTransactionFromObject(transaction_object, null);
      }
      return responseData;
    } else {
      await insertTransactionFromObject(transaction_object, null);
      return {}
    }
  } catch (error) {
    if (transaction_object) {
      await insertTransactionFromObject(transaction_object, null);
    }
    throw error;
  }
};


export const insertWorkoredrDataDuplicate = async data => {
  const utcTime = new Date().toISOString();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO work_order (
          work_order_id, sponsor_id, name, status, description, call_type_code, 
          customer_id, work_order_date, telephone, interface_number, contact_id, 
          extra_field_1, extra_field_2, extra_field_3, extra_field_4, extra_field_5, 
          extra_field_6, extra_field_7, extra_field_8, extra_field_9, extra_field_10, 
          extra_field_11, extra_field_12, extra_field_13, extra_field_14, extra_field_15, 
          extra_field_16, extra_field_17, extra_field_18, extra_field_19, extra_field_20, 
          extra_field_21, extra_field_22, extra_field_23, extra_field_24, extra_field_25, 
          extra_field_26, extra_field_27, extra_field_28, extra_field_29, extra_field_30, 
          created_date, created_by, modified_by, modified_date, reason, transaction_id, 
          work_order_type
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ?)`,
        [
          data.work_order_id,
          data.sponsor_id,
          data.name,
          data.status,
          data.description,
          data.call_type_code,
          data.customer_id,
          data.work_order_date,
          data.telephone,
          data.interface_number,
          data.contact_id || 0,
          data.extra_field_1,
          data.extra_field_2,
          data.extra_field_3,
          data.extra_field_4,
          data.extra_field_5,
          data.extra_field_6,
          data.extra_field_7,
          data.extra_field_8,
          data.extra_field_9,
          data.extra_field_10,
          data.extra_field_11,
          data.extra_field_12,
          data.extra_field_13,
          data.extra_field_14,
          data.extra_field_15,
          data.extra_field_16,
          data.extra_field_17,
          data.extra_field_18,
          data.extra_field_19,
          data.extra_field_20,
          data.extra_field_21,
          data.extra_field_22,
          data.extra_field_23,
          data.extra_field_24,
          data.extra_field_25,
          data.extra_field_26,
          data.extra_field_27,
          data.extra_field_28,
          data.extra_field_29,
          data.extra_field_30,
          utcTime,
          data.created_by,
          data.modified_by || 0,
          data.modified_date,
          data.reason,
          data.transaction_id,
          data.work_order_type,
        ],
        (_, results) => {
          if (results.rowsAffected > 0) {
            resolve({success: true, message: 'Data inserted successfully'});
          } else {
            reject({success: false, message: 'Insertion failed'});
          }
        },
        error => {
          reject({success: false, message: 'SQL execution failed', error});
        },
      );
    });
  });
};



export const equipmentDuplicateDetails = async (data, woId) => {
  const promises = data.map(equipId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM equipment WHERE equipment_id = ?`,
          [equipId],
          (_tx, { rows }) => {
            if (rows.length > 0) {
              resolve(rows.raw()); // Resolve with the found data
            } else {
              resolve(null); // Resolve with null if not found
            }
          },
          error => reject(error)
        );
      });
    });
  });

  const results = await Promise.all(promises);

  // Flatten the array (since rows.raw() returns an array for each equipId)
  return results.filter(Boolean).flat();
};

const getWorkOrderEquipmentData = async (equipId, newEqpId, newWoId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM work_order_equipment WHERE equipment_id = ?`,
        [equipId],
        async (_tx, {rows}) => {
          if (rows.raw().length > 0) {
            const rowData = rows.raw()[0];
            const uuidNo = await generateUuiduuidv4();
            const equipmentData = {
              work_order_equipment_id: uuidNo,
              equipment_id: newEqpId,
              work_order_id: newWoId,
              sponsor_id: rowData?.sponsor_id,
              created_date: rowData?.created_date,
              modified_date: rowData?.modified_date,
              created_by: rowData?.created_by,
              modified_by: rowData?.modified_by,
              transaction_id: rowData?.transaction_id,
            };

            resolve(equipmentData);
          } else {
            resolve(null); // No data found, return null
          }
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

const workFlowDataDuplicateDetails = async (data, sono) => {
  const promises = data.map(WFId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM work_order_workflow  WHERE work_order_workflow_id = ?`,
          [WFId],
          async (_tx, {rows}) => {
            if (rows.raw().length > 0) {
              const uuidNo = await generateUuiduuidv4();
              const rowData = rows.raw()[0];

              const workFlowDetails = {
                work_order_workflow_id: uuidNo,
                workflow_id: rowData?.workflow_id,
                work_order_id: sono,
                sponsor_id: rowData?.sponsor_id,
                label_workflow: rowData?.label_workflow,
                note: rowData?.note,
                created_by: rowData?.created_by,
                modified_by: rowData?.modified_by,
                created_date: rowData?.created_date,
                modified_date: rowData?.modified_date,
                uuid: uuidNo,
                workflow: rowData?.workflow, // Added workflow field
                display_order: rowData?.display_order,
                line_number: rowData?.line_number,
              };

              const resWorkflowSteps = await workFlowStepsDataDuplicateDetails(
                WFId,
                workFlowDetails?.work_order_workflow_id,
                sono,
              );

              const workflowData = {
                WoWorkflow: {
                  ...workFlowDetails,
                },
                Steps: [...resWorkflowSteps],
              };
              resolve(workflowData);
            } else {
              resolve(null); // No data found, return null
            }
          },
          error => {
            reject(error);
          },
        );
      });
    });
  });

  // Wait for all database calls to finish
  const results = await Promise.all(promises);
  return results.filter(Boolean); // Remove null values if no records were found
};

const workFlowStepsDataDuplicateDetails = async (WFId, WFUUID, sono) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM work_order_workflow_step WHERE work_order_workflow_id = ?`,
        [WFId],
        async (_tx, {rows}) => {
          const rowData = rows.raw(); // Get all records

          if (rowData.length > 0) {
            const workFlowDetails = await Promise.all(
              rowData.map(async row => {
                const uuidNo = await generateUuiduuidv4(); // Generate a unique UUID per row

                return {
                  work_order_workflow_step_id: uuidNo,
                  sponsor_id: row.sponsor_id,
                  work_order_id: sono,
                  workflow_step_id: row.workflow_step_id,
                  workflow_id: row.workflow_id,
                  line_number: row.line_number,
                  work_order_workflow_id: WFUUID,
                  created_by: row.created_by,
                  modified_by: row.modified_by,
                  created_date: row.created_date,
                  modified_date: row.modified_date,
                  step_complete: row.step_complete,
                  uuid: uuidNo, // Unique UUID for each row
                  content_note: row.content_note,
                  step_icon_id: row.step_icon_id,
                  choice_result: row.choice_result,
                  attachment_id_list: row.attachment_id_list,
                };
              }),
            );

            resolve(workFlowDetails);
          } else {
            resolve([]); // Return an empty array if no records found
          }
        },
        error => {
          reject(error);
        },
      );
    });
  });
};



export const customerEditFunAsync = async (customerData, addtionalFields) => {
  const isConnected = await NetInfo.fetch().then(state => state.isConnected);
try {
  const uuidNo = await generateUuiduuidv4();
  const inpObj = {
    device_local_db_id: 0,
    device_id: '0',
    action: APIMETHODS?.POST,
    uuid: uuidNo,
    reference_type: notesTagsTypes?.customer,
    data: {
      customer_id: customerData?.customer_id,
      customer_name: customerData?.name,
      email: customerData?.email,
      customer_phone: customerData?.telephone,
      contact_name: '',
      contact_phone: '',
      contact_email: '',
      contact_department: '',
      address: customerData?.address,
      address2: customerData?.address2 || '',
      city: customerData?.city,
      state: customerData?.state,
      country: customerData?.country,
      zip_code: customerData?.zip_code,
      note: customerData?.note ?? '', // ensure not null/undefined
      ...Object.fromEntries(
        addtionalFields.map((f, i) => [`extra_field_${i + 1}`, f?.value || ''])
      ),
    },
  };

  const transaction_object = {
    table_name: tableName?.customer,
    transaction_type: transactionType.TYPE_EDIT,
    server_sync: false,
    client_id: uuidNo,
    request_uri: `${Environment.middleWareUrl}/CommonIntegrations/Customer`,
    transaction_data: JSON.stringify(inpObj),
    priority: priorityValc(transactionType.TYPE_EDIT),
  };

  if (!isConnected) {
    // Offline: queue the same request; TransactionUploader sends it on reconnect.
    await insertTransactionFromObject(transaction_object, null);
  } else {
    const resJson = await middlewareApi.post('/CommonIntegrations/Customer', inpObj)
      .then(resp => resp.data)
      .catch(err => {
        console.error('API error:', err);
        return { success: false, reason: 'Network error' };
      });
    // 🛑 If API failed, stop here
  if (!resJson?.success) {
      Alert.alert(resJson?.reason || renameText('Failed to update customer.'));
      return { success: false, reason: resJson?.reason || 'API failed' };
    }
    await insertTransactionFromObject(
      {
        ...transaction_object,
        server_sync: true,
        server_id: customerData?.customer_id,
        server_transaction_id: resJson?.mobileTranslog?.transaction_id,
      },
      null,
    );
  }

  // ✅ Only reached if online + success OR offline
  const updateCustomerInLDB = await updateCustomerInLocal(
    customerData,
    addtionalFields
  );

  return { success: true, data: updateCustomerInLDB };
} catch (error) {
  console.error('Error in customer update:', error);
  return { success: false, reason: 'Unexpected error' };
}

};


export const customerCommonDataDownload = async (item) => {
  try {
    if (!item) {
      throw new Error('Customer ID is required');
    }
    const payload = {
      customer_id: String(item?.customer_id),
      interface_number: String(item?.interface_number),
    };
    const response = await middlewareApi.post('/CommonData/Download/ContactsAndEquipments', payload);
    return response.data;
  } catch (error) {
    console.error('getCustomerContactsOnlineAsync error:', error);
    throw error;
  }
};

export const customerInsertInLocalServer = async (item) => {
  try {
    if (!item) {
      throw new Error('Customer ID is required');
    }
    const response = await middlewareApi.post('/VTSCustomer/add/update/customer', item);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const customerContactDelete = async (custId,contactId) => {
  try {
    const response = await ninePackApi.delete(`/customer/delete/customer/${custId}/contact/${contactId}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const customerContactDeleteInLocalDb = async (custId, contactId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM contact WHERE customer_id = ? AND contact_id = ?`,
        [custId, contactId],
        (_tx, result) => {

          if (result.rowsAffected > 0) {
            resolve(true);   // delete success
          } else {
            resolve(false);  // record not found
          }
        },
        error => {
          reject(error);
        }
      );
    });
  });
};

export const getEquipmentsAndCustomersOnSearch = async (searchTerm, interfaceNumber, searchType) => {
  try {
    const apiObj = {
      CustomerId: String(interfaceNumber),
      SearchType: searchType,
      SearchText: searchTerm,
    };
    const response = await middlewareApi.post('/CommonIntegrations/SearchCustomerData', apiObj);
    return response.data;
  } catch (error) {
    console.error('getEquipmentsOnSearch error:', error);
    if (error?.response) {
      throw new Error(`Failed to fetch: ${error.response.status} ${JSON.stringify(error.response.data ?? '')}`);
    }
    throw error;
  }
};

export const getExactContactItemFromSearch = async (contactItem) => {
  try {
    const response = await middlewareApi.post('/CommonData/SaveContactofCustomer', contactItem);
    return response.data;
  } catch (error) {
    console.error('getEquipmentsOnSearch error:', error);
    if (error?.response) {
      throw new Error(`Failed to fetch contact: ${error.response.status} ${JSON.stringify(error.response.data ?? '')}`);
    }
    throw error;
  }
};

export const getExactEquipmentFromSearch = async (equipItem) => {
  try {
    const response = await middlewareApi.post('/CommonData/SaveEquipmentofCustomer', equipItem);
    return response.data;
  } catch (error) {
    console.error('getEquipmentsOnSearch error:', error);
    if (error?.response) {
      throw new Error(`Failed to fetch equipment: ${error.response.status} ${JSON.stringify(error.response.data ?? '')}`);
    }
    throw error;
  }
};
