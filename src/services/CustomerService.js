import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  notesTagsTypes,
  tableName,
  transactionType,
} from '../utils/constants';
import db from '../sqlDatabase/SqliteMainDb';
import ReactNativeBlobUtil from 'react-native-blob-util';
import NetInfo from '@react-native-community/netinfo';
import {updateCustomerInLocal} from '../sqlDatabase/LocalDbComponents/DbCustomer';
import Strings from '../utils/Strings';
import {generateUuiduuidv4} from './Uuid';
import {insertStepsCommon} from './WorkFlowServicesDemo';
import Environment from '../config/Environment';
import { Alert } from 'react-native';
import { getToken, useLoginDetailsStore } from '../store/globalStore';
import { MathTruncStringHandler } from '../components/MathTruncHandler';
import { insertTransactionFromObject, priorityValc } from '../sqlDatabase/LocalDbComponents/CommonTransaction';


export const getCustomersOnlineAsync = async () => {
  try {
    const response = await fetch(Environment.ninePackUrl + '/customer', {
      method: APIMETHODS.GET,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${getToken()}`,
      },
    });
    if (!response.ok) {
      throw new Error('Failed to fetch contacts');
    }

    const resJson = await response.json();

    return resJson;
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
    const response = await fetch(
      `${Environment.middleWareUrl}/VTSCustomer/searchcustomer`,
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
    console.error('getAllCustomersSearch error:', error);
    throw error;
  }
};



export const getCustomerContactsOnlineAsync = async custId => {
  try {
    if (!custId) {
      throw new Error('Customer ID is required');
    }

    const response = await fetch(
      `${Environment.middleWareUrl}/VTSCustomer/GetCustomerContactList?customer_id=${custId}`,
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
      throw new Error(
        `Failed to fetch contacts: ${response.status} ${errorText}`,
      );
    }

    const resJson = await response.json();
    return resJson;
  } catch (error) {
    console.error('getCustomerContactsOnlineAsync error:', error);
    throw error;
  }
};

export const getTagsNotesRecentViewsByReferenceId = async referenceId => {
  try {
    if (!referenceId) {
      throw new Error('Reference ID is required');
    }


    const response = await fetch(
      `${Environment.middleWareUrl}/VTSCustomer/TagsRecentViewNotes/{reference_id}?reference_id=${referenceId}`,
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
      throw new Error(
        `Failed to fetch Data: ${response.status} ${errorText}`,
      );
    }

    const resJson = await response.json();
    return resJson;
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
                const response = await fetch(
                  Environment.ninePackUrl + `/customer/${Id}`,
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
                resolve(resJson);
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
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${getToken()}`,
    };
    const url = Environment.middleWareUrl + '/CommonIntegrations/Contact';
    const response = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('error create contact');
    }
    const responseData = await response.json();

    return responseData;
  } catch (error) {
    throw error;
  }
};


export const CreateWoDuplicate = async data => {
  try {
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${getToken()}`,
    };
    const url = Environment.ninePackUrl + '/workorder/workorder/update/equipment/workflows';
    const response = await fetch(url, {
      method: APIMETHODS.PUT,
      headers: headers,
      body: JSON.stringify(data),
    });
    const responseData = await response.json();
    return responseData;
  } catch (error) {
    throw error;
  }
};



export const updateWoPrimaryContact= async (woId, contactId, isConnected) => {
  try {
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${getToken()}`,
    };
    const uuidNo = await generateUuiduuidv4();
    const url = Environment.ninePackUrl + `/workorder/primarycontactupdate/${MathTruncStringHandler(woId)}/${MathTruncStringHandler(contactId)}`;
    const transaction_object = {
      table_name: tableName?.update_workorder_primary_contact,
      transaction_type: transactionType.TYPE_PUT,
      server_sync: false,
      client_id: uuidNo,
      request_uri: url,
      transaction_data: JSON.stringify({}),
      priority: priorityValc(transactionType.TYPE_PUT),
    }
    if (isConnected) {
      const response = await fetch(url, {
        method: 'PUT',
        headers: headers,
      });
      const responseData = await response.json();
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
    throw error;
  }
};

