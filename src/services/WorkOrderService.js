import RNFetchBlob from 'rn-fetch-blob';
import {DEV_NINEPACK_URL,Content_Type,Accept} from '../utils/constants';

export const getWorkorderListsasync = async user => {
  try {
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch('GET', DEV_NINEPACK_URL + `/workorder/list/${user}`, {
        'Content-Type': Content_Type,
        Accept: Accept,
      })
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};
