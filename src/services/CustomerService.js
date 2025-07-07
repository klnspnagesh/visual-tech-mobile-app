import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  notesTagsTypes,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';
import db from '../sqlDatabase/SqliteMainDb';
import RNFetchBlob from 'rn-fetch-blob';
import NetInfo from '@react-native-community/netinfo';
import {updateCustomerInLocal} from '../sqlDatabase/LocalDbComponents/DbCustomer';
import Strings from '../utils/Strings';
import {generateUuiduuidv4} from './Uuid';
import {insertStepsCommon} from './WorkFlowServicesDemo';
import Environment from '../config/Environment';

export const getCustomersAsync = async () => {
  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer where sponsor_id=?',
        [sponsor_id],
        (_, {rows}) => {
          const customersArray = [];
          for (let i = 0; i < rows.length; i++) {
            customersArray.push(rows.item(i));
          }
          resolve(customersArray);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const getCustomersOnlineAsync = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(Environment.ninePackUrl + '/customer', {
      method: APIMETHODS.GET,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${token}`,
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

export const getCustomerContactsOnlineAsync = async custId => {
  try {
    if (!custId) {
      throw new Error('Customer ID is required');
    }

    const token = await getUserFromStorageAsync(TOKEN);

    const response = await fetch(
      `${Environment.middleWareUrl}/VTSCustomer/GetCustomerContactList?customer_id=${custId}`,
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
                const token = await getUserFromStorageAsync(TOKEN);
                const response = await fetch(
                  Environment.ninePackUrl + `/customer/${Id}`,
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
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    };
    const url = Environment.ninePackUrl + '/customer/contact/add';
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

export const CreateDuplicateAsyn = async data => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    };
    const url = Environment.ninePackUrl + '/workorder/duplicate/workorder';
    const response = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(data),
    });
    const responseData = await response.json();

    return responseData;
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
          console.error('SQL execution error:', error);
          reject({success: false, message: 'SQL execution failed', error});
        },
      );
    });
  });
};

export const insertAssignmentDataDuplicate = asigData => {
  const now = new Date();
  const timeUTC = now.toISOString().split('T')[1].split('.')[0] + '+00';
  const date = now.toISOString().split('T')[0];
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        // Iterate over the asigData array to insert each record
        asigData.forEach(assignment => {
          tx.executeSql(
            'INSERT INTO assignment (assignment_id , sponsor_id, status, note, scheduled, scheduled_time, transaction_id, uuid_id, technician_code, interface_number, work_order_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ?)',
            [
              assignment.assignment_id,
              assignment.sponsor_id,
              assignment.status,
              assignment.note,
              date, // Assuming each assignment object has 'scheduled'
              timeUTC, // Assuming each assignment object has 'scheduled_time'
              assignment.transaction_id,
              'test', // Assuming uuid_id is a fixed value 'test'
              assignment.technician_code,
              assignment.interface_number,
              assignment.work_order_id,
            ],
            () => {
              // Success callback (optional, handle as needed)
            },
            error => {
              console.error('Error inserting record:', error);
              reject(error);
            },
          );
        });
        resolve(); // Resolve promise after all inserts
      },
      error => {
        console.error('Transaction error:', error);
        reject(error);
      },
    );
  });
};

export const insertWorkFlowDataDuplicate = dataArray => {
  return new Promise((resolve, reject) => {
    let updatedWorkflows = []; // Initialize the updatedWorkflows array
    db.transaction(tx => {
      // Directly map dataArray and execute SQL inside the map
      const promises = dataArray?.map((data, index) => {
        return new Promise((resolve, reject) => {
          tx.executeSql(
            'INSERT INTO work_order_workflow(workflow_id, work_order_workflow_id, work_order_id, sponsor_id, label_workflow, note, created_by, created_date, exchangeId, line_number) VALUES (?,?,?,?,?,?,?,?,?,?)',
            [
              data?.WoWorkflow?.workflow_id,
              data?.WoWorkflow?.work_order_workflow_id,
              data?.WoWorkflow?.work_order_id,
              data?.WoWorkflow?.sponsor_id,
              data?.WoWorkflow?.label_workflow,
              data?.WoWorkflow?.note || null,
              data?.WoWorkflow?.created_by,
              data?.WoWorkflow?.created_date,
              false,
              data?.WoWorkflow?.line_number,
            ],
            (tx, result) => {
              if (result.rowsAffected > 0) {
                insertStepsCommon(data?.Steps)
                  .then(async () => {
                    // const addedWorkflow = await woFlowResponse(
                    //   data?.WoWorkflow?.work_order_id,
                    //   data?.WoWorkflow?.work_order_workflow_id,
                    // );

                    // If addedWorkflow has data, push it to updatedWorkflows
                    // if (addedWorkflow?.length > 0) {
                    //   updatedWorkflows.push(addedWorkflow[0]);
                    // }
                    resolve('Workflow inserted successfully');
                  })
                  .catch(error => {
                    console.error('Error inserting steps:', error);
                    reject(error);
                  });
              } else {
                reject('No rows were affected by the insert operation.');
              }
            },
            (tx, error) => {
              console.error('Error during workflow insert:', error);
              reject(error);
            },
          );
        });
      });

      // Wait for all insert operations to complete
      Promise.all(promises)
        .then(() => {
          resolve({
            message: 'All data inserted successfully!',
            updatedWorkflows,
          });
        })
        .catch(err => {
          reject(err);
        });
    });
  });
};

export const insertEquipmentDataDuplicate = equipmentsData => {
  return new Promise((resolve, reject) => {
    let updatedWorkflows = []; // Initialize the updatedWorkflows array
    db.transaction(tx => {
      const promises = equipmentsData?.map((data, index) => {
        return new Promise((resolve, reject) => {
          tx.executeSql(
            `INSERT INTO equipment (
              equipment_id,
              transaction_id,
              customer_id,
              equipment_type,
              install_date,
              manufacturer_code,
              model_number,
              serial_number,
              warranty_date,
              location,
              created_by,
              modified_by,
              created_date,
              modified_date,
              sequence_id,
              sponsor_id,
              active,
              unit_reference,
              extra_field_1,
              extra_field_2,
              extra_field_3,
              extra_field_4,
              extra_field_5,
              extra_field_6,
              extra_field_7,
              extra_field_8,
              extra_field_9,
              extra_field_10,
              extra_field_11,
              extra_field_12,
              extra_field_13,
              extra_field_14,
              extra_field_15,
              extra_field_16,
              extra_field_17,
              extra_field_18,
              extra_field_19,
              extra_field_20,
              extra_field_21,
              extra_field_22,
              extra_field_23,
              extra_field_24,
              extra_field_25,
              extra_field_26,
              extra_field_27,
              extra_field_28,
              extra_field_29,
              extra_field_30,
              note
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 
                      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              data?.equipments?.equipment_id || null,
              data?.equipments?.transaction_id || null,
              data?.equipments?.customer_id || null,
              data?.equipments?.equipment_type || null,
              data?.equipments?.install_date || null,
              data?.equipments?.manufacturer_code || null,
              data?.equipments?.model_number || null,
              data?.equipments?.serial_number || null,
              data?.equipments?.warranty_date || null,
              data?.equipments?.location || null,
              data?.equipments?.created_by || null,
              data?.equipments?.modified_by || null,
              data?.equipments?.created_date || null,
              data?.equipments?.modified_date || null,
              data?.equipments?.sequence_id || null,
              data?.equipments?.sponsor_id || null,
              data?.equipments?.active || null,
              data?.equipments?.unit_reference || null,
              data?.equipments?.extra_field_1 || '',
              data?.equipments?.extra_field_2 || '',
              data?.equipments?.extra_field_3 || '',
              data?.equipments?.extra_field_4 || '',
              data?.equipments?.extra_field_5 || '',
              data?.equipments?.extra_field_6 || '',
              data?.equipments?.extra_field_7 || '',
              data?.equipments?.extra_field_8 || '',
              data?.equipments?.extra_field_9 || '',
              data?.equipments?.extra_field_10 || '',
              data?.equipments?.extra_field_11 || '',
              data?.equipments?.extra_field_12 || '',
              data?.equipments?.extra_field_13 || '',
              data?.equipments?.extra_field_14 || '',
              data?.equipments?.extra_field_15 || '',
              data?.equipments?.extra_field_16 || '',
              data?.equipments?.extra_field_17 || '',
              data?.equipments?.extra_field_18 || '',
              data?.equipments?.extra_field_19 || '',
              data?.equipments?.extra_field_20 || '',
              data?.equipments?.extra_field_21 || '',
              data?.equipments?.extra_field_22 || '',
              data?.equipments?.extra_field_23 || '',
              data?.equipments?.extra_field_24 || '',
              data?.equipments?.extra_field_25 || '',
              data?.equipments?.extra_field_26 || '',
              data?.equipments?.extra_field_27 || '',
              data?.equipments?.extra_field_28 || '',
              data?.equipments?.extra_field_29 || '',
              data?.equipments?.extra_field_30 || '',
              data?.equipments?.note || '',
            ],
            async (tx, result) => {
              if (result.rowsAffected > 0) {
                resolve('insertEquipmentDataDuplicate inserted successfully');
                await insertIntoWorkorderEquipment(data?.newequipment);
              } else {
                reject('No rows were affected by the insert operation.');
              }
            },
            (tx, error) => {
              console.error(
                'Error during insertEquipmentDataDuplicate insert:',
                error,
              );
              reject(error);
            },
          );
        });
      });

      // Wait for all insert operations to complete
      Promise.all(promises)
        .then(() => {
          resolve({
            message: 'All data inserted successfully!',
            updatedWorkflows,
          });
        })
        .catch(err => {
          reject(err);
        });
    });
  });
};

