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
import {
  insertnotestoDb,
  upDateNotes,
} from '../sqlDatabase/LocalDbComponents/DbNotes';
import db from '../sqlDatabase/SqliteMainDb';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import { addTransactionInUUID } from './uuidOperations';
import { insertTransactionFun } from '../sqlDatabase/LocalDbComponents/CommonTransaction';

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
  wo,
  sono,
  type,
  inpObj,
  cutomerFlag,
  customerId,
  identifier,
  uuid
) => {
  try {
    addTransactionInUUID(inpObj);
    const requestUrl = DEV_NINEPACK_URL + `/notes?woId=${sono}&id=${id}&referenceId=${wo}&referenceType=${type}&Uuid=${uuid}`;
    await insertTransactionFun(
      'Notes',
      'add',
      0, // Zero
      false,
      inpObj.uuid_id, // Client-UUID
      requestUrl,
      JSON.stringify(inpObj),
    );
    // Check internet connection
    const network = await InternetConnectionCheck();

    if (network) {
      // Online mode
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      };

      const url = requestUrl;

      const response = await RNFetchBlob.config({
        trusty: true,
      }).fetch(APIMETHODS.POST, url, headers, JSON.stringify(inpObj));

      const resJson = await response.json();
      if (resJson.success) {
        const InputNoteitem = [
          {
            id: resJson.data.note_id,
            type: resJson?.data?.type,
            notes: resJson?.data?.notes,
            title: resJson?.data?.title,
            reference_type: resJson?.data?.reference_type,
            reference_id: cutomerFlag ? customerId : sono,
            transaction_id: resJson?.data?.transaction_id,
            uuid_id: resJson?.data?.uuid_id,
            workorder_id: resJson?.data?.work_order_id,
            created_date: resJson.data.created_date,

            // technician_id: user,
            // notes: inpObj.content,
            // title: inpObj.title,
            // workorder_workflow_id: workordworkFlowId,
            // workorder_step_id: workordStepId,
            // customer_id: custNo,
          },
        ];
        await insertnotestoDb(InputNoteitem, identifier, customerId);
      }

      return resJson;
    } else {
      // Offline mode
      await offlinenote(
        id,
        // equipmentId,
        // user,
        sono,
        // workordworkFlowId,
        // workordStepId,
        // workflowid,
        // custNo,
        // company,
        inpObj,
      );
    }
  } catch (error) {
    // throw error;
    console.log('error in notes added',error);
  }
};

export const offlinenote = async (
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

    // Handle offline mode
  });
};

export const editWONotesAsync = async (noteId, sono, wo, type, inpObj) => {
  try {
    // Online call
    const network = await InternetConnectionCheck();
    const token = await getUserFromStorageAsync(TOKEN);

    if (network) {
      const response = await RNFetchBlob.config({
        trusty: true,
      }).fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL +
          `/notes?woId=${sono}&id=${noteId}&referenceId=${wo}&referenceType=${type}&Uuid=test`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      );

      const resJson = await response.json();

      // Assuming you need to handle something with resJson, you can add logic here
    }

    // Offline call
    const InputNoteitem = [
      {
        id: noteId,
        type: type,
        notes: inpObj.content,
        title: inpObj.title,
        reference_type: type,
        reference_id: wo,
        // transaction_id: resJson?.data?.transaction_id,
        // uuid_id: resJson?.data?.uuid_id,
        // workorder_id: resJson?.data?.work_order_id,
        // id: noteId,
        // workorder_id: sono,
        // created_date: new Date(),
        // technician_id: user,
        // notes: inpObj.note,
        // title: inpObj.title,
        // workorder_workflow_id: 0,
        // workorder_step_id: 0,
      },
    ];
    const res = await upDateNotes(InputNoteitem);

    const response = {
      data: {
        notes: res[0]?.notes,
        modified_date: res[0]?.created_date,
        id: res[0]?.id,
        created_by: Number(res[0]?.technician_id),
        title: res[0]?.title,
        owner_avatar: null,
        workorder_id: res[0]?.reference_id,
        equipment_id: 0,
      },
      reason: Mediacenter_values.Req_success,
      success: true,
    };

    return response;
  } catch (error) {
    throw error;
  }
};

// Import your internet connection library

export const deleteNoteAsync = async noteId => {
  try {
    // Check for internet connection
    const isConnected = await InternetConnectionCheck(); // Replace checkInternetConnection with the approprisate function from your library

    if (isConnected) {
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      };
      const url = DEV_NINEPACK_URL + `/technician/notes/${noteId}`;
      await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(APIMETHODS.DELETE, url, headers)
        .then(resp => resp.json())
        .then(resJson => {
          return resJson;
        })
        .catch(_err => {});
    }
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM note WHERE note_id = ?',
          [noteId],
          async (innertx, results) => {
            // Check if results is defined and contains rowsAffected
            if (results && results.rowsAffected > 0) {
              // If at least one row was affected, resolve with true
              resolve(true);
              // Perform actions after successful deletion, if needed
            } else {
              // If no rows were affected, resolve with false
              resolve(false);
            }
          },
          error => {
            // Reject with the error
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error; // Re-throw any caught errors for the caller to handle
  }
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
