import RNFetchBlob from 'rn-fetch-blob';
import NetInfo from '@react-native-community/netinfo';
import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  EMP_NAME,
  APIMETHODS,
  SERVICESID,
  CHAT_AUTH_ENDPOINT,
  GET_TECH_ENDPOINT,
  GET_EMAILS_ENDPOINT,
  TOKEN,
  CREATECHAT_ENDPOINT,
  ADDPARCIPANT_ENDPOINT,
  VIDEO_TOKEN_ENDPOINT,
  FIREBASE_SERVER_KEY,
  FIREBASE_PUSH_NOTIFICATION,
  DEVICE_DETAILS_LIST,
  DEVICE_DETAIL_ADD,
  REMOVE_PARTICIPANT_API,
  DELETE_CONVERSATION,
  Req_Failed_Status,
  BEARER_VALUE,
} from '../utils/constants';
import {saveUserInLocalStorageAsync} from './LocalStorage';
import {getUserFromStorageAsync} from './LocalStorage';

import {fetchWoList} from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import Strings from '../utils/Strings';

import db from '../sqlDatabase/SqliteMainDb';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import moment from 'moment';
import {Alert} from 'react-native';

export const loginAsync = async (username, password, companyId) => {
  console.log(username, password, companyId, 'inputdatalogin');
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.GET,
          DEV_NINEPACK_URL +
            `/auth/${username}/${password}/company/${companyId}?sponsor_id=1&ip_address=12&os=12&device=12&app_type=virtual tech mobile`,
          {
            // https://vtapi-dev.azurewebsites.net/auth/124/124/company/2?ip_address=1&os=1&device=1&app_type=virtual%20tech%20mobile
            'Content-Type': CONTENT_TYPE,
            // Accept: ACCEPT,
          },
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
            console.log(resJson, 'line5777');
            await saveUserInLocalStorageAsync(
              resJson.data.technician_name,
              EMP_NAME,
            );
            await saveUserInLocalStorageAsync(resJson?.data.token, TOKEN);
            await saveUserInLocalStorageAsync(
              resJson?.data?.contact_number,
              'PHONENBR',
            );
            await saveUserInLocalStorageAsync(resJson?.data?.email, 'EMAIL');
          }
          console.log(resJson, 'line67');
          return resJson;
        })
        .catch(err => {
          return err;
        });

      return res;
    } else {
      const success = await findByUserName(username, password);
      return success;
    }
  } catch (error) {}
};

//MIDDLEWARELOGIN
// export const loginMiddlewareAsync = async (username, password, companyId) => {
// const inpObj = {
//   TechCode: '0128',
//   TechDate: '01/05/2023',
//   CallingType: 'TechCall',
//   WorkOrderNo: '',
//   SponsorId: 1,
// };

//   console.log(username, password, companyId, 'inputdatalogin');
//   const network = await InternetConnectionCheck();
//   try {
//     if (network) {
//       const res = await RNFetchBlob.config({
//         trusty: true,
//       })
//         .fetch(
//           APIMETHODS.POST,
//           DEV_NINEPACK_URL +
//             `/auth/${username}/${password}/company/${companyId}?sponsor_id=12&ip_address=12&os=12&device=12&app_type=virtual tech mobile`,
//           {
//             'Content-Type': CONTENT_TYPE,
//             Accept: ACCEPT,
//           },
//         )

// body: JSON.stringify(inpObj),
//         .then(resp => resp.json())
//         .then(async resJson => {
//           if (resJson.success) {
//             await saveUserInLocalStorageAsync(
//               resJson.data.technician_name,
//               EMP_NAME,
//             );
//             await saveUserInLocalStorageAsync(resJson?.data.token, TOKEN);
//             await saveUserInLocalStorageAsync(
//               resJson?.data?.contact_number,
//               'PHONENBR',
//             );
//             await saveUserInLocalStorageAsync(resJson?.data?.email, 'EMAIL');
//           }
//           console.log(resJson, 'loginsuccess');
//           return resJson;
//         })
//         .catch(err => {
//           return err;
//         });

//       return res;
//     } else {
//       const success = await findByUserName(username, password);
//       return success;
//     }
//   } catch (error) {}
// };

export const loginUserDataAsync = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + `/workorder/getUserData`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        // JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

//need to conform
export const getRegenerateTokenLogin = async token => {
  return fetch(`https://dev-api.9packsoftware.com/auth/regenerate/${token}`, {
    method: 'GET',
    headers: {
      accept: '/',
    },
  })
    .then(response => {
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      return response.json();
    })
    .then(data => {
      saveUserInLocalStorageAsync(data?.data?.token, TOKEN);
      return data;
      // Return the response data
    })
    .catch(error => {
      throw error; // Rethrow the error for the caller to handle
    });
};

