import ReactNativeBlobUtil from 'react-native-blob-util';
import {
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  Mediacenter_values,
  action,
  referenceType,
  tableName,
  transactionType,
  notesTagsTypes,
} from '../utils/constants';
import Strings from '../utils/Strings';
import {
  insertOrUpdateNotesToDb,
} from '../sqlDatabase/LocalDbComponents/DbNotes';
import db from '../sqlDatabase/SqliteMainDb';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import {addTransactionInUUID, UpdateTransactionInUUID} from './uuidOperations';
import {
  insertTransactionFromObject,
  priorityValc,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import {UpdateTransactionTransactionUploader} from './DbInteractor';
import {generateUuidGlobal} from './Uuid';
import Environment from '../config/Environment';
import {MathTruncHandler, MathTruncStringHandler} from '../components/MathTruncHandler';
import { getToken, useLoginDetailsStore } from '../store/globalStore';
import { updateWoColumnsBasedOnNoteAddEdit } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';

export const addWONotesAsync = async (user, sono, inpObj) => {
  try {
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.POST,
        Environment.ninePackUrl +
          `/technician/${user}/workorder/${sono}/notes/create`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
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
  permanent_uuid_id,
  id,
  wo,
  sono,
  type,
  inpObj,
  refType,
  customerId,
  identifier,
  uuid,
  isConnected,
  noteId_url,
  item,
  refId,
  user_details
) => {
  try {
  //  addTransactionInUUID(inpObj, uuid);
   const network = await InternetConnectionCheck();
    const ReferenceType = refType ? refType : type;
    const noteID_exit = noteId_url;
    const referenceId = refId ? refId : wo;
    const requestUrl =
      Environment.ninePackUrl +
      `/notes/addNoteswithuuid?woId=${MathTruncHandler(
        sono,
      )}&id=${MathTruncHandler(noteID_exit)}&referenceId=${MathTruncHandler(
        referenceId,
      )}&referenceType=${ReferenceType}&Uuid=${uuid}`;
    const actionType = noteID_exit ? 'Edit' : 'Add'
    const transaction_object = {
      table_name: 'Notes',
      transaction_type: actionType,
      server_sync: false,
      // client_id: (!isConnected && Boolean(noteID_exit)) ? noteId_url : uuid,
      client_id: noteID_exit ? permanent_uuid_id : uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(inpObj),
      priority: priorityValc(actionType),
    }

    // Check internet connection
    const obj = {
      device_local_db_id: 0, //client side transaction id
      device_id: referenceType?.device_id,
      action: action?.POST,
      uuid: noteID_exit ? permanent_uuid_id : uuid,
      reference_type: ReferenceType,
      data: inpObj,
    };
    if (network) {
      const response = await fetch(requestUrl, {
        method: 'POST',
        headers:{
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      },
        body: JSON.stringify(obj),
      });
      const resJson = await response.json();
      if (resJson.success) {
        // Execute other methods in background
        const transactionId = await insertTransactionFromObject({
          ...transaction_object,
          server_transaction_id: resJson?.data?.mobileTranslog?.transaction_id,
          server_sync: true,
          server_id: resJson?.data?.notesResponse?.note_id
        }, resJson?.data?.uuidResponse, network);
        const InputNoteitem = [
          {
            id: resJson?.data?.notesResponse?.note_id,
            type: resJson?.data?.notesResponse?.type,
            note: resJson?.data?.notesResponse?.note,
            title: resJson?.data?.notesResponse?.title,
            reference_type: resJson?.data?.notesResponse?.reference_type,
            reference_id: resJson?.data?.notesResponse?.reference_id,
            transaction_id: resJson?.data?.notesResponse?.transaction_id,
            uuid_id: resJson?.data?.notesResponse?.uuid_id,
            workorder_id: resJson?.data?.notesResponse?.work_order_id,
            created_by: resJson?.data?.notesResponse?.created_by,
            created_date: resJson?.data?.notesResponse?.created_date,
            modified_by: resJson?.data?.notesResponse?.modified_by,
            modified_date: resJson?.data?.notesResponse?.modified_date,
            transId: transactionId,
            note_id: resJson?.data?.notesResponse?.note_id,
            sub_reference_id: resJson?.data?.notesResponse?.sub_reference_id,
            userDetails: JSON.stringify(resJson?.data?.notesResponse?.userDetails),
          },
        ];

        insertOrUpdateNotesToDb(InputNoteitem, identifier, customerId);
        const refType = resJson?.data?.notesResponse?.reference_type
        const woId = resJson?.data?.notesResponse?.work_order_id
        if (refType === notesTagsTypes.work_order || refType === notesTagsTypes.work_order_workflow_step) {
          await updateWoColumnsBasedOnNoteAddEdit(resJson?.data?.notesResponse, woId);
        }
      }else{
         await insertTransactionFromObject(transaction_object, null, network);
      }

      return resJson;
    } else {
      // Offline mode
      const transactionResultId = await insertTransactionFromObject(transaction_object, null, network);
      const res = await offlinenote(
        MathTruncHandler(sono),
        inpObj,
        MathTruncHandler(transactionResultId),
        identifier,
        customerId,
        uuid,
        MathTruncHandler(id),
        ReferenceType,
        MathTruncHandler(referenceId),
        user_details
      );

        const woId = res?.data?.notesResponse?.workorder_id
        if (ReferenceType == notesTagsTypes.work_order || ReferenceType == notesTagsTypes.work_order_workflow_step) {
          await updateWoColumnsBasedOnNoteAddEdit(res?.data?.notesResponse, woId);
        }
      return res;
    }
  } catch (error) {
  }
};

export const offlinenote = async (
  sono,
  inpObj,
  transId,
  identifier,
  customer_id,
  uuid,
  id,
  referenceType,
  referenceId,
  userDetails
) => {
  return new Promise(async (resolve, reject) => {
    try {
      const isNoteEdit = id !== 0 && id !== undefined && id !== null;
      let noteobject;
      if(isNoteEdit){
        noteobject = await getSelectedNoteTypeFromDb(id, referenceId);
      }
      const InputNoteitem = [
        {
          id: uuid,
          workorder_id: sono,
          modified_date: new Date().toISOString(),
          note: inpObj.content,
          title: inpObj.title,
          type: inpObj?.type || '',
          transId: transId[0]?.transaction_id,
          uuid_id: uuid,
          reference_id: referenceId,
          reference_type: referenceType,
          transaction_id: transId,
          note_id: isNoteEdit ? id : uuid,
          userDetails: JSON.stringify(userDetails),
          sub_reference_id: isNoteEdit ? noteobject?.sub_reference_id : uuid,
        },
      ];

      const res = await insertOrUpdateNotesToDb(
        InputNoteitem,
        identifier,
        customer_id,
      );
      let response
      try{
      response = {
        success: true,
        data: {
          notesResponse: {
            note: res[0]?.note,
            note_id: res[0]?.note_id,
            modified_date: res[0]?.modified_date,
            title: res[0]?.title,
            type: res[0]?.type,
            uuid_id: res[0]?.uuid_id,
            workorder_id: res[0]?.workorder_id,
            reference_type: res[0]?.reference_type,
            reference_id: res[0]?.reference_id,
            transaction_id: res[0]?.transaction_id,
            id: res[0]?.id,
            userDetails: res[0]?.userDetails ? JSON.parse(res[0]?.userDetails) : {}
          },
        },
      };
    }catch(err){}
      // You may implement local storage or other offline handling logic here
      resolve(response);
      return response;
    } catch (error) {
      reject(error);
    }
  });
};

// Import your internet connection library

export const deleteNoteAsync = async (noteId, uuidNo) => {
  try {
    const requestUrl =
      Environment.ninePackUrl +
      `/technician/notes/${MathTruncHandler(noteId)}/${uuidNo}`;

    const isConnected = await InternetConnectionCheck();
    const actionType = transactionType.TYPE_DELETE
    const transactionData = { Notes: `Delete${noteId}` }
    const transaction_object = {
          table_name: tableName?.note_delete,
          transaction_type: actionType,
          server_sync: false,
          client_id: uuidNo,
          request_uri: requestUrl,
          transaction_data: JSON.stringify(transactionData),
          priority: priorityValc(actionType),
        }

    let apiResponse = null;
    const dbResult = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM note WHERE note_id = ?',
          [noteId],
          (_, results) => {
            resolve(results?.rowsAffected > 0);
          },
          (_, error) => reject(error),
        );
      });
    });

    if (isConnected) {
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      };

      try {
        const resp = await ReactNativeBlobUtil.fetch(
          APIMETHODS.DELETE,
          requestUrl,
          headers,
        );

        apiResponse = await resp.json();
        if (apiResponse?.success) {
          await insertTransactionFromObject({
              ...transaction_object,
              server_sync: true,
              transaction_data: JSON.stringify(apiResponse)
            }, null, isConnected);
        } else {
          insertTransactionFromObject(transaction_object, null, isConnected);
        }
      } catch (err) {
        console.error('API delete failed:', err);
      }
    } else {
      insertTransactionFromObject(transaction_object, null, isConnected);
    }

    return {
      apiResponse,
      dbDeleted: dbResult,
    };
  } catch (error) {
    throw error;
  }
};

