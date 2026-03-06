import {Alert, Share} from 'react-native';
import RNFetchBlob from 'rn-fetch-blob';
import {
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  TOKEN,
  BEARER_VALUE,
} from '../utils/constants';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import CryptoJS from 'crypto-js';

import NetInfo from '@react-native-community/netinfo';

import {fetchDetails} from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {
  getTransactionIdFun,
  insertTransactionFun,
  UpdateTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import {addTransactionInUUID} from './uuidOperations';
import db from '../sqlDatabase/SqliteMainDb';
import Environment, { secretKeys } from '../config/Environment';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {MathTruncHandler, MathTruncStringHandler} from '../components/MathTruncHandler';
import { UseAppContext } from '../screens/AppContextLogin/LoginAppContext';

import { setPrefrences, useLoginDetailsStore } from '../store/globalStore';
import { safeParse } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import { generateUuiduuidv4 } from './Uuid';

export const getWorkorderDetailsasync = async (
  sono,
  user,
  custNo,
  additional_fields,
) => {
  try {
    // Check if there is an internet connection
    const res = {
      WorkOrderDetails: await fetchDetails(
        user,
        sono,
        custNo,
        additional_fields,
      ),
    };
    return res;
  } catch (error) {
    throw error;
  }
};

export const getWorkorderAttachments = async (
  imageId,
  wos_id,
  wowf_id,
  custNum,
  woId,
  eqptId,
  user,
) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url =
      Environment.ninePackUrl +
      `/attachment/${imageId}?workorder_step=${wos_id}&workorder_workflow=${wowf_id}&customer=${custNum}&workorder=${woId}&equipment=${eqptId}&technician=${user}`;

    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.GET, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

export const shareFun = async item => {
  const User = useLoginDetailsStore.getState()?.[Strings.EMPID];
  const Password = useLoginDetailsStore.getState()?.[Strings.PSWD];
  const Company = await getUserFromStorageAsync('companyId')
  const enableTrainingValue = await getUserFromStorageAsync('enabled_training');
  const secretKeyforPin = secretKeys.secretPin;
  const encryptedPin = CryptoJS.AES.encrypt(Password, secretKeyforPin).toString();
  const encryptedUserName = CryptoJS.AES.encrypt(User, secretKeyforPin).toString();

  const encodedPass = encryptedPin.replace(/\//g, '_').replace(/\+/g, '-');
  const encodedUserName = encryptedUserName.replace(/\//g, '_').replace(/\+/g, '-');

  const enabledTraining =
    enableTrainingValue === true || enableTrainingValue === 'true' ? 1 : 0;

  const assignIdValue =
  item?.assignment_id ??
  item?.assignId ??
  item?.assignmentId;

const woidAndAssign = encodeURIComponent(
  `woid=${item?.id}&assign_id=${assignIdValue}`
);

  const message =
    Environment.shareUrl +
    `#/WoDetails/${woidAndAssign}/${item?.Customer.id}/${encodedUserName}/${encodedPass}/${Company}/1/${enabledTraining}`;

  Share.share({ message }).catch();
};

export const addNewTag = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        Environment.ninePackUrl + '/tag',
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

    return res;
  } catch (error) {}
};

export const wostatusasync = async (sono, status) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const uuid = await generateUuiduuidv4();
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const requestUrl = Environment.ninePackUrl + `/workorder/update/${MathTruncStringHandler(sono)}/${status}`;
    await insertTransactionFun(
      'update_workorder_status',
      'Edit',
      0,
      false,
      uuid,
      requestUrl,
      {
        work_order: sono,
        status: status
      },
      isConnected,
    );
    if (isConnected) {
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          'PUT',
          Environment.ninePackUrl +
          `/workorder/update/${MathTruncStringHandler(sono)}/${status}`,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${token}`,
          },
        )

        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
            await UpdateTransactionFun(
              resJson !== null,
              resJson?.data?.wrk_ord_nbr ?? 0,
              uuid,
              resJson?.data
                ? JSON.stringify(resJson?.data)
                : null,
            );
          }

          return resJson;
        })
        .catch(_err => {
          throw new Error('Failed to update work order status online');
        });

      return res;
    } else {
      return {};
    }
  } catch (error) {
    throw error;
  }
};

export const deleteTagAsync = async (tagId, isConnected, tagData, uuidNo) => {
  try {
    const requestUrl = Environment.ninePackUrl + `/tag/${MathTruncHandler(tagId)}/${uuidNo}`;
    await addTransactionInUUID('', uuidNo);
    await insertTransactionFun(
      'Tag Delete',
      'Delete',
      tagId,
      false,
      uuidNo,
      requestUrl,
      {Tag: `Delete${tagId}`},
      isConnected,
    );
    const transId = await getTransactionIdFun(uuidNo);
    if (isConnected) {
      // Online mode
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      };
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(APIMETHODS.DELETE, requestUrl, headers)
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
            await UpdateTransactionFun(
              isConnected,
              tagId, // zero
              uuidNo, // Client-TransactionId
              JSON.stringify(resJson),
            );
          }
          return resJson;
        })
        .catch(_err => {
          throw new Error('Failed to delete tag online');
        });

      return res;
    } else {
      // Assuming you have a function to handle offline delete operations
      return {success: true, offline: true};
    }
  } catch (error) {
    return {success: false, error: error.message};
  }
};

export const deleteTagOffline = async tagId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM Transactions
         WHERE server_sync = 0 
           AND client_id = ?`,
        [tagId], // Pass the clientId as a parameter
        async (tx, result) => {
          if (result.rowsAffected > 0) {
            // Rows were successfully deleted
            await DeleteTagFromDb(tagId);
            resolve({
              success: true,
              message: `${result.rowsAffected} rows deleted.`,
            });
          } else {
            // No rows matched the condition
            resolve({
              success: false,
              message: 'No rows were deleted. Check the conditions or tagId.',
            });
          }
        },
        (tx, error) => {
          reject({
            success: false,
            message: 'Error occurred while deleting records.',
            error,
          });
        },
      );
    });
  });
};

