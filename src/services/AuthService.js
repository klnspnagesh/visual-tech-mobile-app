import ReactNativeBlobUtil from 'react-native-blob-util';
import {
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  GET_TECH_ENDPOINT,
  GET_EMAILS_ENDPOINT,
  CREATECHAT_ENDPOINT,
  ADDPARCIPANT_ENDPOINT,
  VIDEO_TOKEN_ENDPOINT,
  FIREBASE_PUSH_NOTIFICATION,
  DEVICE_DETAILS_LIST,
  DEVICE_DETAIL_ADD,
  REMOVE_PARTICIPANT_API,
  DELETE_CONVERSATION,
  BEARER_VALUE,
  WO_FIREBASE_PUSH_NOTIFICATION,
  tableName,
  transactionType,
  APP_TYPE,
} from '../utils/constants';
import {
  getCurrentTimeWithOffset,
} from './LocalStorage';
import {getUserFromStorageAsync} from './LocalStorage';
import Strings from '../utils/Strings';
import db from '../sqlDatabase/SqliteMainDb';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import Environment, { jiraURL } from '../config/Environment';
import CryptoJS from 'crypto-js';
import { sanitizeLabels, sanitizeOrder, sanitizeVersion } from '../utils/permissionTerms';
import { insertTransactionFromObject, priorityValc } from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import { getToken, setToken, useLoginDetailsStore } from '../store/globalStore';
import { setAllLicenseKeys, setAuthToken } from '../screens/login/pinStore';
import { secretAuthKey, VERSION } from '@env';
import { ninePackApi, middlewareApi } from './ApiClient';
export { getWoAttachmentsWithLinks,  originalWoDownLoadAttachments } from './AttachmentServices';

export const loginAsync = async (username, password, companyId, uuidNo, inpObj, traningCheck) => {
  const network = await InternetConnectionCheck();
  const encryptedPin = CryptoJS.AES.encrypt(password, secretAuthKey).toString();

  const encryptedUserName = CryptoJS.AES.encrypt(username, secretAuthKey).toString();

  const loginData = {
    techcode: encryptedUserName,
    techpin: encryptedPin,
    app_type: APP_TYPE,
    companycode: companyId,
    device: inpObj?.device_id,
    device_name: inpObj?.name,
    longitude: '',
    latitude: '',
    uuid: uuidNo,
    os: inpObj?.os ?? '',
    ip_address: inpObj?.ip_address ?? '',
    enabled_training: traningCheck != null ? String(traningCheck) : '',
  };

  if (!network) {
    return findByUserName(username, password);
  }

  const requestUrl = `${Environment.ninePackUrl}/auth/login`;
    const transaction_object = {
      table_name: tableName?.login,
      transaction_type: transactionType.TYPE_ADD,
      server_sync: false,
      client_id: uuidNo,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(loginData),
      priority: priorityValc(transactionType.TYPE_ADD),
     }

  try {
    const resp = await ninePackApi.post('/auth/login', loginData);
    const resJson = resp.data;


    if (resJson?.success) {
      insertTransactionFromObject({
        ...transaction_object,
        server_transaction_id: resJson?.data?.transLog?.transaction_id,
        server_sync: true,
        server_id: resJson.data?.user_id,
        transaction_data: JSON.stringify(resJson?.data),
      }, null);
      setToken(resJson.data.token);
      setAuthToken(resJson.data.token);
    }

    return resJson;
  } catch (err) {
    console.error('[loginAsync] login request failed:', err);
    return { success: false, message: err?.response?.data?.message || err?.message || 'Login failed' };
  }
};