export const updateCustomerPrimaryContact= async (data, isConnected) => {
  try {

    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${getToken()}`,
    };
    const url = Environment.ninePackUrl + `/customer/primaryContactUpdate`;
    const uuidNo = await generateUuiduuidv4();
    const transaction_object = {
      table_name: tableName?.update_customer_primary_contact,
      transaction_type: transactionType.TYPE_ADD,
      server_sync: false,
      client_id: uuidNo,
      request_uri: url,
      transaction_data: JSON.stringify(data),
      priority: priorityValc(transactionType.TYPE_ADD),
    }
    if (isConnected) {
      const response = await fetch(url,
        {
          method: APIMETHODS.POST,
          headers: headers,
          body: JSON.stringify(data),
        }
      );
      const responseData = await response.json();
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
  if (isConnected) {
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



    const resJson = await ReactNativeBlobUtil.fetch(
        APIMETHODS.POST,
        Environment.middleWareUrl + '/CommonIntegrations/Customer',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        JSON.stringify(inpObj)
      )
      .then(resp => resp.json())
      .catch(err => {
        console.error('API error:', err);
        return { success: false, reason: 'Network error' };
      });
    // 🛑 If API failed, stop here
  if (!resJson?.success) {
      Alert.alert(resJson?.reason || 'Failed to update customer.');
      return { success: false, reason: resJson?.reason || 'API failed' };
    }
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
    const response = await fetch(
      `${Environment.middleWareUrl}/CommonData/Download/ContactsAndEquipments`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
        body: JSON.stringify(payload),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to fetch contacts: ${response.status} ${errorText}`,
      );
    }

    const resJson = await response.json();
    return resJson;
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
    const response = await fetch(
      `${Environment.middleWareUrl}/VTSCustomer/add/update/customer`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
        body: JSON.stringify(item),
      },
    );
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to fetch contacts: ${response.status} ${errorText}`,
      );
    }

    const resJson = await response.json();
    return resJson;
  } catch (error) {
    throw error;
  }
};

export const customerContactDelete = async (custId,contactId) => {
  try {
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${getToken()}`,
    };
    const url =
      Environment.ninePackUrl + `/customer/delete/customer/${custId}/contact/${contactId}`;
    const response = await fetch(url, {
      method: APIMETHODS.DELETE,
      headers: headers,
    });

    const responseData = await response.json();
    return responseData;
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
    const response = await fetch(
      `${Environment.middleWareUrl}/CommonIntegrations/SearchCustomerData`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(apiObj),
      },
    );
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to fetch: ${response.status} ${errorText}`,
      );
    }
    const resJson = await response.json();
    return resJson;
  } catch (error) {
    console.error('getEquipmentsOnSearch error:', error);
    throw error;
  }
};

export const getExactContactItemFromSearch = async (contactItem) => {
  try {
    const response = await fetch(
      `${Environment.middleWareUrl}/CommonData/SaveContactofCustomer`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(contactItem),
      },
    );
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to fetch contact: ${response.status} ${errorText}`,
      );
    }
    const resJson = await response.json();
    return resJson;
  } catch (error) {
    console.error('getEquipmentsOnSearch error:', error);
    throw error;
  }
};

export const getExactEquipmentFromSearch = async (equipItem) => {
  try {
    const response = await fetch(
      `${Environment.middleWareUrl}/CommonData/SaveEquipmentofCustomer`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(equipItem),
      },
    );
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to fetch equipment: ${response.status} ${errorText}`,
      );
    }
    const resJson = await response.json();
    return resJson;
  } catch (error) {
    console.error('getEquipmentsOnSearch error:', error);
    throw error;
  }
};
