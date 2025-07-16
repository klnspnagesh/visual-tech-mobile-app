import RNFetchBlob from 'rn-fetch-blob';
import {getUserFromStorageAsync} from './LocalStorage';
import {
  ACCEPT,
  action,
  APIMETHODS,
  CONTENT_TYPE,
  referenceType,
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
import Environment from '../config/Environment';
import { MathTruncHandler } from '../components/MathTruncHandler';

export const getTagsAsync = async inputObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        `https://vtapi-dev.azurewebsites.net/workorder/GlobalSearch/{query}?query=${inputObj}`,

        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});
    return res;
  } catch (error) {}
};

export const postTagsAsync = async (inputObj, uuid) => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);

    await addTransactionInUUID(inputObj, uuid);

    const requestUrl = Environment.ninePackUrl + '/tag/addTagUuid';

    await insertTransactionFun(
      'tags',
      'Add',
      0, // Zero
      isConnected,
      uuid, // Client-UUID
      requestUrl,
      inputObj,
      isConnected,
    );

    const transId = await getTransactionIdFun(uuid);

    await UpdateTransactionIdInUUID(
      transId[0].transaction_id, // Client-TransactionId
      uuid,
    );

    const obj = {
      device_local_db_id: transId[0].transaction_id,
      device_id: referenceType?.device_id,
      action: action?.POST,
      uuid: uuid,
      reference_type: inputObj?.referenceType,
      data: {
        work_order_id: MathTruncHandler(inputObj?.work_order_id),
        referenceType: inputObj?.referenceType,
        referenceId: MathTruncHandler(inputObj?.referenceId),
        name: inputObj?.name,
        color: inputObj?.color,
      },
    };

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
      }
    }
  } catch (error) {
    throw error;
  }
};
