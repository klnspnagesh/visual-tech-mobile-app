import RNFetchBlob from 'rn-fetch-blob';
import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  TOKEN,
  Mediacenter_values,
} from '../utils/constants';
import {getUserFromStorageAsync} from './LocalStorage';
import Strings from '../utils/Strings';
import NetInfo from '@react-native-community/netinfo';
import {Alert} from 'react-native';
import {insertnotestoDb} from '../sqlDatabase/LocalDbComponents/DbNotes';
import db from '../sqlDatabase/SqliteMainDb';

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
  id,
  equipmentId,
  user,
  sono,
  workordworkFlowId,
  workordStepId,
  workflowid,
  custNo,
  company,
  inpObj,
) => {
  console.log(
    id,
    equipmentId,
    user,
    sono,
    workordworkFlowId,
    workordStepId,
    workflowid,
    custNo,
    company,
    inpObj,
    'notes64line',
  );
  try {
    // Check for internet connection
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      // Alert.alert('nointernet');
      return new Promise((resolve, reject) => {
        let maxNoteId = 0;
        //getmax Id
        db.transaction(tx => {
          tx.executeSql(
            'SELECT MAX(id) AS maxId FROM notes',
            [],
            async (_tx, result) => {
              maxNoteId = result.rows.item(0).maxId + 1;
              const InputNoteitem = [
                {
                  id: maxNoteId,
                  workorder_id: sono,
                  created_date: new Date(),
                  technician_id: user,
                  notes: inpObj.content,
                  title: inpObj.title,
                  workorder_workflow_id: workordworkFlowId,
                  workorder_step_id: workordStepId,
                },
              ];
              const res = await insertnotestoDb(InputNoteitem);
              console.log(res, 'line82');
              const response = {
                data: {
                  notes: res[0]?.notes,
                  modified_date: res[0]?.created_date,
                  id: res[0]?.id,
                  created_by: Number(res[0]?.technician_id),
                  title: res[0]?.title,
                  owner_avatar: null,
                  workorder_id: res[0]?.workorder_id,
                  equipment_id: equipmentId,
                },
              };
              // You may implement local storage or other offline handling logic here
              resolve(response);
            },
            error => {
              reject(error);
            },
          );
        });
        console.log(maxNoteId, 'maxNoteIdmaxNoteId');
        // Handle offline mode
      });
    } else {
      const token = await getUserFromStorageAsync(TOKEN);

      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      };

      const url =
        DEV_NINEPACK_URL +
        `/notes?id=${id}&equipment=${equipmentId}&technician=${user}&workorder=${sono}&workorder_workflow=${workordworkFlowId}&workorder_step=${workordStepId}&workflow=${workflowid}&customer=${custNo}&company=${company}`;

      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(APIMETHODS.POST, url, headers, JSON.stringify(inpObj))
        .then(resp => resp.json())
        .then(resJson => {
          return resJson;
        })
        .catch(error => {
          throw error;
        });

      return res;
    }
  } catch (error) {
    throw error;
  }
};

export const editWONotesAsync = async (user, sono, noteId, inpObj) => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      // Alert.alert('nointernet');

      const InputNoteitem = [
        {
          id: noteId,
          workorder_id: sono,
          created_date: new Date(),
          technician_id: user,
          notes: inpObj.note,
          title: inpObj.title,
          workorder_workflow_id: 0,
          workorder_step_id: 0,
        },
      ];
      const res = await insertnotestoDb(InputNoteitem);
      console.log(res, 'line82');
      const response = {
        data: {
          notes: res[0]?.notes,
          modified_date: res[0]?.created_date,
          id: res[0]?.id,
          created_by: Number(res[0]?.technician_id),
          title: res[0]?.title,
          owner_avatar: null,
          workorder_id: res[0]?.workorder_id,
          equipment_id: 0,
        },
        reason: Mediacenter_values.Req_success,
        success: true,
      };
      // You may implement local storage or other offline handling logic here
      return response;
    } else {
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
    }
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

export const getNotesBasedOnIds = async (
  sono,
  equipmentId,
  workordWorkflowId, // Fixed typo in the parameter name
  workordStepId,
) => {
  const user = await getUserFromStorageAsync(Strings.EMPID);
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL +
          `/notes?equipment=${equipmentId}&workorder=${sono}&workorder_workflow=${workordWorkflowId}&workorder_step=${workordStepId}&technician=${user}`,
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
      .catch(_err => {
        // Handle error if needed
      });
    return res;
  } catch (error) {
    // Handle error if needed
  }
};