export const deleteNoteOffline = async noteId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            if (
              transData?.client_id === noteId &&
              !transData?.request_uri?.includes(noteId)
            ) {
              await UpdateTransactionTransactionUploader(transData?.client_id);
              await DeleteNotesFromDb(noteId);
            } else if (transData?.request_uri?.includes(noteId)) {
              await UpdateTransactionTransactionUploader(transData?.client_id);
              await DeleteNotesFromDb(noteId);
            } else {
              continue;
            }
          }

          try {
            // Wait for all update operations to complete
            await Promise.all(updatePromises);
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const UpdateForDeleteNote = async noteId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes Delete'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            if (transData?.request_uri?.includes(noteId)) {
              await DeleteTransaction(transData?.client_id);
            } else {
              continue;
            }
          }

          try {
            // Wait for all update operations to complete
            await Promise.all(updatePromises);
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const DeleteNotesFromDb = noteId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'DELETE FROM note WHERE note_id = ?', // SQL query to delete a note by its ID
        [noteId], // Replace the placeholder with the actual noteId
        async (innertx, results) => {
          if (results && results.rowsAffected > 0) {
            resolve(true); // Successfully deleted
          } else {
            resolve(false); // No rows were deleted (note might not exist)
          }
        },
        error => {
          reject(error); // Reject the promise if there is an error
        },
      );
    });
  });
};

