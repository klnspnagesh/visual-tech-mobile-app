import {GconsoleError, GconsoleLog, GconsoleWarning} from '../Helpers/Helpers';
import {EventRegister} from 'react-native-event-listeners';
import {getAssignmentById, updateAssignments, updateAssignmentWorkorderIdOfflineDbInteractor} from '../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import {remapAttachmentWorkOrderIds, remapContactAttachmentReference, updateAttachment, updateAttachmentLink, updateReferenceIdWithServerIdInAttachmentLink} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import {notifyAvatarChanged} from './AvatarAttachmentService';
import {
  createandUpdateWoFn,
  updateWorkOrderDb,
  getAssignIdsViaOnWoId,
} from '../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';
import {customerContactDetail, fetchDetails, insertSingleAssignmentWithDetails, updateWoColumnsBasedOnNoteAddEdit,} from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {useWorkOrderListStore} from '../screens/workorder/Store/WorkOrderListStore';
import usePartsStore from '../store/PartsStore';
import { clearRegistryCartByClientId } from '../sqlDatabase/LocalDbComponents/DbRegistryCart';
import {
  EQUIPMENT_SYNCED_EVENT,
  updateEquipmentAfterSync,
  updateEquipmentAfterSyncEdit,
  updateWorkorderEquipment,
  updateWorkorderEquipmentOffline,
  updateWorkorderWorkFlowEquipment,
} from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import {
  insertOrUpdateNotesToDbTransactionUploader,
  upDateNotesAfterAsyn,
} from '../sqlDatabase/LocalDbComponents/DbNotes';
import {updateTagFnWithUUID} from '../sqlDatabase/LocalDbComponents/DbTags';
import {WORKFLOW_SYNCED_EVENT, editNotesByWorkOrderWorkflowIdAtWorkflowLevel, updateStepCompleteOffline, workflowCmpltStatus} from '../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {bulkUpdateUsers} from '../sqlDatabase/LocalDbComponents/DbWorkFlows';
import db from '../sqlDatabase/SqliteMainDb';
import {deleteLinkRelation, saveLinkRelation, updateLinkRelationEquipmentId} from '../sqlDatabase/LocalDbComponents/DbLinkRelation';
import {notesTagsTypes, tableName, transactionType} from '../utils/constants';
import {
  InsertUpDateRecentViewAfterAsyn,
  upDateRecentViewAfterAsyn,
} from './MemoryBoardNoteService';
import {
  UpdateTransactionInUUID,
  UpdateTransactionInUUIDForWOEquipment,
} from './uuidOperations';
import {MathTruncHandler, MathTruncStringHandler} from '../components/MathTruncHandler';
import { DbContactUpdate, updateCustomerContactId, updateWorkOrderContactId } from '../sqlDatabase/LocalDbComponents/DbContactSave';
import { insertWorkflowData } from './WorkFlowService';
import { insertNestedWOSteps } from '../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
// Background sync only ever writes work order workflow rows (see WorkflowParent.js)
import { WORK_ORDER_PARENT } from '../screens/workflow/WorkflowParent';
import { findServerTask, replaceOfflineTask } from '../screens/task/utils/taskLocalData';

const reconcileOfflinePlaceholderAssignment = async (placeholderId, realAssignment) => {
  const placeholder = await getAssignmentById(placeholderId);
  if (!placeholder) return;

  const realId = MathTruncStringHandler(realAssignment.assignment_id);
  const store = useWorkOrderListStore.getState();
  const customerId = store.assignments[placeholderId]?.customerId;
  const hasPlaceholderTaskNumber = String(placeholder.interface_number) === String(placeholderId);
  const interfaceNumber = hasPlaceholderTaskNumber
    ? realAssignment.interface_number
    : placeholder.interface_number;

  await new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE assignment SET assignment_id = ?, interface_number = ?, reference_id = ?, transaction_id = ? WHERE assignment_id = ?',
          [realId, interfaceNumber, realAssignment.reference_id, realAssignment.transaction_id, placeholderId],
        );
        tx.executeSql(
          'UPDATE activity_line SET assignment_id = ? WHERE assignment_id = ?',
          [realId, placeholderId],
        );

        // Calls queued behind this one (FIFO) still carry the placeholders — repoint them
        // before they send. The lunch STARTED call also uses the task number as
        // workorder_id / reference_id / taskid.
        const rewrites = [[`"assignmentid":"${placeholderId}"`, `"assignmentid":"${realId}"`]];
        if (hasPlaceholderTaskNumber) {
          ['workorder_id', 'reference_id', 'taskid'].forEach(key => {
            rewrites.push([`"${key}":"${placeholderId}"`, `"${key}":"${interfaceNumber}"`]);
          });
        }
        rewrites.forEach(([from, to]) => {
          tx.executeSql(
            'UPDATE Transactions SET transaction_data = REPLACE(transaction_data, ?, ?) WHERE server_sync = 0 AND table_name = ?',
            [from, to, tableName.labor_status_change],
          );
        });
      },
      error => reject(error),
      () => resolve(),
    );
  });

  // Same forward-then-remove re-key the offline work-order sync uses, so an open
  // TopTabsNavigation on the placeholder follows over to the real assignment.
  const workorder = await fetchDetails(
    Number(placeholder.work_order_id) === 0 ? null : placeholder.work_order_id,
    customerId,
    interfaceNumber,
    placeholder.status || '',
    realId,
    placeholder.reference_type,
  );
  if (workorder) {
    store.addAssignmentWithDetails(workorder);
  }
  store.setAssignmentIdForward(placeholderId, realId);
  store.removeAssignmentById(placeholderId);
};

// Labor calls made against an offline-created work order / assignment / workflow are queued,
// and stored in activity_line, under its uuid. When that entity syncs (always before the labor
// queue), swap the real id into both. `quoteNew` keeps the new value a JSON string.
const repointOfflineLaborId = (oldId, newId, { jsonKeys, column, quoteNew = false }) => {
  if (oldId == null || newId == null || String(oldId) === String(newId)) {
    return Promise.resolve();
  }
  const newJson = quoteNew ? `"${newId}"` : `${Number(newId)}`;
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        jsonKeys.forEach(key => {
          tx.executeSql(
            'UPDATE Transactions SET transaction_data = REPLACE(transaction_data, ?, ?) WHERE server_sync = 0 AND table_name = ?',
            [`"${key}":"${oldId}"`, `"${key}":${newJson}`, tableName.labor_status_change],
          );
        });
        tx.executeSql(
          `UPDATE activity_line SET ${column} = ? WHERE ${column} = ?`,
          [MathTruncStringHandler(newId), String(oldId)],
        );
      },
      error => reject(error),
      () => resolve(),
    );
  });
};

// "Multi Workflow" copies added offline reference uuids: a queued copy's linked_wo_step_id
// (the step it was added from, when that step was made offline too) and the root step's
// associated_workflow entry for the copy. Swap the real ids in once those sync. Failures are
// only logged, so the workflow's own sync never fails on them.
const repointLinkedWoStepIds = steps => {
  const offlineSteps = steps.filter(({ uuid, serverId }) => uuid && serverId != null && String(uuid) !== String(serverId));
  if (!offlineSteps.length) return Promise.resolve();
  return new Promise(resolve => {
    db.transaction(
      tx => {
        offlineSteps.forEach(({ uuid, serverId }) => {
          tx.executeSql(
            'UPDATE Transactions SET transaction_data = REPLACE(transaction_data, ?, ?) WHERE server_sync = 0 AND table_name = ?',
            [`"linked_wo_step_id":"${uuid}"`, `"linked_wo_step_id":${Number(serverId)}`, tableName.work_order_workflow],
          );
        });
      },
      error => {
        console.error('Repointing linked_wo_step_id failed:', error);
        resolve();
      },
      () => resolve(),
    );
  });
};

const repointAssociatedWorkflowId = (clientWfId, serverWfId) => {
  if (!clientWfId || serverWfId == null || String(clientWfId) === String(serverWfId)) {
    return Promise.resolve();
  }
  const offlineEntry = `"work_order_workflow_id":"${clientWfId}"`;
  return new Promise(resolve => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE work_order_workflow_step SET attribute = REPLACE(attribute, ?, ?) WHERE attribute LIKE ?',
          [offlineEntry, `"work_order_workflow_id":${Number(serverWfId)}`, `%${offlineEntry}%`],
        );
      },
      error => {
        console.error('Repointing associated_workflow failed:', error);
        resolve();
      },
      () => resolve(),
    );
  });
};

// Excludes offline placeholder assignments (see updateAssignments) — they are re-keyed by
// their own pending labor call's sync, not by the work order's.
const PENDING_LABOR_CLIENT_IDS_SQL = `SELECT client_id FROM Transactions
  WHERE server_sync = 0 AND table_name = '${tableName.labor_status_change}'`;

