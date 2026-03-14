import RNFetchBlob from 'rn-fetch-blob';
import NetInfo from '@react-native-community/netinfo';
import {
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
  FIREBASE_PUSH_NOTIFICATION,
  DEVICE_DETAILS_LIST,
  DEVICE_DETAIL_ADD,
  REMOVE_PARTICIPANT_API,
  DELETE_CONVERSATION,
  Req_Failed_Status,
  BEARER_VALUE,
  WO_FIREBASE_PUSH_NOTIFICATION,
  BottomTabValues,
} from '../utils/constants';
import {
  getLoginTimeStampStorageAsync,
  saveUserInLocalStorageAsync,
} from './LocalStorage';
import {getUserFromStorageAsync} from './LocalStorage';
import Strings from '../utils/Strings';
import db from '../sqlDatabase/SqliteMainDb';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import moment from 'moment';
import Environment, { jiraURL } from '../config/Environment';
import {storeLocalDeviceAttachments} from './LocalDeviceStorage';
import {insertAttachment, insertAttachmentLink} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { addTransactionInUUID, UpdateTransactionIdInUUID, UpdateTransactionInUUID } from './uuidOperations';
import { getTransactionIdFun, insertTransactionFun, UpdateTransactionFun } from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import { setToken } from '../store/globalStore';
import { setAuthToken } from '../screens/login/pinStore';
import { VERSION } from '@env';
import { isVideo } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import { getAttachmentSasUrlByPathUrl } from './AttachServices';

export const loginAsync = async (username, password, companyId,uuidNo, inpObj, traningCheck) => {
  const network = await InternetConnectionCheck();
  let loginData = {
    username: username,
    password: password,
    companyId: companyId,
    uuidNo: uuidNo,
    deviceName: inpObj?.name,
    deviceId: inpObj?.device_id
  };
  try {
      await addTransactionInUUID(loginData, uuidNo);

      const requestUrl = `${Environment.ninePackUrl}/auth/${username}/${password}/company/${companyId}?enabled_training=${traningCheck}&ip_address=2&os=2&uuid=${uuidNo}&latitude=0&longitude=0&device_name=${inpObj.name}&device=${inpObj.device_id}&app_type=visual%20tech%20mobile`;

     const insertTran =  await insertTransactionFun(
        'Login',
        'Add',
        0,
        network,
        uuidNo,
        requestUrl,
        loginData,
        network
      );
   const getTran = await getTransactionIdFun(uuidNo);
   const updateTran = await UpdateTransactionIdInUUID(
        getTran[0].transaction_id, uuidNo);
    if (network) {
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.GET,
          Environment.ninePackUrl +
            `/auth/${username}/${password}/company/${companyId}?enabled_training=${traningCheck}&ip_address=2&os=2&uuid=${uuidNo}&latitude=0&longitude=0&device_name=${inpObj.name}&device=${inpObj.device_id}&app_type=visual%20tech%20mobile`,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
          },
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson?.success) {
            await UpdateTransactionFun(
              true,
              resJson.data?.user_id,
              uuidNo,
              resJson?.data ? JSON.stringify(resJson?.data) : null
            );

            await UpdateTransactionInUUID(resJson?.data,
              resJson?.data?.transLog?.transaction_id,
              uuidNo
            );
            await saveUserInLocalStorageAsync(
              resJson?.data?.technician_name,
              EMP_NAME,
            );
            setToken(resJson?.data.token);
            setAuthToken(resJson?.data?.token)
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
  } catch (error) {
  }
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
        Environment.ninePackUrl + `/workorder/getUserData`,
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

export const resetPasswordApi = async (email, newName) => {
  try {
    const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
    const requestUrl = Environment.ninePackUrl + `/auth/invite`;
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(requestUrl, {
      method: 'POST',
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        email_id: email,
        password: newName,
        sponsor_id: Number(sponsor_id),
      }),
    });

    if (!response.ok) {
      const errorDetails = await response.json();
      throw new Error(errorDetails.reason || 'Something went wrong!');
    }

    return await response.json();
  } catch (error) {
    throw error;
  }
};