export const DeleteTransaction = clientId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM Transactions
         WHERE server_sync = 0
            AND table_name = 'Notes' AND  client_id = ? `,
        [clientId], // Pass the clientId as a parameter
        (tx, result) => {
          resolve(result.rowsAffected); // Resolve the promise with the number of rows affected
        },
        (tx, error) => {
          reject(error); // Reject the promise with the error
        },
      );
    });
  });
};

export const getNotesBasedOnIds = async (
  sono,
  equipmentId,
  workordWorkflowId, // Fixed typo in the parameter name
  workordStepId,
) => {
  const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
  try {
    const res = await ReactNativeBlobUtil.fetch(
        APIMETHODS.GET,
        Environment.ninePackUrl +
          `/notes?equipment=${equipmentId}&workorder=${sono}&workorder_workflow=${workordWorkflowId}&workorder_step=${workordStepId}&technician=${user}`,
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
      .catch(_err => {
        // Handle error if needed
      });
    return res;
  } catch (error) {
    // Handle error if needed
  }
};

export const getNotesTypes = async () => {
  try {
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    };
      const url =
       Environment.middleWareUrl +
       `/Maintenance/Type/List`;

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    const responseData = await response.json();
    return responseData;
  } catch (error) {
    // Handle error if needed
  }
};

export const getSelectedNoteTypeFromDb = async (noteId, refId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM note WHERE note_id = ? AND reference_id = ?`,
        [MathTruncStringHandler(noteId), MathTruncStringHandler(refId)],
        async (_, {rows}) => {

          if(rows?.length > 0){
            const data = await rows.raw()
            resolve(data[0])
          } else{
            resolve({})
          }
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