const getAssignmentsWithTechForWorkOrder = workOrderId =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT assignment_id, technician_code, status FROM assignment
         WHERE work_order_id = ? AND assignment_id NOT IN (${PENDING_LABOR_CLIENT_IDS_SQL})`,
        [workOrderId],
        (_, results) => resolve(results.rows.raw()),
        (_, error) => {
          reject(error);
          return false;
        },
      );
    });
  });

// A status set offline on an offline-created work order is overwritten by the work order's own
// sync (updateWorkOrderDb writes BE's create-time status), and the queued status update never
// wrote back — so apply BE's confirmed status once that update syncs. Skipped when BE refused
// it (no status in data) or when a newer status update for the same work order is still queued.
const applySyncedWorkOrderStatus = async (workOrderId, status) => {
  if (workOrderId == null || !status) return;
  const stillQueued = await new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT COUNT(*) AS cnt FROM Transactions WHERE server_sync = 0 AND table_name = ? AND request_uri LIKE ?',
        [tableName.update_workorder_status, `%/workorder/update/${workOrderId}/%`],
        (_, results) => resolve(results.rows.item(0)?.cnt > 0),
        () => {
          resolve(false);
          return false;
        },
      );
    });
  });
  if (stillQueued) return;

  await new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE work_order SET status = ? WHERE work_order_id = ?',
        [status, MathTruncStringHandler(workOrderId)],
        () => resolve(),
        () => {
          resolve();
          return false;
        },
      );
    });
  });
  const { assignments, updateWorkOrderField } = useWorkOrderListStore.getState();
  Object.entries(assignments).forEach(([assignmentId, assignment]) => {
    if (String(assignment?.woId) === String(workOrderId)) {
      updateWorkOrderField(assignmentId, 'status', status);
    }
  });
};

const handleStepCompleteSync = async (transID, data, transactionData) => {
  const transactiondata = JSON.parse(transactionData);
  await UpdateTransactionFun(transID, JSON.stringify(data), data?.work_order_workflow_step_id || transactiondata?.wostepId);
  await updateStepCompleteOffline(data, WORK_ORDER_PARENT);

  if (data?.workflow_response?.length > 0) {
    await reconcileOfflineAutomationWfs(data.workflow_response);
    if (data?.updated_workflows?.length > 0) {
      await bulkUpdateUsers(data.updated_workflows, WORK_ORDER_PARENT);
    }
  }

  if (data?.steps?.length > 0) {
    await reconcileOfflineNestedSteps(data.steps, transactiondata?.workorder_id);
  }
};

export const updateMobileClientOnSuccessfulServerRequest = async (
  transID,
  clientId,
  data,
  serverID,
  type,
  tableName,
  transactionData,
  request_uri,
) => {
    switch (type) {
    case transactionType.TYPE_ADD_WORK_ORDER:
//       // Capture offline UUID assignment_ids BEFORE DB updates erase them
      const oldAssignmentsWithTech = await getAssignmentsWithTechForWorkOrder(clientId).catch(() => []);
      // Placeholders excluded here too, so the store doesn't forward a Suspend follow-up to
      // the original assignment's real id.
      const oldAssignmentIds = oldAssignmentsWithTech.map(row => MathTruncStringHandler(row.assignment_id));
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data?.workOrderResponse?.data),
        data?.workOrderResponse?.data?.work_order_id,
        data?.mobileTranslog?.transaction_id,
        data?.workOrderResponse?.data?.interface_number,
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      await updateWorkOrderDb(data?.workOrderResponse?.data, clientId);
      // BE's assignmentData carries the assignment as created (status "Open"). Labor done
      // offline already moved the local status on (e.g. SUSPENDED), and the queued labor calls
      // bring BE to that same state — so keep the local status rather than reverting it, which
      // would put a suspended/done assignment back in the open list.
      const assignmentDataWithLocalStatus = [].concat(data?.workOrderResponse?.data?.assignmentData ?? []).map(assignment => {
        const local = oldAssignmentsWithTech.find(
          row => String(row.technician_code) === String(assignment?.technician_code ?? ''),
        );
        return local?.status ? { ...assignment, status: local.status } : assignment;
      });
      // Same data for the store entry built further down (insertSingleAssignmentWithDetails),
      // which otherwise takes the list's assignment status from the response.
      const dataWithLocalAssignmentStatus = data?.workOrderResponse?.data
        ? {
            ...data,
            workOrderResponse: {
              ...data.workOrderResponse,
              data: { ...data.workOrderResponse.data, assignmentData: assignmentDataWithLocalStatus },
            },
          }
        : data;
      await updateAssignments(assignmentDataWithLocalStatus, clientId);
      // Labor done offline on this work order (queued calls + activity rows) still carries the
      // work order's and its assignments' uuids. updateAssignments matches by technician, so map
      // the same way.
      {
        const serverWoId = data?.workOrderResponse?.data?.work_order_id;
        const newAssignments = [].concat(data?.workOrderResponse?.data?.assignmentData ?? []);
        for (const newAssignment of newAssignments) {
          const old = oldAssignmentsWithTech.find(
            row => String(row.technician_code) === String(newAssignment?.technician_code ?? ''),
          );
          await repointOfflineLaborId(old?.assignment_id, newAssignment?.assignment_id, {
            jsonKeys: ['assignmentid'],
            column: 'assignment_id',
            quoteNew: true,
          });
        }
        await repointOfflineLaborId(clientId, serverWoId, {
          jsonKeys: ['workorder_id', 'reference_id'],
          column: 'work_order_id',
        });
      }
      await updateWorkorderEquipmentOfflineDbInteractor(
        data?.workOrderResponse?.data?.work_order_id,
        clientId,
      );
      await updateWorkflowWorkOrderIdOfflineDbInteractor(
        data?.workOrderResponse?.data?.work_order_id,
        clientId,
      );
      await updateAssignmentWorkorderIdOfflineDbInteractor(
        data?.workOrderResponse?.data?.work_order_id,
        clientId,
      );
      await EditTransactionFun(
        clientId,
        tableName,
        data?.workOrderResponse?.data?.work_order_id,
      );
      await updateDependcyEndPoints(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );

      await updateDependcyEndPointsNotes(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );

      await updateDependcyEndPointsStepComplete(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );

      await updateDependcyEndPointsMemoryBoard(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );

      await updateDependcyEndPointsWorkFlowEquipment(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );
      await updateDependcyEndPointsWorkOrderEquipment(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );

      await updateDependcyEndPointsUpdateWorkFlowEquipmentAndNote(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );

      await updateReferenceIdWithServerIdInAttachmentLink(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );
      await remapAttachmentWorkOrderIds(
        clientId,
        data?.workOrderResponse?.data?.work_order_id,
      );

      // Insert new server-ID entry first, then forward old UUID keys to it, then clean up
      const newAssignmentId = await insertSingleAssignmentWithDetails(dataWithLocalAssignmentStatus);
      const { removeAssignmentById, setAssignmentIdForward } = useWorkOrderListStore.getState();
      if (newAssignmentId) {
        oldAssignmentIds.forEach(aid => {
          setAssignmentIdForward(MathTruncStringHandler(aid), newAssignmentId);
          removeAssignmentById(MathTruncStringHandler(aid));
        });
      } else {
        oldAssignmentIds.forEach(aid => removeAssignmentById(MathTruncStringHandler(aid)));
      }
      if (data?.workOrderResponse?.data?.contact_id) {
        const contactDetails = await customerContactDetail(data?.workOrderResponse?.data?.contact_id)
        const contact = contactDetails[0] || {};
        upsertContactAfterOfflineSync(contact, data?.workOrderResponse?.data?.work_order_id);
      }

      break;

    case transactionType.TYPE_EDIT_WORK_ORDER:
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data?.workOrderResponse?.data),
        data?.workOrderResponse?.data?.work_order_id,
        data?.mobileTranslog?.transaction_id,
        data?.workOrderResponse?.data?.interface_number,
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      await updateWorkOrderDb(data?.workOrderResponse?.data, data?.workOrderResponse?.data?.work_order_id);
      await updateAssignments(
        data?.workOrderResponse?.data?.assignmentData,
        data?.workOrderResponse?.data?.work_order_id,
      );
      await insertSingleAssignmentWithDetails(data);
      if (data?.workOrderResponse?.data?.contact_id) {
        const contactDetails = await customerContactDetail(data?.workOrderResponse?.data?.contact_id)
        const contact = contactDetails[0] || {};
        upsertContactAfterOfflineSync(contact, data?.workOrderResponse?.data?.work_order_id);
      }
      break;

    case transactionType.TYPE_ADD_EQUIPMENT:
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        data?.data?.equipment_id,
        data?.mobileTranslog?.[0]?.transaction_id,
        data?.data?.interface_number,
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      const syncedEquipment = await updateEquipmentAfterSync(data?.data, clientId);

      const parsedTransaction = JSON.parse(transactionData);
      const woId = parsedTransaction?.work_order_id;
      if (woId) {
        const { upsertEquipmentById } = useWorkOrderListStore.getState();
        upsertEquipmentById(data?.data, woId, clientId);
      }

      try {
        await updateWorkorderEquipment(data?.data, transID);
        await updateWorkorderWorkFlowEquipment(
          data?.data?.equipment_id,
          clientId,
        );
        await EditTransactionFun(
          clientId,
          tableName,
          data?.data?.equipment_id,
        );
        await updateDependcyEndPointsEquipment(
          clientId,
          data?.data?.equipment_id,
        );

        await getUnsyncTagDataEquipment(
          clientId,
          data?.data?.equipment_id,
        );

        await updateDependcyEndPointsMemoryBoard(
          clientId,
          data?.data?.equipment_id,
        );

        await updateDependcyEndPointsWorkOrderEquipmentFromEquipmetAdd(
          clientId,
          data?.data?.equipment_id,
        );

        await updateDependcyEndPointsUpdateWorkFlowEquipmentAndNote(
          clientId,
          data?.data?.equipment_id,
        );

        await updateReferenceIdWithServerIdInAttachmentLink(
          clientId,
          data?.data?.equipment_id,
        );

        // Links made to/from this equipment while it only had its offline uuid.
        await updateLinkRelationEquipmentId(clientId, data?.data?.equipment_id);
      } finally {
        EventRegister.emit(EQUIPMENT_SYNCED_EVENT, {
          clientId,
          equipment: {...data?.data, ...syncedEquipment?.data},
        });
      }

      break;

    case transactionType.UPDATE_WO_STATUS:
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        data?.wrk_ord_nbr,
      );
      await applySyncedWorkOrderStatus(data?.wrk_ord_nbr, data?.status);
      break;

    case transactionType.TYPE_ADD_LABOR_STATUS_CHANGE: {
      const real = data?.activity_line;
      if (real?.workflow_activity_id != null) {
        const realId = String(real.workflow_activity_id);
        await new Promise((resolve, reject) => {
          db.transaction(
            tx => {
              // A socket push may have inserted this row under the real id before this
              // response arrived. Drop that copy (only while the offline row still exists)
              // so the rename below can't hit the primary key; the offline row keeps its
              // original local_seq. If the push already re-keyed it via uuid_id, both
              // statements are no-ops.
              tx.executeSql(
                `DELETE FROM activity_line WHERE workflow_activity_id = ?
                   AND EXISTS (SELECT 1 FROM activity_line WHERE workflow_activity_id = ?)`,
                [realId, clientId],
              );
              tx.executeSql(
                `UPDATE activity_line SET workflow_activity_id = ? WHERE workflow_activity_id = ?`,
                [realId, clientId],
              );
              tx.executeSql(
                `UPDATE activity_line SET status = ?, start_time = ?, work_order_id = ?,
                 sponsor_id = ?, technician_code = ?, is_manual = ?, work_order_workflow_id = ?
                 WHERE workflow_activity_id = ?`,
                [real.status, real.start_time, real.work_order_id, real.sponsor_id,
                 real.technician_code, real.is_manual, real.work_order_workflow_id ?? 0, realId],
              );
              tx.executeSql(
                `UPDATE activity_line SET
                   activity_id = ?, work_order_timesheet_id = ?,
                   end_time = CASE WHEN end_time IS NULL THEN ? ELSE end_time END,
                   total_time = CASE WHEN end_time IS NULL THEN ? ELSE total_time END,
                   is_started_workflow = CASE WHEN end_time IS NULL THEN ? ELSE is_started_workflow END
                 WHERE workflow_activity_id = ?`,
                [real.activity_id, real.work_order_timesheet_id, real.end_time, real.total_time,
                 real.is_started_workflow, realId],
              );
            },
            (error) => reject(error),
            () => resolve(),
          );
        });
      }
      let queuedLaborStatus = null;
      try { queuedLaborStatus = JSON.parse(transactionData)?.laborstatus; } catch { }
      if ((queuedLaborStatus === 'Suspend' || queuedLaborStatus === 'Lunch') && data?.assignment?.assignment_id != null) {
        await reconcileOfflinePlaceholderAssignment(clientId, data.assignment);
      }
      await UpdateTransactionFun(transID, JSON.stringify(data), real?.workflow_activity_id);
      break;
    }

    case transactionType.TYPE_EDIT_EQUIPMENT:
      await updateEquipmentAfterSyncEdit(data?.data);
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        data?.data?.equipment_id,
        data?.mobileTranslog?.[0]?.transaction_id,
        data?.data?.interface_number,
      );
      await updateWorkorderEquipment(data?.data, transID);
      await UpdateTransactionInUUID(data, transID, clientId);
      const editTransaction = JSON.parse(transactionData);
      const workOrderId =  editTransaction?.work_order_id;
      if (workOrderId) {
        const { upsertEquipmentById } = useWorkOrderListStore.getState();
        upsertEquipmentById(data?.data, workOrderId);
      }
      break;

    case transactionType.TYPE_ADD_WORKORDER_EQUIPMENT:
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        data?.workOrderEquipment[0]?.work_order_equipment_id,
        data?.mobileTransLog[0]?.transaction_id
      );

      await UpdateTransactionInUUIDForWOEquipment(
        data?.uuidEntries,
        transID, // Client-TransactionId
        clientId,
      );
      await updateWorkorderEquipmentOffline(
        data?.workOrderEquipment,
        data?.workOrderEquipment[0]?.work_order_id,
        transID,
        clientId,
      );
      break;

    case transactionType.TYPE_DELETE_WORKORDER_EQUIPMENT:
      await UpdateTransactionFun(transID, JSON.stringify(data));

      await UpdateTransactionInUUIDForWOEquipment(
        data?.uuidEntries ? data?.uuidEntries : [],
        transID, // Client-TransactionId
        clientId,
      );
      break;

   case transactionType.TYPE_ADD_NOTES: {
  const syncedNote = data?.notesResponse;

  await UpdateTransactionFun(
    transID,
    JSON.stringify(data),
    syncedNote?.note_id,
    data?.mobileTranslog?.transaction_id,
  );

  await UpdateTransactionInUUID(data, transID, clientId);

  await upDateNotesAfterAsyn(
    transID,
    syncedNote,
    clientId,
    type,
  );

  await EditTransactionFun(
    clientId,
    tableName,
    syncedNote?.note_id,
  );

  if (
    syncedNote?.reference_type === notesTagsTypes.work_order ||
    syncedNote?.reference_type === notesTagsTypes.work_order_workflow_step
  ) {
    // Offline the WO description/comment entry was keyed by the note's UUID
    // (clientId); the server assigns a new numeric sub_reference_id. Rename
    // that entry instead of adding a second one.
    try {
      await updateWoColumnsBasedOnNoteAddEdit(
        syncedNote,
        syncedNote?.work_order_id,
        clientId ?? syncedNote?.uuid_id,
      );
    } catch {
      // A missing local WO row must not fail the note sync.
    }
  }

  if (
    syncedNote?.reference_type === notesTagsTypes.work_order
  ) {
    const { upsertNotesById } = useWorkOrderListStore.getState();

    upsertNotesById(
      [syncedNote],
      syncedNote?.work_order_id,
    );
  }

  break;
}

    case transactionType.TYPE_EDIT_NOTES:
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        data?.notesResponse?.note_id,
        data?.mobileTranslog?.transaction_id
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      await insertOrUpdateNotesToDbTransactionUploader(data?.notesResponse);
      // zustand call
      if (data?.notesResponse?.reference_type === notesTagsTypes.work_order) {
        const { upsertNotesById } = useWorkOrderListStore.getState();
        upsertNotesById([data?.notesResponse], data?.notesResponse?.work_order_id);
      }
      break;

    case transactionType.TYPE_ADD_MEMORY_BOARD_NOTE:
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        data?.recentview?.recent_view_id,
        data?.mobileTranslog?.transaction_id,
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      await upDateRecentViewAfterAsyn(transID, data?.recentview, clientId, type);
      await EditTransactionFun(clientId, tableName, data?.recentview?.recent_view_id);
      // zustand call
      if (data?.recentview?.reference_type === notesTagsTypes.work_order) {
        const assignmentIds = await getAssignIdsViaOnWoId(data?.recentview?.work_order_id);
        const updateWorkOrderField = useWorkOrderListStore.getState().updateWorkOrderField;
        assignmentIds?.forEach((id) => updateWorkOrderField(id, 'isRecentViewExist', true))
      }
      break;

    case transactionType.TYPE_EDIT_MEMORY_BOARD_NOTE:
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        data?.recentview?.recent_view_id,
        data?.mobileTranslog?.transaction_id,
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      await InsertUpDateRecentViewAfterAsyn(data?.recentview, data?.recentview?.recent_view_id);
      // zustand call
      if (data?.recentview?.reference_type === notesTagsTypes.work_order) {
        const assignmentIds = await getAssignIdsViaOnWoId(data?.recentview?.work_order_id);
        const updateWorkOrderField = useWorkOrderListStore.getState().updateWorkOrderField;
        assignmentIds?.forEach((id) => updateWorkOrderField(id, 'isRecentViewExist', true))
      }
      break;

    case transactionType.TYPE_ADD_TAGS:
      try{
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        data?.tag?.tagsResponse?.tag_id,
        data?.tag?.mobileTranslog?.transaction_id,
      );
      await UpdateTransactionInUUID(data?.tag, transID, clientId);
      // zustand call
      if (data?.tag?.tagsResponse?.reference_type === notesTagsTypes.work_order) {
        const { upsertTagById } = useWorkOrderListStore.getState();
        // tagsResponse comes back with uuid_id null; the store still holds the
        // offline tag under clientId, so pass it for upsertTagById to drop.
        upsertTagById(
          { ...data?.tag?.tagsResponse, uuid_id: data?.tag?.tagsResponse?.uuid_id ?? clientId },
          data?.tag?.tagsResponse?.work_order_id,
        );
      } 
      await updateTagFnWithUUID(data?.tag?.tagsResponse, clientId);
    }catch(err){
      console.error('[DbInteractor] updateMobileClientOnSuccessfulServerRequest: TYPE_ADD_TAGS reconciliation failed:', err);
    }
      break;

    case transactionType.TYPE_ADD_WORK_FLOW: {
      // `workflowData[0]` without `?.` threw whenever the server omitted workflowData.
      const workflowData = Array.isArray(data?.workflow?.workflowData) ? data?.workflow?.workflowData : [];
      const serverWfId = workflowData[0]?.WoWorkflow?.work_order_workflow_id;
      if (!workflowData.length || serverWfId == null) {
        console.warn('[TYPE_ADD_WORK_FLOW] response has no workflowData; skipping dependency patch', clientId, data?.workflow?.workflowErrors);
      }

      await patchStepCompleteTransactionsFromWf(workflowData, clientId);
      // Workflow timer (link) calls made offline reference this workflow's uuid as reference_id.
      await repointOfflineLaborId(clientId, serverWfId, {
        jsonKeys: ['reference_id'],
        column: 'work_order_workflow_id',
      });
      await UpdateTransactionFun(transID, JSON.stringify(data), serverWfId);
      await UpdateTransactionInUUID(data, transID, clientId);
      await UpdateWorkFlowAfterServerDataSync(workflowData);
      await UpdateWorkFlowStepsAfterServerDataSync(workflowData);
      await repointAssociatedWorkflowId(clientId, serverWfId);
      await UpdateWork_Order_WorkflowDependency(clientId, workflowData);
      await updateDependcyEndPointsMemoryBoard(clientId, serverWfId);
      await updateDependcyEndPointsWorkFlowEquipment(clientId, serverWfId);
      await updateDependcyEndPointsUpdateWorkFlowEquipmentAndNote(clientId, serverWfId);
      await updateDependcyEndPointsNotes(clientId, serverWfId);

      await UpdateNotesForStepsInOffline();
      // await UpdateStepCompleteForStepsInOffline();
      await UpdateWorkorderWorkflowCompleteInOffline(clientId, serverWfId);
      const { getWoStatsBasedOnId } = useWorkOrderListStore.getState();
      getWoStatsBasedOnId(MathTruncStringHandler(workflowData[0]?.WoWorkflow?.work_order_id), { workflow: true });
      if (workflowData[0]?.WoWorkflow?.work_order_id != null) {
        EventRegister.emit(WORKFLOW_SYNCED_EVENT, {
          workOrderId: workflowData[0].WoWorkflow.work_order_id,
        });
      }
      break;
    }

    case transactionType.TYPE_ADD_ATTACHMENT:
      try {
        await UpdateTransactionFun(
          transID,
          JSON.stringify(data),
          data?.attachment?.attachResponses?.attachment_id,
          data?.attachment?.mobileTranslog?.transaction_id || data?.attachment?.uuidResponse?.transaction_id,
        );
        await UpdateTransactionInUUID(data?.attachment, transID, clientId);
        await updateAttachment(data?.attachment?.attachResponses, clientId);
        if (Array.isArray(data?.attachment?.attachment_link)) {
          for (const attachLink of data?.attachment?.attachment_link) {
            await updateAttachmentLink(attachLink, clientId);
          }
        }
        if (data?.attachment?.attachResponses?.reference_type === notesTagsTypes.work_order_step || data?.attachment?.attachResponses?.reference_type === notesTagsTypes.work_order) {
          const { getWoStatsBasedOnId } = useWorkOrderListStore.getState();
          getWoStatsBasedOnId(MathTruncStringHandler(data?.attachment?.attachResponses?.work_order_id), { attachment: true });
        }
      } catch (err) {
        console.error('[DbInteractor] TYPE_ADD_ATTACHMENT sync failed:', err);
      }
      break;

    case transactionType.TYPE_ADD_STEP_COMPLETE:
      await handleStepCompleteSync(transID, data, transactionData);
      break;

    case transactionType.TYPE_ADD_AUTOMATION_STEP_COMPLETE:
      await handleStepCompleteSync(transID, data, transactionData);
      break;

    case transactionType.TYPE_ADD_PARTS_CART: {
      await UpdateTransactionFun(transID, JSON.stringify(data));
      let sono;
      try {
        sono = JSON.parse(transactionData)?.[0]?.wono;
      } catch (_) {}
      await clearRegistryCartByClientId(clientId);
      usePartsStore.getState().notifyPartsChanged(sono);
      break;
    }
     case transactionType?.TYPE_ADD_WORKFLOW_COMPLETE:
        await UpdateTransactionFun(
          transID,
          JSON.stringify(data),
          data?.work_order_workflow_id
        );
        await workflowCmpltStatus(data?.work_order_workflow_id, data?.workflow_complete ?? 0, WORK_ORDER_PARENT);
        break;
    case transactionType.TYPE_WORKFLOW_ORDER:
      await UpdateTransactionForWorkflowOrder(
        transID, // zero
        JSON.stringify(data),
      );
      break;

    case transactionType.TYPE_ADD_WORKORDER_WORKFLOW_NOTE:
      const parsedTransactionData = JSON.parse(transactionData);
      await UpdateTransactionFun(transID, JSON.stringify(data), parsedTransactionData?.woWorkflowId);
      await editNotesByWorkOrderWorkflowIdAtWorkflowLevel(
        parsedTransactionData?.woWorkflowId,
        parsedTransactionData?.note,
        undefined,
        WORK_ORDER_PARENT,
      );
      break;

    case transactionType.TYPE_ADD_CONTACT:
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        data?.contact_id,
      );
      await EditTransactionFun(
        clientId,
        tableName,
        data?.contact_id,
      );
      await updateWorkorderTransactions(
        clientId,
        data?.contact_id,
      );
      await updateDependcyEndPoints(
        clientId,
        data?.contact_id,
      );
      await DbContactUpdate(
       data,
       clientId
      );
      if (data?.contact_id != null) {
        await remapContactAttachmentReference(clientId, data.contact_id).catch(() => {});
        useWorkOrderListStore.getState().remapContactId(clientId, data.contact_id);
        notifyAvatarChanged(notesTagsTypes.contact, data.contact_id);
      }
      upsertContactAfterOfflineSync(data, null);
      break;

    case transactionType.TYPE_EDIT_CONTACT:

      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        data?.contact_id,
      );
      await DbContactUpdate(
       data,
       data?.contact_id
      );
      upsertContactAfterOfflineSync(data, null);
      break;

    case transactionType.UPDATE_WO_PRIMARY_CONTACT:
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        data?.contact_id,
      );
      const contactItem = await updateWorkOrderContactId(
        MathTruncStringHandler(data?.work_order_id),
        MathTruncStringHandler(data?.contact_id)
      );
      const contact = contactItem?.data || {};
      upsertContactAfterOfflineSync(contact, data?.work_order_id);
      break;

    case transactionType.TYPE_EDIT_CUSTOMER:
      // The local customer row already holds the edit (saved when it was made offline).
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        JSON.parse(transactionData)?.data?.customer_id,
      );
      break;

    case transactionType.UPDATE_CUSTOMER_PRIMARY_CONTACT:
      const parsed_transaction_data = JSON.parse(transactionData);
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        parsed_transaction_data?.contact_id,
      );
      await updateCustomerContactId(
        MathTruncStringHandler(parsed_transaction_data?.customer_id),
        MathTruncStringHandler(parsed_transaction_data?.contact_id),
      );
      break;

    case transactionType.TYPE_DELETE_NOTES:
      await UpdateTransactionFunOfflineDelete(
        transID, // zero
        JSON.stringify(data),
      );
      break;

    case transactionType.TYPE_DELETE_TAG:
      await UpdateTransactionFunOfflineDelete(
        transID, // zero
        JSON.stringify(data),
      );
      break;

    case transactionType.TYPE_DELETE_WORKFLOW:
      await UpdateTransactionFunOfflineDelete(
        transID, // zero
        JSON.stringify(data),
      );
      break;

    case transactionType.TYPE_DELETE_MEMORY_BOARD_NOTE:
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        null,
        data?.transLog?.transaction_id
      );
      break;

    case transactionType.TYPE_DELETE_ATTACHMENT:
      await UpdateTransactionFunOfflineDelete(
        transID, // zero
        JSON.stringify(data),
      );
      break;

    case transactionType.TYPE_DELETE_EQUIPMENT:
      await UpdateTransactionFunOfflineDelete(
        transID, // zero
        JSON.stringify(data),
      );
      break;

    case transactionType.TYPE_DELETE_PARTS_CART: {
      await UpdateTransactionFunOfflineDelete(
        transID, // zero
        JSON.stringify(data),
      );
      let sono;
      try {
        sono = JSON.parse(transactionData)?.wono;
      } catch (_) {}
      usePartsStore.getState().notifyPartsChanged(sono);
      break;
    }

    case transactionType.TYPE_UPDATE_EQUIPMENT_WORKLFLOW:
      const parsed_data = JSON.parse(transactionData);
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        parsed_data?.equipmentid,
      );
      if (parsed_data?.work_order_woworkflowid && parsed_data?.equipmentid != null) {
        await dbExec(
          'UPDATE work_order_workflow SET equipment_id = ? WHERE work_order_workflow_id = ?',
          [parsed_data.equipmentid, parsed_data.work_order_woworkflowid],
        );
      }
      break;

    case transactionType.TYPE_UPDATE_WORKFLOW_STEP_CONTACT:
      // The step row already holds the contact (saved when it was tied offline).
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        JSON.parse(transactionData)?.StepId,
      );
      break;

    case transactionType.TYPE_ADD_LINK_RELATION: {
      // clientId is the temporary link_relation_id given to the link offline.
      await UpdateTransactionFun(transID, JSON.stringify(data), data?.link_relation_id);
      await deleteLinkRelation(clientId);
      if (data?.link_relation_id != null) {
        await saveLinkRelation(data);
      }
      break;
    }

    case transactionType.TYPE_UPDATE_LINK_RELATION: {
      // Replace (action 'U'): the local row already points at the new equipment.
      let replacePayload = null;
      try {
        replacePayload = JSON.parse(transactionData);
      } catch (_) {}
      await UpdateTransactionFun(transID, JSON.stringify(data), replacePayload?.link_relation_id);
      break;
    }

    case transactionType.TYPE_DELETE_LINK_RELATION: {
      let unlinkPayload = null;
      try {
        unlinkPayload = JSON.parse(transactionData);
      } catch (_) {}
      await UpdateTransactionFun(transID, JSON.stringify(data), unlinkPayload?.link_relation_id);
      break;
    }

    case transactionType.TYPE_ADD_TASK: {
      // A task created offline reached the server: mark the call synced (with the
      // server's task_id) and put the server's task in place of the offline row.
      const serverTask = findServerTask(data);
      await UpdateTransactionFun(
        transID,
        JSON.stringify(data),
        serverTask?.task_id ?? null,
        data?.mobileTranslog?.transaction_id,
      );
      await UpdateTransactionInUUID(data, transID, clientId);
      let sentTask = null;
      try {
        sentTask = JSON.parse(transactionData);
      } catch (_) {}
      await replaceOfflineTask(clientId, sentTask, data);
      break;
    }

    default:
      GconsoleWarning('No Switch Type Matched:', type);
      break;
  }
};


const patchStepCompleteTransactionsFromWf = async (workflowData, clientId) => {
  if (!Array.isArray(workflowData) || !workflowData.length) return;

  const pending = await dbQuery(
    "SELECT transaction_id, transaction_data FROM Transactions WHERE server_sync = 0 AND table_name IN ('step complete', 'automation step complete')",
    [],
  );
  if (!pending.length) return;

  for (const wf of workflowData) {
    const workflowId  = wf?.WoWorkflow?.workflow_id;
    const workOrderId = wf?.WoWorkflow?.work_order_id;
    const realWfId    = wf?.WoWorkflow?.work_order_workflow_id;
    if (!workflowId || !workOrderId || !realWfId) continue;


    const localSteps = await dbQuery(
      `SELECT work_order_workflow_step_id, workflow_step_id, work_order_workflow_id
       FROM work_order_workflow_step
       WHERE CAST(work_order_workflow_id AS TEXT) = ?
         AND CAST(workflow_id AS REAL) = ?
         AND CAST(work_order_id AS REAL) = ?
       ORDER BY rowid ASC`,
      [String(clientId), Number(workflowId), Number(workOrderId)],
    );
    if (!localSteps.length) {
      console.warn('[patchStepCompleteTransactionsFromWf] no local steps for offline wf', clientId);
    }

    // The offline workflow id is always remapped, even if no step matched.
    const offlineWfIds = new Set([String(clientId)]);

    const localStepsByTemplate = new Map();
    for (const row of localSteps) {
      const key = String(Number(row.workflow_step_id));
      if (!localStepsByTemplate.has(key)) localStepsByTemplate.set(key, []);
      localStepsByTemplate.get(key).push(row);
    }
    const stepUuidMap = {};
    for (const serverStep of (wf?.Steps || [])) {
      const realStepId = serverStep?.work_order_workflow_step_id;
      if (!realStepId) continue;
      const local = localStepsByTemplate.get(String(Number(serverStep.workflow_step_id)))?.shift();
      if (local) {
        const oldId = String(local.work_order_workflow_step_id);
        if (oldId && String(oldId) !== String(realStepId)) {
          stepUuidMap[oldId] = realStepId;
        }
      }
    }

    for (const row of pending) {
      if (!row.transaction_data) continue;
      let json;
      try { json = JSON.parse(row.transaction_data); } catch { continue; }

      let changed = false;

      if (json.wostepId != null) {
        const mapped = stepUuidMap[String(json.wostepId)];
        if (mapped != null) { json.wostepId = mapped; changed = true; }
      }

      if (json.workorder_step_id != null) {
        const mapped = stepUuidMap[String(json.workorder_step_id)];
        if (mapped != null) { json.workorder_step_id = mapped; changed = true; }
      }

      if (json.workorder_workflow_id != null &&
          offlineWfIds.has(String(json.workorder_workflow_id))) {
        json.workorder_workflow_id = realWfId; changed = true;
      }

      if (json.woWorkflowid != null && offlineWfIds.has(String(json.woWorkflowid))) {
        json.woWorkflowid = realWfId; changed = true;
      }

      if (!changed) continue;

      const patched = JSON.stringify(json);
      await dbExec(
        `UPDATE Transactions SET transaction_data = ? WHERE transaction_id = ?`,
        [patched, row.transaction_id],
      );
      // Keep the in-memory copy current for the next workflow in this response.
      row.transaction_data = patched;
    }


    const attachmentAndTagRows = await dbQuery(
      "SELECT transaction_id, transaction_data FROM Transactions WHERE server_sync = 0 AND table_name IN ('attachment', 'tags')",
      [],
    );
    for (const row of attachmentAndTagRows) {
      if (!row.transaction_data) { continue; }
      let json;
      try { json = JSON.parse(row.transaction_data); } catch { continue; }

      let changed = false;
      if (json.reference_id != null && stepUuidMap[String(json.reference_id)] != null) {
        json.reference_id = stepUuidMap[String(json.reference_id)]; changed = true;
      }
      if (json.referenceId != null && stepUuidMap[String(json.referenceId)] != null) {
        json.referenceId = stepUuidMap[String(json.referenceId)]; changed = true;
      }
      if (!changed) { continue; }

      await dbExec(
        'UPDATE Transactions SET transaction_data = ? WHERE transaction_id = ?',
        [JSON.stringify(json), row.transaction_id],
      );
    }

    const notesRows = await dbQuery(
      "SELECT transaction_id, request_uri FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'",
      [],
    );
    for (const row of notesRows) {
      const match = (row.request_uri || '').match(/referenceId=([\w-]+)/);
      const oldRefId = match?.[1];
      const newStepId = oldRefId != null ? stepUuidMap[oldRefId] : null;
      if (newStepId == null) { continue; }

      const newUri = row.request_uri.replace(/(referenceId=)[\w-]+/, `$1${newStepId}`);
      await dbExec(
        'UPDATE Transactions SET request_uri = ? WHERE transaction_id = ?',
        [newUri, row.transaction_id],
      );
    }
  }
};

const dbQuery = (sql, params) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        sql, params,
        (_, {rows}) => resolve(rows.raw()),
        () => {resolve([]); return false;},
      );
    });
  });

const dbExec = (sql, params) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        sql, params,
        () => resolve(),
        () => {resolve(); return false;},
      );
    });
  });

const reconcileOfflineAutomationWfs = async workflowResponse => {
  const replacements = [];

  for (const wf of workflowResponse) {
    const realWfId = String(wf?.WoWorkflow?.work_order_workflow_id ?? '');
    const workflowId = wf?.WoWorkflow?.workflow_id;
    const workOrderId = wf?.WoWorkflow?.work_order_id;
    if (!realWfId || !workflowId || !workOrderId) continue;

    const uuidWfRows = await dbQuery(
      'SELECT work_order_workflow_id FROM work_order_workflow WHERE work_order_id = ? AND workflow_id = ? AND exchangeId = 0 AND work_order_workflow_id = uuid_id ORDER BY rowid ASC LIMIT 1',
      [workOrderId, workflowId],
    );
    const uuidWfId = String(uuidWfRows[0]?.work_order_workflow_id ?? '');
    if (!uuidWfId) continue;

    // Map old UUID step IDs → real step IDs (match by workflow_step_id template ID).
    // Grouped by template ID and consumed in order so a template step reused more than
    // once in the same workflow (e.g. via a series) pairs up positionally instead of
    // every duplicate collapsing onto whichever local row .find() hit first.
    const localSteps = await dbQuery(
      'SELECT work_order_workflow_step_id, workflow_step_id, uuid_id FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
      [uuidWfId],
    );
    const localStepsByTemplate = new Map();
    for (const row of localSteps) {
      const key = String(row.workflow_step_id);
      if (!localStepsByTemplate.has(key)) { localStepsByTemplate.set(key, []); }
      localStepsByTemplate.get(key).push(row);
    }
    const stepUuidMap = {};
    for (const serverStep of (wf?.Steps || [])) {
      const realStepId = String(serverStep?.work_order_workflow_step_id ?? '');
      if (!realStepId) continue;
      const local = localStepsByTemplate.get(String(serverStep.workflow_step_id))?.shift();
      if (local) {
        const oldId = String(local.uuid_id || local.work_order_workflow_step_id);
        if (oldId) stepUuidMap[oldId] = realStepId;
      }
    }

    const oldEquipmentRows = await dbQuery(
      'SELECT equipment_id FROM work_order_workflow WHERE work_order_workflow_id = ?',
      [uuidWfId],
    );
    const oldEquipmentId = oldEquipmentRows[0]?.equipment_id ?? null;

    replacements.push({uuidWfId, realWfId, stepUuidMap, oldEquipmentId});

    // Remove UUID records so insertWorkflowData can insert clean server data below
    await dbExec('DELETE FROM work_order_workflow_step WHERE work_order_workflow_id = ?', [uuidWfId]);
    await dbExec('DELETE FROM work_order_workflow WHERE work_order_workflow_id = ?', [uuidWfId]);
  }

  // Re-insert all WFs + steps from server response (real IDs, exchangeId = 1)
  if (workflowResponse.length > 0) {
    await insertWorkflowData(workflowResponse, WORK_ORDER_PARENT);
  }

  // Patch any pending step complete transactions that still reference old UUID IDs.
  // JSON-field-targeted (like patchStepCompleteTransactionsFromWf above) rather than a
  // blind substring replace — a raw split/join could corrupt an unrelated field whose
  // value happens to contain an old ID as a substring.
  for (const {uuidWfId, realWfId, stepUuidMap} of replacements) {
    const pending = await dbQuery(
      "SELECT transaction_id, transaction_data FROM Transactions WHERE server_sync = 0 AND table_name IN ('step complete', 'automation step complete', 'workflow_complete')",
      [],
    );
    for (const row of pending) {
      if (!row.transaction_data) { continue; }
      let json;
      try { json = JSON.parse(row.transaction_data); } catch { continue; }

      let changed = false;

      if (json.wostepId != null && stepUuidMap[String(json.wostepId)] != null) {
        json.wostepId = stepUuidMap[String(json.wostepId)]; changed = true;
      }
      if (json.workorder_step_id != null && stepUuidMap[String(json.workorder_step_id)] != null) {
        json.workorder_step_id = stepUuidMap[String(json.workorder_step_id)]; changed = true;
      }
      if (json.woWorkflowid != null && String(json.woWorkflowid) === String(uuidWfId)) {
        json.woWorkflowid = realWfId; changed = true;
      }
      if (json.workorder_workflow_id != null && String(json.workorder_workflow_id) === String(uuidWfId)) {
        json.workorder_workflow_id = realWfId; changed = true;
      }

      if (changed) {
        await dbExec(
          'UPDATE Transactions SET transaction_data = ? WHERE transaction_id = ?',
          [JSON.stringify(json), row.transaction_id],
        );
      }
    }
  }
  for (const {stepUuidMap} of replacements) {
    if (!Object.keys(stepUuidMap).length) { continue; }

    const attachmentAndTagRows = await dbQuery(
      "SELECT transaction_id, table_name, transaction_data, request_uri FROM Transactions WHERE server_sync = 0 AND table_name IN ('attachment', 'tags')",
      [],
    );
    for (const row of attachmentAndTagRows) {
      if (!row.transaction_data) { continue; }
      let json;
      try { json = JSON.parse(row.transaction_data); } catch { continue; }

      let changed = false;
      if (json.reference_id != null && stepUuidMap[String(json.reference_id)] != null) {
        json.reference_id = stepUuidMap[String(json.reference_id)]; changed = true;
      }
      if (json.referenceId != null && stepUuidMap[String(json.referenceId)] != null) {
        json.referenceId = stepUuidMap[String(json.referenceId)]; changed = true;
      }
      if (!changed) { continue; }

      await dbExec(
        'UPDATE Transactions SET transaction_data = ? WHERE transaction_id = ?',
        [JSON.stringify(json), row.transaction_id],
      );
    }

    const notesRows = await dbQuery(
      "SELECT transaction_id, request_uri FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'",
      [],
    );
    for (const row of notesRows) {
      const match = (row.request_uri || '').match(/referenceId=([\w-]+)/);
      const oldRefId = match?.[1];
      const newStepId = oldRefId != null ? stepUuidMap[oldRefId] : null;
      if (newStepId == null) { continue; }

      const newUri = row.request_uri.replace(/(referenceId=)[\w-]+/, `$1${newStepId}`);
      await dbExec(
        'UPDATE Transactions SET request_uri = ? WHERE transaction_id = ?',
        [newUri, row.transaction_id],
      );
    }
  }

  for (const {uuidWfId, realWfId, oldEquipmentId} of replacements) {
    await UpdateWorkorderWorkflowCompleteInOffline(uuidWfId, realWfId);
    await updateDependcyEndPointsWorkFlowEquipment(uuidWfId, realWfId);
    await updateDependcyEndPointsUpdateWorkFlowEquipmentAndNote(uuidWfId, realWfId);
    await updateDependcyEndPointsNotes(uuidWfId, realWfId);
    await updateDependcyEndPointsMemoryBoard(uuidWfId, realWfId);
    if (oldEquipmentId != null) {
      await dbExec(
        'UPDATE work_order_workflow SET equipment_id = ? WHERE work_order_workflow_id = ?',
        [oldEquipmentId, realWfId],
      );
    }
  }

  await UpdateNotesForStepsInOffline();
  await UpdateStepCompleteForStepsInOffline();
};

const reconcileOfflineNestedSteps = async (serverSteps, workOrderId) => {
  const realSteps = (serverSteps || [])
    .map(s => s?.steps_inserted?.[0])
    .filter(s => s?.work_order_workflow_step_id && s?.workflow_step_id);
  if (!realSteps.length) return;

  const replacements = [];

  for (const realStep of realSteps) {
    const realStepId = String(realStep.work_order_workflow_step_id);

    const localRows = await dbQuery(
      `SELECT work_order_workflow_step_id, uuid_id FROM work_order_workflow_step
       WHERE work_order_workflow_id IN ('0', '0.0') AND work_order_workflow_step_id = uuid_id AND exchangeId = 0 AND workflow_step_id = ? AND work_order_id = ?`,
      [realStep.workflow_step_id, workOrderId],
    );
    const localRow = localRows[0];
    if (!localRow) continue;

    const oldId = String(localRow.uuid_id || localRow.work_order_workflow_step_id);
    if (oldId === realStepId) continue; // already the real id — nothing to reconcile

    replacements.push({ oldId, realStepId });

    // Remove the local UUID row so insertNestedWOSteps below can insert the server's real row cleanly
    await dbExec('DELETE FROM work_order_workflow_step WHERE work_order_workflow_step_id = ?', [localRow.work_order_workflow_step_id]);
  }

  if (!replacements.length) return;

  // Re-insert the server's real nested step rows (same shape the online path already passes here)
  await insertNestedWOSteps(realSteps, WORK_ORDER_PARENT);

  // Patch the parent step(s)' stored choice_result.wostepsids from old uuid -> real id
  for (const { oldId, realStepId } of replacements) {
    const parentRows = await dbQuery(
      `SELECT work_order_workflow_step_id, choice_result FROM work_order_workflow_step WHERE choice_result LIKE ?`,
      [`%${oldId}%`],
    );
    for (const parent of parentRows) {
      try {
        const parsed = JSON.parse(parent.choice_result);
        if (!Array.isArray(parsed?.wostepsids)) continue;
        const idx = parsed.wostepsids.findIndex(id => String(id) === oldId);
        if (idx === -1) continue;
        parsed.wostepsids[idx] = realStepId;
        await dbExec(
          'UPDATE work_order_workflow_step SET choice_result = ? WHERE work_order_workflow_step_id = ?',
          [JSON.stringify(parsed), parent.work_order_workflow_step_id],
        );
      } catch {
        // unparseable choice_result — skip
      }
    }
  }

  // Patch any pending step-complete transactions that still reference the old UUID nested-step ids
  const pending = await dbQuery(
    "SELECT transaction_id, transaction_data, request_uri FROM Transactions WHERE server_sync = 0 AND table_name IN ('step complete', 'automation step complete')",
    [],
  );
  for (const row of pending) {
    let rawData = row.transaction_data || '';
    let rawUri = row.request_uri || '';
    const origData = rawData;
    const origUri = rawUri;

    for (const { oldId, realStepId } of replacements) {
      rawData = rawData.split(oldId).join(realStepId);
      rawUri = rawUri.split(oldId).join(realStepId);
    }

    if (rawData !== origData || rawUri !== origUri) {
      await dbExec(
        'UPDATE Transactions SET transaction_data = ?, request_uri = ? WHERE transaction_id = ?',
        [rawData, rawUri, row.transaction_id],
      );
    }
  }

  const stepUuidMap = {};
  for (const { oldId, realStepId } of replacements) { stepUuidMap[oldId] = realStepId; }

  const attachmentAndTagRows = await dbQuery(
    "SELECT transaction_id, transaction_data FROM Transactions WHERE server_sync = 0 AND table_name IN ('attachment', 'tags')",
    [],
  );
  for (const row of attachmentAndTagRows) {
    if (!row.transaction_data) { continue; }
    let json;
    try { json = JSON.parse(row.transaction_data); } catch { continue; }

    let changed = false;
    if (json.reference_id != null && stepUuidMap[String(json.reference_id)] != null) {
      json.reference_id = stepUuidMap[String(json.reference_id)]; changed = true;
    }
    if (json.referenceId != null && stepUuidMap[String(json.referenceId)] != null) {
      json.referenceId = stepUuidMap[String(json.referenceId)]; changed = true;
    }
    if (!changed) { continue; }

    await dbExec(
      'UPDATE Transactions SET transaction_data = ? WHERE transaction_id = ?',
      [JSON.stringify(json), row.transaction_id],
    );
  }

  const notesRows = await dbQuery(
    "SELECT transaction_id, request_uri FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'",
    [],
  );
  for (const row of notesRows) {
    const match = (row.request_uri || '').match(/referenceId=([\w-]+)/);
    const oldRefId = match?.[1];
    const newStepId = oldRefId != null ? stepUuidMap[oldRefId] : null;
    if (newStepId == null) { continue; }

    const newUri = row.request_uri.replace(/(referenceId=)[\w-]+/, `$1${newStepId}`);
    await dbExec(
      'UPDATE Transactions SET request_uri = ? WHERE transaction_id = ?',
      [newUri, row.transaction_id],
    );
  }
};

export const getTransactions = async (excludeTransactionIds = []) => {
  return await new Promise((resolve, reject) => {
     db.transaction(tx => {
      const excludeClause = excludeTransactionIds.length
        ? `AND transaction_id NOT IN (${excludeTransactionIds.map(() => '?').join(',')})`
        : '';
      tx.executeSql(
        `SELECT * FROM transactions
         WHERE server_sync = 0
         ${excludeClause}
         ORDER BY
          CASE
            WHEN table_name = 'customer' THEN 1
            WHEN table_name = 'contact' THEN 2
            WHEN table_name = 'work_order' THEN 3
            WHEN table_name = 'work_order_workflow' THEN 4
            WHEN table_name = 'work_order_equipment' THEN 5
            WHEN table_name = 'work_order_workflow_steps' THEN 6
            WHEN table_name = 'automation step complete'THEN 7
            WHEN table_name = 'equipment' THEN 8
            WHEN table_name = 'updateWoWfEquipment' THEN 9
            WHEN table_name = 'update_workflow_step_contact' THEN 10
            WHEN table_name = 'Notes' THEN 11
            WHEN table_name = 'tags' THEN 12
            WHEN table_name = 'attachment' THEN 13
            WHEN table_name = 'step complete' THEN 14
            WHEN table_name = 'workflow_complete' THEN 15
            WHEN table_name = 'update_customer_primary_contact' THEN 16
            WHEN table_name = 'update_workorder_primary_contact' THEN 17
            ELSE 18
          END,
          priority ASC,
          transaction_id ASC
         LIMIT 1;`,
        excludeTransactionIds,
        (_tx, results) => {
          if (results.rows.length > 0) {
            resolve([results.rows.item(0)]);
          } else {
            resolve([]);
          }
        },
        error => reject(error),
      );
    });
  });
};

export const UpdateTransactionFun = (transId, data, serverId, serverTransactionId = 0, interface_number = null) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET  server_sync = ? , transaction_data = ? , server_id = ? , server_transaction_id = ?, interface_number = ? WHERE transaction_id = ?',
          [true, data, serverId, serverTransactionId, interface_number, transId],
          (_, results) => {
            GconsoleLog('Transactions Update Successfull:', results);
            resolve(results);
          },
          (_, error) => {
            GconsoleError('Transactions Update error:', error);
            reject(error);
          },
        );
      },
      error => {
        GconsoleError('Transaction error:', error);
        reject(error);
      },
    );
  });
};

export const UpdateTransactionForWorkflowOrder = (transId, data) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET  server_sync = ? ,transaction_data = ? WHERE transaction_id = ?',
          [true, data, transId],
          (_, results) => {
            GconsoleLog('Transactions Update Successfull:', results);
            resolve(results);
          },
          (_, error) => {
            GconsoleError('Transactions Update error:', error);
            reject(error);
          },
        );
      },
      error => {
        GconsoleError('Transaction error:', error);
        reject(error);
      },
    );
  });
};

export const UpdateTransactionFunOfflineDelete = (transId, data) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE Transactions SET  server_sync = ? ,transaction_data = ? WHERE transaction_id = ?',
          [true, data, transId],
          (_, results) => {
            GconsoleLog('Transactions Update Successfull:', results);
            resolve(results);
          },
          (_, error) => {
            GconsoleError('Transactions Update error:', error);
            reject(error);
          },
        );
      },
      error => {
        GconsoleError('Transaction error:', error);
        reject(error);
      },
    );
  });
};


export const EditTransactionFun = async (clientId, tableName, responseID) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = ? AND transaction_type = 'Edit' AND (client_id = ? OR request_uri LIKE '%' || ? || '%')`,
        [tableName, clientId, clientId],
        async (_, {rows}) => {
          let data = rows.raw();
          const promises = data.map(async dataItem => {
            let url;
            let transactionData = JSON.parse(dataItem.transaction_data);
            if (tableName === 'work_order') {
              transactionData.work_order_id = responseID;
              url = dataItem?.request_uri;
            } else if (tableName === 'equipment') {
              transactionData.data.equipment_id = responseID;
              url = dataItem?.request_uri;
            } else if (tableName === 'contact') {
              let parsedData = JSON.parse(dataItem.transaction_data);
              if(parsedData?.data?.contact_id == clientId){
                parsedData = {
                  ...parsedData,
                  data: {
                    ...parsedData.data,
                    contact_id: responseID,
                  },
                };
              }
              transactionData = parsedData;

              url = dataItem?.request_uri;
            } else if (tableName === 'Notes') {
              url = dataItem?.request_uri.replace(
                new RegExp(clientId, 'g'),
                responseID,
              );
            } else if (tableName === 'Memory Board Note') {
              let transData = dataItem.transaction_data;

              let updatedData = transData.replace(
                new RegExp(clientId, 'g'),
                responseID,
              );

              transactionData = JSON.parse(updatedData);

              url = dataItem?.request_uri;
            } else {
              return; // Unrecognized table_name - skip this item only
            }

            dataItem.transaction_data = JSON.stringify(transactionData);
            return await UpdateTransactionDataFun(
              dataItem.client_id,
              dataItem.transaction_data,
              url,
              dataItem?.transaction_id
            );
          });

          try {
            await Promise.all(promises); // Wait for all updates to complete
            resolve(data); // Resolve promise after all operations are complete
          } catch (error) {
            reject(error); // Reject promise on error
          }
        },
        (_, error) => {
          reject(error); // Reject promise on error
          return true;
        },
      );
    });
  });
};

