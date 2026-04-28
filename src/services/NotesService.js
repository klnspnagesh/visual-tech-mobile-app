import ReactNativeBlobUtil from 'react-native-blob-util';
import {
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  TOKEN,
  Mediacenter_values,
  action,
  referenceType,
} from '../utils/constants';
import Strings from '../utils/Strings';
import {
  insertOrUpdateNotesToDb,
  upDateNotes,
} from '../sqlDatabase/LocalDbComponents/DbNotes';
import db from '../sqlDatabase/SqliteMainDb';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import {addTransactionInUUID, UpdateTransactionInUUID} from './uuidOperations';
import {
  getTransactionIdFun,
  insertTransactionFromObject,
  insertTransactionFun,
  priorityValc,
  UpdateTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import {UpdateTransactionTransactionUploader} from './DbInteractor';
import {generateUuidGlobal} from './Uuid';
import Environment from '../config/Environment';
import {MathTruncHandler} from '../components/MathTruncHandler';
import { getToken, useLoginDetailsStore } from '../store/globalStore';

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
              index_id: id,
              server_sync: false,
              // client_id: (!isConnected && Boolean(noteID_exit)) ? noteId_url : uuid,
              client_id: uuid,
              request_uri: requestUrl,
              transaction_data: JSON.stringify(inpObj),
              priority: priorityValc(actionType),
              // exchangeId: '',
            }
    //  insertTransactionFun(
    //   'Notes',
    //   noteID_exit ? 'Edit' : 'Add',
    //   id, // Zero
    //   false,
    //   uuid, // Client-UUID
    //   requestUrl,
    //   inpObj,
    //   0,
    // );

    // Check internet connection
    const obj = {
      device_local_db_id: 0, //client side transaction id
      device_id: referenceType?.device_id,
      action: action?.POST,
      uuid: uuid,
      reference_type: refType ? refType : type,
      data: inpObj,
    };
    if (isConnected) {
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
        }, resJson?.data?.uuidResponse, isConnected);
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
            userDetails: JSON.stringify(resJson?.data?.notesResponse?.userDetails),
          },
        ];

        insertOrUpdateNotesToDb(InputNoteitem, identifier, customerId);
        
        // UpdateTransactionFun(
        //   isConnected,
        //   resJson.data !== null && resJson.data?.notesResponse?.note_id !== null
        //     ? Number(resJson.data?.notesResponse?.note_id)
        //     : null, // zero
        //   uuid, // uuid, // Client-TransactionId
        //   resJson.data?.notesResponse
        //     ? JSON.stringify(resJson.data?.notesResponse)
        //     : null,
        // );

        // UpdateTransactionInUUID(
        //   resJson?.data,
        //   transId[0].transaction_id, // Client-TransactionId
        //   uuid, // uuid,
        // );
      }else{
         await insertTransactionFromObject(transaction_object, null, isConnected);
      }

      return resJson;
    } else {
      // Offline mode
      const transactionResultId = await insertTransactionFromObject(transaction_object, null, isConnected);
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
      const InputNoteitem = [
        {
          id: uuid,
          workorder_id: sono,
          modified_date: new Date().toISOString(),
          note: inpObj.content,
          title: inpObj.title,
          transId: transId[0]?.transaction_id,
          uuid_id: uuid,
          reference_id: referenceId,
          reference_type: referenceType,
          transaction_id: transId,
          note_id: id !== 0 && id !== undefined && id !== null ? id : uuid,
          userDetails: JSON.stringify(userDetails)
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

export const editWONotesAsync = async (noteId, sono, wo, type, inpObj) => {
  try {
    // Online call
    const network = await InternetConnectionCheck();

    if (network) {
      const response = await ReactNativeBlobUtil.fetch(
        APIMETHODS.POST,
        Environment.ninePackUrl +
          `/notes?woId=${sono}&id=${noteId}&referenceId=${wo}&referenceType=${type}&Uuid=test`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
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
        note: inpObj.content,
        title: inpObj.title,
        reference_type: type,
        reference_id: wo,
      },
    ];

    const res = await upDateNotes(InputNoteitem);

    const response = {
      data: {
        note: res[0]?.note,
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

export const deleteNoteAsync = async (noteId, uuidNo) => {
  try {
    const requestUrl =
      Environment.ninePackUrl +
      `/technician/notes/${MathTruncHandler(noteId)}/${uuidNo}`;

    const isConnected = await InternetConnectionCheck();

    await addTransactionInUUID('', uuidNo);
    await insertTransactionFun(
      'Notes Delete',
      'Delete',
      noteId,
      false,
      uuidNo,
      requestUrl,
      { Notes: `Delete${noteId}` },
      isConnected,
    );
    const transId = await getTransactionIdFun(uuidNo);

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
          await UpdateTransactionFun(
            isConnected,
            noteId,
            uuidNo,
            JSON.stringify(apiResponse),
          );
        }
      } catch (err) {
        console.error('API delete failed:', err);
      }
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
