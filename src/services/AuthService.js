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
  WO_FIREBASE_PUSH_NOTIFICATION,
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
  const network = await InternetConnectionCheck();
  try {
    if (network) {
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.GET,
          DEV_NINEPACK_URL +
            `/auth/${username}/${password}/company/${companyId}?sponsor_id=1&ip_address=12&os=12&device=12&app_type=visual tech mobile`,
          {
            // https://vtapi-dev.azurewebsites.net/auth/124/124/company/2?ip_address=1&os=1&device=1&app_type=virtual%20tech%20mobile
            'Content-Type': CONTENT_TYPE,
            // Accept: ACCEPT,
          },
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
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
            await saveUserInLocalStorageAsync(
              resJson?.data?.techcode,
              'USERNAME',
            );
          }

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

export const middlewareloginAsync = async (clientCode, integrationCode) => {
  try {
    const response = await fetch(
      'https://vt-script-middleware.azurewebsites.net/api/Login',
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          ClientCode: clientCode,
          IntegrationCode: integrationCode,
        }),
      },
    );

    if (!response.ok) {
      throw new Error('Login failed');
    }

    const resJson = await response.json();

    return resJson;
  } catch (error) {
    console.error('Error during login:', error);
    throw error;
  }
};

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

export const resetPasswordApi = async (email, username, password) => {
  try {
    const response = await fetch(
      'https://vtapi-dev.azurewebsites.net/auth/reset_password',
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_email: email.toLowerCase(),
          user_name: username.toLowerCase(),
          new_pass: password,
        }),
      },
    );

    if (!response.ok) {
      const errorDetails = await response.json();
      throw new Error(errorDetails.message || 'Something went wrong!');
    }

    return await response.json();
  } catch (error) {
    throw error;
  }
};

export const forgetPasswordAPI = async userEmail => {
  const url = 'https://vtapi-dev.azurewebsites.net/auth/forgetPassword';
  const headers = {'Content-Type': 'application/json'};
  const body = JSON.stringify({user_email: userEmail.toLowerCase()});

  try {
    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body,
    });

    if (!response.ok) {
      throw new Error('Invalid email. User data not found in the database.');
    }

    return await response.json();
  } catch (error) {
    throw error;
  }
};

export const UsersDataAsync = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + `/maintenance/user/setup/fetch`,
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

// export const mmidlewareloginAsync = async () => {
//   try {
//     // Replace with your actual login logic
//     const username = await getUserFromStorageAsync(Strings.USERNAME);
//     const password = await getUserFromStorageAsync(Strings.PASSWORD);

//     const response = await fetch('https://your-authentication-endpoint', {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json',
//       },
//       body: JSON.stringify({ username, password }),
//     });

//     if (!response.ok) {
//       throw new Error('Login failed');
//     }

//     const data = await response.json();
//     return data.token; // Assuming your token is returned in the response
//   } catch (error) {
//     console.error('Login error:', error);
//     throw error;
//   }
// };

const getDateRelativeToToday = viewLimitStatus => {
  switch (viewLimitStatus) {
    case 1:
      return 'Today';
    case 2:
      return 'Today and Tomorrow'; // Format as YYYY-MM-DD
    case 3:
      return 'Today and Future';
    case 4:
      return 'Today and Next Call';
    case 5:
      return 'Today and Next Two Upcoming Calls';
    case 6:
      return 'Today and Next Three Upcoming Calls';
    default:
      return 'Today'; // Default to Today if unexpected value
  }
};