const updateDependcyEndPoints = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'work_order'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();
          const updatePromises = []; // Store promises for updates
          const failures = [];

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            try {
              if (transData?.table_name === 'equipment') {
                requestUrl = requestUrl?.replace(clientUuid, serverId);
                transaction_data = transData?.transaction_data?.replace(clientUuid, serverId);
                updatePromises.push(
                  updateWorkorderEquipmentWOID(serverId, clientUuid),
                );
              } else if (transData?.table_name === 'update_workorder_status') {
                let parsedData = JSON.parse(transData?.transaction_data);
                if(parsedData?.work_order == clientUuid){
                  requestUrl = requestUrl?.replace(clientUuid, serverId);
                  parsedData = {
                    ...parsedData,
                    work_order: serverId
                  }
                }
                transaction_data = JSON.stringify(parsedData);
              } else if (transData?.table_name === tableName.work_order_workflow_note) {
                let parsedData = JSON.parse(transData?.transaction_data);
                if (parsedData?.work_order == clientUuid) {
                  parsedData = {
                    ...parsedData,
                  workOrderId: serverId,
                  }
                }
                transaction_data = JSON.stringify(parsedData);
              }else if (transData?.table_name === tableName.update_workorder_primary_contact) {
                requestUrl = requestUrl?.replace(clientUuid, serverId);
                // OLD: left transaction_data undefined here, so the save below wiped
                // the body ({ contact_list }). Keep it, with the offline uuid swapped.
                let parsedData = {};
                try {
                  parsedData = JSON.parse(transData?.transaction_data || '{}') || {};
                } catch (e) {
                  parsedData = {};
                }
                if (Array.isArray(parsedData?.contact_list)) {
                  parsedData = {
                    ...parsedData,
                    contact_list: parsedData.contact_list.map(id => (String(id) === String(clientUuid) ? serverId : id)),
                  };
                }
                transaction_data = JSON.stringify(parsedData);
              } else if (transData?.table_name === tableName.update_customer_primary_contact) {
                const parsedData = JSON.parse(transData?.transaction_data);
                if(parsedData?.contact_id == clientUuid){
                  transaction_data = JSON.stringify({
                    ...parsedData,
                    contact_id: serverId,
                  })
                }else{
                  transaction_data = JSON.stringify(parsedData)
                }
              } else if (transData?.table_name === 'tags') {
                let json;
                try {
                  json = JSON.parse(transData?.transaction_data || '{}');
                } catch (err) {
                  continue;
                }

                if (json?.work_order_id === clientUuid) {
                  json.work_order_id = serverId;
                }
                if (json?.referenceId === clientUuid) {
                  json.referenceId = serverId;
                }

                transaction_data = JSON.stringify(json);
              } else if (
                transData?.table_name === 'work_order_workflow' ||
                transData?.table_name === 'work_order_workflow_steps'
              ) {
                let TransacData;
                try {
                  TransacData = JSON.parse(transData?.transaction_data || '{}');
                } catch (err) {
                  continue;
                }

                if (TransacData?.data?.workorder_id === clientUuid) {
                  TransacData.data.workorder_id = serverId;
                }

                transaction_data = JSON.stringify(TransacData);
              } else if (transData?.table_name === 'attachment') {
                let TransacData;
                try {
                  TransacData = JSON.parse(transData?.transaction_data || '{}');
                } catch (err) {
                  continue;
                }

                let UpdatedData = Object.keys(TransacData).reduce(
                  (acc, key) => {
                    // local_uri is a file path on device — never replace server IDs inside it
                    if (key === 'local_uri') {
                      acc[key] = TransacData[key];
                    } else {
                      acc[key] =
                        typeof TransacData[key] === 'string'
                          ? TransacData[key].replace(
                              new RegExp(clientUuid, 'g'),
                              serverId,
                            )
                          : TransacData[key];
                    }
                    return acc;
                  },
                  {},
                );

                transaction_data = JSON.stringify(UpdatedData);
              } else {
                continue;
              }

              if (requestUrl) {
                updatePromises.push(
                  updateRemaningTransactionsWithWorkOrderId(
                    requestUrl,
                    clientId,
                    transaction_data,
                    transData?.transaction_id
                  )
                );
              }
            } catch (err) {
              failures.push({ transaction_id: transData?.transaction_id, table_name: transData?.table_name, error: err });
            }
          }
          if (failures.length) {
            console.error(`[DbInteractor] updateDependcyEndPoints: ${failures.length} of ${data.length} failed:`, failures);
          }

          try {
            await Promise.all(updatePromises); // Run all updates in parallel
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error), // Properly handle transaction errors
      );
    });
  });
};