async function findByUserName(userName, password) {
  try {
    const res = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        try {
          tx.executeSql(
            'SELECT * FROM users WHERE user_name = ? AND password = ?',
            [userName, password],
            (txn, results) => {
              if (results.rows.length > 0) {
                resolve(results.rows.item(0)); // Resolve with the user object
              } else {
                resolve(null); // Resolve with null if no user found
              }
            },
            error => {
              reject(error); // Reject with the error
            },
          );
        } catch (error) {
          reject(error); // Reject with the error
        } finally {
          // Optional: You can add cleanup or logging here
        }
      });
    });
    return res;
  } catch (error) {
    throw error; // Throw the error for handling at a higher level
  }
}

export const workorderListAsync = async () => {
  const date = new Date();
  const token =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJDTGllbnRDb2RlIjoiQU5EMTAwMCIsIkludGVncmF0aW9uQ29kZSI6IkFORCIsImV4cCI6MTcyMTEzNDA3MywiaXNzIjoiOXBhY2siLCJhdWQiOiI5cGFjayJ9.6hH75bLGRYyjdiYtuSIPZPHj9VCIvxysRiwytMg2CZo';

  const ViewLimitStatus = await getUserFromStorageAsync(Strings.VIEWLIMIT);
  const Tech_Id = await getUserFromStorageAsync(Strings.TECH_ID);
  const Sponsor = await getUserFromStorageAsync(Strings.SPONSOR);
  const CompanyID = await getUserFromStorageAsync(Strings.COMPANYID2);

  // const ViewLimitStatus = await getUserFromStorageAsync(Strings.VIEWLIMIT);
  console.log(Tech_Id, ViewLimitStatus, CompanyID, Sponsor, 'line175');

  const inpObj = {
    TechCode: Tech_Id,
    TechDate: '01/05/2023',
    CallingType: 'TechCall',
    WorkOrderNo: '',
    SponsorId: Sponsor,
    CompanyId: CompanyID,
  };
  console.log(inpObj, 'line25666');
  try {
    // const token = await getUserFromStorageAsync(TOKEN);
    console.log(token, 'token');
    const response = await fetch(
      'https://vt-script-middleware.azurewebsites.net/api/CommonData/GetCommonData', // Replace with your API endpoint
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify(inpObj), // Convert input object to JSON string
      },
    );

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    const responseData = await response.json(); // Parse response data
    console.log(responseData, 'line269'); // Log response data
    return responseData; // Return parsed data
  } catch (error) {
    console.error('Error fetching work orders:', error);
    throw error; // Propagate the error
  }
};
//recently commented
// export const workorderListAsync = async () => {
//   const date = new Date();

//   //const formattedToDate = moment(date, 'MM-DD-YYYY').format('MM-DD-YYYY');

//   const formattedToDate = moment(date, 'MM-DD-YYYY').format('MM-DD-YYYY');

//   const formattedFromDate = moment(date, 'MM-DD-YYYY').format('MM-DD-YYYY');

//   try {
//     const isConnected = await NetInfo.fetch().then(state => state.isConnected);
//     const token = await getUserFromStorageAsync(TOKEN);
//     const headers = {
//       'Content-Type': CONTENT_TYPE,
//       Accept: ACCEPT,
//       Authorization: `Bearer ${token}`,
//     };
//     // let url = DEV_NINEPACK_URL + `/workorder/list/${userId}`;
//     let url = DEV_NINEPACK_URL + `/workorder/downLoadData`;
//     url += `?toDate=${formattedToDate}&fromDate=${formattedFromDate}`;
//     const response = await fetch(url, {
//       method: APIMETHODS.GET,
//       headers: headers,
//     });

//     if (!response.ok) {
//       throw new Error(Req_Failed_Status + response.status);
//     }
//     const responseJson = await response.json();

//     return responseJson;
//   } catch (error) {
//     throw error;
//   }
// };

// export const workorderListAsync = async (userId, toDate, fromDate) => {
//   try {
//     const isConnected = await NetInfo.fetch().then(state => state.isConnected);
//     if (!isConnected) {
//       const user = await getUserFromStorageAsync(Strings.EMPID);
//       const res = await fetchWoList(user, userId);
//       return res;
//     } else {
//       const token = await getUserFromStorageAsync(TOKEN);
//       const headers = {
//         'Content-Type': CONTENT_TYPE,
//         Accept: ACCEPT,
//         Authorization: `Bearer ${token}`,
//       };
//       let url = DEV_NINEPACK_URL + `/workorder/list/${userId}`;

//       if (toDate && fromDate) {
//         url += `?toDate=${toDate}&fromDate=${fromDate}`;
//       }

//       const response = await fetch(url, {
//         method: APIMETHODS.GET,
//         headers: headers,
//       });

//       if (!response.ok) {
//         throw new Error(Req_Failed_Status + response.status);
//       }
//       const responseJson = await response.json();
//       return responseJson;
//     }
//   } catch (error) {
//     throw error;
//   }
// };