const insertIntoWorkorderEquipment = equipmentData => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT INTO work_order_equipment (
          equipment_id,
          work_order_id,
          sponsor_id,
          created_date,
          modified_date,
          created_by,
          modified_by,
          transaction_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          equipmentData?.equipment_id,
          equipmentData?.work_order_id,
          equipmentData?.sponsor_id || null,
          equipmentData?.created_date || '',
          equipmentData?.modified_date || '',
          equipmentData?.created_by || null,
          equipmentData?.modified_by || null,
          equipmentData?.transaction_id || null,
        ],
        (_tx, result) => {
          if (result.rowsAffected > 0) {
            resolve('Equipment data inserted successfully');
          } else {
            reject(new Error('Insertion failed'));
          }
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const createOfflineDuplicateWorder = async data => {
  try {
    const reswo = await workorderDuplicaeDetails(data);
    const resAssignment = await assignmentDataDuplicaeDetails(
      data,
      reswo?.work_order_id,
    );
    const resTech = await technicianDataDuplicaeDetails(data?.technician_code);
    const resEquipment = await equipmentDataDuplicaeDetails(
      data?.equipments,
      reswo?.work_order_id,
    );
    const resWorkflow = await workFlowDataDuplicateDetails(
      data?.workorders_workflow,
      reswo?.work_order_id,
    );
    // const resWorkflowSteps = await workFlowStepsDataDuplicateDetails(data?.workorders_workflow);

    if (reswo && resAssignment && resTech) {
      const DuplicateResponse = {
        success: true,
        data: {
          WorkOrderData: {
            success: true,
            data: {
              ...reswo,
              assignmentData: resAssignment,
              techncians: resTech,
            },
            reason: 'Created Successfully',
          },
          workflowData: [...resWorkflow],
          EquipmentsResponse: [...resEquipment],
        },
      };
      return DuplicateResponse;
    } else {
    }

    //    return {
    //     "success": true,
    //     "data": {
    //         "WorkOrderData": {
    //             "success": true,
    //             "data": {
    //                 "work_order_id": 5036,
    //                 "customer_id": 800,
    //                 "work_order_date": "2025-02-27T07:16:54.782Z",
    //                 "status": "To Do",
    //                 "call_type_code": "Test",
    //                 "contact_id": 1263,
    //                 "name": "Work Order",
    //                 "description": "tes",
    //                 "sponsor_id": 1,
    //                 "modified_by": 15,
    //                 "reason": "res",
    //                 "modified_date": "2025-02-27T07:16:54.782Z",
    //                 "extra_field_1": "1",
    //                 "extra_field_2": "1",
    //                 "extra_field_3": "1",
    //                 "extra_field_4": "1",
    //                 "extra_field_5": "1",
    //                 "extra_field_6": "1",
    //                 "extra_field_7": "1",
    //                 "extra_field_8": "1",
    //                 "extra_field_9": "1",
    //                 "extra_field_10": "1",
    //                 "extra_field_11": null,
    //                 "extra_field_12": null,
    //                 "extra_field_13": null,
    //                 "extra_field_14": null,
    //                 "extra_field_15": null,
    //                 "extra_field_16": null,
    //                 "extra_field_17": null,
    //                 "extra_field_18": null,
    //                 "extra_field_19": null,
    //                 "extra_field_20": null,
    //                 "extra_field_21": null,
    //                 "extra_field_22": null,
    //                 "extra_field_23": null,
    //                 "extra_field_24": null,
    //                 "extra_field_25": null,
    //                 "extra_field_26": null,
    //                 "extra_field_27": null,
    //                 "extra_field_28": null,
    //                 "extra_field_29": null,
    //                 "extra_field_30": null,
    //                 "work_order_type": "new nbn",
    //                 "uuid_id": null,
    //                 "created_date": "2025-02-27T07:16:54.782Z",
    //                 "created_by": 15,
    //                 "bill_comment": null,
    //                 "work_comment": null,
    //                 "user_id": null,
    //                 "transaction_id": null,
    //                 "telephone": null,
    //                 "interface_number": "387732",
    //                 "assignmentData": [
    //                     {
    //                         "assignment_id": 5932,
    //                         "sponsor_id": 1,
    //                         "work_order_id": 5036,
    //                         "status": "To Do",
    //                         "note": "",
    //                         "created_date": "2025-02-27T07:16:55.258Z",
    //                         "modified_date": "2025-02-27T07:16:55.258Z",
    //                         "created_by": 15,
    //                         "modified_by": 15,
    //                         "scheduled": "2025-02-27",
    //                         "received": null,
    //                         "arrived": null,
    //                         "departed": null,
    //                         "scheduled_time": "07:16:54.782+00",
    //                         "transaction_id": null,
    //                         "uuid_id": null,
    //                         "technician_code": "16",
    //                         "interface_number": "387732"
    //                     }
    //                 ],
    //                 "techncians": [
    //                     {
    //                         "technician_id": 23,
    //                         "name": "RANDY LEONARD",
    //                         "email": "RANDY@ANDERSONLOCK.COM",
    //                         "phone": "(847) 774-9809",
    //                         "password": null,
    //                         "division_id": null,
    //                         "avatar": null,
    //                         "status": null,
    //                         "created_by": 1,
    //                         "modified_by": 1,
    //                         "created_date": "2025-02-12T16:54:37.833Z",
    //                         "modified_date": "2025-02-12T16:54:37.833Z",
    //                         "technician_code": "16",
    //                         "sponsor_id": 1
    //                     }
    //                 ]
    //             },
    //             "reason": "Created Successfully"
    //         },
    //         "workflowData": [
    //             {
    //                 "WoWorkflow": {
    //                     "work_order_workflow_id": 12839,
    //                     "workflow_id": 666,
    //                     "work_order_id": 5036,
    //                     "sponsor_id": 1,
    //                     "label_workflow": "Test New",
    //                     "note": null,
    //                     "created_by": 15,
    //                     "modified_by": 15,
    //                     "created_date": "2025-02-27T07:16:55.494Z",
    //                     "modified_date": "2025-02-27T07:16:55.494Z",
    //                     "uuid": "f6ff54953f4527de2722025124511",
    //                     "equipment_id": null,
    //                     "display_order": null,
    //                     "line_number": null
    //                 },
    //                 "Steps": [
    //                     {
    //                         "work_order_workflow_step_id": 142847,
    //                         "sponsor_id": 1,
    //                         "work_order_id": 5036,
    //                         "workflow_step_id": 5431,
    //                         "workflow_id": 666,
    //                         "line_number": 0,
    //                         "work_order_workflow_id": 12839,
    //                         "created_by": 15,
    //                         "modified_by": 15,
    //                         "created_date": "2025-02-27T07:16:55.494Z",
    //                         "modified_date": "2025-02-27T07:16:55.494Z",
    //                         "step_complete": "0",
    //                         "uuid": "f6ff54953f4527de2722025124511",
    //                         "content_note": null,
    //                         "step_icon_id": null,
    //                         "choice_result": null,
    //                         "attachment_id_list": null
    //                     }
    //                 ]
    //             },
    //             {
    //                 "WoWorkflow": {
    //                     "work_order_workflow_id": 12840,
    //                     "workflow_id": 666,
    //                     "work_order_id": 5036,
    //                     "sponsor_id": 1,
    //                     "label_workflow": "Test New",
    //                     "note": null,
    //                     "created_by": 15,
    //                     "modified_by": 15,
    //                     "created_date": "2025-02-27T07:16:55.494Z",
    //                     "modified_date": "2025-02-27T07:16:55.494Z",
    //                     "uuid": "f6ff54953f4527de2722025124511",
    //                     "equipment_id": null,
    //                     "display_order": null,
    //                     "line_number": null
    //                 },
    //                 "Steps": [
    //                     {
    //                         "work_order_workflow_step_id": 142848,
    //                         "sponsor_id": 1,
    //                         "work_order_id": 5036,
    //                         "workflow_step_id": 5431,
    //                         "workflow_id": 666,
    //                         "line_number": 0,
    //                         "work_order_workflow_id": 12840,
    //                         "created_by": 15,
    //                         "modified_by": 15,
    //                         "created_date": "2025-02-27T07:16:55.494Z",
    //                         "modified_date": "2025-02-27T07:16:55.494Z",
    //                         "step_complete": "0",
    //                         "uuid": "f6ff54953f4527de2722025124511",
    //                         "content_note": null,
    //                         "step_icon_id": null,
    //                         "choice_result": null,
    //                         "attachment_id_list": null
    //                     }
    //                 ]
    //             }
    //         ],
    //         "equipments": {
    //             "equipment_id": 23327,
    //             "transaction_id": 0,
    //             "uuid_id": null,
    //             "customer_id": 800,
    //             "equipment_type": "ACE",
    //             "location": "Yyy",
    //             "manufacturer_code": "Pigeon",
    //             "model_number": "Yy",
    //             "sequence_id": 0,
    //             "serial_number": "Rr",
    //             "created_by": 15,
    //             "modified_by": 15,
    //             "created_date": "2025-02-25T18:23:08.447Z",
    //             "modified_date": "2025-02-25T18:23:08.447Z",
    //             "extra_field_1": "Y",
    //             "extra_field_2": "T",
    //             "extra_field_3": null,
    //             "extra_field_4": "F",
    //             "extra_field_5": "T",
    //             "extra_field_6": "F",
    //             "extra_field_7": "F",
    //             "extra_field_8": "F",
    //             "extra_field_9": "T",
    //             "extra_field_10": "Gt",
    //             "extra_field_11": "T",
    //             "extra_field_12": "Y",
    //             "extra_field_13": "T",
    //             "extra_field_14": "R",
    //             "extra_field_15": "R",
    //             "extra_field_16": "R",
    //             "extra_field_17": "T",
    //             "extra_field_18": "F",
    //             "extra_field_19": "Y",
    //             "extra_field_20": "F",
    //             "extra_field_21": "T",
    //             "extra_field_22": null,
    //             "extra_field_23": null,
    //             "extra_field_24": null,
    //             "extra_field_25": null,
    //             "extra_field_26": null,
    //             "extra_field_27": null,
    //             "extra_field_28": null,
    //             "extra_field_29": null,
    //             "extra_field_30": null,
    //             "note": "Tt",
    //             "interface_number": "YOSH",
    //             "interface_sub_number": "0267",
    //             "sponsor_id": 1,
    //             "install_date": "2025-02-25",
    //             "warranty_date": "2025-02-25",
    //             "active": "1",
    //             "unit_reference": "91819"
    //         },
    //         "newEquipment": {
    //             "work_order_equipment_id": 27031,
    //             "equipment_id": 23327,
    //             "work_order_id": 5036,
    //             "sponsor_id": 1,
    //             "created_date": "2025-02-27T07:16:55.487Z",
    //             "modified_date": "2025-02-27T07:16:55.487Z",
    //             "created_by": 15,
    //             "modified_by": 15,
    //             "transaction_id": 0
    //         }
    //     }
    // }
  } catch (error) {}
};

const workorderDuplicaeDetails = async data => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM work_order WHERE work_order_id = ?`,
        [data?.workorder_id],
        async (_tx, {rows}) => {
          if (rows.raw().length > 0) {
            const uuidNo = await generateUuiduuidv4();
            const data = rows.raw();
            const woDetails = {
              work_order_id: uuidNo,
              customer_id: data[0]?.customer_id || null,
              work_order_date: data[0]?.work_order_date || null,
              status: data[0]?.status || null,
              call_type_code: data[0]?.call_type_code || null,
              contact_id: data[0]?.contact_id || null,
              name: data[0]?.name || null,
              description: data[0]?.description || null,
              sponsor_id: data[0]?.sponsor_id || null,
              modified_by: data[0]?.modified_by || null,
              reason: data[0]?.reason || null,
              modified_date: data[0]?.modified_date || null,
              extra_field_1: data[0]?.extra_field_1 || '',
              extra_field_2: data[0]?.extra_field_2 || '',
              extra_field_3: data[0]?.extra_field_3 || '',
              extra_field_4: data[0]?.extra_field_4 || '',
              extra_field_5: data[0]?.extra_field_5 || '',
              extra_field_6: data[0]?.extra_field_6 || '',
              extra_field_7: data[0]?.extra_field_7 || '',
              extra_field_8: data[0]?.extra_field_8 || '',
              extra_field_9: data[0]?.extra_field_9 || '',
              extra_field_10: data[0]?.extra_field_10 || '',
              extra_field_11: data[0]?.extra_field_11 || '',
              extra_field_12: data[0]?.extra_field_12 || '',
              extra_field_13: data[0]?.extra_field_13 || '',
              extra_field_14: data[0]?.extra_field_14 || '',
              extra_field_15: data[0]?.extra_field_15 || '',
              extra_field_16: data[0]?.extra_field_16 || '',
              extra_field_17: data[0]?.extra_field_17 || '',
              extra_field_18: data[0]?.extra_field_18 || '',
              extra_field_19: data[0]?.extra_field_19 || '',
              extra_field_20: data[0]?.extra_field_20 || '',
              extra_field_21: data[0]?.extra_field_21 || '',
              extra_field_22: data[0]?.extra_field_22 || '',
              extra_field_23: data[0]?.extra_field_23 || '',
              extra_field_24: data[0]?.extra_field_24 || '',
              extra_field_25: data[0]?.extra_field_25 || '',
              extra_field_26: data[0]?.extra_field_26 || '',
              extra_field_27: data[0]?.extra_field_27 || '',
              extra_field_28: data[0]?.extra_field_28 || '',
              extra_field_29: data[0]?.extra_field_29 || '',
              extra_field_30: data[0]?.extra_field_30 || '',
              work_order_type: data[0]?.work_order_type || '',
              uuid_id: data[0]?.uuid_id || uuidNo,
              created_date: data[0]?.created_date || '',
              created_by: data[0]?.created_by || '',
              bill_comment: data[0]?.bill_comment || null,
              work_comment: data[0]?.work_comment || null,
              user_id: data[0]?.user_id || null,
              transaction_id: data[0]?.transaction_id || null,
              telephone: data[0]?.telephone || null,
              interface_number: uuidNo || '',
            };
            resolve(woDetails);
          }
        },
        error => {
          reject(error, 'error in workorderDuplicaeDetails');
        },
      );
    });
  });
};

// const assignmentDataDuplicaeDetails = async (data , woId) =>{
//  console.log(data,"assignmentDataDuplicaeDetails999t")
//  console.log(woId,"assignmentDataDuplicaeDetails999t")
//  return new Promise((resolve, reject) => {
//    db.transaction(tx => {
//      tx.executeSql(
//        `SELECT * FROM assignment WHERE work_order_id = ?`,
//        [data?.workorder_id],
//        async(_tx, {rows}) => {
//       if(rows.raw().length > 0 ){
//        const uuidNo = await generateUuiduuidv4();
//        const data = rows.raw();
//        const AssignmentDetails = {
//                        assignment_id:uuidNo || null,
//                        sponsor_id: data[0]?.sponsor_id || null,
//                        work_order_id: woId || null,
//                        status: data[0]?.status || null,
//                        note:data[0]?.note || null,
//                        created_date: data[0]?.created_date || null,
//                        modified_date:data[0]?.modified_date || null,
//                        created_by: data[0]?.created_by || '',
//                        modified_by: data[0]?.modified_by || '',
//                        scheduled: data[0]?.scheduled || '',
//                        received: data[0]?.received || '',
//                        arrived: data[0]?.arrived || null,
//                        departed: data[0]?.departed || null ,
//                        scheduled_time:data[0]?.scheduled_time || null,
//                        transaction_id: data[0]?.transaction_id || null,
//                        uuid_id: uuidNo,
//                        technician_code: data[0]?.technician_code || null,
//                        interface_number: data[0]?.interface_number || null,
//        };
//        console.log(AssignmentDetails,"assignmentDataDuplicaeDetails")
//        resolve(AssignmentDetails);
//       }
//        console.log(rows.raw(),"assignmentDataDuplicaeDetails")
//        },
//        error => {
//          reject(error, 'error in assignmentDataDuplicaeDetails');
//        },
//      );
//    });
//  });
// }

const assignmentDataDuplicaeDetails = async (data, woId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM assignment WHERE work_order_id = ?`,
        [data?.workorder_id],
        async (_tx, {rows}) => {
          const rowData = rows.raw ? rows.raw() : Array.from(rows); // Convert to array if needed

          if (rowData.length > 0) {
            const assignments = await Promise.all(
              rowData.map(async row => {
                const uuidNo = await generateUuiduuidv4(); // Generate a unique UUID for each row

                return {
                  assignment_id: uuidNo || null,
                  sponsor_id: row?.sponsor_id || null,
                  work_order_id: woId || null,
                  status: row?.status || null,
                  note: row?.note || null,
                  created_date: row?.created_date || null,
                  modified_date: row?.modified_date || null,
                  created_by: row?.created_by || '',
                  modified_by: row?.modified_by || '',
                  scheduled: row?.scheduled || '',
                  received: row?.received || '',
                  arrived: row?.arrived || null,
                  departed: row?.departed || null,
                  scheduled_time: row?.scheduled_time || null,
                  transaction_id: row?.transaction_id || null,
                  uuid_id: uuidNo,
                  technician_code: row?.technician_code || null,
                  interface_number: row?.interface_number || null,
                };
              }),
            );

            resolve(assignments);
          } else {
            resolve([]); // Return an empty array if no data is found
          }
        },
        error => reject(error), // Properly handle errors
      );
    });
  });
};