const updateWorkorderTransactions = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'work_order'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();
          const updatePromises = []; // Store promises for updates
          const failures = [];

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            try {
                const parsedData = JSON.parse(transData?.transaction_data);
                // OLD: only swapped the primary contact_id; a contact_list entry kept
                // the offline uuid, which the server doesn't know.
                // if(parsedData?.contact_id == clientUuid){
                //   transaction_data = JSON.stringify({ ...parsedData, contact_id: serverId })
                // }else{
                //  continue;
                // }
                const primaryMatches = parsedData?.contact_id == clientUuid;
                const listMatches = Array.isArray(parsedData?.contact_list)
                  && parsedData.contact_list.some(id => String(id) === String(clientUuid));
                if (!primaryMatches && !listMatches) {
                  continue;
                }
                transaction_data = JSON.stringify({
                  ...parsedData,
                  ...(primaryMatches ? { contact_id: serverId } : {}),
                  ...(listMatches
                    ? { contact_list: parsedData.contact_list.map(id => (String(id) === String(clientUuid) ? serverId : id)) }
                    : {}),
                });
              if (requestUrl) {
                updatePromises.push(
                  updateRemaningTransactionsWithWorkOrderId(
                    requestUrl,
                    clientId,
                    transaction_data,
                    transData?.transaction_id
                  )
                );
              }
            } catch (err) {
              failures.push({ transaction_id: transData?.transaction_id, table_name: transData?.table_name, error: err });
            }
          }
          if (failures.length) {
            console.error(`[DbInteractor] updateWorkorderTransactions: ${failures.length} of ${data.length} failed:`, failures);
          }

          try {
            await Promise.all(updatePromises); // Run all updates in parallel
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error), // Properly handle transaction errors
      );
    });
  });
};

