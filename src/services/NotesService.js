import RNFetchBlob from 'rn-fetch-blob';
import {DEV_NINEPACK_URL, CONTENT_TYPE, ACCEPT,APIMETHODS} from '../utils/constants';

export const addWONotesAsync = async (user, sono, inpObj) => {
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })

      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL +
          `/technician/${user}/service_orders/${sono}/notes/create`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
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