export const reportBugApi = async (payload) => {
  try {
    const requestUrl = Environment.ninePackUrl + `/pdf/createIssue`;
    const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
    const token = await getUserFromStorageAsync(TOKEN);
    const device_id = await getUserFromStorageAsync(BottomTabValues.DeviceId);
    const user_id = await getUserFromStorageAsync(Strings.USER_ID);
    
    const response = await fetch(requestUrl, {
      method: 'POST',
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        summary: payload.summary,
        description: payload.description,
        mode: "MOBILE",
        attachments: payload.attachments,
        sponsor_id: String(sponsor_id),
        user_id : String(user_id),
        device_id: String(device_id),
        page: 'Work Order',
        version: VERSION,
        link_url: jiraURL.urlMethod,
      }),
    });
    if (!response.ok) {
      const errorDetails = await response.json();
      throw new Error(errorDetails.reason || 'Something went wrong!');
    }
    const jsonResponse = await response.json();
    console.log(jsonResponse,'jsonResponsejsonResponse')
    return jsonResponse;
  } catch (error) {
    throw error;
  }
};

export const forgetPasswordAPI = async userEmail => {
  const url = Environment.ninePackUrl + `/auth/forgotPassword`;
  const headers = {'Content-Type': CONTENT_TYPE};
  const body = JSON.stringify({
    // email_id_or_user_name_or_phone_number: userEmail.toLowerCase(),
  email_id_or_user_name_or_phone_number: userEmail,
  });

  try {
    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body,
    });
    if (!response.ok) {
      throw new Error('Invalid Username or Email or Phone number!');
    }

    const data = await response.json();
    return data;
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
        Environment.ninePackUrl + `/maintenance/user/setup/fetch`,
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

export const getDateRelativeToToday = viewLimitStatus => {
  switch (viewLimitStatus) {
    case 1:
      return 'today';
    case 2:
      return 'today and tomorrow'; // Format as YYYY-MM-DD
    case 3:
      return 'today and future';
    case 4:
      return 'current and next call';
    case 5:
      return 'current and next two upcoming calls';
    case 6:
      return 'current and next three upcoming calls';
    default:
      return 'today'; // Default to Today if unexpected value
  }
};

// switch (view_limit_name.toLowerCase()) {
//   case 'today':
//     startDate = formatDate(baseDate);
//     endDate = formatDate(baseDate);
//     break;

//   case 'today and future':
//     startDate = formatDate(baseDate);
//     endDate = formatDate(addDays(baseDate, 365));
//     break;

//   case 'today and tomorrow':
//   case 'current and next call':
//     startDate = formatDate(baseDate);
//     endDate = formatDate(addDays(baseDate, 1));
//     break;

//   case 'current and next two upcoming calls':
//     startDate = formatDate(baseDate);
//     endDate = formatDate(addDays(baseDate, 2));
//     break;

//   case 'current and next three upcoming calls':
//     startDate = formatDate(baseDate);
//     endDate = formatDate(addDays(baseDate, 3));
//     break;

//   default:
//     startDate = formatDate(baseDate);
//     endDate = formatDate(baseDate);
//     break;
// }

export const workorderListAsync = async workOrderNum => {
  const ViewLimitStatus = await getUserFromStorageAsync(Strings.VIEWLIMIT);
  const Tech_Id = await getUserFromStorageAsync(Strings.TECH_ID);
  const Sponsor = await getUserFromStorageAsync(Strings.SPONSOR);
  const CompanyID = await getUserFromStorageAsync(Strings.COMPANYID2);

  const clientCode = 'AND100'; // Static client code
  const integrationCode = 'AND';
  const sponsor_id = 1;

  const date = new Date();

  const TechncianDate = getDateRelativeToToday(ViewLimitStatus);

  const inpObj = {
    TechCode: Tech_Id,
    TechDate: getFormattedDate(),
    CallingType: 'TechCall',
    SponsorId: Sponsor,
    WoNo: Number(workOrderNum) ? Number(workOrderNum) : 0,
  };
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/GetTechData`,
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

export const getRefAllMedia = async refId => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.middleWareUrl +
        `/maintenance/AttachmentsByReferenceId?reference_id=${refId}`,
      {
        method: APIMETHODS.GET,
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
    return responseData;
  } catch (err) {
    return err;
  }
};

// const getFormattedDate = () => {
//   const now = new Date();
//   const pad = n => n.toString().padStart(2, '0');
//   const year = now.getFullYear();
//   const month = pad(now.getMonth() + 1); // Months are 0-based
//   const day = pad(now.getDate());

function getFormattedDate() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();
  return `${year}-${month}-${day}`;
}

// const getFormattedDate = () => {
//   const now = new Date();
//   const pad = n => n.toString().padStart(2, '0');
//   const year = now.getFullYear();
//   const month = pad(now.getMonth() + 1); // Months are 0-based
//   const day = pad(now.getDate());

//   return `${year}-${month}-${day}`;
// };
export const initialworkorderListAsync = async workOrderNum => {
  const ViewLimitStatus = await getUserFromStorageAsync(Strings.VIEWLIMIT);
  const Tech_Id = await getUserFromStorageAsync(Strings.TECH_ID);
  const Sponsor = await getUserFromStorageAsync(Strings.SPONSOR);

  // const TechncianDate = getDateRelativeToToday(ViewLimitStatus);
  // const TechncianDate = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const inpObj = {
    TechCode: Tech_Id,
    TechDate: getFormattedDate(),
    WoNo: workOrderNum ? workOrderNum : 0,
  };
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/GetTechDetails`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify(inpObj),
      },
    );

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    const responseData = await response.json();
    return responseData;
  } catch (error) {
    throw error;
  }
};