const updateDependcyEndPointsMemoryBoard = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Memory Board Note'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();
          const updatePromises = []; // Store promises for updates
          const failures = [];

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            try {
              if (transData?.table_name === 'Memory Board Note') {
                let exchangeId = transData?.transaction_data;
                let UpdatedExchangeId = exchangeId.replace(
                  new RegExp(clientUuid, 'g'),
                  serverId,
                );

                transaction_data = UpdatedExchangeId;
              } else {
                continue;
              }

              if (requestUrl) {
                updatePromises.push(
                  updateRemaningTransactionsWithWorkOrderId(
                    requestUrl,
                    clientId,
                    transaction_data,
                    transData?.transaction_id
                  ),
                );
              }
            } catch (err) {
              failures.push({ transaction_id: transData?.transaction_id, table_name: transData?.table_name, error: err });
            }
          }
          if (failures.length) {
            console.error(`[DbInteractor] updateDependcyEndPointsMemoryBoard: ${failures.length} of ${data.length} failed:`, failures);
          }

          try {
            await Promise.all(updatePromises); // Run all updates in parallel
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error), // Properly handle transaction errors
      );
    });
  });
};

const updateDependcyEndPointsWorkOrderEquipment = async (
  clientUuid,
  serverId,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'work_order_equipment'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();
          const updatePromises = []; // Store promises for updates
          const failures = [];

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            try {
              if (transData?.table_name === 'work_order_equipment') {
                let exchangeId = transData?.transaction_data;
                let UpdatedExchangeId = exchangeId.replace(
                  new RegExp(clientUuid, 'g'),
                  serverId,
                );

                transaction_data = UpdatedExchangeId;
                await updateWorkorderEquipmentOfflineDbInteractor(
                  serverId,
                  clientUuid,
                );
              } else {
                continue;
              }

              if (requestUrl) {
                updatePromises.push(
                  updatedTransactionListForDependentEndPoint(
                    requestUrl,
                    clientId,
                    transaction_data,
                    transData?.transaction_id,
                  ),
                );
              }
            } catch (err) {
              failures.push({ transaction_id: transData?.transaction_id, table_name: transData?.table_name, error: err });
            }
          }
          if (failures.length) {
            console.error(`[DbInteractor] updateDependcyEndPointsWorkOrderEquipment: ${failures.length} of ${data.length} failed:`, failures);
          }

          try {
            await Promise.all(updatePromises); // Run all updates in parallel
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error), // Properly handle transaction errors
      );
    });
  });
};

