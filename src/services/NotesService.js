import RNFetchBlob from 'rn-fetch-blob';
import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';

export const addWONotesAsync = async (user, sono, inpObj) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + `/technician/${user}/workorder/${sono}/notes/create`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});
    return res;
  } catch (error) {}
};

export const addWorkFlowNotesAsync = async (
  sono,
  workordworkFlowId,
  workordStepId,
  user,
  inpObj,
) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL +
          `/notes?workorder=${sono}&workorder_workflow=${workordworkFlowId}&workorder_step=${workordStepId}&technician=${user}`,

        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        console.log(resJson, 'notesapi');
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

export const editWONotesAsync = async (user, sono, noteId, inpObj) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.PUT,
        DEV_NINEPACK_URL +
          `/technician/${user}/service_orders/${sono}/notes/${noteId}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});
    return res;
  } catch (error) {}
};

export const deleteNoteAsync = async noteId => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + `/technician/notes/${noteId}`;

    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.DELETE, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};
