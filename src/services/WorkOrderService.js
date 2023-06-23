import {Share} from 'react-native';
import RNFetchBlob from 'rn-fetch-blob';
import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  DEV_NINEPACK_URL_SHARE,
  APIMETHODS,
} from '../utils/constants';
import {getUserFromStorageAsync} from '../services/LocalStorage';

export const getWorkorderListsasync = async user => {
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.GET, DEV_NINEPACK_URL + `/workorder/list/${user}`, {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
      })
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

export const getWorkorderDetailsasync = async (sono, custNo, user) => {
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + `/workorder/details/${sono}/${custNo}/${user}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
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

export const getWorkorderAttachments = async (
  imageId,
  custNum,
  woId,
  eqptId,
  user,
  companyId,
) => {
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL +
          `/attachment/${imageId}?customer=${custNum}&workorder=${woId}&equipment=${eqptId}&technician=${user}&company=${companyId}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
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
export const shareFun = async item => {
  const User = await getUserFromStorageAsync('EmpID');
  Share.share({
    message:
      DEV_NINEPACK_URL_SHARE +
      `/#/WorkDetails/${item.id}/${item.Customer.id}/${User}`,
  }).catch();
};