const updateDependcyEndPointsWorkOrderEquipmentFromEquipmetAdd = async (
  clientUuid,
  serverId,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'work_order_equipment'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw(); // or rows._array based on your SQLite lib
          const updatePromises = [];

          for (let transData of data) {
            try {
              const requestUrl = transData?.request_uri;
              const clientId = transData?.client_id;
              const transaction_data = transData?.transaction_data?.replace(
                new RegExp(clientUuid, 'g'),
                serverId,
              );

              await updateWorkorderEquipmentOfflineDbInteractorFromAddEquipment(
                serverId,
                clientUuid,
              );

              if (requestUrl) {
                updatePromises.push(
                  updatedTransactionListForDependentEndPoint(
                    requestUrl,
                    clientId,
                    transaction_data,
                    transData?.transaction_id,
                  ),
                );
              }
            } catch (err) {
              console.error('Error processing transaction:', err);
            }
          }

          try {
            await Promise.all(updatePromises);
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error),
      );
    });
  });
};

const updateDependcyEndPointsWorkFlowEquipment = async (
  clientUuid,
  serverId,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'equipment'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();
          const updatePromises = []; // Store promises for updates
          const failures = [];

          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data = transData?.transaction_data;

            try {
              if (transData?.table_name === 'equipment') {
                let exchangeId = transData?.request_uri;
                let UpdatedExchangeId = exchangeId.replace(
                  new RegExp(clientUuid, 'g'),
                  serverId,
                );
                let UpdatedTransactionData = transaction_data.replace(
                  new RegExp(clientUuid, 'g'),
                  serverId,
                );
                transaction_data = UpdatedTransactionData
                requestUrl = UpdatedExchangeId;
              } else {
                continue;
              }

              if (requestUrl) {
                updatePromises.push(
                  updatedTransactionListForDependentEndPoint(
                    requestUrl,
                    clientId,
                    transaction_data,
                    transData?.transaction_id,
                  ),
                );
              }
            } catch (err) {
              failures.push({ transaction_id: transData?.transaction_id, table_name: transData?.table_name, error: err });
            }
          }
          if (failures.length) {
            console.error(`[DbInteractor] updateDependcyEndPointsWorkFlowEquipment: ${failures.length} of ${data.length} failed:`, failures);
          }

          try {
            await Promise.all(updatePromises); // Run all updates in parallel
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error), // Properly handle transaction errors
      );
    });
  });
};

const updateDependcyEndPointsUpdateWorkFlowEquipmentAndNote = async (
  clientUuid,
  serverId,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name IN (?, ?)`,
        [tableName.update_workorder_workflow_equipment, tableName.work_order_workflow_note],
        async (_, {rows}) => {
          const data = await rows.raw();
          const updatePromises = []; // Store promises for updates
          const failures = [];

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            try {
              if (transData?.table_name === tableName.update_workorder_workflow_equipment) {
                let exchangeId = transData?.transaction_data;
                let UpdatedExchangeId = exchangeId.replace(
                  new RegExp(clientUuid, 'g'),
                  serverId,
                );

                transaction_data = UpdatedExchangeId;
              } else if (transData?.table_name === tableName.work_order_workflow_note) {
                let parsedData = JSON.parse(transData?.transaction_data);
                if(parsedData?.woWorkflowId == clientUuid){
                  parsedData = {
                    ...parsedData,
                    woWorkflowId: serverId,
                  }
                }
                transaction_data = JSON.stringify(parsedData);
              } else {
                continue;
              }

              if (requestUrl) {
                updatePromises.push(
                  updatedTransactionListForDependentEndPoint(
                    requestUrl,
                    clientId,
                    transaction_data,
                    transData?.transaction_id,
                  ),
                );
              }
            } catch (err) {
              failures.push({ transaction_id: transData?.transaction_id, table_name: transData?.table_name, error: err });
            }
          }
          if (failures.length) {
            console.error(`[DbInteractor] updateDependcyEndPointsUpdateWorkFlowEquipmentAndNote: ${failures.length} of ${data.length} failed:`, failures);
          }

          try {
            await Promise.all(updatePromises); // Run all updates in parallel
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error), // Properly handle transaction errors
      );
    });
  });
};

const updateDependcyEndPointsNotes = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'work_order'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();
          const updatePromises = []; // Store promises for updates
          const failures = [];

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            try {
              if (transData?.table_name === 'Notes') {
                requestUrl = requestUrl?.replace(
                  new RegExp(clientUuid, 'g'),
                  serverId,
                );
                transaction_data = transData?.transaction_data;
              } else {
                continue;
              }
              if (requestUrl) {
                updatePromises.push(
                  updateRemaningTransactionsWithWorkOrderId(
                    requestUrl,
                    clientId,
                    transaction_data,
                    transData?.transaction_id
                  ),
                );
              }
            } catch (err) {
              failures.push({ transaction_id: transData?.transaction_id, table_name: transData?.table_name, error: err });
            }
          }
          if (failures.length) {
            console.error(`[DbInteractor] updateDependcyEndPointsNotes: ${failures.length} of ${data.length} failed:`, failures);
          }

          try {
            await Promise.all(updatePromises); // Run all updates in parallel
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error), // Properly handle transaction errors
      );
    });
  });
};

const updateDependcyEndPointsStepComplete = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'work_order'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();
          const updatePromises = []; // Store promises for updates
          const failures = [];

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            try {
              if (transData?.table_name === 'step complete' || transData?.table_name === 'automation step complete') {
                let TransacData;
                try {
                  TransacData = JSON.parse(transData?.transaction_data || '{}');
                } catch (err) {
                  continue;
                }

                if (TransacData?.workorder_id === clientUuid) {
                  TransacData.workorder_id = serverId;
                }

                transaction_data = JSON.stringify(TransacData);
              } else {
                continue;
              }
              if (requestUrl) {
                updatePromises.push(
                  updatedTransactionListForDependentEndPointStepsComplete(
                    requestUrl,
                    clientId,
                    transaction_data,
                    transData?.transaction_id,
                  ),
                );
              }
            } catch (err) {
              failures.push({ transaction_id: transData?.transaction_id, table_name: transData?.table_name, error: err });
            }
          }
          if (failures.length) {
            console.error(`[DbInteractor] updateDependcyEndPointsStepComplete: ${failures.length} of ${data.length} failed:`, failures);
          }

          try {
            await Promise.all(updatePromises); // Run all updates in parallel
            resolve(data);
          } catch (error) {
            reject(error);
          }
        },
        (_, error) => reject(error), // Properly handle transaction errors
      );
    });
  });
};

const updateDependcyEndPointsEquipment = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name != 'equipment'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;
            if (transData?.table_name === 'tags') {
              let json = await JSON.parse(transData?.transaction_data);
              requestUrl = transData?.request_uri;
              if (json?.referenceId === clientUuid) {
                const UpdataedData = {
                  ...json,
                  referenceId: serverId,
                };
                transaction_data = JSON.stringify(UpdataedData);
              } else {
                continue;
              }
            } else if (transData?.table_name === 'attachment') {
              let json;
              try {
                json = JSON.parse(transData?.transaction_data || '{}');
              } catch (err) {
                continue;
              }
              if (
                json?.reference_type !== notesTagsTypes.equipment ||
                String(json?.reference_id) !== String(clientUuid)
              ) {
                continue;
              }
              requestUrl = transData?.request_uri?.replace(clientUuid, String(serverId));
              transaction_data = JSON.stringify({ ...json, reference_id: serverId });
            } else if (transData?.table_name === tableName.link_relation) {
              let json;
              try {
                json = JSON.parse(transData?.transaction_data || '{}');
              } catch (err) {
                continue;
              }
              const sourceMatches = String(json?.source_id) === String(clientUuid);
              const relatedMatches = String(json?.related_id) === String(clientUuid);
              // Replace (action 'U') onto equipment created offline.
              const newRelatedMatches = String(json?.new_related_id) === String(clientUuid);
              if (!sourceMatches && !relatedMatches && !newRelatedMatches) {
                continue;
              }
              requestUrl = transData?.request_uri;
              transaction_data = JSON.stringify({
                ...json,
                ...(sourceMatches && { source_id: serverId }),
                ...(relatedMatches && { related_id: serverId }),
                ...(newRelatedMatches && { new_related_id: serverId }),
              });
            } else {
              continue;
            }

            if (requestUrl) {
              updatePromises.push(
                updateRemaningTransactionsWithWorkOrderId(
                  requestUrl,
                  clientId,
                  transaction_data,
                  transData?.transaction_id,
                ),
              );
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

export const updatedTransactionListForDependentEndPoint = (
  requestUrl,
  clientId,
  transaction_data,
  transaction_id,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        let query = '';
        let queryParams = [];

        // Determine the SQL query based on whether transaction_data is provided
        if (transaction_data !== undefined) {
          query = `UPDATE Transactions SET request_uri = ?, transaction_data = ? WHERE client_id = ?`;
          queryParams = [requestUrl, transaction_data, clientId];
        } else {
          query = `UPDATE Transactions SET request_uri = ? WHERE client_id = ?`;
          queryParams = [requestUrl, clientId];
        }

        // Scope to the specific transaction so we don't clobber the request_uri /
        // transaction_data of other pending transactions that share the same
        // client_id (e.g. note vs attachment rows under the same client UUID).
        if (transaction_id !== undefined && transaction_id !== null) {
          query += ` AND transaction_id = ?`;
          queryParams.push(transaction_id);
        }

        tx.executeSql(
          query,
          queryParams,
          (_, results) => {
            resolve(results);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
    );
  });
};

export const updateRemaningTransactionsWithWorkOrderId = (
  requestUrl,
  clientId,
  transaction_data,
  transaction_id
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET transaction_data = ?, request_uri = ? WHERE client_id = ? AND transaction_id = ?`,
          [transaction_data, requestUrl, clientId, transaction_id],
          (_, results) => {
            resolve(results);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
      () => {},
    );
  });
};

export const updatedTransactionListForDependentEndPointStepsComplete = (
  requestUrl,
  clientId,
  transaction_data,
  transaction_id,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          "UPDATE Transactions SET transaction_data = ?, request_uri = ? WHERE transaction_id = ? AND table_name IN ('step complete', 'automation step complete')",
          [transaction_data, requestUrl, transaction_id],
          (_, results) => {
            resolve(results);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
      () => {},
    );
  });
};