// Exchanges the expired token for a fresh one via POST /auth/refreshtoken.
// The endpoint is public - it authenticates on the expired token itself,
// which it accepts either in the body or as the Authorization header - and
// re-issues only while the token is inside the server's renewal grace
// period; past that it answers 401 and the technician has to log in again.
// Returns the new token, or null when it could not be renewed (nothing to
// renew, offline, or the server declined).
export const refreshAuthToken = async () => {
  const token = getToken();
  if (!token) {
    return null;
  }

  try {
    const response = await ninePackApi.post('/auth/refreshtoken', { token });
    const newToken = response?.data?.success ? response?.data?.data?.token : null;
    if (!newToken) {
      return null;
    }

    setToken(newToken);
    setAuthToken(newToken);
    return newToken;
  } catch (error) {
    // 401 here means the grace period has passed, so there is nothing to
    // retry - the caller's original request fails and the user logs in again.
    console.error(
      '[AuthService] refreshAuthToken failed:',
      error?.response?.data?.reason || error?.message || error,
    );
    return null;
  }
};

export const fetchRolePermissionsAsync = async (userId) => {
  try {
    const res = await middlewareApi.get(`/Maintenance/user/role_permissions/fetch?user_id=${userId}`);
    // null vs {} is meaningful to the caller: null means the API never
    // answered (offline, HTTP error) so the cached permissions stand, while {}
    // means it answered and this role is granted nothing - every check false.
    return res.data?.data ?? {};
  } catch {
    return null;
  }
};

const isTree = value => !!value && typeof value === 'object' && !Array.isArray(value);

/**
 * The user's permission tree plus the sponsor's page names and order:
 *   { permissions, labels, order, version, hasLabels }
 * From /api/Permissions/effective (same call the web makes) when it answers;
 * otherwise from the older role_permissions/fetch, with hasLabels false so the
 * store keeps whatever names it already had. null when neither answered
 * (offline, HTTP error) - the persisted tree and names then stand.
 */
export const fetchRolePermissionBundleAsync = async (userId) => {
  try {
    const res = await middlewareApi.get(`/Permissions/effective?user_id=${userId}`);
    const body = res.data;

    if (body?.success === true && isTree(body?.data?.permissions)) {
      return {
        permissions: body.data.permissions,
        // Bad names or version are dropped; screens then show built-in text.
        labels: sanitizeLabels(body.data.labels),
        // The sponsor's order of a node's children (e.g. parts card elements,
        // web: Settings > Dashboard Setup > Parts Card). null = built-in order.
        order: sanitizeOrder(body.data.order),
        version: sanitizeVersion(body.data.version),
        hasLabels: true,
      };
    }
  } catch {
    // Middleware without /api/Permissions yet, or a failure: use the older call.
  }

  const permissions = await fetchRolePermissionsAsync(userId);
  if (permissions === null) return null;
  return {permissions, labels: null, order: null, version: null, hasLabels: false};
};

export const fetchMobileSchemaAsync = async () => {
  const url = `${Environment.middleWareUrl}/MobileSchema/Scripts`;
  const res = await fetch(url, {
    method: APIMETHODS.GET,
    headers: {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    },
  });

  if (!res.ok) {
    throw new Error('Failed to fetch mobile schema');
  }

  const json = await res.json();
  if (!Array.isArray(json?.transactionqueries) || !Array.isArray(json?.maintenancequeries)) {
    throw new Error('Mobile schema response missing query lists');
  }

  return json;
};

export const loginUserDataAsync = async (userId, sponsorId) => {
  try {

    const res = await ninePackApi.get(`/workorder/getUserData?sponsorId=${sponsorId}&userId=${userId}`)
      .then(resp => resp.data)
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {
    console.error('[AuthService] loginUserDataAsync failed:', error);
  }
};

export const resetPasswordApi = async (email, newName) => {
  try {
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR]
    const response = await ninePackApi.post('/auth/invite', {
      email_id: email,
      password: newName,
      sponsor_id: Number(sponsor_id),
    });

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data?.reason || 'Something went wrong!');
    }
    throw error;
  }
};