export const deleteTagByIdLocal = tagId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM tag WHERE tag_id = ?',
          [tagId],
          (_tx, results) => {
            if (results.rowsAffected > 0) {
              resolve({success: true});
            } else {
              resolve({success: false, message: 'Tag not found'});
            }
          },
          (_tx, error) => {
            reject({success: false, error: error.message});
          },
        );
      });
    });
  };

const DeleteTagFromDb = tagId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'DELETE FROM tag WHERE tag_id = ?', // SQL query to delete a note by its ID
        [tagId], // Replace the placeholder with the actual tagId
        async (innertx, results) => {
          if (results && results.rowsAffected > 0) {
            resolve(true); // Successfully deleted
          } else {
            resolve(false); // No rows were deleted (note might not exist)
          }
        },
        error => {
          reject(error); // Reject the promise if there is an error
        },
      );
    });
  });
};

export const getCustomerInfoAsync = async (
  custId,
  userId,
  startIndex,
  endIndex,
) => {
  try {
    // Check if there is an internet connection
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      // If there's no internet connection, fetch customer info locally
      const res = {WorkOrderDetails: await fetchDetails(userId, 1871, custId)};

      return res?.WorkOrderDetails?.Customer;
    } else {
      // If there's an internet connection, fetch customer info from the API
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      };
      const url =
        Environment.ninePackUrl +
        `/customer/${MathTruncHandler(
          custId,
        )}/${userId}/${startIndex}/${endIndex}/info`;

      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(APIMETHODS.GET, url, headers)
        .then(resp => resp.json())
        .then(resJson => {
          return resJson;
        })
        .catch(_err => {});

      return res;
    }
  } catch (error) {
    throw error;
  }
};

export const getPreviousWoList = async user => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    const url =
      Environment.ninePackUrl + `/workorder/previous/technician/${user}`;

    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.GET, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

export const getDownloadData = async (user, sono) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url =
      Environment.ninePackUrl +
      `/workorder/downLoadData/${user}/${MathTruncHandler(sono)}`;
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.GET, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