export const generateTokenAsync = async user => {
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(
      APIMETHODS.POST,
      DEV_NINEPACK_URL + CHAT_AUTH_ENDPOINT,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
      },
      JSON.stringify({
        serviceSid: SERVICESID,
        identity: user,
      }),
    )
    .then(resp => resp.json())
    .then(resJson => {
      return resJson.content;
    })
    .catch(err => {
      return err.success;
    });
  return res;
};

export const getContactsAsync = async () => {
  const token = await getUserFromStorageAsync(TOKEN);
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(APIMETHODS.GET, DEV_NINEPACK_URL + GET_TECH_ENDPOINT, {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${token}`, // Add the authorization token here
    })
    .then(resp => resp.json())
    .then(resJson => {
      if (resJson?.data?.length > 0) {
        const technicians = resJson.data.filter(item => {
          return item.name !== '' && item;
        });
        return technicians;
      }
    })
    .catch(_err => {});
  return res;
};

export const readMailsFromCust = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })

      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + GET_EMAILS_ENDPOINT,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${token}`, // Add the authorization token here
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

export const createConversationAsync = async name => {
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(
      APIMETHODS.POST,
      DEV_NINEPACK_URL + CREATECHAT_ENDPOINT,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
      },
      JSON.stringify({
        name: `Support Chat with ${name}`,
      }),
    )
    .then(resp => resp.json())
    .then(resJson => {
      return resJson.content;
    })
    .catch(_err => {});
  return res;
};

export const addParticipant = async (token, user) => {
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(
      APIMETHODS.POST,
      DEV_NINEPACK_URL + ADDPARCIPANT_ENDPOINT,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
      },
      JSON.stringify({
        chatID: token,
        identity: user,
      }),
    )
    .then(resp => resp.json())
    .then(resJson => {
      return resJson.content;
    })
    .catch(_err => {});
  return res;
};

export const generateVideoToken = async (user, room) => {
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(
      APIMETHODS.POST,
      DEV_NINEPACK_URL + VIDEO_TOKEN_ENDPOINT,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
      },
      JSON.stringify({
        room: room,
        identity: user,
      }),
    )
    .then(resp => resp.json())
    .then(resJson => {
      return resJson.content;
    })
    .catch(err => {
      return err.success;
    });
  return res;
};

export const pushnotifcationasync = async inpObj => {
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        FIREBASE_PUSH_NOTIFICATION,
        {
          'Content-Type': CONTENT_TYPE,
          Authorization: FIREBASE_SERVER_KEY,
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
export const getMediaCenterGalleryAsync = async user => {
  const token = await getUserFromStorageAsync(TOKEN);
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(
      APIMETHODS.GET,
      DEV_NINEPACK_URL + `/attachment/library/${user}/date/0`,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${token}`, // Add the authorization token here
      },
    )
    .then(resp => resp.json())
    .then(resJson => {
      return resJson.data;
    })
    .catch(_err => {});
  return res;
};

export const getDeviceDetailsList = async () => {
  const token = await getUserFromStorageAsync(TOKEN);
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(APIMETHODS.GET, DEV_NINEPACK_URL + DEVICE_DETAILS_LIST, {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${token}`, // Add the authorization token here
    })
    .then(resp => resp.json())
    .then(resJson => {
      return resJson.data;
    })
    .catch(_err => {});
  return res;
};

export const addDeviceDetailsfun = async inpObj => {
  const token = await getUserFromStorageAsync(TOKEN);
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + DEVICE_DETAIL_ADD,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${token}`, // Add the authorization token here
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

export const removeParticipants = async (token, user) => {
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(
      APIMETHODS.POST,
      DEV_NINEPACK_URL + REMOVE_PARTICIPANT_API,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
      },
      JSON.stringify({
        conversationID: token,
        participantID: user,
      }),
    )
    .then(resp => resp.json())
    .then(resJson => {
      return resJson.content;
    })
    .catch(_err => {});
  return res;
};

export const deleteCoversation = async token => {
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(
      APIMETHODS.POST,
      DEV_NINEPACK_URL + DELETE_CONVERSATION,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
      },
      JSON.stringify({
        conversationID: token,
      }),
    )
    .then(resp => resp.json())
    .then(resJson => {
      return resJson.content;
    })
    .catch(_err => {});
  return res;
};

export const downloadAttachmentsAsync = async requestData => {
  const date = new Date();
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const userId = requestData.techId;
    const fromDate = requestData.fromDate;
    const toDate = requestData.toDate;

    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    let url = DEV_NINEPACK_URL + `/attachment/technician/${userId}`; // TODO : WO should consider
    url += `?toDate=${toDate}&fromDate=${fromDate}`;

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (!response.ok) {
      throw new Error(Req_Failed_Status + response.status);
    }
    const responseJson = await response.json();

    // Store downloaded attachments in AsyncStorage

    // configureBackgroundFetch(requestData);
    return responseJson?.data;
  } catch (error) {
    throw error;
  }
};