export const updatedTransactionListForDependentEndPointWorkflowComplete = (
  requestUrl,
  clientId,
  transaction_data,
  transaction_id,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET transaction_data = ?, request_uri = ? WHERE client_id = ? AND table_name = 'workflow_complete' AND transaction_id = ?`,
          [transaction_data, requestUrl, clientId, transaction_id],
          (_, results) => {
            resolve(results);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
      () => {},
    );
  });
};

export const UpdateTransactionDataFun = (clientId, transactionData, url, transaction_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET  transaction_data = ? , request_uri = ? WHERE client_id = ? AND server_sync = 0 AND transaction_type = 'Edit' AND transaction_id = ?`,
          [transactionData, url, clientId, transaction_id],
          (_, results) => {
            GconsoleLog('Transactions Update Successfull:', results);
            resolve(results);
          },
          (_, error) => {
            GconsoleError('Transactions Update error:', error);
            reject(error);
          },
        );
      },
      error => {
        GconsoleError('Transaction error:', error);
        reject(error);
      },
    );
  });
};


const UpdateTransactionDataFunFor_Work_Flow_Step = (
  clientId,
  transactionData,
  url,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET  transaction_data = ? , request_uri = ? WHERE client_id = ? AND server_sync = 0 AND table_name = 'Notes'`,
          [transactionData, url, clientId],
          (_, results) => {
            GconsoleLog(
              'Transactions Update Successfull:UpdateTransactionDataFunFor_Work_Flow_Step',
              results,
            );
            resolve(results);
          },
          (_, error) => {
            GconsoleError(
              'Transactions Update error:UpdateTransactionDataFunFor_Work_Flow_Step',
              error,
            );
            reject(error);
          },
        );
      },
      error => {
        GconsoleError(
          'Transaction error:UpdateTransactionDataFunFor_Work_Flow_Step',
          error,
        );
        reject(error);
      },
    );
  });
};

export const updateWorkorderEquipmentWOID = async (WoId, clientId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE work_order_equipment SET work_order_id=? WHERE work_order_id =?',
        [WoId, clientId],
        (_tx, results) => {
          resolve(results.rowsAffected);
        },
        (_tx, error) => {
          console.error('[DbInteractor] updateWorkorderEquipmentWOID failed:', error);
          reject(error);
        },
      );
    });
  });
};

const UpdateWork_Order_WorkflowDependency = async (client_id, workflowData) => {
  const results = await Promise.all(
    workflowData.map(async data => {
      const attachmentData = await getUnsyncAttachmentData(
        client_id,
        data?.WoWorkflow?.work_order_workflow_id,
      );
      const TagData = await getUnsyncTagData(
        client_id,
        data?.WoWorkflow?.work_order_workflow_id,
      );
    }),
  );
};

const updateWorkFlowSpetsDependcyEndPoints = (client_id, server_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          const result = data.map(async (item, index) => {
            const TransacData = item.transaction_data;
            let clientID = item?.client_id;
            let url = item?.request_uri;
            const updatedURL = await url.replace(
              new RegExp(client_id, 'g'),
              server_id,
            );
            await UpdateTransactionDataFunFor_Work_Flow_Step(
              clientID,
              TransacData,
              updatedURL,
            );
          });
          try {
            // Wait for all update operations to complete
            await Promise.all(result);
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

const updateWorkFlowSpetsAttachmentDependcyEndPoints = (
  client_id,
  server_id,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'attachment'`,
        [],
        async (_, {rows}) => {
          const data = rows.raw();

          // Use map and handle each item as a promise
          const result = data.map(async item => {
            try {
              const TransacData = JSON.parse(item.transaction_data);
              const clientID = item?.client_id;
              const url = item?.request_uri;

              // Create updated data by replacing client_id with server_id in strings
              const UpdatedData = Object.keys(TransacData).reduce(
                (acc, key) => {
                  if (typeof TransacData[key] === 'string') {
                    acc[key] = TransacData[key].replace(
                      new RegExp(client_id, 'g'),
                      server_id,
                    );
                  } else {
                    acc[key] = TransacData[key]; // Keep non-string values unchanged
                  }
                  return acc;
                },
                {},
              );

              const transaction_data = JSON.stringify(UpdatedData);
              // Update the transaction and return the promise
              return await UpdateTransactionDataFunFor_Work_Flow_Step_Attachment(
                clientID,
                transaction_data,
                url,
              );
            } catch (error) {
              throw error; // Re-throw the error to be caught in Promise.all
            }
          });

          try {
            // Wait for all update operations to complete
            await Promise.all(result);
            resolve(data); // Resolve with the original data
          } catch (error) {
            reject(error); // Catch any errors that occur during processing
          }
        },
        (_, error) => {
          reject(error); // Reject if SQL execution fails
        },
      );
    });
  });
};

const UpdateTransactionDataFunFor_Work_Flow_Step_Attachment = (
  clientId,
  transactionData,
  url,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          `UPDATE Transactions SET  transaction_data = ? , request_uri = ? WHERE client_id = ? AND server_sync = 0 AND table_name = 'attachment'`,
          [transactionData, url, clientId],
          (_, results) => {
            GconsoleLog(
              'Transactions Update Successfull:UpdateTransactionDataFunFor_Work_Flow_Step',
              results,
            );
            resolve(results);
          },
          (_, error) => {
            GconsoleError(
              'Transactions Update error:UpdateTransactionDataFunFor_Work_Flow_Step',
              error,
            );
            reject(error);
          },
        );
      },
      error => {
        GconsoleError(
          'Transaction error:UpdateTransactionDataFunFor_Work_Flow_Step',
          error,
        );
        reject(error);
      },
    );
  });
};

const UpdateWorkFlowAfterServerDataSync = async workflowData => {

  const uuidMap = new Map();

  for (const workflow of workflowData) {
    const unsyncedData = await getWorkFlowUnsyncData(
      workflow?.WoWorkflow?.workflow_id,
      workflow?.WoWorkflow?.work_order_id,
    );

    for (const item of unsyncedData) {
      const uuidKey = String(item.uuid_id);
      if (uuidMap.has(uuidKey)) continue;

      uuidMap.set(uuidKey, {
        ...item,
        work_order_workflow_id: workflow?.WoWorkflow?.work_order_workflow_id,
        workflow_id: workflow?.WoWorkflow?.workflow_id,
        created_by: workflow?.WoWorkflow?.created_by,
        created_date: workflow?.WoWorkflow?.created_date,
        equipment_id: workflow?.WoWorkflow?.equipment_id,
        exchangeId: true,
        label_workflow: workflow?.WoWorkflow?.label_workflow,
        modified_by: workflow?.WoWorkflow?.modified_by,
        modified_date: workflow?.WoWorkflow?.modified_date,
        note: workflow?.WoWorkflow?.note,
        sponsor_id: workflow?.WoWorkflow?.sponsor_id,
        work_order_id: workflow?.WoWorkflow?.work_order_id,
      });
    }
  }

  await UpdateWorkFlowFunction(Array.from(uuidMap.values()));
};

const UpdateWorkFlowStepsAfterServerDataSync = async workflowData => {
  const uniqueIds = new Set();
  const updates = [];

  for (const data of workflowData) {
    for (const stepData of data?.Steps || []) {
      const [localRow] = await getWorkFlowStepsUnsyncData(stepData?.workflow_step_id, stepData?.work_order_id);
      if (!localRow || uniqueIds.has(localRow.work_order_workflow_step_id)) continue;
      uniqueIds.add(localRow.work_order_workflow_step_id);

      updates.push({
        ...localRow,
        work_order_workflow_step_id: stepData?.work_order_workflow_step_id,
        sponsor_id: stepData?.sponsor_id,
        work_order_id: stepData?.work_order_id,
        workflow_step_id: stepData?.workflow_step_id,
        content_note: stepData?.content_note,
        workflow_id: stepData?.workflow_id,
        line_number: stepData?.line_number,
        work_order_workflow_id: stepData?.work_order_workflow_id,
        created_by: stepData?.created_by,
        created_date: stepData?.created_date,
        modified_by: stepData?.modified_by,
        modified_date: stepData?.modified_date,
        step_icon_id: stepData?.step_icon_id,
        choice_result: stepData?.choice_result,
        attachment_id_list: stepData?.attachment_id_list,
        exchangeId: true,
      });

      await updateReferenceIdWithServerIdInAttachmentLink(
        localRow?.uuid_id,
        stepData?.work_order_workflow_step_id,
      );
    }
  }

  await UpdateWorkFlowStepsFunction(updates);
  await repointLinkedWoStepIds(
    updates.map(update => ({ uuid: update?.uuid_id, serverId: update?.work_order_workflow_step_id })),
  );
};

