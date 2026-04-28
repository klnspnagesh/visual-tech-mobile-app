import ReactNativeBlobUtil from 'react-native-blob-util';
import {
  ACCEPT,
  action,
  APIMETHODS,
  CONTENT_TYPE,
  referenceType,
  tableName,
  transactionType,
} from '../utils/constants';
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
  UpdateTransactionInUUID,
} from './uuidOperations';
import NetInfo from '@react-native-community/netinfo';
import {
  getTransactionIdFun,
  insertTransactionFromObject,
  insertTransactionFun,
  priorityValc,
  UpdateTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import {createandUpdateTagFn} from '../sqlDatabase/LocalDbComponents/DbTags';
import Environment from '../config/Environment';
import {MathTruncHandler} from '../components/MathTruncHandler';
import { getToken } from '../store/globalStore';

export const getTagsAsync = async inputObj => {
  try {
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.GET,
        `https://vtapi-dev.azurewebsites.net/workorder/GlobalSearch/{query}?query=${inputObj}`,

        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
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

    // await addTransactionInUUID(inputObj, uuid);

    const requestUrl = Environment.ninePackUrl + '/tag/addTagUuid';

    const transaction_object = {
      table_name: tableName?.tags,
      transaction_type: transactionType?.TYPE_ADD,
      index_id: 0,
      server_sync: false,
      client_id: uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(inputObj),
      priority: priorityValc(transactionType?.TYPE_ADD),
      // exchangeId: '',
    }

    // await insertTransactionFun(
    //   'tags',
    //   'Add',
    //   0, // Zero
    //   isConnected,
    //   uuid, // Client-UUID
    //   requestUrl,
    //   inputObj,
    //   isConnected,
    // );

    // const transId = await getTransactionIdFun(uuid);

    // await UpdateTransactionIdInUUID(
    //   transId[0].transaction_id, // Client-TransactionId
    //   uuid,
    // );

    const obj = {
      device_local_db_id: 0,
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
      await insertTransactionFromObject(transaction_object, null, isConnected);
      const res = await createandUpdateTagFn(inputObj, uuid);
      return res;
    } else {
      const headers = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${getToken()}`,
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
        await insertTransactionFromObject({
          client_id: uuid,
          server_transaction_id: responseData?.data?.tag?.mobileTranslog?.transaction_id,
          server_sync: true,
          server_id: responseData?.data?.tag?.tagsResponse?.tag_id
        }, responseData?.data?.tag?.uuidResponse, isConnected);

        // await UpdateTransactionFun(
        //   isConnected ? true : false,
        //   responseData?.data?.tag?.tagsResponse != null &&
        //     responseData?.data?.tag?.tagsResponse?.tag_id != null
        //     ? Number(responseData?.data?.tag?.tagsResponse?.tag_id)
        //     : 0, // zero
        //   uuid, // Client-TransactionId
        //   responseData?.data ? JSON.stringify(responseData?.data) : null,
        // );

        // await UpdateTransactionInUUID(
        //   responseData?.data?.tag,
        //   transId[0].transaction_id, // Client-TransactionId
        //   uuid,
        // );

        return res;
      } else {
        await insertTransactionFromObject(transaction_object, null, isConnected);
      }
    }
  } catch (error) {
    throw error;
  }
};