export const getUpdatedWorkOrdersData = async workOrderNum => {
  const Tech_Id = await getUserFromStorageAsync(Strings.TECH_ID);
  const LoginDate = await getUserFromStorageAsync(Strings.FORMATTEDLOGINDATE);

  const inpObj = {
    TechCode: Tech_Id,
    TechDate: LoginDate,
    device_id: '',
  };

  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/GetUpdatedWorkOrdersData`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify(inpObj),
      },
    );
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    const responseData = await response.json();
    return responseData;
  } catch (error) {
    throw error;
  }
};

export const getModifiedWoByDate = async workOrderNum => {
  try {
    const Tech_Id = await getUserFromStorageAsync(Strings.TECH_ID);
    const Sponsor = await getUserFromStorageAsync(Strings.SPONSOR);
    const TechncianDate = await getLoginTimeStampStorageAsync(
      Strings.FORMATTEDLOGINDATE,
    );
    const token = await getUserFromStorageAsync(TOKEN);

    const inpObj = {
      TechCode: Tech_Id,
      TechDate: TechncianDate,
      SponsorId: Sponsor,
      WoNo: workOrderNum ? Number(workOrderNum) : 0,
    };

    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/GetWobydate`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(inpObj),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Network response not ok: ${response.status}`);
    }

    const responseData = await response.json();
    return responseData?.data;
  } catch (error) {
    throw error;
  }
};

export const getmaintenanceData = async () => {
  const loginTime = await getUserFromStorageAsync(Strings.FORMATTEDLOGINDATE);
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const response = await fetch(
      Environment.ninePackUrl +
        `/maintenance/getMaintainenceListByModifiedDate/${loginTime}`,
      {
        method: APIMETHODS.GET,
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
    const responseData = await response.json(); // Parse response data
    if (responseData.success) return responseData.data; // Return parsed data
  } catch (error) {
    throw error;
  }
};

export const getloginworkOrders = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.ninePackUrl +
        `/maintenance/getMaintainenceListByModifiedDate/${formattedLoginDateTime}`,
      {
        method: APIMETHODS.GET,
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

    if (responseData.success) return responseData.data; // Return parsed data
  } catch (error) {
    throw error;
  }
};

export const refreshWorkOrdersAsync = async (techId, loginDate, wonum) => {
  const token = await getUserFromStorageAsync(TOKEN);
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    }).fetch(
      APIMETHODS.POST,
      Environment.middleWareUrl + `/CommonData/GetTechDetails`,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      },
      JSON.stringify({
        TechCode: techId,
        TechDate: loginDate,
        WoNo: Number(wonum),
      }),
    );

    let resJson = await res.json(); // Parse JSON
    return resJson.data;
  } catch (err) {
    return {success: false, error: err.message}; // Provide a clear response for errors
  }
};

export const generateTokenAsync = async user => {
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(
      APIMETHODS.POST,
      Environment.ninePackUrl + CHAT_AUTH_ENDPOINT,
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

export const changePasswordApi = async (email, newName, type) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.ninePackUrl + `/auth/reset_password`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          user_email: email,
          new_pass: newName,
          type : type,
        }),
      },
    );

    if (!response.ok) {
      const errorDetails = await response.json();

      throw new Error(errorDetails.reason || 'Something went wrong!');
    }
    return await response.json();
  } catch (error) {
    throw error;
  }
};

export const getContactsAsync = async () => {
  const token = await getUserFromStorageAsync(TOKEN);
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(APIMETHODS.GET, Environment.ninePackUrl + GET_TECH_ENDPOINT, {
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
        Environment.ninePackUrl + GET_EMAILS_ENDPOINT,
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
      Environment.ninePackUrl + CREATECHAT_ENDPOINT,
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
      Environment.ninePackUrl + ADDPARCIPANT_ENDPOINT,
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
      Environment.ninePackUrl + VIDEO_TOKEN_ENDPOINT,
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
      .fetch(APIMETHODS.GET, Environment.ninePackUrl + '/firebasetoken/token', {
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
        Environment.ninePackUrl + WO_FIREBASE_PUSH_NOTIFICATION,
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

export const getMediaCenterGalleryAsync = async user => {
  const token = await getUserFromStorageAsync(TOKEN);
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(
      APIMETHODS.GET,
      Environment.ninePackUrl + `/attachment/library/${user}/date/0`,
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
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.GET, Environment.ninePackUrl + DEVICE_DETAILS_LIST, {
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
  } catch (error) {}
};

export const addDeviceDetailsfun = async inpObj => {
  const token = await getUserFromStorageAsync(TOKEN);
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        Environment.ninePackUrl + DEVICE_DETAIL_ADD,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${token}`,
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
      Environment.ninePackUrl + REMOVE_PARTICIPANT_API,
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
      Environment.ninePackUrl + DELETE_CONVERSATION,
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

    let url = Environment.ninePackUrl + `/attachment/technician/${userId}`; // TODO : WO should consider
    url += `?toDate=${toDate}&fromDate=${fromDate}`;

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (!response.ok) {
      throw new Error(Req_Failed_Status + response.status);
    }
    const responseJson = await response.json();
    return responseJson?.data;
  } catch (error) {
    throw error;
  }
};