export const getWorkorderPDF = async (
  woId,
  stepId,
  woWorkflowId,
  workFlowId,
) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url =
      Environment.ninePackUrl +
      `/pdf/pdfmapping_fields/${MathTruncHandler(
        woId,
      )}/${stepId}/${MathTruncHandler(woWorkflowId)}/${workFlowId}`;

    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.GET, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res.data;
  } catch (error) {}
};

export const initialBrowseData = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const response = await fetch(
      `${Environment.middleWareUrl}/CommonData/GetBrowseDetails`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    const responseData = await response.json();

    await localdbBrowse(responseData);
    return responseData;
  } catch (error) {
    throw error;
  }
};

export const localdbBrowse = async (responseData) => {
  if (!responseData?.[0]?.objects?.length) {
    return;
  }

  const browseItems = responseData[0].objects;

  // Prepare formatted data
  const formattedItems = browseItems.map(item => ({
    browse_id: item.browse_id ?? 0,
    browse_details: JSON.stringify(item.browse_details ?? [])
  }));

  const columns = ['browse_id', 'browse_details'];

  // Build placeholders and params
  const placeholders = formattedItems.map(() => `(${columns.map(() => '?').join(', ')})`).join(', ');
  const params = formattedItems.flatMap(item => columns.map(col => item[col]));

  // Single transaction / single executeSql
  db.transaction(
    tx => {
      tx.executeSql(
        `INSERT INTO browse (${columns.join(', ')})
          VALUES ${placeholders}
          ON CONFLICT (browse_id) DO UPDATE SET browse_details = excluded.browse_details`,
        params
      );
    },
    error => {},
    () =>{}
  );
};


export const downloadPreferences = async () => {
  try {
    const response = await getPreferenceAync();
    const insert_body = {
      objects: response?.data?.objects,
      tableName: response?.data?.tableName,
    };
    await insertOrReplaceBulkObjects(insert_body);

    const obj = insert_body?.objects?.[0];
    if (!obj) return;
    setPrefrences({
      work_order: safeParse(obj.work_order_preferences),
      equipment: safeParse(obj.equipment_preferences),
      customer: safeParse(obj.customer_preferences),
      contact: safeParse(obj.contact_preferences),
    });
  } catch (error) {
    console.error('Error in localdbAllTechnicians:', error.message);
  }
};

const getPreferenceAync = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/GetDivisionPreferences`,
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

export const downloadMasterFields = async () => {
  try {
    const response = await getMasterFields();
    const insert_body = {
      objects: response?.objects,
      tableName: response?.tableName,
    };

    await insertOrReplaceBulkObjects(insert_body);
  } catch (error) {
    console.error('Error in localdbAllTechnicians:', error.message);
  }
};

export const getMasterFields = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/Download/Master_fields`,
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

export const downloadTagsBasedOnSponsor = async () => {
  try {
    const response = await getTagsBasedOnSponsorId();
    const insert_body = {
      objects: response?.data,
      tableName: 'tag',
    };
    await insertOrReplaceBulkObjects(insert_body);
  } catch (error) {
    console.error('Error in localdbAllTechnicians:', error.message);
  }
};

export const getTagsBasedOnSponsorId = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    let url =
      Environment.ninePackUrl + `/maintenance/getTagsbasedonSponsor`;
    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (!response.ok) {
      throw new Error(Req_Failed_Status + response.status);
    }
    const responseJson = await response.json();
    return responseJson;
  } catch (error) {
    throw error;
  }
};

export const getWoCaliculations = async (interfacenumber,column_values) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    const url =
      Environment.middleWareUrl +
      `/CommonData/GetCalculation?interface_number=${interfacenumber}&columns=${column_values}`;

    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.GET, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

export const checkNumberOrString = value => {
  const isPureNumeric =
    typeof value === 'number' ||
    (typeof value === 'string' && /^\d+$/.test(value));
  const parsedValue = isPureNumeric ? Number(value) : String(value);
  return parsedValue;
};
