import {Share} from 'react-native';
import RNFetchBlob from 'rn-fetch-blob';
import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  DEV_NINEPACK_URL_SHARE,
  APIMETHODS,
  TOKEN,
  AZURE_SHAREURL,
  DEV_AZUREMIDDLEWARENINEPACK_URL,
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

export const getWorkorderDetailsasync = async (sono, user, custNo) => {
  try {
    // Check if there is an internet connection
    // const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    // if (!isConnected) {
    const res = {WorkOrderDetails: await fetchDetails(user, sono, custNo)};

    return res;
  } catch (error) {
    // else {
    //   const token = await getUserFromStorageAsync(TOKEN);
    //   const headers = {
    //     'Content-Type': CONTENT_TYPE,
    //     Accept: ACCEPT,
    //     Authorization: `Bearer ${token}`,
    //   };
    //   const url =
    //     DEV_NINEPACK_URL + `/workorder/details/${sono}/${user}/${custNo}`;

    //   const res = await RNFetchBlob.config({
    //     trusty: true,
    //   })
    //     .fetch(APIMETHODS.GET, url, headers)
    //     .then(resp => resp.json())
    //     .then(resJson => {
    //       return resJson;
    //     })
    //     .catch(_err => {});

    //   return res;
    // }
    // }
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
      DEV_NINEPACK_URL +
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
  const User = await getUserFromStorageAsync('EmpID');
  const Password = await getUserFromStorageAsync('pswd');
  const Company = await getUserFromStorageAsync('companyId');
  const secretKeyforPin = '1234';
  const encryptedPin = CryptoJS.AES.encrypt(
    Password,
    secretKeyforPin,
  ).toString();

  const encodedPass = encryptedPin.replace(/\//g, '_').replace(/\+/g, '-');

  Share.share({
    message:
      AZURE_SHAREURL +
      `#/WoDetails/${item.id}/${item.Customer.id}/${User}/${encodedPass}/0/1`,
  }).catch();
};

export const addNewTag = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + '/tag',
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
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        'PUT',
        DEV_NINEPACK_URL + `/workorder/update/${Math.trunc(sono)}/${status}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )

      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

// export const deleteTagAsync = async (tagId,isConnected) => {

//   try {
//     const token = await getUserFromStorageAsync(TOKEN);
//     const headers = {
//       'Content-Type': CONTENT_TYPE,
//       Accept: ACCEPT,
//       Authorization: `Bearer ${token}`,
//     };
//     const url = DEV_NINEPACK_URL + `/tag/${tagId}`;
//     const res = await RNFetchBlob.config({
//       trusty: true,
//     })
//       .fetch(APIMETHODS.DELETE, url, headers)
//       .then(resp => resp.json())
//       .then(resJson => {
//         return resJson;
//       })
//       .catch(_err => {});

//     return res;
//   } catch (error) {}
// };

export const deleteTagAsync = async (tagId, isConnected, tagData, uuidNo) => {
  try {
    const requestUrl = DEV_NINEPACK_URL + `/tag/${Math.trunc(tagId)}`;
    await addTransactionInUUID('', uuidNo);
    await insertTransactionFun(
      'Tag Delete',
      'Delete',
      tagId,
      false,
      uuidNo,
      requestUrl,
      JSON.stringify({Tag: `Delete${tagId}`}),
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
      // Offline mode
      // await insertTransactionFun(
      //   'tags',
      //   'Delete',
      //   tagId, //TODO: index id must  decide based on future requirement
      //   isConnected,
      //   tagId, // Client-UUID
      //   requestUrl,
      //   JSON.stringify(tagData),
      //   isConnected,
      // );

      // Assuming you have a function to handle offline delete operations
      return {success: true, offline: true};
    }
  } catch (error) {
    console.error('Error in deleteTagAsync:', error);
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
          console.error('Error deleting records:', error.message);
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
        DEV_NINEPACK_URL +
        `/customer/${Math.trunc(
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

    const url = DEV_NINEPACK_URL + `/workorder/previous/technician/${user}`;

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
      DEV_NINEPACK_URL + `/workorder/downLoadData/${user}/${Math.trunc(sono)}`;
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
      // DEV_NINEPACK_URL + `/pdf/field/mapping/workorder/${woId}/${stepId}`;
      DEV_NINEPACK_URL +
      `/pdf/pdfmapping_fields/${Math.trunc(woId)}/${stepId}/${Math.trunc(
        woWorkflowId,
      )}/${workFlowId}`;
    // /pdf/field/mapping/workorder/${woId}/workflowstep/${stepId}/workorder_workflow/${woWorkflowId}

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
      `${DEV_AZUREMIDDLEWARENINEPACK_URL}/CommonData/GetBrowseDetails`,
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

export const localdbBrowse = async responseData => {
  const browseData = responseData; // Fetch your browse data (make sure this is implemented properly)

  try {
    // Iterate over the 'objects' array in the response
    browseData[0].objects.forEach(browseItem => {
      const browseId = browseItem.browse_id;
      const browseDetails = JSON.stringify(browseItem.browse_details); // Convert browse_details array to a JSON string

      // Start the transaction
      db.transaction(tx => {
        // Insert the data into the browse table, using JSON.stringify for the browse_details array
        tx.executeSql(
          `INSERT INTO browse (
                  browse_id, 
                  browse_details
                ) VALUES (?, ?) ON CONFLICT (browse_id) DO UPDATE SET 
                  browse_details = excluded.browse_details`,
          [
            browseId,
            browseDetails, // Insert the JSON string of browse_details
          ],
          (tx, results) => {
            tx.executeSql('SELECT * FROM browse', [], (_tx, RES) => {
              const browseArray = [];
              for (let i = 0; i < RES.rows.length; i++) {
                browseArray.push(RES.rows.item(i));
              }
              // You can process browseArray here if needed
            });
          },
          error => {
            console.error('Error executing query: ', error);
          },
        );
      });
    });
  } catch (error) {
    console.error('Error: ', error);
  }
};
