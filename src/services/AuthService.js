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
  Req_Failed_Status,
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
import { secretAuthKey } from '@env';
import CryptoJS from 'crypto-js';
import { insertTransactionFromObject, priorityValc } from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import { getToken, setToken, useLoginDetailsStore } from '../store/globalStore';
import { setAllLicenseKeys, setAuthToken } from '../screens/login/pinStore';
import { VERSION } from '@env';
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
    const resp = await ReactNativeBlobUtil.fetch(
      APIMETHODS.POST,
      requestUrl,
      {'Content-Type': CONTENT_TYPE, Accept: ACCEPT},
      JSON.stringify(loginData),
    );
    const resJson = await resp.json();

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
    return err;
  }
};


export const fetchRolePermissionsAsync = async (userId) => {
  const url = `${Environment.middleWareUrl}/Maintenance/user/role_permissions/fetch?user_id=${userId}`;
  try {
    const res = await fetch(
      url,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
      },
    );
    // Read the body as text first so the raw response is loggable even when it
    // is an error page or malformed JSON.
    const body = await res.text();
    // null vs {} is meaningful to the caller: null means the API never
    // answered (offline, HTTP error) so the cached permissions stand, while {}
    // means it answered and this role is granted nothing - every check false.
    if (!res.ok) return null;
    const json = body ? JSON.parse(body) : null;
    return json?.data ?? {};
  } catch (err) {
    return null;
  }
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

    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.GET,
        Environment.ninePackUrl + `/workorder/getUserData?sponsorId=${sponsorId}&userId=${userId}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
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
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR]
    const requestUrl = Environment.ninePackUrl + `/auth/invite`;
    const response = await fetch(requestUrl, {
      method: 'POST',
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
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
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR]
    const device_id = useLoginDetailsStore.getState()?.[Strings.DEVICE_ID];
    const user_id = useLoginDetailsStore.getState()?.[Strings.USER_ID]


    const response = await fetch(requestUrl, {
      method: 'POST',
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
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
  email_id_or_user_name: userEmail,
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

    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/GetTechData`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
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
    console.log('Filtered Work Orders Response:', responseData); // Debug log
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
    console.log('Filtered Work Orders Response:', responseData); // Debug log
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

    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/GetTechDetails`,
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


export const getModifiedWoByDate = async (workOrderNum, beforeLockTime) => {
  try {
    const network = await InternetConnectionCheck();
    if (!network) { return null; }

    const Tech_Id =  useLoginDetailsStore.getState()?.[Strings.TECH_ID];
    const Sponsor =  useLoginDetailsStore.getState()?.[Strings.SPONSOR]

    const TechncianDate = beforeLockTime
      ? beforeLockTime
      : getCurrentTimeWithOffset();

    const bodyData = `{
      "TechCode": "${Tech_Id}",
      "TechDate": "${TechncianDate}",
      "SponsorId": ${Number(Sponsor)},
      "WoNo": ${workOrderNum ? Number(workOrderNum) : 0}
    }`;
    const response = await fetch(
      Environment.middleWareUrl + `/CommonData/GetWobydate`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json; charset=utf-8",
          Authorization: `Bearer ${getToken()}`,
        },
        body: bodyData,
      }
    );

    // 🔍 Debug response
    const text = await response.text();

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const responseData = JSON.parse(text);
    return responseData;

  } catch (error) {
    console.error("ERROR =>", error);
    throw error;
  }
};

export const getmaintenanceData = async () => {
  const loginTime = await getUserFromStorageAsync(Strings.FORMATTEDLOGINDATE);
  try {

    const response = await fetch(
      Environment.ninePackUrl +
        `/maintenance/getMaintainenceListByModifiedDate/${loginTime}`,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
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
    const response = await fetch(
      Environment.ninePackUrl +
        `/maintenance/getMaintainenceListByModifiedDate/${formattedLoginDateTime}`,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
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



export const changePasswordApi = async (email, newName, type) => {
  try {
    const response = await fetch(
      Environment.ninePackUrl + `/auth/reset_password`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken()}`,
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
  const res = await ReactNativeBlobUtil.fetch(APIMETHODS.GET, Environment.ninePackUrl + GET_TECH_ENDPOINT, {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${getToken()}`, // Add the authorization token here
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
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.POST,
        Environment.ninePackUrl + GET_EMAILS_ENDPOINT,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`, // Add the authorization token here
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
  const res = await ReactNativeBlobUtil.fetch(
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
  const res = await ReactNativeBlobUtil.fetch(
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
  const res = await ReactNativeBlobUtil.fetch(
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
  try {
    const res = await ReactNativeBlobUtil.fetch(APIMETHODS.GET, Environment.ninePackUrl + '/firebasetoken/token', {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${getToken()}`, // Add the authorization token here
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
      .catch(_err => {});
    return res;
  } catch (error) {}
};

export const wopushnotifcationasync = async inpObj => {
  try {
    const res = await ReactNativeBlobUtil.fetch(
      APIMETHODS.POST,
      Environment.ninePackUrl + WO_FIREBASE_PUSH_NOTIFICATION,
        {
          'Content-Type': CONTENT_TYPE,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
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


export const getDeviceDetailsList = async () => {
  try {
    const res = await ReactNativeBlobUtil.fetch(
      APIMETHODS.GET,
      Environment.ninePackUrl + DEVICE_DETAILS_LIST,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${getToken()}`, // Add the authorization token here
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
  try {
    const res = await ReactNativeBlobUtil.fetch(
      APIMETHODS.POST,
      Environment.ninePackUrl + DEVICE_DETAIL_ADD,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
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
  const res = await ReactNativeBlobUtil.fetch(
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
  const res = await ReactNativeBlobUtil.fetch(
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


export const WolistdownloadAttachmentsAsync = async woNo => {
  try {

    const res = await ReactNativeBlobUtil.fetch(
      APIMETHODS.POST,
      Environment.middleWareUrl + `/CommonData/DownloadAttachments`,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${getToken()}`,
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

  // Fetch the list of PDFs
  const pdfres = await ReactNativeBlobUtil.fetch(
    APIMETHODS.GET,
    Environment.middleWareUrl + `/Maintenance/get/masterformsids?flag=${flagValue}`,
    {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${getToken()}`, // Add the authorization token here
    })
    .then(resp => resp.json())
    .then(resJson => {
      return resJson;
    })
    .catch(_err => {
      return []; // return an empty array in case of error
    });

  // Fetched a few at a time — all at once was OOM-crashing on large PDFs.
  const fetchPdfData = async it => {
    try {
      const response = await ReactNativeBlobUtil.fetch(
        APIMETHODS.GET,
        Environment.ninePackUrl + `/pdf/field/mapping/${it.master_form_id}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`, // Add the authorization token here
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
  };

  const PDF_FETCH_BATCH_SIZE = 3;
  const pdfDataResults = [];
  for (let i = 0; i < pdfres.length; i += PDF_FETCH_BATCH_SIZE) {
    const batch = pdfres.slice(i, i + PDF_FETCH_BATCH_SIZE);
    const batchResults = await Promise.all(batch.map(fetchPdfData));
    pdfDataResults.push(...batchResults);
  }

  // Return the data for each PDF
  return pdfDataResults;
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

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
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

// Get encrypted keys
export const GetLicenseKeysFromAPI = async () => {
  const res = await fetch(
    `${Environment.middleWareUrl}/Maintenance/pdfkeys`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
    }
  );

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new Error(data?.reason || 'Failed to fetch keys');
  }

  return data?.data;
};



export const DecryptLicenseKeys = async (key) => {
  const res = await fetch(
    `${Environment.middleWareUrl}/Maintenance/decrypt?content=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
    }
  );

  const text = await res.text();
  if (!res.ok) {
    let reason = 'Decrypt failed';
    try { reason = JSON.parse(text)?.reason || reason; } catch {}
    throw new Error(reason);
  }
  return text;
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
    const response = await fetch(
      Environment.ninePackUrl+'/AI/paraphrase/text',
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
        body: JSON.stringify({
          text: text,
        }),
      },
    );

    if (!response.ok) {
      throw new Error('Login failed');
    }

    const resJson = await response.json();
    return resJson?.data || "";
  } catch (error) {

    throw error;
  }
};
