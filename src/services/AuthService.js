import RNFetchBlob from 'rn-fetch-blob';
import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  EMP_NAME,
} from '../utils/constants';
import {saveUserInLocalStorageAsync} from './LocalStorage';

export const loginAsync = async (username, password, companyId) => {
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        'GET',
        DEV_NINEPACK_URL + `/auth/${username}/${password}/company/${companyId}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
        },
      )
      .then(resp => resp.json())
      .then(async resJson => {
        if (resJson.success === true) {
          await saveUserInLocalStorageAsync(
          resJson.data.technician_name,
          EMP_NAME,
        );
          }
        return resJson;
      })
      .catch(err => {
        return err;
      });

    return res;
  } catch (error) {}
};

export const workorderListAsync = async userId => {
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch('GET', DEV_NINEPACK_URL + `/workorder/list/${userId}`, {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
      })
      .then(resp => resp.json())
      .then(async resJson => {
        return resJson;
      })
      .catch(err => {
        return err;
      });

    return res;
  } catch (error) {}
};
