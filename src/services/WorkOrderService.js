import RNFetchBlob from 'rn-fetch-blob';
import {DEV_NINEPACK_URL} from '../utils/constants';


export const getWorkorderListsasync = async user => {
    console.log( DEV_NINEPACK_URL + `/workorder/list/${user}`, 'Nagesh');
    try {
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch('GET', DEV_NINEPACK_URL + `/workorder/list/${user}`, {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        })
        .then(resp => resp.json())
        .then(resJson => {
          console.log(resJson,'sudheer');
          return resJson;
        })
        .catch(_err => {
          console.log(_err);
        });
  
      return res;
    } catch (error) {
      console.log(error);
    }
  };