const getWorkFlowUnsyncData = (workflowId, workOrderId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order_workflow WHERE exchangeId = 0 AND workflow_id = ? AND work_order_id = ? AND work_order_workflow_id = uuid_id',
        [workflowId, workOrderId],
        (_, {rows}) => {
          const data = rows._array || rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

const getWorkFlowStepsUnsyncData = (workflowStepsId, workOrderId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {

      tx.executeSql(
        `SELECT * FROM work_order_workflow_step WHERE exchangeId = 0 AND workflow_step_id = ? AND CAST(work_order_workflow_id AS TEXT) != '0' AND work_order_id = ? AND work_order_workflow_step_id = uuid_id LIMIT 1`,
        [workflowStepsId, workOrderId],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

const UpdateWorkFlowFunction = data => {
  return new Promise(async (resolve, reject) => {
    try {
      const flattenedData = data.flat();
      const results = [];
      const processedIds = new Set(); // Track processed `work_order_workflow_id`

      // Update each workflowData item sequentially
      for (const workflowData of flattenedData) {
        if (processedIds.has(workflowData?.work_order_workflow_id)) {
          continue; // Skip this record if already processed
        }

        const result = await new Promise((res, rej) => {
          db.transaction(tx => {
            if (workflowData?.work_order_workflow_id != null) {
              tx.executeSql(
                `DELETE FROM work_order_workflow
                 WHERE work_order_workflow_id = ?
                   AND EXISTS (
                     SELECT 1 FROM work_order_workflow
                     WHERE exchangeId = 0 AND uuid_id = ? AND work_order_workflow_id != ?
                   )`,
                [
                  workflowData.work_order_workflow_id,
                  workflowData?.uuid_id,
                  workflowData.work_order_workflow_id,
                ],
              );
            }
            tx.executeSql(
              `UPDATE work_order_workflow
               SET work_order_workflow_id = ?,
                   created_by = ?, 
                   created_date = ?, 
                   exchangeId = ?, 
                   label_workflow = ?, 
                   modified_by = ?, 
                   modified_date = ?, 
                   note = ?, 
                   sponsor_id = ?, 
                   work_order_id = ?, 
                   workflow_id = ? 
               WHERE exchangeId = 0 AND uuid_id = ?`,
              [
                workflowData?.work_order_workflow_id || null,
                workflowData?.created_by || null,
                workflowData?.created_date || '', // Defaults to empty string if undefined
                true, // If `exchangeId` is meant to be true, keep as is; otherwise, replace with workflowData value
                workflowData?.label_workflow || null,
                workflowData?.modified_by || null,
                workflowData?.modified_date || null,
                workflowData?.note || null,
                workflowData?.sponsor_id || null,
                workflowData?.work_order_id || null,
                workflowData?.workflow_id || null,
                workflowData?.uuid_id, // for the WHERE clause condition
              ],
              (_, result) => {
                res(result); // Proceed with the result
              },
              (_, error) => {
                rej(error); // Reject if there's an SQL error
              },
            );
          });
        });

        results.push(result); // Collect the result of each successful update
        processedIds.add(workflowData?.work_order_workflow_id); // Mark ID as processed
      }

      resolve(results); // Resolve after all updates are done sequentially
    } catch (error) {
      reject(error); // Reject if any update fails
    }
  });
};

const UpdateWorkFlowStepsFunction = data => {
  return new Promise((resolve, reject) => {
    const flattenedData = data;
    const results = [];

    db.transaction(
      tx => {
        // Process each item in a single transaction
        flattenedData.forEach(workflowData => {
          if (workflowData?.work_order_workflow_step_id != null) {
            tx.executeSql(
              `DELETE FROM work_order_workflow_step
               WHERE work_order_workflow_step_id = ?
                 AND EXISTS (
                   SELECT 1 FROM work_order_workflow_step
                   WHERE exchangeId = 0 AND uuid_id = ? AND work_order_workflow_step_id != ?
                 )`,
              [
                workflowData.work_order_workflow_step_id,
                workflowData?.uuid_id,
                workflowData.work_order_workflow_step_id,
              ],
            );
          }
          tx.executeSql(
            `UPDATE work_order_workflow_step
               SET work_order_workflow_step_id = ?,
                   sponsor_id = ?, 
                   work_order_id = ?, 
                   workflow_step_id = ?, 
                   content_note = ?, 
                   workflow_id = ?, 
                   line_number = ?, 
                   work_order_workflow_id = ?, 
                   created_by = ?, 
                   created_date = ?, 
                   modified_by = ?, 
                   modified_date = ?,   
                   choice_result = ?, 
                   attachment_id_list = ?, 
                   exchangeId = ?
               WHERE exchangeId = 0 AND uuid_id = ?`,
            [
              workflowData?.work_order_workflow_step_id,
              workflowData?.sponsor_id,
              workflowData?.work_order_id,
              workflowData?.workflow_step_id,
              workflowData?.content_note,
              workflowData?.workflow_id,
              workflowData?.line_number,
              workflowData?.work_order_workflow_id,
              workflowData?.created_by,
              workflowData?.created_date,
              workflowData?.modified_by,
              workflowData?.modified_date,
              workflowData?.choice_result,
              workflowData?.attachment_id_list,
              true, // Assuming `true` is the intended value for exchangeId
              workflowData?.uuid_id,
            ],
            (_, result) => {
              results.push(result); // Track each successful update
            },
            (_, error) => {
              reject(error); // Reject if any update fails
              return true; // Stops further SQL execution on error
            },
          );
        });
      },
      error => {
        // Transaction error callback
        reject(error);
      },
      () => {
        // Transaction success callback
        resolve(results);
      },
    );
  });
};

const getUnsyncAttachmentData = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'attachment'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;

            if (transData?.table_name === 'attachment') {
              const TransacData = JSON.parse(transData?.transaction_data);
              const Attachment_id = await SelectServerIdfromRefId(
                TransacData?.reference_id,
              );

              clientId = transData?.client_id;
              requestUrl = transData?.request_uri;

              if (Attachment_id && Attachment_id.length > 0) {
                // Update only if Attachment_id is present
                const UpdatedData = Object.keys(TransacData).reduce(
                  (acc, key) => {
                    if (key === 'local_uri') {
                      acc[key] = TransacData[key];
                    } else  if (typeof TransacData[key] === 'string') {
                      acc[key] = TransacData[key].replace(
                        new RegExp(TransacData?.reference_id, 'g'),
                        MathTruncHandler(
                          Attachment_id[0]?.work_order_workflow_step_id,
                        ),
                      );
                    } else {
                      acc[key] = TransacData[key];
                    }
                    return acc;
                  },
                  {},
                );

                transaction_data = JSON.stringify(UpdatedData);
              } else {
                // If Attachment_id is not present, keep original data
                transaction_data = transData?.transaction_data;
              }
            } else {
              continue;
            }

            if (requestUrl) {
              updatePromises.push(
                updatedTransactionListForDependentEndPoint(
                  requestUrl,
                  clientId,
                  transaction_data,
                  transData?.transaction_id,
                ),
              );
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

const getUnsyncTagData = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'tags'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;

            if (transData?.table_name === 'tags') {
              const TransacData = JSON.parse(transData?.transaction_data);
              const tag_id = await SelectServerIdfromRefIdWf(
                TransacData?.referenceId,
              );

              clientId = transData?.client_id;
              requestUrl = transData?.request_uri;

              if (tag_id && tag_id.length > 0) {
                // Update only if Attachment_id is present
                const UpdatedData = {
                  ...TransacData,
                  referenceId: tag_id[0]?.work_order_workflow_id,
                };

                transaction_data = JSON.stringify(UpdatedData);
              } else {
                // If Attachment_id is not present, keep original data
                transaction_data = transData?.transaction_data;
              }
            } else {
              continue;
            }

            if (requestUrl) {
              updatePromises.push(
                updatedTransactionListForDependentEndPoint(
                  requestUrl,
                  clientId,
                  transaction_data,
                  transData?.transaction_id,
                ),
              );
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

const getUnsyncTagDataEquipment = async (clientUuid, serverId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'tags'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          const updatePromises = []; // Store promises for updates
          for (let transData of data) {
            let requestUrl;
            let clientId = transData?.client_id;
            let transaction_data;

            if (transData?.table_name === 'tags') {
              const TransacData = JSON.parse(transData?.transaction_data);
              const tag_id = await SelectServerIdfromRefIdEqp(clientUuid);
              clientId = transData?.client_id;
              requestUrl = transData?.request_uri;

              if (
                tag_id[0].length > 0 &&
                TransacData?.referenceId === clientUuid
              ) {
                // Update only if Attachment_id is present
                const UpdatedData = {
                  ...TransacData,
                  referenceId: tag_id[0]?.equipment_id,
                };

                transaction_data = JSON.stringify(UpdatedData);
              } else {
                // If Attachment_id is not present, keep original data
                transaction_data = transData?.transaction_data;
              }
            } else {
              continue;
            }

            if (requestUrl) {
              updatePromises.push(
                updatedTransactionListForDependentEndPoint(
                  requestUrl,
                  clientId,
                  transaction_data,
                  transData?.transaction_id,
                ),
              );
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

const SelectServerIdfromRefId = async ref_id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT work_order_workflow_step_id FROM work_order_workflow_step WHERE uuid_id = ? `,
        [ref_id],
        async (_, {rows}) => {
          const data = await rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

const SelectServerIdfromRefIdWf = async ref_id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT work_order_workflow_id FROM work_order_workflow WHERE exchangeId = 1 AND uuid_id = ? `,
        [ref_id],
        async (_, {rows}) => {
          const data = await rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

const SelectServerIdfromRefIdEqp = async ref_id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT equipment_id FROM equipment WHERE  uuid_id = ? `,
        [ref_id],
        async (_, {rows}) => {
          const data = await rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

const UpdateNotesForStepsInOffline = async () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'Notes'`,
        [],
        async (_, {rows}) => {
          try {
            const data = rows.raw();

            for (const transData of data) {
              try {
                let {request_uri, client_id, transaction_data, transaction_id} = transData;
                if (!request_uri) {
                  continue;
                }

                // Extract referenceId from request_uri (Supports hyphens)
                const regex = /referenceId=([\w-]+)/;
                const match = request_uri.match(regex);

                if (!match) {
                  continue;
                }

                const referenceId = match[1];

                // Fetch stepId based on referenceId
                const setpId = await getStepIdBasedOnReferenceId(referenceId);

                if (!setpId?.[0]?.work_order_workflow_step_id) {
                  continue;
                }

                // Ensure request_uri is a string before replacing
                const updatedRequestUrl = String(request_uri).replace(
                  /(referenceId=)[\w-]+/,
                  `$1${setpId[0].work_order_workflow_step_id}`,
                );

                // Call the update function
                await UpdateNotesForStepsInOfflineTransaction(
                  updatedRequestUrl,
                  client_id,
                  transaction_id,
                );
              } catch (innerError) {
                continue; // Ensure other records still process
              }
            }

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

const UpdateNotesForStepsInOfflineTransaction = async (
  updatedRequestUrl,
  client_id,
  transaction_id,
) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE Transactions SET request_uri = ? WHERE client_id = ? AND table_name = 'Notes' AND transaction_id = ?`,
        [updatedRequestUrl, client_id, transaction_id],
        (_tx, results) => {
          resolve(results);
        },
        (_tx, error) => {
          reject(error);
        },
      );
    });
  });
};

const UpdateStepCompleteForStepsInOffline = async () => {

          const rows = await dbQuery(
            "SELECT transaction_id, client_id, request_uri, transaction_data FROM Transactions WHERE server_sync = 0 AND table_name IN ('step complete', 'automation step complete')",
            [],
          );

          for (const transData of rows) {
            if (!transData?.transaction_data) continue;

            let json;
            try {
              json = JSON.parse(transData.transaction_data);
            } catch {
              continue;
            }

            let updated = { ...json };
            let changed = false;

            // ── workflowUpDateStep format: { woWorkflowid, wostepId, Type } ──
            if (json.wostepId) {
              const stepRows = await getStepIdBasedOnReferenceId(json.wostepId);
              if (stepRows?.[0]?.work_order_workflow_step_id) {
                updated.wostepId = stepRows[0].work_order_workflow_step_id;
                changed = true;
              }
            }
            if (json.woWorkflowid) {
              const wfRows = await getStepIdBasedOnReferenceIdWorkflow(json.woWorkflowid);
              if (wfRows?.[0]?.work_order_workflow_id) {
                updated.woWorkflowid = wfRows[0].work_order_workflow_id;
                changed = true;
              }
            }

            // ── UpdateWorkorderstep format: { workorder_step_id, workorder_workflow_id, ... } ──
            if (json.workorder_step_id) {
              const stepRows = await getStepIdBasedOnReferenceId(json.workorder_step_id);
              if (stepRows?.[0]?.work_order_workflow_step_id) {
                updated.workorder_step_id = stepRows[0].work_order_workflow_step_id;
                changed = true;
              }
            }
            if (json.workorder_workflow_id) {
              const wfRows = await getStepIdBasedOnReferenceIdWorkflow(json.workorder_workflow_id);
              if (wfRows?.[0]?.work_order_workflow_id) {
                updated.workorder_workflow_id = wfRows[0].work_order_workflow_id;
                changed = true;
              }
            }
            if (changed) {
              await dbExec(
                `UPDATE Transactions SET transaction_data = ?, request_uri = ? WHERE transaction_id = ?`,
                [JSON.stringify(updated), transData.request_uri, transData.transaction_id],
              );
            }
          }
        };

const UpdateWorkorderWorkflowCompleteInOffline = async (clientUuId, wowfId) => {
    return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'workflow_complete'`,
        [],
        async (_, {rows}) => {
          const data = await rows.raw();

          for (let transData of data) {
            let requestUrl = transData?.request_uri;
            let clientId = transData?.client_id;
            let transaction_data;

            if (transData?.transaction_data) {
              let json;
              try {
                json = JSON.parse(transData?.transaction_data);
              } catch (error) {
                continue; // Skip this iteration
              }
              if(clientUuId !== json?.woWorkflowid) continue;
              const referenceId = json?.woWorkflowid;
              // const setpId = await getStepIdBasedOnReferenceId(referenceId);

              if (wowfId) {
                let Updatedtransaction_data = {
                  ...json, // Use the parsed JSON object
                  woWorkflowid: wowfId,
                };
                transaction_data = JSON.stringify(Updatedtransaction_data);
                await updatedTransactionListForDependentEndPointWorkflowComplete(
                  requestUrl,
                  clientId,
                  transaction_data,
                  transData?.transaction_id,
                );
              } else {
                continue; // Skip this iteration
              }
            } else {
            }
          }

          resolve(data); // Resolve the Promise with the data if needed
        },
        (_, error) => {
          console.error('Error occurred while fetching data:', error);
          reject(error);
        },
      );
    });
  });
};


const getStepIdBasedOnReferenceId = refId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT work_order_workflow_step_id FROM work_order_workflow_step WHERE uuid_id = ? ',
        [refId],
        (_, {rows}) => {
          const data = rows.raw();

          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

const getStepIdBasedOnReferenceIdWorkflow = refId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT work_order_workflow_id FROM work_order_workflow WHERE uuid_id = ? ',
        [refId],
        (_, {rows}) => {
          const data = rows.raw();

          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};


export const DeleteTransactionTransactionUploader = clientId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `UPDATE Transactions
         SET server_sync = 1
         WHERE server_sync = 0 
           AND client_id = ?`,
        [clientId],
        async (tx, result) => {
          if (result.rowsAffected > 0) {
            // await uploadTransactions();
          }
          resolve(result.rowsAffected);
        },
        (tx, error) => {
          reject(error);
        },
      );
    });
  });
};

export const UpdateTransactionTransactionUploader = clientId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'UPDATE Transactions SET server_sync = 1 WHERE client_id = ?',
        [clientId], // Pass clientId as a parameter
        async (tx, result) => {
          if (result.rowsAffected > 0) {
            // await uploadTransactions();
          }

          resolve(result.rowsAffected); // Resolve with the number of rows updated
        },
        (tx, error) => {
          reject(error); // Reject with the error
        },
      );
    });
  });
};


export const updateWorkorderEquipmentOfflineDbInteractor = async (
  server_woId,
  client_woId,
) => {
  try {
    await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `UPDATE work_order_equipment 
           SET work_order_id = ?
           WHERE work_order_id = ?`,
          [server_woId, client_woId],
          (_tx, results) => {
            if (results.rowsAffected > 0) {
            } else {
            }
            resolve();
          },
          (_tx, error) => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const updateWorkflowWorkOrderIdOfflineDbInteractor = async (
  server_woId,
  client_woId,
) => {
  try {
    await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `UPDATE work_order_workflow
           SET work_order_id = ?
           WHERE work_order_id = ?`,
          [server_woId, client_woId],
          () => resolve(),
          (_tx, error) => reject(error),
        );
      });
    });
    await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `UPDATE work_order_workflow_step
           SET work_order_id = ?
           WHERE work_order_id = ?`,
          [server_woId, client_woId],
          () => resolve(),
          (_tx, error) => reject(error),
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const updateWorkorderEquipmentOfflineDbInteractorFromAddEquipment =
  async (server_EQPId, client_EQPId) => {
    try {
      await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `UPDATE work_order_equipment 
           SET equipment_id = ?
           WHERE equipment_id = ?`,
            [server_EQPId, client_EQPId],
            (_tx, results) => {
              if (results.rowsAffected > 0) {
              } else {
              }
              resolve();
            },
            (_tx, error) => {
              reject(error);
            },
          );
        });
      });
    } catch (error) {
      throw error;
    }
  };

export const getUnsyncTransactions = () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM transactions WHERE server_sync = 0`,
        [],
        (_tx, results) => {
          const transactions = [];
          for (let i = 0; i < results.rows.length; i++) {
            transactions.push(results.rows.item(i));
          }
          resolve(transactions);
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

const upsertContactAfterOfflineSync = (contact, woId) => {
  const { upsertContactById, contactsById } = useWorkOrderListStore.getState();
  const fullName = contact?.name?.split(' ') || [];
  const existingPicture = contactsById[contact?.contact_id]?.picture;
  const picture = contact?.picture || existingPicture || '';
  upsertContactById({
    contact_id: contact?.contact_id,
    first_name: contact?.first_name || fullName[0],
    last_name: contact?.last_name || fullName[1],
    telephone: contact?.telephone,
    email: contact?.email,
    note: contact?.note,
    picture,
    name: contact?.name,
  }, woId);
};
