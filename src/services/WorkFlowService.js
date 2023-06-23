

import RNFetchBlob from 'rn-fetch-blob';
import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from '../services/LocalStorage';

export const getWorkFlowsAsync = async sono => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    console.log(token, 'nagesh');
    console.log(`Bearer ${token}`, 'jhdsghfdg');

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    console.log(headers, 'hjlhjk');
    const url = DEV_NINEPACK_URL+`/workorder_workflow/workorder/${sono}`;

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (response.ok) {
      const resJson = await response.json();
      console.log(resJson, 'hsgfsjdhg');
      return resJson;
    } else {
      throw new Error('Request failed with status ' + response.status);
    }
  } catch (error) {
    console.error(error);
  }
};
