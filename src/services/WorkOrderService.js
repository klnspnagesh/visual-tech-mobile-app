import {Share} from 'react-native';
import RNFetchBlob from 'rn-fetch-blob';
import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  DEV_NINEPACK_URL_SHARE,
  APIMETHODS,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from '../services/LocalStorage';

export const getWorkorderDetailsasync = async (sono, user, custNo) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    const url =
      DEV_NINEPACK_URL + `/workorder/details/${sono}/${user}/${custNo}`;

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

export const getWorkorderAttachments = async (
  imageId,
  custNum,
  woId,
  eqptId,
  user,
  wowf_id,
  wos_id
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
  Share.share({
    message:
      DEV_NINEPACK_URL_SHARE +
      `#/WoDetails/${item.id}/${item.Customer.id}/${User}`,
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
      .fetch('PUT', DEV_NINEPACK_URL + `/workorder/update/${sono}/${status}`, {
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

export const deleteTagAsync = async tagId => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + `/tag/${tagId}`;
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.DELETE, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

export const getCustomerInfoAsync = async (custId,userId) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    const url =
      DEV_NINEPACK_URL + `/customer/${custId}/${userId}/info`;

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

export const getPreviousWoList = async (user) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };

    const url =
      DEV_NINEPACK_URL + `/workorder/previous/technician/${user}`;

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