export const workorderListAsync = async () => {
  const ViewLimitStatus = await getUserFromStorageAsync(Strings.VIEWLIMIT);
  const Tech_Id = await getUserFromStorageAsync(Strings.TECH_ID);
  const Sponsor = await getUserFromStorageAsync(Strings.SPONSOR);
  const CompanyID = await getUserFromStorageAsync(Strings.COMPANYID2);
  // const Middleware_Token = await getUserFromStorageAsync(
  //   Strings.MIDDLEWARETOKEN2,
  // );

  // const ViewLimitStatus = await getUserFromStorageAsync(Strings.VIEWLIMIT);

  //call login here

  const clientCode = 'AND100'; // Static client code
  const integrationCode = 'AND';
  const sponsor_id = 1;

  // let middlewaretoken = await middlewareloginAsync(
  //   clientCode,
  //   integrationCode,
  //   sponsor_id,
  // );

  const date = new Date();

  const TechncianDate = getDateRelativeToToday(ViewLimitStatus);

  const inpObj = {
    TechCode: Tech_Id,
    TechDate: TechncianDate,
    CallingType: 'TechCall',
    // WorkOrderNo: '',
    SponsorId: Sponsor,
    // CompanyId: CompanyID,
  };

  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const response = await fetch(
      'https://vt-script-middleware.azurewebsites.net/api/CommonData/GetTechData', // Replace with your API endpoint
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

    return responseData; // Return parsed data
  } catch (error) {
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

const getOAuthtoken = async () => {
  const token = await getUserFromStorageAsync(TOKEN);
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.GET, DEV_NINEPACK_URL + '/firebasetoken/token', {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${token}`, // Add the authorization token here
      })

      .then(resp => {
        return resp;
      })
      .catch(_err => {});

    return res.data;
  } catch (error) {}
};
export const pushnotifcationasync = async inpObj => {
  const FIREBASE_SERVER_KEY = await getOAuthtoken();
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        FIREBASE_PUSH_NOTIFICATION,
        {
          'Content-Type': CONTENT_TYPE,
          Authorization: `${BEARER_VALUE} ${FIREBASE_SERVER_KEY}`,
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

export const wopushnotifcationasync = async inpObj => {
  const FIREBASE_SERVER_KEY = await getUserFromStorageAsync(TOKEN);
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + WO_FIREBASE_PUSH_NOTIFICATION,
        {
          'Content-Type': CONTENT_TYPE,
          Authorization: `${BEARER_VALUE} ${FIREBASE_SERVER_KEY}`,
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

// const getOAuthtoken = async token => {
//   const inpObj = {
//     client_id:
//       '262843327310-bclmdlu2oe8titp65t10viqrmcrvck4a.apps.googleusercontent.com',
//     client_secret: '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',
//     refresh_token:
//       token !== undefined
//         ? FIREBASE_SERVER_KEY.data.access_token
//         : 'ya29.a0AcM612ycn948_L2QVG6F_2HOjkP8O4B42EJpc8i4oOlfDtuTeLSg1OW-WlFZdSA2_LaBy7rSfVSHuwQ_0jCmJVq6sNfjYYkDruq2nk1mDN-2wa2IQFteH_c5SjYk-JC4RVJooSkcTtXfVzD3eKZADya_bA3dKc3BH9U-RufbaCgYKAXASARISFQHGX2MiWelB54xmloTb-MshXad7fA0175',
//     grant_type: 'refresh_token',
//   };
//   try {
//     const res = await RNFetchBlob.config({
//       trusty: true,
//     })
//       .fetch(
//         APIMETHODS.POST,
//         'https://oauth2.googleapis.com/token',
//         {
//           'Content-Type': 'application/x-www-form-urlencoded',
//         },
//         JSON.stringify(inpObj),
//       )

//       .then(resp => resp.json())
//       .then(resJson => {
//         return resJson;
//       })
//       .catch(_err => {});
//     return res;
//   } catch (error) {}
// };
// export const pushnotifcationasync = async inpObj => {
//   const FIREBASE_SERVER_KEY = await getOAuthtoken(
//     FIREBASE_SERVER_KEY?.data?.access_token,
//   );
//   try {
//     const res = await RNFetchBlob.config({
//       trusty: true,
//     })
//       .fetch(
//         APIMETHODS.POST,
//         FIREBASE_PUSH_NOTIFICATION,
//         {
//           'Content-Type': CONTENT_TYPE,
//           Authorization: `${BEARER_VALUE} ${'ya29.c.c0ASRK0GbdMlHzpgi4vD_3qwGnoWb663H1xY3yXMiscTPrUsfvVCrRc9RZZu7G4ffQbXhspDbFrqVHPlaNZVhVnZUXotAKar3UITZaOqwBBhk6_O-8wMQTGX7dYeDEDKg8qhhCh2Y0VVkACho8C29yqdU-sDETe__N_wmUDkSN05k1Tf_DZIEXUwVDJAJfvwOFoFEyt7RL1tAzmEOJBa7JRhcwQLZ5filWuytiTVaKz52zXSS_ARvcYUD2tIyrp6fPJZYEKZ_wEDRobYPTR_gCEutWuI65Sm3uNpd6F8Z2uqWa221mqUBolk6okeJjtQcQFD_VcwuBtFcD_kIECiYH3mNqwvQjvfUB6Y5X6_wbO2VvlSOANFOXm7un28SBKwL391AZS1FWfRf8ekRsBgc7BR9u_r5lrj_t5imd7fen7Bux5tvzpu7xt_4maa4B-5qifI1kX4OMhnkfIIMM0dbygjWu2I3RMRXe3MQFwV4OMfnSBzucJo_qjQI8jOcdkypStdbxZo-ZjF39gl4v50d1Zo_ikwvrWrkBWyeRStVt8uzSqt5aYYjFR7itVzxeFyQI7V8RF8zklqQqSzY-u_vVR4F4FMWnprBIxIF7xW_Su53B6q0VqdBZXpauFSY6VmjmBp55_nIJRV0SQ5XRx9qO_uyWmbFfvqYtWufXRnyBBwV2Ji9RY_Qzv8maJzQJkMMUYFJxna1f4uhtMenW3g76amtYIVMcJFxnzUJ7iZteZOoXJ64fmjBUin04nBfaWtz1vdmIkSn7yqSOSQ8c1QuBar8ixzU4wqyqXOepee4gphabglsaw3Q3Ob_en5o2lxI31ev59Y6JX1lYi8FRQ_kByh50qhady9V_itn4Yc-lM6-5wkee9iZXV5zii1Jgcim4iXOnUhwslgW654Fq9itQm30vbF7ModIVtfm-BhsSq7wWYcBvf58yUYa4urfchfnQ2gOdg55xcOha_SvMZ2BX1md071IMpBSUqWq0Qwt1uJXSjtVs6RcbMvv'}`,
//         },
//         JSON.stringify(inpObj),
//       )

//       .then(resp => resp.json())
//       .then(resJson => {
//         return resJson;
//       })
//       .catch(_err => {});
//     return res;
//   } catch (error) {}
// };

// export const pushnotifcationasync = async inpObj => {
//   try {
//     const res = await RNFetchBlob.config({
//       trusty: true,
//     })
//       .fetch(
//         APIMETHODS.POST,
//         FIREBASE_PUSH_NOTIFICATION,
//         {
//           'Content-Type': CONTENT_TYPE,
//           Authorization: FIREBASE_SERVER_KEY,
//         },
//         JSON.stringify(inpObj),
//       )

//       .then(resp => resp.json())
//       .then(resJson => {
//         return resJson;
//       })
//       .catch(_err => {});
//     return res;
//   } catch (error) {}
// };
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

// export const getMultiplePdfs = async user => {
//   const token = await getUserFromStorageAsync(TOKEN);

//   try {
//     // Fetch the list of PDFs
//     const res = await RNFetchBlob.config({trusty: true}).fetch(
//       APIMETHODS.GET,
//       `${DEV_NINEPACK_URL}/pdf/masterform_fields`,
//       {
//         'Content-Type': CONTENT_TYPE,
//         Accept: ACCEPT,
//         Authorization: `${BEARER_VALUE} ${token}`, // Add the authorization token
//       },
//     );

//     const resJson = await res.json();
//     const pdfs = resJson.data || [];

//     // Fetch PDF data for each master_form_id in parallel
//     const pdfDataPromises = pdfs.map(it => {
//       return RNFetchBlob.config({trusty: true})
//         .fetch(
//           APIMETHODS.GET,
//           `${DEV_NINEPACK_URL}/pdf/field/mapping/${it.master_form_id}`,
//           {
//             'Content-Type': CONTENT_TYPE,
//             Accept: ACCEPT,
//             Authorization: `${BEARER_VALUE} ${token}`,
//           },
//         )
//         .then(response => response.json())
//         .catch(err => {
//           console.error(
//             `Error fetching PDF data for ${it.master_form_id}:`,
//             err,
//           );
//           return {master_form_id: it.master_form_id, pdfData: null}; // Return null for failed fetch
//         });
//     });

//     // Wait for all PDF fetches to complete
//     const pdfDataResults = await Promise.all(pdfDataPromises);
//     console.log(pdfDataResults, 'pdfresultsssss');
//     // Return the data for each PDF, with the master_form_id and corresponding PDF data
//     return pdfDataResults;
//   } catch (err) {
//     console.error('Error fetching PDFs list:', err);
//     return []; // Return an empty array if the initial fetch fails
//   }
// };

// export const getMultiplePdfs = async user => {
//   const token = await getUserFromStorageAsync(TOKEN);
//   const res = await RNFetchBlob.config({
//     trusty: true,
//   })
//     .fetch(APIMETHODS.GET, DEV_NINEPACK_URL + `/pdf/masterform_fields`, {
//       'Content-Type': CONTENT_TYPE,
//       Accept: ACCEPT,
//       Authorization: `${BEARER_VALUE} ${token}`, // Add the authorization token here
//     })
//     .then(resp => resp.json())
//     .then(resJson => {
//       console.log(resJson.data, 'skjdf');
//       return resJson.data;
//     })
//     .catch(_err => {});
//   return res;
// };

//workoing
// export const getMultiplePdfs = async user => {
//   const token = await getUserFromStorageAsync(TOKEN);

//   // Fetch the list of PDFs (as per your original code)
//   const pdfres = await RNFetchBlob.config({
//     trusty: true,
//   })
//     .fetch(APIMETHODS.GET, DEV_NINEPACK_URL + `/pdf/masterform_fields`, {
//       'Content-Type': CONTENT_TYPE,
//       Accept: ACCEPT,
//       Authorization: `${BEARER_VALUE} ${token}`, // Add the authorization token here
//     })
//     .then(resp => resp.json())
//     .then(resJson => {
//       console.log(resJson, 'firstresponse');
//       return resJson.data;
//     })
//     .catch(_err => {
//       console.error('Error fetching PDFs:', _err);
//       return [];
//     });

//   // Now iterate over the array of PDFs and fetch data for each master_form_id
//   const pdfDataPromises = pdfres.map(async it => {
//     try {
//       const response = await RNFetchBlob.config({
//         trusty: true,
//       }).fetch(
//         APIMETHODS.GET,
//         DEV_NINEPACK_URL + `/pdf/field/mapping/${it.master_form_id}`,
//         {
//           'Content-Type': CONTENT_TYPE,
//           Accept: ACCEPT,
//           Authorization: `${BEARER_VALUE} ${token}`,
//         },
//       );
//       const data = response.json();
//       console.log(data, 'secondresponse');
//       // return data;
//       // return ({
//       //   master_form_id: pdf.master_form_id,
//       //   pdfData: data, // Assuming the response contains the PDF data
//       // });
//     } catch (err) {
//       console.error(`Error fetching PDF data for ${pdf.master_form_id}:`, err);
//       // return {
//       //   master_form_id: pdf.master_form_id,
//       //   pdfData: null, // If the fetch fails, return null for that PDF
//       // };
//     }
//   });

//   // Wait for all PDF fetches to complete
//   const pdfDataResults = await Promise.all(pdfDataPromises);

//   // Return the data for each PDF
//   return pdfDataResults;
// };

// newcode
export const getMultiplePdfs = async user => {
  const token = await getUserFromStorageAsync(TOKEN);

  // Fetch the list of PDFs
  const pdfres = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(APIMETHODS.GET, DEV_NINEPACK_URL + `/pdf/masterform_fields`, {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${token}`, // Add the authorization token here
    })
    .then(resp => resp.json())
    .then(resJson => {
      console.log(resJson, 'firstresponse');
      return resJson.data;
    })
    .catch(_err => {
      console.error('Error fetching PDFs:', _err);
      return []; // return an empty array in case of error
    });

  // Now iterate over the array of PDFs and fetch data for each master_form_id
  const pdfDataPromises = pdfres.map(async it => {
    try {
      const response = await RNFetchBlob.config({
        trusty: true,
      }).fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + `/pdf/field/mapping/${it.master_form_id}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${token}`,
        },
      );
      const data = await response.json(); // Await the json() promise
      console.log(data, 'secondresponse');
      return {master_form_id: it.master_form_id, pdfData: data}; // Return structured data
    } catch (err) {
      console.error(`Error fetching PDF data for ${it.master_form_id}:`, err);
      return {master_form_id: it.master_form_id, pdfData: null}; // Return null if there's an error
    }
  });

  // Wait for all PDF fetches to complete
  const pdfDataResults = await Promise.all(pdfDataPromises);

  // Return the data for each PDF
  return pdfDataResults;
};
