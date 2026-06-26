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
import {
  updateWoColumnsBasedOnNoteAddEdit,
  getNoteBySubReferenceId,
  getWorkOrderColumnValues,
} from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';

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

// Maps a work_order column to the note "type" whose stamped entries are stored in it.
// Mirrors the columnMap used by the forward (note -> WO column) sync.
const WO_COLUMN_NOTE_TYPE_MAP = {
  description: 'Wo Comment',
  work_comment: 'Work Comment',
  bill_comment: 'Bill Comment',
};

const parseWoNoteEntryBlock = block => {
  const inner = block.replace(/^\[/, '').replace(/\]$/, '');
  // sub_reference_id = first whitespace-delimited token after '['
  const subRefMatch = inner.match(/^\s*(\S+)\s*/);
  const subReferenceId = subRefMatch ? subRefMatch[1] : '';
  const rest = subRefMatch ? inner.slice(subRefMatch[0].length) : inner;

  // After the id: a single or double quoted description, then zero+ pipe-separated tokens.
  const strict = /^(['"])([^'"]*)\1\s*((?:\|\s*[^|]*)*)$/.exec(rest);
  if (!subReferenceId || !strict) {
    return { subReferenceId, desc: null, meta: [], valid: false, full: block };
  }

  const meta = (strict[3] || '')
    .split('|')
    .map(part => part.trim())
    .filter(Boolean);

  const escapedId = subReferenceId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const withoutId = block.replace(new RegExp(`^\\[\\s*${escapedId}\\s+`), '[');

  return { subReferenceId, desc: strict[2], meta, valid: true, full: block, withoutId };
};

// Parses a WO column value into a map keyed by sub_reference_id. Every "[ ... ]"
// block is captured (even malformed ones) so the update/delete diff can tell a
// removed entry apart from one that was simply edited into an invalid format.
const parseWoNoteEntries = value => {
  const entries = {};
  if (!value || typeof value !== 'string') return entries;
  const blockRegex = /\[[^[\]]*\]/g;
  let match;
  while ((match = blockRegex.exec(value)) !== null) {
    const entry = parseWoNoteEntryBlock(match[0]);
    if (entry.subReferenceId) entries[entry.subReferenceId] = entry;
  }
  return entries;
};

// True when every '[' has a matching ']'. Used to tell a clean full-block removal
// apart from a partial/broken edit (e.g. a deleted bracket) when deciding deletes.
const hasBalancedBrackets = value => {
  if (typeof value !== 'string') return true;
  const open = (value.match(/\[/g) || []).length;
  const close = (value.match(/\]/g) || []).length;
  return open === close;
};

// Pushes the edited entry (the whole "[ ... ]" block minus the sub_reference_id) back
// into the matching note, reusing the standard note-edit flow so the change syncs
// online/offline exactly like a note edited from the notes modal. Because the brackets,
// id and quotes are protected while typing, `newContent` is taken verbatim.
const updateNoteFromWoColumnEdit = async (subReferenceId, workOrderId, type, newContent) => {
  const note = await getNoteBySubReferenceId(subReferenceId, workOrderId, type);

  if (!note?.note_id) return;
  if (!newContent || newContent === (note.note || '')) return;

  let parsedUserDetails;
  try {
    parsedUserDetails = note.userDetails ? JSON.parse(note.userDetails) : undefined;
  } catch (e) {
    parsedUserDetails = undefined;
  }

  const uuid = await generateUuidGlobal();
  await addWorkFlowNotesAsync(
    note.uuid_id, // permanent_uuid_id
    note.note_id, // id (truthy -> edit)
    note.work_order_id, // wo
    note.work_order_id, // sono
    note.reference_type, // type
    { content: newContent, title: note.title || '', type: note.type }, // inpObj
    note.reference_type, // refType
    0, // customerId (work order note)
    undefined, // identifier (work order note)
    uuid, // uuid (transaction)
    undefined, // isConnected (unused by the implementation)
    note.note_id, // noteId_url (existing -> edit)
    note, // item
    note.reference_id, // refId
    parsedUserDetails, // user_details
  );

  // Keep the in-memory zustand state in sync with the edited note so the UI reflects
  // the change without a reload. Route to the right store based on reference_type.
  const refType = Number(note.reference_type);
  if (refType === notesTagsTypes.work_order) {
    // Work order details notes live in the work order list store.
    useWorkOrderListStore
      .getState()
      .upsertNotesById([{ ...note, note: newContent }], MathTruncStringHandler(note.work_order_id));
  } else if (refType === notesTagsTypes.work_order_workflow_step) {
    // Workflow step notes live nested under their step in the workflow data store.
    useWorkflowDataStore.getState().updateStep(MathTruncStringHandler(note.reference_id), step => {
      const stepNotes = step?.notes?.workorder_workflow_step_notes;
      if (!Array.isArray(stepNotes)) return step;
      return {
        ...step,
        notes: {
          ...step.notes,
          workorder_workflow_step_notes: stepNotes.map(stepNote => {
            const stepNoteId = String(stepNote?.note_id ?? stepNote?.id ?? '');
            const matches =
              stepNoteId === String(MathTruncStringHandler(note.note_id)) ||
              stepNoteId === String(note.uuid_id);
            if (!matches) return stepNote;
            return {
              ...stepNote,
              ...(stepNote?.note !== undefined ? { note: newContent } : {}),
              ...(stepNote?.content !== undefined ? { content: newContent } : {}),
            };
          }),
        },
      };
    });
  }
};

// Deletes the note matching a WO column entry that was fully removed (the whole
// [ ... ] block) during a work order edit, reusing the standard note-delete pipeline
// so the deletion syncs online/offline, then clears the matching zustand state.
const deleteNoteFromWoColumnEdit = async (subReferenceId, workOrderId, type) => {
  const note = await getNoteBySubReferenceId(subReferenceId, workOrderId, type);

  if (!note?.note_id) return;

  const uuid = await generateUuidGlobal();
  await deleteNoteAsync(note.note_id, uuid);
  await deleteNoteOffline(note.note_id);

  // Keep the in-memory zustand state in sync. Route by reference_type.
  const refType = Number(note.reference_type);
  if (refType === notesTagsTypes.work_order) {
    // Work order details notes live in the work order list store.
    useWorkOrderListStore
      .getState()
      .deleteNoteById(note.note_id, note.work_order_id);
  } else if (refType === notesTagsTypes.work_order_workflow_step) {
    // Workflow step notes live nested under their step in the workflow data store.
    useWorkflowDataStore.getState().updateStep(note.reference_id, step => {
      const stepNotes = step?.notes?.workorder_workflow_step_notes;
      if (!Array.isArray(stepNotes)) return step;
      return {
        ...step,
        notes: {
          ...step.notes,
          workorder_workflow_step_notes: stepNotes.filter(stepNote => {
            const stepNoteId = String(stepNote?.note_id ?? stepNote?.id ?? '');
            return (
              stepNoteId !== String(note.note_id) &&
              stepNoteId !== String(note.uuid_id)
            );
          }),
        },
      };
    });
  }
};

export const syncNotesFromWoColumnsEdit = async (workOrderId, oldValues, newValues) => {
  try {
    if (!workOrderId || !oldValues || !newValues) return;

    for (const column of Object.keys(WO_COLUMN_NOTE_TYPE_MAP)) {
      const type = WO_COLUMN_NOTE_TYPE_MAP[column];
      const oldEntries = parseWoNoteEntries(oldValues[column]);
      const newEntries = parseWoNoteEntries(newValues[column]);

      // Updates: an existing entry whose inside-bracket content (description OR
      // metadata) changed. The structure is protected while typing, so we push the
      // whole entry minus the sub_reference_id ("['desc' | meta]") to the note.
      for (const subReferenceId of Object.keys(newEntries)) {
        const oldEntry = oldEntries[subReferenceId];
        const newEntry = newEntries[subReferenceId];
        // Only entries that already existed are candidates for an update.
        if (!oldEntry) continue;
        // Skip malformed entries — never push a broken value into the note table.
        if (!newEntry.valid) continue;
        // Nothing inside the brackets changed.
        if (oldEntry.full === newEntry.full) continue;
        await updateNoteFromWoColumnEdit(
          subReferenceId,
          workOrderId,
          type,
          newEntry.withoutId,
        );
      }

      // Deletes: a note is removed only when its whole [ ... ] block was deleted.
      // Guard against partial/malformed edits: only run deletes when the new column
      // value is "clean" — brackets balanced and every [ ... ] block well-formed — so
      // an entry the user merely mangled is never mistaken for a removed one.
      // const newColumnIsClean =
      //   hasBalancedBrackets(newValues[column]) &&
      //   Object.values(newEntries).every(entry => entry.valid);
      // if (!newColumnIsClean) continue;

      // for (const subReferenceId of Object.keys(oldEntries)) {
      //   // Only previously well-formed entries that are now fully gone.
      //   if (!oldEntries[subReferenceId].valid) continue;
      //   if (newEntries[subReferenceId]) continue;
      //   console.log(subReferenceId, workOrderId, type,'ygrfgrugfueghfuge')
      //   await deleteNoteFromWoColumnEdit(subReferenceId, workOrderId, type);
      // }
    }
  } catch (error) {}
};

const hasBracketViolation = (oldValue, newValue) => {
  if (!oldValue) return false;
  const newVal = newValue || '';
  // [<id> <quote><text><quote> ...rest... ] — quote is ' or " (must match on both ends).
  // The "rest" excludes BOTH brackets so an entry can't span across a removed bracket
  // into the next entry's "]" (which would mask a broken-bracket edit).
  const entryRe = /\[([^\s\]]+)\s+(['"])[^'"]*\2[^[\]]*\]/g;
  let m;
  while ((m = entryRe.exec(oldValue)) !== null) {
    const escapedId = m[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const checkRe = new RegExp(`\\[${escapedId}\\s+(['"])[^'"]*\\1[^[\\]]*\\]`);
    if (!checkRe.test(newVal)) return true;
  }
  return false;
};

export const hasInvalidWoColumnNoteFormatChange = (oldValues, newValues) => {
  if (!oldValues || !newValues) return false;
  for (const column of Object.keys(WO_COLUMN_NOTE_TYPE_MAP)) {
    if (hasBracketViolation(oldValues[column], newValues[column])) return true;
  }
  return false;
};

export const hasDuplicateNoteSubReferenceIds = values => {
  if (!values) return false;
  for (const column of Object.keys(WO_COLUMN_NOTE_TYPE_MAP)) {
    const value = values[column];
    if (!value || typeof value !== 'string') continue;
    const seen = new Set();
    const entryRe = /\[([^\s\]]+)\s+(['"])[^'"]*\2[^[\]]*\]/g;
    let m;
    while ((m = entryRe.exec(value)) !== null) {
      if (seen.has(m[1])) return true;
      seen.add(m[1]);
    }
  }
  return false;
};

export const hasEmptyNoteContent = values => {
  if (!values) return false;
  for (const column of Object.keys(WO_COLUMN_NOTE_TYPE_MAP)) {
    const value = values[column];
    if (!value || typeof value !== 'string') continue;
    // [<id> <quote><text><quote> ...rest... ] — capture the inside-quotes text.
    const entryRe = /\[[^\s\]]+\s+(['"])([^'"]*)\1[^[\]]*\]/g;
    let m;
    while ((m = entryRe.exec(value)) !== null) {
      if (m[2].trim() === '') return true;
    }
  }
  return false;
};

// Extracts the raw "[<subRefId> ... ]" entry for a sub_reference_id from a WO column
// value (up to the first closing bracket), or '' if no such entry exists.
const extractWoColumnEntryBySubRef = (columnValue, subReferenceId) => {
  if (!columnValue || subReferenceId === undefined || subReferenceId === null) return '';
  const escaped = String(subReferenceId).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = columnValue.match(new RegExp(`\\[${escaped}\\s[^\\]]*\\]`));
  return match ? match[0] : '';
};

export const checkNoteMatchesWoColumn = async (note, workOrderId) => {
  const noteObj = await getSelectedNoteTypeFromDb(note?.note_id || note?.id, note?.reference_id);
  const noteValue = noteObj?.note ?? noteObj?.content ?? '';
  const result = {
    applicable: false, // whether the note even carries type + sub_reference_id
    matches: true, // exact note value present in the column entry
    column: '', // mapped work_order column
    noteValue, // the note's stored value
    expectedColumnEntry: '', // note value with the sub_reference_id inserted
    actualColumnEntry: '', // what is currently in the column for this id ('' if gone)
  };

  if (!noteObj?.type || (noteObj?.sub_reference_id ?? '') === '') return result;

  const columnTypeMap = {
    'Wo Comment': 'description',
    'Work Comment': 'work_comment',
    'Bill Comment': 'bill_comment',
  };
  const column = columnTypeMap[noteObj.type];
  if (!column) return result;

  const woId = workOrderId ?? noteObj.work_order_id ?? noteObj.workorder_id;
  if (!woId) return result;

  const woColumns = await getWorkOrderColumnValues(woId);
  const columnValue = woColumns?.[column] || '';

  const subRefId = noteObj.sub_reference_id;
  // Insert the sub_reference_id into the note value to form the expected column entry.
  const expectedColumnEntry = noteValue.startsWith('[')
    ? `[${subRefId} ${noteValue.slice(1)}`
    : `[${subRefId} ${noteValue}]`;
  result.applicable = true;
  result.column = column;
  result.expectedColumnEntry = expectedColumnEntry;
  result.actualColumnEntry = extractWoColumnEntryBySubRef(columnValue, subRefId);
  result.matches = columnValue.includes(expectedColumnEntry);

  return result;
};