export const reportBugApi = async (payload) => {
  try {
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR]
    const device_id = useLoginDetailsStore.getState()?.[Strings.DEVICE_ID];
    const user_id = useLoginDetailsStore.getState()?.[Strings.USER_ID]

    const response = await ninePackApi.post('/pdf/createIssue', {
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
    });

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data?.reason || 'Something went wrong!');
    }
    throw error;
  }
};

export const forgetPasswordAPI = async userEmail => {
  try {
    const response = await ninePackApi.put('/auth/forgotPassword', {
      // email_id_or_user_name_or_phone_number: userEmail.toLowerCase(),
      email_id_or_user_name: userEmail,
    });

    return response.data;
  } catch (error) {
    throw new Error('Invalid Username or Email or Phone number!');
  }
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
    case 7:
      return 'Yesterday Open + Today';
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
  const ViewLimitStatus = useLoginDetailsStore.getState()?.[Strings.VIEWLIMIT]
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID]
  const Sponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR]


  const inpObj = {
    TechCode: Tech_Id,
    TechDate: getFormattedDate(),
    CallingType: 'TechCall',
    SponsorId: Sponsor,
    WoNo: Number(workOrderNum) ? Number(workOrderNum) : 0,
  };
  try {

    const response = await middlewareApi.post('/CommonData/GetTechData', inpObj);

    return response.data; // Return parsed data
  } catch (error) {
    throw error; // Propagate the error
  }
};



// const getFormattedDate = () => {
//   const now = new Date();
//   const pad = n => n.toString().padStart(2, '0');
//   const year = now.getFullYear();
//   const month = pad(now.getMonth() + 1); // Months are 0-based
//   const day = pad(now.getDate());

export function getFormattedDate() {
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
export const getFilteredWoByDatesAsync = async (dates = [], page = 1, pageSize = 20) => {
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

  const inpObj = {
    TechCode: Tech_Id,
    CallType: null,
    WOStatus: null,
    Dates: dates,
    Page: page,
    count: pageSize,
  };
  try {
    // TODO: dummy route until the backend endpoint for date-filtered work orders is available
    const response = await fetch(
      Environment.middleWareUrl + `/VTSWorkOrders/SearchWorkOrderFromErp`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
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

export const getSearchedWoByDatesAsync = async (workOrderNum, page = 1, pageSize = 20) => {
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

  const inpObj = {
    technician_code: Tech_Id,
    workorder_id: workOrderNum || null,
    Page: page,
    count: pageSize,
    // the middleware's WorkOrderByIdSearchRequest reads the page size from `pagesize`
    pagesize: pageSize,
  };
  try {
    // TODO: dummy route until the backend endpoint for date-filtered work orders is available
    const response = await fetch(
      Environment.middleWareUrl + `/VTSWorkOrders/SearchWorkOrderByWorkorderId`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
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

export const initialworkorderListAsync = async workOrderNum => {
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID]

  // const TechncianDate = getDateRelativeToToday(ViewLimitStatus);
  // const TechncianDate = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const inpObj = {
    TechCode: Tech_Id,
    TechDate: getFormattedDate(),
    WoNo: workOrderNum ? workOrderNum : 0,
  };
  try {

    const response = await middlewareApi.post('/CommonData/GetTechDetails', inpObj);
    return response.data;
  } catch (error) {
    throw error;
  }
};


export const getModifiedWoByDate = async (workOrderNum, beforeLockTime) => {
  try {
    const network = await InternetConnectionCheck();
    if (!network) { return null; }

    const Tech_Id =  useLoginDetailsStore.getState()?.[Strings.TECH_ID];
    const Sponsor =  useLoginDetailsStore.getState()?.[Strings.SPONSOR]

    const TechncianDate = beforeLockTime
      ? beforeLockTime
      : getCurrentTimeWithOffset();

    const bodyData = {
      TechCode: Tech_Id,
      TechDate: TechncianDate,
      SponsorId: Number(Sponsor),
      WoNo: workOrderNum ? Number(workOrderNum) : 0,
    };
    const response = await middlewareApi.post('/CommonData/GetWobydate', bodyData);

    return response.data;

  } catch (error) {
    console.error("ERROR =>", error);
    throw error;
  }
};

export const getmaintenanceData = async () => {
  const loginTime = await getUserFromStorageAsync(Strings.FORMATTEDLOGINDATE);
  try {

    const response = await ninePackApi.get(
      `/maintenance/getMaintainenceListByModifiedDate/${loginTime}`,
    );

    const responseData = response.data;
    if (responseData.success) return responseData.data; // Return parsed data
  } catch (error) {
    throw error;
  }
};

export const getloginworkOrders = async () => {
  try {
    const response = await ninePackApi.get(
      `/maintenance/getMaintainenceListByModifiedDate/${formattedLoginDateTime}`,
    );

    const responseData = response.data;

    if (responseData.success) return responseData.data; // Return parsed data
  } catch (error) {
    throw error;
  }
};



export const changePasswordApi = async (email, newName, type) => {
  try {
    const response = await ninePackApi.put('/auth/reset_password', {
      user_email: email,
      new_pass: newName,
      type : type,
    });

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data?.reason || 'Something went wrong!');
    }
    throw error;
  }
};

export const getContactsAsync = async () => {
  const res = await ninePackApi.get(GET_TECH_ENDPOINT)
    .then(resp => resp.data)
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
    const res = await ninePackApi.post(GET_EMAILS_ENDPOINT, inpObj)
      .then(resp => resp.data)
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});
    return res;
  } catch (error) {
    console.error('[AuthService] readMailsFromCust failed:', error);
  }
};

