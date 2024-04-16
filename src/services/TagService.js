import RNFetchBlob from 'rn-fetch-blob';
import {getUserFromStorageAsync} from './LocalStorage';
import {
  ACCEPT,
  APIMETHODS,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  TOKEN,
} from '../utils/constants';

// export const postTagsAsync = async InpObj => {

//   try {
//     const token = await getUserFromStorageAsync(TOKEN);
//     const res = await RNFetchBlob.config({
//       trusty: true,
//     })
//       .fetch(
//         APIMETHODS.GET,
//         'https://dev-api.9packsoftware.com/tag/name/' + InpObj,
//         {
//           'Content-Type': CONTENT_TYPE,
//           Accept: ACCEPT,
//           Authorization: `Bearer ${token}`,
//         },
//       )
//       .then(resp => resp.json())
//       .then(resJson => {

//         return resJson;
//       })
//       .catch(_err => {

//       });
//     return res;
//   } catch (error) {}
// };
export const postTagsAsync = async InpObj => {
  try {
    // Get user token from storage
    const token = await getUserFromStorageAsync(TOKEN);

    // Fetch data from API
    const response = await RNFetchBlob.config({
      trusty: true,
    }).fetch(
      APIMETHODS.GET,
      `https://dev-api.9packsoftware.com/tag/name/${InpObj}`, // Using template literals for URL
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      },
    );

    // Check if response status is OK
    if (response.info().status === 200) {
      // Parse response JSON
      const responseData = await response.json();

      return responseData; // Return response data
    } else {
      // Handle other HTTP status codes if needed
      return null; // Return null or throw an error
    }
  } catch (error) {
    return null; // Return null or throw an error
  }
};
