import RNFetchBlob from 'rn-fetch-blob';
import {getUserFromStorageAsync} from './LocalStorage';
import {
  ACCEPT,
  APIMETHODS,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  TOKEN,
} from '../utils/constants';
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
  UpdateTransactionInUUID,
} from './uuidOperations';
import NetInfo from '@react-native-community/netinfo';
import {
  getTransactionIdFun,
  insertTransactionFun,
  UpdateTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import {createandUpdateTagFn} from '../sqlDatabase/LocalDbComponents/DbTags';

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

export const postTagsAsync = async (inputObj, uuid) => {
  console.log(inputObj, uuid, 'lineaddedubsjdhk');
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    await addTransactionInUUID(inputObj, uuid);

    const requestUrl = DEV_NINEPACK_URL + '/tag/addTagUuid';
    const obj = {
      device_local_db_id: 1,
      device_id: 1,
      action: 'post',
      uuid: uuid,
      reference_type: inputObj?.referenceType,
      data: {
        work_order_id: inputObj?.work_order_id,
        referenceType: inputObj?.referenceType,
        referenceId: inputObj?.referenceId,
        name: inputObj?.name,
        color: inputObj?.color,
      },
    };

    await insertTransactionFun(
      'tags',
      'Add',
      0, // Zero
      isConnected,
      uuid, // Client-UUID
      requestUrl,
      JSON.stringify(inputObj),
      isConnected,
    );

    const transId = await getTransactionIdFun(uuid);

    await UpdateTransactionIdInUUID(
      transId[0].transaction_id, // Client-TransactionId
      uuid,
    );

    if (!isConnected) {
      const res = await createandUpdateTagFn(inputObj, uuid);
      return res;
    } else {
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      };
      const response = await fetch(requestUrl, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(obj),
      });

      const responseData = await response.json();
      if (responseData?.success === true) {
        const res = await createandUpdateTagFn(
          responseData?.data?.tag?.tagsResponse,
          uuid,
        );

        await UpdateTransactionFun(
          isConnected ? true : false,
          responseData?.data?.tag?.tagsResponse != null &&
            responseData?.data?.tag?.tagsResponse?.tag_id != null
            ? Number(responseData?.data?.tag?.tagsResponse?.tag_id)
            : 0, // zero
          uuid, // Client-TransactionId
          responseData?.data ? JSON.stringify(responseData?.data) : null,
        );

        await UpdateTransactionInUUID(
          responseData?.data?.tag,
          transId[0].transaction_id, // Client-TransactionId
          uuid,
        );

        return res;
      } else {
        console.log('Error in responseData Create Work Order');
      }
    }
  } catch (error) {
    console.log(error, 'Work order Error');
    throw error;
  }
};
