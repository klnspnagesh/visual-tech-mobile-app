import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {
  ACCEPT,
  APIMETHODS,
  CONTENT_TYPE,
  DEV_NINEPACK_URL,
  Mediacenter_values,
  TOKEN,
} from '../../utils/constants';
import db from '../SqliteMainDb';
import {insertnotestoDb} from './DbNotes';
import NetInfo from '@react-native-community/netinfo';
import RNFetchBlob from 'rn-fetch-blob';

export const addWorkflowStepNoteByIdsInLocal = (res, isServerOff) => {
  return new Promise((resolve, reject) => {
    let maxId_here;
    if (isServerOff) {
      findLocalMaxNoteIdPlusOne()
        .then(maxId => {
          maxId_here = maxId;
          executeInsert(resolve, reject, res, isServerOff, maxId_here);
        })
        .catch(reject);
    } else {
      executeInsert(resolve, reject, res, isServerOff, maxId_here);
    }
  });
};

const executeInsert = (resolve, reject, res, isServerOff, maxId_here) => {
  db.transaction(txnotes => {
    txnotes.executeSql(
      'INSERT INTO note(note_id, notes, work_order_id, technician_id, equipment_id, created_date, title, workflow_id, step_id, workorder_workflow_id, workorder_step_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);',
      [
        maxId_here || res?.id,
        res?.content,
        res?.wrk_ord_nbr,
        res?.technician_id,
        0,
        res?.date_created,
        res?.title,
        res?.workflow_id,
        res?.step_id,
        res?.workorder_workflow_id,
        res?.workorder_step_id,
      ],
      (_txinsert, notesresults) => {
        if (notesresults.rowsAffected > 0) {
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
};

export const findLocalMaxNoteIdPlusOne = () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT MAX(id) AS maxId FROM note',
        [],
        (_tx, result) => {
          const maxNoteId = result.rows.item(0).maxId;
          if (!isNaN(maxNoteId)) {
            resolve(maxNoteId + 1);
          } else {
            resolve(1); // If no existing local_id found, start from 1
          }
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export const editWorkflowStepNoteByIdsInLocal = async (
  id,
  reference_id,
  reference_type,
  // workOrderWorkflowId,
  // workOrderStepId,
  content, // new content to update
) => {
  console.log(id, reference_id, reference_type, content, 'editednotes');
  return new Promise(async (resolve, reject) => {
    try {
      db.transaction(async tx => {
        tx.executeSql(
          'UPDATE note SET notes = ? WHERE note_id = ? AND reference_id = ? AND reference_type = ?',
          [content, id, reference_id, reference_type],
          async (_tx, results) => {
            console.log(results, 'edited');
            if (results.rowsAffected > 0) {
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
    } catch (error) {
      reject(error);
    }
  });
};

export const deleteWorkflowNoteInLocal = async (
  workOrderWorkflowId,
  workOrderStepId,
) => {
  return new Promise(async (resolve, reject) => {
    try {
      db.transaction(async tx => {
        tx.executeSql(
          'DELETE FROM note WHERE workorder_workflow_id = ? and workorder_step_id = ?',
          [workOrderWorkflowId, workOrderStepId],
          async (_tx, results) => {
            if (results.rowsAffected > 0) {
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
    } catch (error) {
      reject(error);
    }
  });
};

// sono,
// 0,
// route?.params?.i?.workorder_step_id, //refId
// notesTagsTypes.work_flow_step,

// requestBody,

export const addWorkFlowNotesAsyncV2 = async (
  sono,
  id,
  workordStepId,
  refType,
  inpObj,
) => {
  console.log(sono, id, workordStepId, refType, inpObj, 'workflownote');
  try {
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
    } else {
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      };
      const url =
        DEV_NINEPACK_URL +
        `/notes?woId=${sono}&id=${id}&referenceId=${workordStepId}&referenceType=${refType}&Uuid=test`;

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
      console.log(res, 'notesresdata');
      return res;
    }
  } catch (error) {
    throw error;
  }
};

export const editWONotesAsyncV2 = async (user, sono, noteId, inpObj) => {
  console.log(user, sono, noteId, inpObj, 'editapiservice');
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

export const findByCustomerId = async (customerId, refType) => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM note WHERE reference_id=? and reference_type =?',
          [customerId, refType],
          (tx2, results) => {
            const notes = [];
            for (let i = 0; i < results.rows.length; ++i) {
              notes.push(results.rows.item(i));
            }

            resolve(notes);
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
