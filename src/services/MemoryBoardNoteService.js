import RNFetchBlob from 'rn-fetch-blob';
import {getUserFromStorageAsync} from './LocalStorage';
import {
  ACCEPT,
  APIMETHODS,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  TOKEN,
} from '../utils/constants';

export const addMemoryBoardNoteAsync = async InpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + `/customer/recent/view`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(InpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});
    return res;
  } catch (error) {}
};