export const getWoThumbnails = async woNo => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
         const TechncianDate = await getLoginTimeStampStorageAsync(
      Strings.FORMATTEDLOGINDATE,
    );
    let modifiedDate = ''
    if(TechncianDate) {
      modifiedDate = `?modified_date=${encodeURIComponent(TechncianDate)}`;
    } else {
      modifiedDate = ""
    }
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    let url =
      Environment.ninePackUrl + `/attachment/getthumbnails/${Number(woNo)}`; // TODO : WO should consider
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

export const getWoOriginalImages = async woNo => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
         const TechncianDate = await getLoginTimeStampStorageAsync(
      Strings.FORMATTEDLOGINDATE,
    );
    let modifiedDate = null
    if(TechncianDate) {
      modifiedDate = `?modified_date=${encodeURIComponent(TechncianDate)}`;
    } else {
      modifiedDate = ""
    }
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    let url =
      Environment.ninePackUrl +
      `/attachment/getoriginalattachment/${Number(woNo)}`;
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

export const getWoAttachmentLinks = async woNo => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    const url =
      Environment.middleWareUrl +
      `/Maintenance/attachment/links?workorder_id=${Number(woNo)}`;

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers,
    });
    if (!response.ok) {
      throw new Error(Req_Failed_Status + response.status);
    }

    const responseJson = await response.json();
    return responseJson;
  } catch (error) {
    console.log(error,'asdlkfjalskdjfgsderror')

    throw error;
  }
};
export const getMediaOriginalImg = async id => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    let url =
      Environment.ninePackUrl + `/attachment/getbyattachment_id/${Number(id)}`;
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

export const WolistdownloadAttachmentsAsync = async woNo => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const res = await RNFetchBlob.config({
      trusty: true,
    }).fetch(
      APIMETHODS.POST,
      Environment.middleWareUrl + `/CommonData/DownloadAttachments`,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${token}`,
      },
      JSON.stringify({
        work_order_id: Number(woNo),
      }),
    );

    const resJson = await res.json();

    return resJson;
  } catch (error) {
    return null; // Return null or handle the error appropriately
  }
};

export const getMultiplePdfs = async (flagValue) => {
  const token = await getUserFromStorageAsync(TOKEN);

  // Fetch the list of PDFs
  const pdfres = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(APIMETHODS.GET, Environment.middleWareUrl + `/Maintenance/get/masterformsids?flag=${flagValue}`, {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${token}`, // Add the authorization token here
    })
    .then(resp => resp.json())
    .then(resJson => {
      return resJson;
    })
    .catch(_err => {
      return []; // return an empty array in case of error
    });

  // Now iterate over the array of PDFs and fetch data for each master_form_id
  const pdfDataPromises = pdfres.map(async it => {
    try {
      const response = await RNFetchBlob.config({
        trusty: true,
      }).fetch(
        APIMETHODS.GET,
        Environment.ninePackUrl + `/pdf/field/mapping/${it.master_form_id}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${token}`,
        },
      );

      const data = await response.json(); // Await the json() promise
      return {
        master_form_id: it.master_form_id,
        pdfData:{
          ...data,
          pdf_mapping_fields: it?.pdf_mapping_fields,
          pdf_original_fields: it?.pdf_original_fields,
        }
        }; // Return structured data
    } catch (err) {
      return {master_form_id: it.master_form_id, pdfData: null}; // Return null if there's an error
    }
  });

  // Wait for all PDF fetches to complete
  const pdfDataResults = await Promise.all(pdfDataPromises);

  // Return the data for each PDF
  return pdfDataResults;
};

