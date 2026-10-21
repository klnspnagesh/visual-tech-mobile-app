import {
  action,
  notesTagsTypes,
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
  insertTransactionFromObject,
  priorityValc,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import {createandUpdateTagFn} from '../sqlDatabase/LocalDbComponents/DbTags';
import Environment from '../config/Environment';
import {MathTruncHandler} from '../components/MathTruncHandler';
import { ninePackApi } from './ApiClient';
import { isEstimateParent } from '../screens/workflow/WorkflowParent';

export const getTagsAsync = async inputObj => {
  try {
    const res = await ninePackApi.get(`/workorder/GlobalSearch/{query}?query=${inputObj}`)
      .then(resp => resp.data)
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});
    return res;
  } catch (error) {
    console.error('[TagService] getTagsAsync failed:', error);
  }
};

// Estimate workflow / step tags, and anything tagged while an estimate's workflows are open
// (e.g. equipment linked to an estimate workflow), belong to no work order. Estimate (110)
// tags keep their earlier behaviour.
const ESTIMATE_TAG_TYPES = [
  notesTagsTypes.estimate_workflow,
  notesTagsTypes.estimate_workflow_step,
];

export const postTagsAsync = async (tagInput, uuid) => {
  const inputObj = ESTIMATE_TAG_TYPES.includes(Number(tagInput?.referenceType)) || isEstimateParent()
    ? {...tagInput, work_order_id: 0}
    : tagInput;
  let transaction_object;
  let isConnected;
  try {
    isConnected = await NetInfo.fetch().then(state => state.isConnected);

    const requestPath = '/tag/addTagUuid';
    const requestUrl = Environment.ninePackUrl + requestPath;

    transaction_object = {
      table_name: tableName?.tags,
      transaction_type: transactionType?.TYPE_ADD,
      server_sync: false,
      client_id: uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(inputObj),
      priority: priorityValc(transactionType?.TYPE_ADD),
    }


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
      const response = await ninePackApi.post(requestPath, obj);

      const responseData = response.data;
      if (responseData?.success === true) {
        const res = await createandUpdateTagFn(
          responseData?.data?.tag?.tagsResponse,
          uuid,
        );
        await insertTransactionFromObject({
          ...transaction_object,
          server_transaction_id: responseData?.data?.tag?.mobileTranslog?.transaction_id,
          server_sync: true,
          server_id: responseData?.data?.tag?.tagsResponse?.tag_id
        }, responseData?.data?.tag?.uuidResponse, isConnected);


        return res;
      } else {
        await insertTransactionFromObject(transaction_object, null, isConnected);
      }
    }
  } catch (error) {
    if (transaction_object) {
      await insertTransactionFromObject(transaction_object, null, isConnected);
    }
    throw error;
  }
};
