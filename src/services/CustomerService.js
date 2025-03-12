import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';
import db from '../sqlDatabase/SqliteMainDb';
import RNFetchBlob from 'rn-fetch-blob';
import NetInfo from '@react-native-community/netinfo';
import {updateCustomerInLocal} from '../sqlDatabase/LocalDbComponents/DbCustomer';
import Strings from '../utils/Strings';
import {generateUuiduuidv4} from './Uuid';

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
    const response = await fetch(DEV_NINEPACK_URL + '/customer', {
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
                  DEV_NINEPACK_URL + `/customer/${Id}`,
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
                console.log(resJson, 'customersContactArray1');
                resolve(resJson.data);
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
    const url = DEV_NINEPACK_URL + '/customer/contact/add';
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
    const url = DEV_NINEPACK_URL + '/workorder/duplicate/workorder';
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

export const createOfflineDuplicateWorder = async data => {
  try {
    const reswo = await workorderDuplicaeDetails(data);
    const resAssignment = await assignmentDataDuplicaeDetails(
      data,
      reswo?.work_order_id,
    );
    const resTech = await technicianDataDuplicaeDetails(data?.technician_code);
    const resEquipment = await equipmentDataDuplicaeDetails(data?.equipments);

    if (reswo && resAssignment && resTech) {
      const DuplicateResponse = {
        success: true,
        data: {
          WorkOrderData: {
            success: true,
            data: {
              ...reswo,
              assignmentData: [resAssignment],
              techncians: [resTech],
            },
            reason: 'Created Successfully',
          },
          workflowData: [],
          equipments: {},
          newEquipment: {},
        },
      };
      return DuplicateResponse;
    } else {
    }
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
              interface_number: data[0]?.interface_number || '',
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

const assignmentDataDuplicaeDetails = async (data, woId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM assignment WHERE work_order_id = ?`,
        [data?.workorder_id],
        async (_tx, {rows}) => {
          if (rows.raw().length > 0) {
            const uuidNo = await generateUuiduuidv4();
            const data = rows.raw();
            const AssignmentDetails = {
              assignment_id: uuidNo || null,
              sponsor_id: data[0]?.sponsor_id || null,
              work_order_id: woId || null,
              status: data[0]?.status || null,
              note: data[0]?.note || null,
              created_date: data[0]?.created_date || null,
              modified_date: data[0]?.modified_date || null,
              created_by: data[0]?.created_by || '',
              modified_by: data[0]?.modified_by || '',
              scheduled: data[0]?.scheduled || '',
              received: data[0]?.received || '',
              arrived: data[0]?.arrived || null,
              departed: data[0]?.departed || null,
              scheduled_time: data[0]?.scheduled_time || null,
              transaction_id: data[0]?.transaction_id || null,
              uuid_id: uuidNo,
              technician_code: data[0]?.technician_code || null,
              interface_number: data[0]?.interface_number || null,
            };

            resolve(AssignmentDetails);
          }
        },
        error => {
          reject(error, 'error in assignmentDataDuplicaeDetails');
        },
      );
    });
  });
};

const technicianDataDuplicaeDetails = async data => {
  for (let techId of data) {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM technician WHERE id = ?`,
          [techId],
          async (_tx, {rows}) => {
            if (rows.raw().length > 0) {
              const data = rows.raw();
              const TechnicianDetails = {
                technician_id: data[0]?.technician_id || null,
                name: data[0]?.name || null,
                email: data[0]?.email || null,
                phone: data[0]?.phone || null,
                password: data[0]?.password || null,
                division_id: data[0]?.division_id || null,
                avatar: data[0]?.avatar || null,
                status: data[0]?.status || null,
                created_by: data[0]?.created_by || null,
                modified_by: data[0]?.modified_by || null,
                created_date: data[0]?.created_date || null,
                modified_date: data[0]?.modified_date || null,
                technician_code: data[0]?.id || null,
                sponsor_id: data[0]?.sponsor_id || null,
              };

              resolve(TechnicianDetails);
            }
          },
          error => {
            reject(error, 'error in technicianDataDuplicaeDetails');
          },
        );
      });
    });
  }
};

const equipmentDataDuplicaeDetails = async data => {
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

              resolve(EquipmentDetails);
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
    if (isConnected) {
      const inpObj = {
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
        state: '',
        country: '',
        zip_code: '',
        customer_additional_fields: addtionalFields,
      };
      const token = await getUserFromStorageAsync(TOKEN);
      await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.POST,
          DEV_NINEPACK_URL + '/customer',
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