export const postPasscode = async pin => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const response = await fetch(
      Environment.ninePackUrl + `/maintenance/updatepinlogin`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pin_login: pin,
        }),
      },
    );

    if (!response.ok) {
      const errorDetails = await response.json();

      throw new Error(errorDetails.reason || 'Something went wrong!');
    }
    return await response.json();
  } catch (error) {
    throw error;
  }
};

export const getSpecificUserDetails = id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM user where technician_code=?',
        [id],
        (_, results) => {
          if (results.rows.length > 0) {
            const techDetails = [];
            for (let i = 0; i < results.rows.length; i++) {
              techDetails.push(results.rows.item(i));
            }
            resolve(techDetails[0]);
          } else {
            resolve(null);
          }
        },
        _ => {},
      );
    });
  });
};

// export const originalWoDownLoadAttachments = async (inputList, woId) => {
//   try {
//     for (const attachment of inputList) {
//       const localFileThumbnail = await storeLocalDeviceAttachments(
//         attachment.filename,
//         attachment.thumbnail_content,
//       );

//       const localFileOriginal = await storeLocalDeviceAttachments(
//         attachment?.filename?.includes('original') ? attachment?.filename : 'original_' + attachment.filename,
//         attachment.content,
//       );

//       const attachmentsUpload = await insertAttachment(
//         attachment,
//         localFileThumbnail,
//         localFileOriginal,
//       );
//     }
//   } catch (error) {
//   }
// };



export const originalWoDownLoadAttachments = async (inputList, woId) => {
  try {
    const updatedList = [];
    for (const attachment of inputList) {
      if (isVideo(attachment?.file_type)) {
        console.log(attachment,'afsadfsdafadsf')
        const sasUrl = await getAttachmentSasUrlByPathUrl(attachment?.path_url, attachment.attachment_id);
        console.log('originalWoDownLoadAttachments0 - video branch');
        await insertAttachment(
          attachment,
          attachment?.path_url,
          sasUrl,
        );

        // ✅ Push video attachment to updatedList before continuing
        const updatedAttachObj = {
          ...attachment,
          path_url: attachment?.path_url,
          original_path_url: sasUrl,
        };
        updatedList.push(updatedAttachObj);
        continue;
      }

      console.log('originalWoDownLoadAttachments1');
      const localFileThumbnail = await storeLocalDeviceAttachments(
        attachment.filename,
        attachment.thumbnail_content,
      );
      console.log('originalWoDownLoadAttachments2');

      const localFileOriginal = await storeLocalDeviceAttachments(
        attachment?.filename?.includes('original')
          ? attachment?.filename
          : 'original_' + attachment.filename,
        attachment.content,
      );
      console.log('originalWoDownLoadAttachments3');

      const attachmentsUpload = await insertAttachment(
        attachment,
        localFileThumbnail,
        localFileOriginal,
      );
      console.log('originalWoDownLoadAttachments4');

      const updatedAttachObj = {
        ...attachment,
        path_url: localFileThumbnail,
        original_path_url: localFileOriginal,
      };
      console.log('originalWoDownLoadAttachments5');
      updatedList.push(updatedAttachObj);
    }
    console.log('originalWoDownLoadAttachments6');
    return updatedList;
  } catch (error) {
    console.log('originalWoDownLoadAttachments7');
    console.log(error, 'error43212');
  }
};
export const getCustOriginalEquip = async customerData => {
  try {
    if (!Array.isArray(customerData) || customerData.length === 0) {
      return null;
    }

    const customerId = customerData[0]?.Customer?.id;
    if (!customerId) {
      return null;
    }

    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    const url = `${Environment.middleWareUrl}/VTSEquipment/EquipmentsByCustomerId/?customer_id=${customerId}&reference_type=0`;
    const response = await fetch(url, {method: APIMETHODS.GET, headers});

    if (!response.ok) {
      throw new Error(`${Req_Failed_Status} ${response.status}`);
    }
    const responceData = await response.json();
    return responceData;
  } catch (error) {
    return null;
  }
};

