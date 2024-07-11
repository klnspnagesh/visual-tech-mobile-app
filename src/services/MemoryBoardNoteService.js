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
  console.log(InpObj, 'line12');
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

export const deleteMemoryBoardNoteAsync = async (woId, recViewId) => {
  console.log(woId, recViewId, 'apiinput');
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url =
      DEV_NINEPACK_URL +
      `/customer/delete/recent/view/${recViewId}?workorder=${woId}`;

    const response = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.DELETE, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        console.log(resJson, 'LINE5665');
        return resJson;
      })
      .catch(_err => {});
    return response;
  } catch (error) {
    throw error;
  }
};

// export const deleteMemoryBoardNoteAsync = async (refId, recViewId) => {
//   console.log(refId, recViewId, 'line356');
//   try {
//     const token = await getUserFromStorageAsync(TOKEN); // Assuming getUserFromStorageAsync is defined elsewhere

//     const response = await RNFetchBlob.config({
//       trusty: true,
//     }).fetch(
//       APIMETHODS.DELETE,
//       `${DEV_NINEPACK_URL}/customer/delete/recent/view/${recViewId}/workorder=${refId}`,
//       {
//         Authorization: `Bearer ${token}`,
//         'Content-Type': 'application/json', // Adjust CONTENT_TYPE if necessary
//         Accept: 'application/json', // Adjust ACCEPT if necessary
//       },
//     );

//     const resJson = await response.json(); // Parse response JSON

//     console.log(resJson, 'line555');

//     return resJson; // Return parsed JSON response
//   } catch (error) {
//     console.error('Error deleting memory board note:', error);
//     throw error; // Throw error to handle it outside this function if needed
//   }
// };
