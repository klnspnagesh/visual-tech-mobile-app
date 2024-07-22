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
import {
  insertnotestoDb,
  upDateNotes,
} from '../sqlDatabase/LocalDbComponents/DbNotes';
import db from '../sqlDatabase/SqliteMainDb';
import {Alert} from 'react-native';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';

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
) => {
  try {
    console.log(
      id,
      wo,
      sono,
      type,
      inpObj,
      // cutomerFlag,
      // customerId,
      // identifier,
      'line67867',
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

      const url =
        DEV_NINEPACK_URL +
        `/notes?woId=${sono}&id=${id}&referenceId=${
          identifier ? customerId : wo
        }&referenceType=${identifier ? 10 : type}&Uuid=test`;

      const response = await RNFetchBlob.config({
        trusty: true,
      }).fetch(APIMETHODS.POST, url, headers, JSON.stringify(inpObj));

      const resJson = await response.json();
      console.log(resJson, 'line98987767', inpObj);
      if (resJson.success) {
        const InputNoteitem = [
          {
            note_id: resJson.data.note_id,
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
      console.log(resJson, 'line117');
      return resJson;
    } else {
      // Offline mode
      const res = await offlinenote(id, wo, sono, type, inpObj);
      return res;
    }
  } catch (error) {
    throw error;
  }
};

export const offlinenote = async (id, wo, sono, type, inpObj) => {
  console.log(id, wo, sono, type, inpObj, 'line141');

  return new Promise((resolve, reject) => {
    let maxNoteId = 0;

    db.transaction(tx => {
      // Fetch max note_id
      tx.executeSql(
        'SELECT MAX(note_id) AS maxId FROM note',
        [],
        async (_tx, result) => {
          // maxNoteId++; // Increment maxNoteId
          console.log(result.rows.item(0), 'newItem');
          try {
            maxNoteId = result?.rows?.item(0)?.maxId || 0;
            maxNoteId++; // Increment maxNoteId
            console.log(maxNoteId, 'line14343');
            // Prepare new note object
            const currentDate = new Date().toISOString();
            const InputNoteitem = {
              note_id: maxNoteId,
              type: type,
              notes: inpObj.content,
              title: inpObj.title,
              reference_type: type,
              reference_id: wo,
              transaction_id: 0,
              uuid_id: 'test',
              work_order_id: wo,
              created_date: currentDate,
              technician_id: 124,
            };

            console.log('InputNoteitem:', InputNoteitem);

            // Insert new note into database
            const res = await insertnotestoDb([InputNoteitem]);
            console.log('Inserted note:', res);

            // Prepare response object
            const response = {
              data: {
                notes: res[0]?.notes,
                modified_date: res[0]?.created_date,
                note_id: res[0]?.note_id,
                created_by: '',
                title: res[0]?.title,
                owner_avatar: '',
                workorder_id: res[0]?.work_order_id,
              },
            };

            console.log('Response:', response);

            // Resolve the promise with the response object
            resolve(response);
          } catch (error) {
            console.error('Error in transaction:', error);
            reject(error);
          }
        },
        error => {
          console.error('SQL Error:', error);
          reject(error);
        },
      );
    });
  });
};

export const editWONotesAsync = async (noteId, sono, wo, type, inpObj) => {
  try {
    // Online call
    const network = await InternetConnectionCheck();
    const token = await getUserFromStorageAsync(TOKEN);

    if (network) {
      console.log(sono, noteId, wo, type, 'line207777');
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
    console.log(InputNoteitem, 'line24666');
    const res = await upDateNotes(InputNoteitem);

    const response = {
      data: {
        notes: res[0]?.notes,
        modified_date: res[0]?.created_date,
        note_id: res[0]?.id,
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
  console.log(noteId, 'delpage');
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
            console.log(noteId, 'line390'), console.log(results, 'line308');
            if (results && results.rowsAffected > 0) {
              resolve(true);
            } else {
              resolve(false);
            }
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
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
