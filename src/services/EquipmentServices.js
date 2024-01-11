import RNFetchBlob from 'rn-fetch-blob';
import {
  ACCEPT,
  APIMETHODS,
  BEARER_VALUE,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';

export const addEquipmentFun = async (
  technician,
  workorder,
  workOrderWorkflowid,
  inpObj,
) => {
  const token = await getUserFromStorageAsync(TOKEN);
  const res = await RNFetchBlob.config({
    trusty: true,
  })
    .fetch(
      APIMETHODS.POST,
      DEV_NINEPACK_URL +
        `/equipment/add/${technician}/${workorder}/${workOrderWorkflowid}`,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${token}`,
      },
      JSON.stringify(inpObj),
    )
    .then(resp => resp.json())
    .then(resJson => {
      console.log(resJson);
      return resJson;
    })
    .catch(_err => {});
  return res;
};
