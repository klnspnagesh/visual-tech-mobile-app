

import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import RNFetchBlob from 'rn-fetch-blob';

export const getWorkFlowsAsync = async sono => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + `/workorder_workflow/workorder/${sono}`;

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (response.ok) {
      const resJson = await response.json();
      console.log(resJson,'ggggg')
      return resJson;
    } else {
      throw new Error('Request failed with status ' + response.status);
    }
  } catch (error) {
    console.error(error);
  }
};


export const PostWorkFlowsAsync = async (inpObj) => {
  console.log(inpObj, 'servicesinp');
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.POST, DEV_NINEPACK_URL + `/workorder_workflow`, {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      }, JSON.stringify(inpObj))
      .then((resp) => resp.json())
      .then((resJson) => {
        console.log(resJson,'apiresp')
        return resJson;
      })
      .catch((_err) => {console.log(_err)});
    return res;
  } catch (error) {
    console.error(error);
  }
};


export const getSpecificWorkFlowsAsync = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + `/workorder_workflow/workflow`;

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (response.ok) {
      const resJson = await response.json();
      return resJson;
    } else {
      throw new Error('Request failed with status ' + response.status);
    }
  } catch (error) {
    console.error(error);
  }
};

export const PostAttachMediaAsync = async (inpObj) => {
  console.log(inpObj, 'media');
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.POST, DEV_NINEPACK_URL + `/attachment`, {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      }, JSON.stringify(inpObj))
      .then((resp) => resp.json())
      .then((resJson) => {
        console.log(resJson,'media resp')
        return resJson;
      })
      .catch((_err) => {console.log(_err)});
    return res;
  } catch (error) {
    console.error(error);
  }
};


export const deleteWorkFlowAsync = async (sono, workflow) => {
  console.log(sono,workflow,'noparams')
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + `/workorder_workflow/workflow/${workflow}/workorder/${sono}`;

    console.log(url)
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.DELETE, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        console.log(resJson,'servicepage');
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {
    console.log(error)
  }
};