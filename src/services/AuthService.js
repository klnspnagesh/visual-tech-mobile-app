import RNFetchBlob from 'rn-fetch-blob';
import {DEV_NINEPACK_URL,Content_Type,Accept,EmpName} from '../utils/constants';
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
          'Content-Type': Content_Type,
          Accept: Accept,
        },
      )
      .then(resp => resp.json())
      .then(async resJson => {
        await saveUserInLocalStorageAsync(
          resJson.data.technician_name,
          EmpName
        );
        return resJson;
      })
      .catch(err => {
        return err;
      });

    return res;
  } catch (error) {}
};