export const createConversationAsync = async name => {
  const res = await ninePackApi.post(CREATECHAT_ENDPOINT, {
      name: `Support Chat with ${name}`,
    })
    .then(resp => resp.data)
    .then(resJson => {
      return resJson.content;
    })
    .catch(_err => {});
  return res;
};

export const addParticipant = async (token, user) => {
  const res = await ninePackApi.post(ADDPARCIPANT_ENDPOINT, {
      chatID: token,
      identity: user,
    })
    .then(resp => resp.data)
    .then(resJson => {
      return resJson.content;
    })
    .catch(_err => {});
  return res;
};

export const generateVideoToken = async (user, room) => {
  const res = await ninePackApi.post(VIDEO_TOKEN_ENDPOINT, {
      room: room,
      identity: user,
    })
    .then(resp => resp.data)
    .then(resJson => {
      return resJson.content;
    })
    .catch(err => {
      return err.success;
    });
  return res;
};

const getOAuthtoken = async () => {
  const res = await ninePackApi.get('/firebasetoken/token').then(resp => resp.data).catch(_err => {});
  return res;
};
export const pushnotifcationasync = async inpObj => {
  const FIREBASE_SERVER_KEY = await getOAuthtoken();
  const res = await ReactNativeBlobUtil.fetch(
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
    .catch(error => {
      console.error('[pushnotifcationasync] Failed to send push notification:', error);
    });
  return res;
};

export const wopushnotifcationasync = async inpObj => {
  const res = await ninePackApi.post(WO_FIREBASE_PUSH_NOTIFICATION, inpObj)
    .then(resp => resp.data)
    .then(resJson => {
      return resJson;
    })
    .catch(error => {
      console.error('[wopushnotifcationasync] Failed to send work-order push notification:', error);
    });
  return res;
};


export const getDeviceDetailsList = async () => {
  const res = await ninePackApi.get(DEVICE_DETAILS_LIST)
    .then(resp => resp.data)
    .then(resJson => {
      return resJson.data;
    })
    .catch(error => {
      console.error('[getDeviceDetailsList] Failed to fetch device details:', error);
    });
  return res;
};

export const addDeviceDetailsfun = async inpObj => {
  const res = await ninePackApi.post(DEVICE_DETAIL_ADD, inpObj)
    .then(resp => resp.data)
    .then(resJson => {
      return resJson;
    })
    .catch(error => {
      console.error('[addDeviceDetailsfun] Failed to add device details:', error);
    });

  return res;
};

export const removeParticipants = async (token, user) => {
  const res = await ninePackApi.post(REMOVE_PARTICIPANT_API, {
      conversationID: token,
      participantID: user,
    })
    .then(resp => resp.data)
    .then(resJson => {
      return resJson.content;
    })
    .catch(_err => {});
  return res;
};

export const deleteCoversation = async token => {
  const res = await ninePackApi.post(DELETE_CONVERSATION, {
      conversationID: token,
    })
    .then(resp => resp.data)
    .then(resJson => {
      return resJson.content;
    })
    .catch(_err => {});
  return res;
};


export const WolistdownloadAttachmentsAsync = async woNo => {
  try {

    const res = await middlewareApi.post('/CommonData/DownloadAttachments', {
      work_order_id: Number(woNo),
    });

    return res.data;
  } catch (error) {
    return null; // Return null or handle the error appropriately
  }
};

export const getMultiplePdfs = async () => {
  try{
    // Fetch the list of PDFs
    const pdfres = await middlewareApi.get('/Maintenance/MasterFormList')
      .then(resp => resp.data)
      .catch(_err => {
        return [];
      });
    return pdfres;
  } catch (err) {
    return [];
  }

};

export const getDivisionMasterForm = async divisionId => {
  const response = await middlewareApi.get('/Maintenance/division/masterform', {
    params: { divisionId },
  });
  return response.data;
};

export const getMasterFormFieldValues = async payload => {
  try {
    const response = await ninePackApi.post('/pdf/masterform/fieldvalues', payload);
    return response.data;
  } catch (error) {
    return error?.response?.data ?? { success: false, reason: error?.message };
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

export const getCustOriginalEquip = async customerData => {
  try {
    if (!Array.isArray(customerData) || customerData.length === 0) {
      return null;
    }

    const customerId = customerData[0]?.Customer?.id;
    if (!customerId) {
      return null;
    }

    const response = await middlewareApi.get(
      `/VTSEquipment/EquipmentsByCustomerId/?customer_id=${customerId}&reference_type=0`,
    );

    return response.data;
  } catch (error) {
    return null;
  }
};

// Get encrypted keys
export const GetLicenseKeysFromAPI = async () => {
  try {
    const response = await middlewareApi.get('/Maintenance/pdfkeys');
    return response.data?.data;
  } catch (err) {
    throw new Error(err.response?.data?.reason || 'Failed to fetch keys');
  }
};



export const DecryptLicenseKeys = async (key) => {
  try {
    const response = await middlewareApi.post(`/Maintenance/decrypt?content=${encodeURIComponent(key)}`);
    return response.data;
  } catch (err) {
    let reason = 'Decrypt failed';
    try {
      const errData = err.response?.data;
      reason = (typeof errData === 'string' ? JSON.parse(errData)?.reason : errData?.reason) || reason;
    } catch {}
    throw new Error(reason);
  }
};

// Decrypt all + store
export const decryptAllKeys = async () => {
  const keys = await GetLicenseKeysFromAPI();
  const result = {};

  for (const keyName of Object.keys(keys)) {
    result[keyName] = await DecryptLicenseKeys(keys[keyName]);
  }
  await setAllLicenseKeys(result);

  return result;
};

// ✅ SINGLE FUNCTION (use in login)
export const initializeLicenses = async () => {
  try {
    await decryptAllKeys(); // also sets memory cache
    return true;
  } catch (e) {
    console.error('License init failed:', e);
    return false;
  }
};



export const getAiNotesApiHandler = async (text) => {
  try {
    const response = await ninePackApi.post('/AI/paraphrase/text', {
      text: text,
    });

    return response.data?.data || "";
  } catch (error) {

    throw error;
  }
};