const technicianDataDuplicaeDetails = async data => {
  try {
    const technicianPromises = data.map(techId => {
      return new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM technician WHERE id = ?`,
            [techId],
            async (_tx, {rows}) => {
              const rowData = rows.raw ? rows.raw() : Array.from(rows); // Convert to array if needed

              if (rowData.length > 0) {
                const technicianDetails = {
                  technician_id: rowData[0]?.technician_id || null,
                  name: rowData[0]?.name || null,
                  email: rowData[0]?.email || null,
                  phone: rowData[0]?.phone || null,
                  password: rowData[0]?.password || null,
                  division_id: rowData[0]?.division_id || null,
                  avatar: rowData[0]?.avatar || null,
                  status: rowData[0]?.status || null,
                  created_by: rowData[0]?.created_by || null,
                  modified_by: rowData[0]?.modified_by || null,
                  created_date: rowData[0]?.created_date || null,
                  modified_date: rowData[0]?.modified_date || null,
                  technician_code: rowData[0]?.id || null,
                  sponsor_id: rowData[0]?.sponsor_id || null,
                };

                resolve(technicianDetails);
              } else {
                resolve(null); // If no data found, resolve with null
              }
            },
            error => reject(error), // Reject on SQL error
          );
        });
      });
    });

    const results = await Promise.all(technicianPromises);
    return results.filter(Boolean); // Remove `null` values (i.e., technicians not found)
  } catch (error) {
    console.error('Error fetching technician details:', error);
    throw error;
  }
};

const equipmentDataDuplicaeDetails = async (data, woId) => {
  // Array to store promises
  const promises = data.map(equipId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM equipment WHERE equipment_id = ?`,
          [equipId],
          async (_tx, {rows}) => {
            if (rows.raw().length > 0) {
              const uuidNo = await generateUuiduuidv4();
              const woEqpData = await getWorkOrderEquipmentData(
                equipId,
                uuidNo,
                woId,
              );
              const data = rows.raw();
              const EquipmentDetails = {
                equipment_id: uuidNo || null,
                transaction_id: data[0]?.transaction_id || null,
                uuid_id: uuidNo,
                customer_id: data[0]?.customer_id || null,
                equipment_type: data[0]?.equipment_type || null,
                location: data[0]?.location || null,
                manufacturer_code: data[0]?.manufacturer_code || null,
                model_number: data[0]?.model_number || null,
                sequence_id: data[0]?.sequence_id || null,
                serial_number: data[0]?.serial_number || null,
                created_by: data[0]?.created_by || null,
                modified_by: data[0]?.modified_by || null,
                created_date: data[0]?.created_date || null,
                modified_date: data[0]?.modified_date || null,
                extra_field_1: data[0]?.extra_field_1 || null,
                extra_field_2: data[0]?.extra_field_2 || null,
                extra_field_3: data[0]?.extra_field_3 || null,
                extra_field_4: data[0]?.extra_field_4 || null,
                extra_field_5: data[0]?.extra_field_5 || null,
                extra_field_6: data[0]?.extra_field_6 || null,
                extra_field_7: data[0]?.extra_field_7 || null,
                extra_field_8: data[0]?.extra_field_8 || null,
                extra_field_9: data[0]?.extra_field_9 || null,
                extra_field_10: data[0]?.extra_field_10 || null,
                extra_field_11: data[0]?.extra_field_11 || null,
                extra_field_12: data[0]?.extra_field_12 || null,
                extra_field_13: data[0]?.extra_field_13 || null,
                extra_field_14: data[0]?.extra_field_14 || null,
                extra_field_15: data[0]?.extra_field_15 || null,
                extra_field_16: data[0]?.extra_field_16 || null,
                extra_field_17: data[0]?.extra_field_17 || null,
                extra_field_18: data[0]?.extra_field_18 || null,
                extra_field_19: data[0]?.extra_field_19 || null,
                extra_field_20: data[0]?.extra_field_20 || null,
                extra_field_21: data[0]?.extra_field_21 || null,
                extra_field_22: data[0]?.extra_field_22 || null,
                extra_field_23: data[0]?.extra_field_23 || null,
                extra_field_24: data[0]?.extra_field_24 || null,
                extra_field_25: data[0]?.extra_field_25 || null,
                extra_field_26: data[0]?.extra_field_26 || null,
                extra_field_27: data[0]?.extra_field_27 || null,
                extra_field_28: data[0]?.extra_field_28 || null,
                extra_field_29: data[0]?.extra_field_29 || null,
                extra_field_30: data[0]?.extra_field_30 || null,
                note: data[0]?.note || null,
                interface_number: data[0]?.interface_number || null,
                interface_sub_number: data[0]?.interface_sub_number || null,
                sponsor_id: data[0]?.sponsor_id || null,
                install_date: data[0]?.install_date || null,
                warranty_date: data[0]?.warranty_date || null,
                active: data[0]?.active || null,
                unit_reference: data[0]?.unit_reference || null,
              };

              const EquipmentData = {
                equipments: {
                  ...EquipmentDetails,
                },
                newequipment: {
                  ...woEqpData,
                },
              };

              resolve(EquipmentData);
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

// export const CreateDuplicateAsyn = async data => {
//   try {
//     const token = await getUserFromStorageAsync(TOKEN);
//     const headers = {
//       'Content-Type': 'application/json',
//       Accept: 'application/json',
//       Authorization: `Bearer ${token}`,
//     };
//     const url =
//       'https://vtapi-dev.azurewebsites.net/workorder/duplicate/workorder';
//     const response = await fetch(url, {
//       method: 'POST',
//       headers: headers,
//       body: JSON.stringify(data),
//     });

//     if (!response.ok) {
//       throw new Error('error create Wo');
//     }
//     const responseData = await response.json();
//     return responseData;
//   } catch (error) {
//     throw error;
//   }
// };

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
          note: customerData?.note,
          extra_field_1: addtionalFields[0]?.value
            ? addtionalFields[0]?.value
            : '',
          extra_field_2: addtionalFields[1]?.value
            ? addtionalFields[1]?.value
            : '',
          extra_field_3: addtionalFields[2]?.value
            ? addtionalFields[2]?.value
            : '',
          extra_field_4: addtionalFields[3]?.value
            ? addtionalFields[3]?.value
            : '',
          extra_field_5: addtionalFields[4]?.value
            ? addtionalFields[4]?.value
            : '',
          extra_field_6: addtionalFields[5]?.value
            ? addtionalFields[5]?.value
            : '',
          extra_field_7: addtionalFields[6]?.value
            ? addtionalFields[6]?.value
            : '',
          extra_field_8: addtionalFields[7]?.value
            ? addtionalFields[7]?.value
            : '',
          extra_field_9: addtionalFields[8]?.value
            ? addtionalFields[8]?.value
            : '',
          extra_field_10: addtionalFields[9]?.value
            ? addtionalFields[9]?.value
            : '',
          extra_field_11: addtionalFields[10]?.value
            ? addtionalFields[10]?.value
            : '',
          extra_field_12: addtionalFields[11]?.value
            ? addtionalFields[11]?.value
            : '',
          extra_field_13: addtionalFields[12]?.value
            ? addtionalFields[12]?.value
            : '',
          extra_field_14: addtionalFields[13]?.value
            ? addtionalFields[13]?.value
            : '',
          extra_field_15: addtionalFields[14]?.value
            ? addtionalFields[14]?.value
            : '',
          extra_field_16: addtionalFields[15]?.value
            ? addtionalFields[15]?.value
            : '',
          extra_field_17: addtionalFields[16]?.value
            ? addtionalFields[16]?.value
            : '',
          extra_field_18: addtionalFields[17]?.value
            ? addtionalFields[17]?.value
            : '',
          extra_field_19: addtionalFields[18]?.value
            ? addtionalFields[18]?.value
            : '',
          extra_field_20: addtionalFields[19]?.value
            ? addtionalFields[19]?.value
            : '',
          extra_field_21: addtionalFields[20]?.value
            ? addtionalFields[20]?.value
            : '',
          extra_field_22: addtionalFields[21]?.value
            ? addtionalFields[21]?.value
            : '',
          extra_field_23: addtionalFields[22]?.value
            ? addtionalFields[22]?.value
            : '',
          extra_field_24: addtionalFields[23]?.value
            ? addtionalFields[23]?.value
            : '',
          extra_field_25: addtionalFields[24]?.value
            ? addtionalFields[24]?.value
            : '',
          extra_field_26: addtionalFields[25]?.value
            ? addtionalFields[25]?.value
            : '',
          extra_field_27: addtionalFields[26]?.value
            ? addtionalFields[26]?.value
            : '',
          extra_field_28: addtionalFields[27]?.value
            ? addtionalFields[27]?.value
            : '',
          extra_field_29: addtionalFields[28]?.value
            ? addtionalFields[28]?.value
            : '',
          extra_field_30: addtionalFields[29]?.value
            ? addtionalFields[29]?.value
            : '',
        },
      };

      const token = await getUserFromStorageAsync(TOKEN);
      await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.POST,
          Environment.ninePackUrl + '/customer/add/uuid',
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${token}`,
          },

          JSON.stringify(inpObj),
        )
        .then(resp => resp.json())
        .then(resJson => {
          return resJson;
        })
        .catch(_err => {});
    }
    const updateCustomerInLDB = await updateCustomerInLocal(
      customerData,
      addtionalFields,
    );

    return {success: true, data: updateCustomerInLDB};
  } catch (error) {}
};

export const getContactId = async () => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      return new Promise((resolve, reject) => {
        let maxContactId = 0;

        // Fetch max contact_id from SQLite database
        db.transaction(tx => {
          tx.executeSql(
            'SELECT MAX(contact_id) AS maxId FROM contact',
            [],
            (_tx, result) => {
              maxContactId = result.rows.item(0).maxId || 0;
              const newContactId = maxContactId + 1;

              resolve({data: newContactId});
            },
            error => {
              reject(error); // Reject if there's an error in the SQL execution
            },
          );
        });
      });
    } else {
      throw new Error('No network connection');
    }
  } catch (error) {
    throw error;
  }
};
