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
} from '../utils/constants';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import CryptoJS from 'crypto-js';

import NetInfo from '@react-native-community/netinfo';

import {fetchDetails} from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {insertTransactionFun} from '../sqlDatabase/LocalDbComponents/CommonTransaction';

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
console.log(url,'23134bnmnmvvvbhjhghj')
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
      `#/WoDetails/${item.id}/${item.Customer.id}/${User}/${encodedPass}/${Company}`,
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
      .fetch('PUT', DEV_NINEPACK_URL + `/workorder/update/${Math.trunc(sono)}/${status}`, {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      })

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

export const deleteTagAsync = async (tagId, isConnected, tagData) => {
  try {
    const requestUrl = DEV_NINEPACK_URL + `/tag/${Math.trunc(tagId)}`;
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
        .then(resJson => {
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
        `/customer/${Math.trunc(custId)}/${userId}/${startIndex}/${endIndex}/info`;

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
    const url = DEV_NINEPACK_URL + `/workorder/downLoadData/${user}/${Math.trunc(sono)}`;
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
    console.log(woId, stepId, woWorkflowId,workFlowId,'kasdhflksdhfkl')
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url =
      // DEV_NINEPACK_URL + `/pdf/field/mapping/workorder/${woId}/${stepId}`;
      DEV_NINEPACK_URL +
      `/pdf/pdfmapping_fields/${Math.trunc(woId)}/${stepId}/${Math.trunc(woWorkflowId)}/${workFlowId}`;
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
