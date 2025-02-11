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
  insertOrUpdateNotesToDb,
  upDateNotes,
} from '../sqlDatabase/LocalDbComponents/DbNotes';
import db from '../sqlDatabase/SqliteMainDb';
import InternetConnectionCheck from '../components/molecules/InternetConnectionCheck';
import {addTransactionInUUID, UpdateTransactionInUUID} from './uuidOperations';
import {
  getTransactionIdFun,
  insertTransactionFun,
  UpdateTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import { updatedTransactionListForDependentEndPoint } from './DbInteractor';
import { generateUuidGlobal } from './Uuid';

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
  refType,
  customerId,
  identifier,
  uuid,
  isConnected,
  // flag,
  // item,
  noteId_url,
  item,
  refId,
) => {
  console.log(noteId_url,"noteId_url999t",refId,inpObj);
  console.log(uuid,"num6363999ttt");
  try {
    const uuidNo1 = await generateUuidGlobal();
    await addTransactionInUUID(inpObj, uuidNo1);
    const referenceType = refType ? refType : type;
    const noteID_exit = noteId_url;
    const referenceId = refId ? refId : wo;
    const requestUrl =
      DEV_NINEPACK_URL +
      `/notes/addNoteswithuuid?woId=${sono}&id=${noteID_exit}&referenceId=${referenceId}&referenceType=${referenceType}&Uuid=${uuidNo1}`;
    const obj = {
      device_local_db_id: 2, //client side transaction id
      device_id: 12,
      action: 'post',
      uuid: uuidNo1,
      reference_type: refType ? refType : type,
      data: inpObj,
    };

    console.log(requestUrl,"dtyuijbvcfyuhjb0987654")

    await insertTransactionFun(
      'Notes',
      // id !== 0 && id !== null && id !== undefined
      //   ? 'Edit'
      //   : flag
      //   ? 'Add'
      //   : 'Edit',
      noteID_exit ? 'Edit' : 'Add',
      id, // Zero
      false,
      uuidNo1, // Client-UUID
      requestUrl,
      JSON.stringify(inpObj),
      0,
    );

    // Check internet connection
    const network = await InternetConnectionCheck();
    const transId = await getTransactionIdFun(uuidNo1);

    if (network) {
      const token = await getUserFromStorageAsync(TOKEN);

      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      };
      const url = requestUrl;
      const response = await RNFetchBlob.config({
        trusty: true,
        disableCache: true,
      }).fetch(APIMETHODS.POST, url, headers, JSON.stringify(obj));
      const resJson = await response.json();

      // Return the response immediately after a successful API call
      if (resJson.success && isConnected === true) {
        // Execute other methods in background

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
            transId: transId[0]?.transaction_id,
            note_id: resJson?.data?.notesResponse?.note_id,
          },
        ];

        await insertOrUpdateNotesToDb(InputNoteitem, identifier, customerId);
        await UpdateTransactionFun(
          isConnected,
          resJson.data !== null && resJson.data?.notesResponse?.note_id !== null
            ? Number(resJson.data?.notesResponse?.note_id)
            : null, // zero
          uuid, // Client-TransactionId
          resJson.data?.notesResponse
            ? JSON.stringify(resJson.data?.notesResponse)
            : null,
        );

        await UpdateTransactionInUUID(
          resJson?.data,
          transId[0].transaction_id, // Client-TransactionId
          uuid,
        );
      }

      return resJson;
    } else {
      // Offline mode

      const res = await offlinenote(
        sono,
        inpObj,
        transId[0].transaction_id,
        identifier,
        customerId,
        uuidNo1,
        id,
        referenceType,
        referenceId,
      );

      return res;
    }
  } catch (error) {}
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
) => {
  return new Promise(async (resolve, reject) => {
    try {
      const InputNoteitem = [
        {
          id: uuid,
          workorder_id: sono,
          created_date: new Date().toDateString(),
          note: inpObj.content,
          title: inpObj.title,
          transId: transId[0]?.transaction_id,
          uuid_id: uuid,
          reference_id: referenceId,
          reference_type: referenceType,
          transaction_id: transId,
          note_id: id !== 0 && id !== undefined && id !== null ? id : uuid,
        },
      ];
console.log(InputNoteitem,"tfyuhgfyuhg9999667")
      const res = await insertOrUpdateNotesToDb(
        InputNoteitem,
        identifier,
        customer_id,
      );
      const response = {
        success: true,
        data: {
          notesResponse: {
            note: res[0]?.note,
            note_id: res[0]?.note_id,
            created_date: res[0]?.created_date,
            title: res[0]?.title,
            uuid_id: res[0]?.uuid_id,
            workorder_id: res[0]?.workorder_id,
            reference_type: res[0]?.reference_type,
            reference_id: res[0]?.reference_id,
            transaction_id: res[0]?.transaction_id,
            id: res[0]?.id,
          },
        },
      };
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
        note: inpObj.content,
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

export const deleteNoteAsync = async (noteId,uuidNo) => {
  console.log(noteId,"jbvgyuhjvgyhjn09876543")
  try {
    // Check for internet connection
    const requestUrl = DEV_NINEPACK_URL + `/technician/notes/${noteId}`;
    const isConnected = await InternetConnectionCheck(); // Replace checkInternetConnection with the approprisate function from your library

    await addTransactionInUUID('', uuidNo);
    await insertTransactionFun(
                'Notes Delete',
                'Delete',
                noteId,
                false,
                uuidNo,
                requestUrl,
                JSON.stringify({Notes:`Delete${noteId}`}),
                isConnected,
              );
    const transId = await getTransactionIdFun(uuidNo);

    if (isConnected) {
      const token = await getUserFromStorageAsync(TOKEN);
      const headers = {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      };

      await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(APIMETHODS.DELETE, requestUrl, headers)
        .then(resp => resp.json())
        .then(async(resJson) => {
          console.log(resJson,'mmmmmmmmmmmmmm0987654321');
          if (resJson.success){
            await UpdateTransactionFun(
              isConnected,
              noteId, // zero
              uuidNo, // Client-TransactionId
              JSON.stringify(resJson),
            );

          }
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


export const deleteNoteOffline = async noteId => {
  console.log(noteId,"mnjhcg999ttt")
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();
          console.log('deleteNoteOffline09090900',data);

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
              if (transData?.client_id === noteId && !transData?.request_uri?.includes(noteId) ) {
                console.log('called09090900',transData);
                await DeleteTransaction(transData?.client_id);
                await DeleteNotesFromDb(noteId);
              } else if (transData?.request_uri?.includes(noteId)){
                console.log('called09090900Add',transData);
                await DeleteTransaction(transData?.client_id);
                await DeleteNotesFromDb(noteId);
              }
            else {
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

export const UpdateForDeleteNote = async (noteId) => {
return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes Delete'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();
          console.log('deleteNoteOffline09090900',data);

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
              if (transData?.request_uri?.includes(noteId)) {
                console.log('called09090900',transData);
                await DeleteTransaction(transData?.client_id);
              }
            else {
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
        }
      );
    });
  });
};


export const DeleteTransaction = (clientId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM Transactions
         WHERE server_sync = 0 
           AND client_id = ?`,
        [clientId], // Pass the clientId as a parameter
        (tx, result) => {
          console.log('Rows affected:', result.rowsAffected);
          resolve(result.rowsAffected); // Resolve the promise with the number of rows affected
        },
        (tx, error) => {
          console.error('Error deleting records:', error.message);
          reject(error); // Reject the promise with the error
        }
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
