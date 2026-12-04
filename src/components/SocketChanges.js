import {getUserFromStorageAsync} from '../services/LocalStorage';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {insertAttachment, updateSignatureAttachment, insertAttachmentLink} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import socketInsertBulkObjects from '../sqlDatabase/SocketDBComponents/SocketDownloadDb';
import { waitForQueuedWrites } from '../sqlDatabase/DbWriteQueue';
import db from '../sqlDatabase/SqliteMainDb';
import {notesTagsTypes, PREFERENCES, tableName as TABLE_NAMES} from '../utils/constants';
import Strings from '../utils/Strings';
import { getAttachCountBasedOnReferenceId } from '../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { useLoginDetailsStore } from '../store/globalStore';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import { queueAttachmentsForDownload, isUploadInFlight, isRenameInFlight, isRecentLocalEdit, moveRenamedCacheFiles, notifyLocalAttachmentCached, readAttachmentRowForRename } from '../services/AttachmentServices';
import { unwrapDoubleEncodedSasUrl, normalizeId } from './molecules/AttachmentUtils';
import { deleteNotesBasedOnStepIds } from '../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import useEquipmentAttachmentStore from '../screens/equipment/library/EquipmentAttachmentStore';
import { EventRegister } from 'react-native-event-listeners';
import { notifyAvatarChanged } from '../services/AvatarAttachmentService';
import {
  applySocketLinkRelation,
  deleteLinkRelation,
  getLinkRelationSourceId,
  LINK_RELATION_UPDATED_EVENT,
  linkIdKey,
} from '../sqlDatabase/LocalDbComponents/DbLinkRelation';

const WO_SIGNATURE_REFERENCE_TYPES = [
  notesTagsTypes.work_order_pre_signature,
  notesTagsTypes.work_order_post_signature,
];

// Reference types whose reference_id is the work order itself.
const WORK_ORDER_REFERENCE_TYPES = [notesTagsTypes.work_order, ...WO_SIGNATURE_REFERENCE_TYPES];

const WORK_ORDER_QUERY = 'SELECT 1 FROM work_order WHERE work_order_id IN (?, ?) LIMIT 1';
const STEP_QUERY =
  'SELECT 1 FROM work_order_workflow_step WHERE work_order_workflow_step_id IN (?, ?) LIMIT 1';

// A failed lookup keeps the event: dropping it would lose a real change.
const hasLocalRow = (query, id) =>
  new Promise(resolve => {
    try {
      db.transaction(tx =>
        tx.executeSql(
          query,
          [Number(id), String(id)],
          (_, rs) => resolve(rs.rows.length > 0),
          () => { resolve(true); return true; },
        )
      );
    } catch (err) {
      resolve(true);
    }
  });

const isRealId = key => key != null && key !== '' && key !== '0';

// The server sends attachment events for work orders outside this device's synced
// scope (e.g. ones the technician only has history on). Work order and step rows
// for those must not be written at all: they would show in the stores, and a row
// without a work_order_id is never removed by pruneWorkOrders. If the work order
// is assigned later, a reconnect, refresh or login sync brings its attachments down.
//
// One checker per push, so an attachment and its links share lookups. Pushes are
// queued in arrival order, so a work order pushed just before its attachment can
// still be waiting in the write queue: a miss waits for the queue once and looks again.
const createScopeCheck = () => {
  const lookups = new Map();
  let queuedWrites = null;

  const hasRow = (query, id) => {
    const key = `${query}|${id}`;
    if (!lookups.has(key)) {
      lookups.set(key, (async () => {
        if (await hasLocalRow(query, id)) return true;
        queuedWrites = queuedWrites || waitForQueuedWrites();
        await queuedWrites;
        return hasLocalRow(query, id);
      })());
    }
    return lookups.get(key);
  };

  return async (referenceType, referenceId, workOrderId) => {
    const type = Number(referenceType);
    const isWorkOrderType = WORK_ORDER_REFERENCE_TYPES.includes(type);
    if (!isWorkOrderType && type !== notesTagsTypes.work_order_step) return true;
    const workOrderKey = normalizeId(workOrderId);
    if (isRealId(workOrderKey)) return hasRow(WORK_ORDER_QUERY, workOrderKey);
    const referenceKey = normalizeId(referenceId);
    if (!isRealId(referenceKey)) return true;
    return hasRow(isWorkOrderType ? WORK_ORDER_QUERY : STEP_QUERY, referenceKey);
  };
};

// Session-scoped tombstone of attachment ids this device has seen deleted via
// socket. A delayed/backlogged UPDATE event for an attachment can arrive AFTER
// its DELETE event (socket events are fire-and-forget, unordered — see
// UseSocketInit.js), and since insertAttachment unconditionally creates the row
// if missing (see the UPDATE-fallback below), that stale UPDATE would otherwise
// resurrect an attachment the user just deleted moments ago. Capped at a small
// size (FIFO eviction) — this only needs to cover events still in flight around
// the time of a delete, not a permanent record; a genuinely old stale UPDATE
// (e.g. from a previous session) is already handled by a full resync on login.
const recentlyDeletedAttachmentIds = new Set();
const RECENTLY_DELETED_CAP = 200;
const markAttachmentDeleted = (id) => {
  const key = normalizeId(id);
  if (key == null) return;
  recentlyDeletedAttachmentIds.add(key);
  if (recentlyDeletedAttachmentIds.size > RECENTLY_DELETED_CAP) {
    recentlyDeletedAttachmentIds.delete(recentlyDeletedAttachmentIds.values().next().value);
  }
};
// normalizeId (not String()) so an Android-formatted id matches its iOS-formatted
// counterpart — see AttachmentUtils.js.
const wasRecentlyDeleted = (id) => {
  const key = normalizeId(id);
  return key != null && recentlyDeletedAttachmentIds.has(key);
};

// Same tombstone pattern as above, but for attachment_link rows (keyed by
// attachment_link_id) — insertAttachmentLinkRecords does an unconditional INSERT
// OR REPLACE with no existing-row check, so a delayed/redelivered INSERT could
// otherwise resurrect a link this device already deleted.
const recentlyDeletedAttachmentLinkIds = new Set();
const markAttachmentLinkDeleted = (id) => {
  const key = normalizeId(id);
  if (key == null) return;
  recentlyDeletedAttachmentLinkIds.add(key);
  if (recentlyDeletedAttachmentLinkIds.size > RECENTLY_DELETED_CAP) {
    recentlyDeletedAttachmentLinkIds.delete(recentlyDeletedAttachmentLinkIds.values().next().value);
  }
};
const wasAttachmentLinkRecentlyDeleted = (id) => {
  const key = normalizeId(id);
  return key != null && recentlyDeletedAttachmentLinkIds.has(key);
};

// Mirrors the INSERT-side "update the workflow store" block below (SocketChangesFunction,
// ~line 143) but for removal — a step attachment deleted on another device would otherwise
// keep showing in an already-open workflow step gallery, since RenderWorkFlowAttachments.jsx
// renders from this store slice rather than re-querying the DB on every event.
const removeAttachmentFromWorkflowStore = (referenceType, referenceId, attachmentId) => {
  if (referenceType !== notesTagsTypes.work_order_step || referenceId == null || attachmentId == null) {
    return;
  }
  const { stepsById, updateStep } = useWorkflowDataStore.getState();
  const step = stepsById[referenceId];
  if (!step) {
    return;
  }
  const currentAttachments = step.attachment_list || [];
  // DB-sourced entries in this list (from RenderWorkFlowAttachments.jsx's initial
  // getAttachmentsByReferenceIdAndType merge) carry attachment_id as a string (SQLite
  // rows come back that way), while this socket payload's id is a number — String()
  // both sides so "12345" and 12345 still match, same normalization mergeAttachmentsById
  // already relies on elsewhere for this exact DB-string-vs-socket-number mismatch.
  const targetId = String(attachmentId);
  const filtered = currentAttachments.filter(
    att => String(att.id) !== targetId && String(att.attachment_id) !== targetId
  );
  if (filtered.length !== currentAttachments.length) {
    updateStep(referenceId, { attachment_list: filtered });
  }
};

// Manually insert attachment_link records (socketInsertBulkObjects doesn't handle UPDATE properly).
// Shared by both wire shapes: a standalone `attachment_link` push, and the `attachment_link`
// element that rides along inside a combined `[attachment, attachment_link]` array — a new
// attachment upload that fans out to multiple references (e.g. work order + step + customer)
// arrives as ONE array with both elements, not as two separate socket pushes.
// A link follows its attachment when that arrived in the same push; on its own, its
// reference decides. Returns the links that belong on this device.
const insertAttachmentLinkRecords = async (linkObjects, inScope, attachmentInScope) => {
  const kept = [];
  for (const link of linkObjects) {
    if (!link) continue;
    const attachmentKey = normalizeId(link?.attachment_id);
    const decided = isRealId(attachmentKey) ? attachmentInScope?.get(attachmentKey) : undefined;
    const belongs = decided ?? (await inScope(link?.reference_type, link?.reference_id, link?.work_order_id));
    if (!belongs) {
      continue;
    }
    kept.push(link);
    if (wasAttachmentLinkRecentlyDeleted(link?.attachment_link_id)) {
      continue;
    }
    try {
      await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `INSERT OR REPLACE INTO attachment_link
             (attachment_link_id, attachment_id, reference_id, reference_type, is_primary, created_date, created_by, sponsor_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              link.attachment_link_id,
              link.attachment_id,
              link.reference_id,
              link.reference_type,
              link.primary || link.is_primary || '0',
              link.created_date,
              link.created_by,
              link.sponsor_id,
            ],
            () => {
                resolve(true);
            },
            (_, error) => {
              reject(error);
            }
          );
        });
      });
    } catch (err) {
      // Error inserting attachment_link
    }
  }
  return kept;
};

// attachment and attachment_link rows arrive with server field names (attachment_id,
// filename, primary) that differ from the local columns (id, file_name, is_primary), and
// `primary` is a reserved word in SQL. They must never reach the generic bulk insert,
// which builds its column list from the raw object keys and fails the whole table.
const ATTACHMENT_TABLES = ['attachment', 'attachment_link'];

// Records each attachment's scope decision in attachmentInScope for its links.
// Returns the attachments that belong on this device.
const applyAttachmentEntry = async (entry, inScope, attachmentInScope) => {
    const attachments = Array.isArray(entry?.objects) ? entry.objects : [];
    const kept = [];

    for (let rawAttachment of attachments) {
      if (!rawAttachment) continue;
      const attachment = {
        ...rawAttachment,
        id: rawAttachment.id ?? rawAttachment.attachment_id,
        file_name: rawAttachment.file_name ?? rawAttachment.filename,
      };
      const belongs = await inScope(attachment?.reference_type, attachment?.reference_id, attachment?.work_order_id);
      const attachmentKey = normalizeId(attachment?.id);
      if (isRealId(attachmentKey)) {
        attachmentInScope?.set(attachmentKey, belongs);
      }
      if (!belongs) {
        continue;
      }
      kept.push(rawAttachment);
      const thumbnailUrl = attachment?.thumbnail_url ?? null;
      const originalUrl = unwrapDoubleEncodedSasUrl(attachment?.attachmentsas ?? attachment?.original_path_url ?? null);

      let handledAsSignatureUpdate = false;
      if(attachment?.file_type === 'Signature' && entry?.operation === 'UPDATE'){
        const isWoSignature =
          Number(attachment?.reference_type) === notesTagsTypes.work_order_pre_signature ||
          Number(attachment?.reference_type) === notesTagsTypes.work_order_post_signature;
        const items = await getAttachCountBasedOnReferenceId(attachment?.reference_id);
        const signatureAttachment = isWoSignature
          ? items?.find(i => Number(i?.id) === Number(attachment?.id))
          : items?.find(i => i?.file_type?.includes('Signature'))
        if (signatureAttachment) {
          const updateResult = await updateSignatureAttachment(
            attachment,
            signatureAttachment,
            attachment?.path_url,
            originalUrl,
            thumbnailUrl,
          );
          if (!isWoSignature || updateResult === 'updated') {
            handledAsSignatureUpdate = true;
          }
          if (isWoSignature && updateResult === 'updated') {
            queueAttachmentsForDownload(
              [{ ...attachment, original_path_url: originalUrl, thumbnail_url: thumbnailUrl }],
              { forceRefresh: true },
            ).catch(err =>
              console.warn('[AttachmentDownload] signature re-cache failed', err?.message || String(err)),
            );
          }
        }
        // else: no local signature row yet (this device missed the original INSERT)
        // — fall through to the general insert path below instead of dropping the
        // update; insertAttachment is itself step-type-aware and creates it safely.
      }
      if(!handledAsSignatureUpdate){
        // An UPDATE for an attachment id not yet in the local DB used to be discarded
        // outright, on the theory that it meant this device already deleted it — only
        // a genuine INSERT was allowed to create a row. That silently and PERMANENTLY
        // dropped legitimate attachments whose INSERT event was lost in transit under
        // a rapid multi-file batch upload (observed: a burst of ~10 files lost 3 INSERT
        // events outright, with only their UPDATE arriving — those attachments never
        // appeared, with no way to recover them). So insertAttachment is now called
        // unconditionally here (it already no-ops if the row exists) — whichever event,
        // INSERT or UPDATE, arrives first creates the row from its own payload.
        //
        // That alone reintroduced the original problem this discard was guarding
        // against: a delayed/backlogged UPDATE for an attachment can arrive AFTER its
        // DELETE (events are unordered fire-and-forget), and would resurrect an
        // attachment the user just deleted. The tombstone check below restores that
        // protection without bringing back the permanent-data-loss bug — skip the
        // insert only for ids we've actually seen deleted this session; anything else
        // (a genuinely lost INSERT) still falls through and gets created.
        if (wasRecentlyDeleted(attachment?.id)) {
          continue;
        }

        if (isRenameInFlight(attachment?.id)) {
          continue;
        }

        let renamedFromFileName = null;
        if (entry?.operation === 'UPDATE' && attachment?.file_name) {
          const existingRow = await readAttachmentRowForRename(attachment.id);
          if (existingRow?.file_name && existingRow.file_name !== attachment.file_name) {
            renamedFromFileName = existingRow.file_name;
            await moveRenamedCacheFiles(normalizeId(attachment.id), existingRow.file_name, attachment.file_name);
          }
        }

        // Show instantly with the signed remote URLs, then cache locally in the
        // background through queueAttachmentsForDownload (below) — the same ninepack
        // entry point the login sync and the upload path use. It caches the original
        // of EVERY attachment type (videos included) off `attachmentsas`, so an
        // attachment that syncs in is available offline without being opened.
        try {
          await insertAttachment(
            attachment,
            attachment?.path_url,
            originalUrl,
            thumbnailUrl,
          );
        } catch (err) {
          // DB insert failed
        }

        const storeUpdateData = {
          ...attachment,
          original_path_url: originalUrl,
          thumbnail_url: thumbnailUrl,
          // An UPDATE can point at the SAME thumbnail/original path this device
          // already cached from before the edit (id/filename don't change on edit
          // — see feedback_ninepack_filename_stability), so Library.js's thumbnail
          // (buildEditedImageSource) needs a fresh cache-bust key to notice the
          // content actually changed instead of trusting its already-cached bitmap.
          editTime: entry?.operation === 'UPDATE' ? String(Date.now()) : attachment?.editTime,
        };
        // attachmentsById is a generic id-keyed cache, not actually work-order-scoped —
        // getAttachmentsForWorkOrder/getAttachmentsForCustomer each filter it by their
        // own reference_type on read. Customer attachments need to land here too: unlike
        // work orders (Library.js) and equipment (its own triggerSync+refetch),
        // CustLibrary.js has no other way to learn a remote-device edit's editTime — its
        // own attachmentTableUpdate-driven refetch is a plain DB read with no such column.
        if (
          attachment?.reference_type === notesTagsTypes.work_order ||
          attachment?.reference_type === notesTagsTypes.work_order_step ||
          attachment?.reference_type === notesTagsTypes.customer ||
          attachment?.reference_type === notesTagsTypes.contact ||
          attachment?.reference_type === notesTagsTypes.technician
        ) {
          useWorkOrderListStore.getState().upsertAttachment(storeUpdateData);
        }
        // An UPDATE means this attachment was edited on another device — its cached
        // file (if this device already had one from before) sits at the exact same
        // path, since the id/filename don't change on edit. forceRefresh:true so the
        // exists-check doesn't mistake that stale pre-edit copy for "already have it."
        const cacheRequest = queueAttachmentsForDownload(
          [{ ...attachment, original_path_url: originalUrl, thumbnail_url: thumbnailUrl }],
          { forceRefresh: entry?.operation === 'UPDATE' && !renamedFromFileName && !isRecentLocalEdit(attachment?.id) },
        ).catch(err =>
          console.warn('[AttachmentDownload] socket-sync cache request failed', err?.message || String(err)),
        );
        if (renamedFromFileName) {
          cacheRequest.then(() => notifyLocalAttachmentCached(attachment, attachment.id));
        }

        if (attachment?.reference_type === notesTagsTypes.work_order_step || attachment?.reference_type === notesTagsTypes.work_order) {
          const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
          getWoStatsBasedOnId(attachment?.work_order_id, { attachment: true });

          // For step attachments, update the workflow store
          if (attachment?.reference_type === notesTagsTypes.work_order_step && attachment?.reference_id) {
            const { stepsById, updateStep } = useWorkflowDataStore.getState();
            const step = stepsById[attachment.reference_id];

            // If step is loaded, add attachment to its store list (for instant display)
            if (step) {
              const currentAttachments = step.attachment_list || [];
              // DB-sourced entries carry attachment_id, never id (RenderWorkFlowAttachments.jsx
              // hits the same gotcha) — checking att.id alone let this event append a duplicate.
              const incomingIdKey = normalizeId(attachment.id);
              const attachmentExists = currentAttachments.some(
                att => normalizeId(att.id) === incomingIdKey || normalizeId(att.attachment_id) === incomingIdKey
              );
              // An id check cannot see the optimistic placeholder — it has a client
              // uuid and no attachment_id, and this payload's uuid_id is null, so the
              // two share no key. Appending here while this device's own upload is
              // still in flight is what produced the duplicate: the upload's .then()
              // then turned the placeholder into a second copy of this very row.
              // The uploader flags itself for the duration; its own callback adds the
              // row, so there is nothing for this to do.
              const ownUploadInFlight = isUploadInFlight(
                attachment.reference_type,
                attachment.reference_id,
              );
              if (!attachmentExists && !ownUploadInFlight) {
                const attachmentForStep = {
                  id: attachment.id,
                  attachment_id: attachment.id,
                  file_name: attachment.file_name,
                  filename: attachment.file_name,
                  attachment_name: attachment.file_name,
                  file_type: attachment.file_type,
                  reference_type: attachment.reference_type,
                  reference_id: attachment.reference_id,
                  path_url: attachment.path_url,
                  thumbnail_url: attachment.thumbnail_url,
                  original_path_url: originalUrl,
                  created_date: attachment.created_date,
                };
                updateStep(attachment.reference_id, { attachment_list: [...currentAttachments, attachmentForStep] });
              } else if (entry?.operation === 'UPDATE') {
                // An edit on another device updates this EXISTING step attachment in place
                // (same path/filename — see feedback_ninepack_filename_stability), but this
                // branch previously did nothing for an already-known id, silently dropping
                // the new thumbnail/original path AND editTime. Patch it in so
                // buildEditedImageSource (WorkFlowAttachments.js) can bust Android's stale
                // native image cache once the file itself re-downloads.
                const updatedAttachments = currentAttachments.map(att => {
                  const attIdKey = normalizeId(att.id ?? att.attachment_id);
                  if (attIdKey !== incomingIdKey) return att;
                  return {
                    ...att,
                    file_name: attachment.file_name ?? att.file_name,
                    filename: attachment.file_name ?? att.filename,
                    attachment_name: attachment.file_name ?? att.attachment_name,
                    path_url: attachment.path_url,
                    thumbnail_url: attachment.thumbnail_url,
                    original_path_url: originalUrl,
                    editTime: storeUpdateData.editTime,
                  };
                });
                updateStep(attachment.reference_id, { attachment_list: updatedAttachments });
              }
            } else {
              // Step not loaded — RenderWorkFlowAttachments will fetch from DB when step renders
            }
          }
        } else if (attachment?.reference_type === notesTagsTypes.equipment) {
          // Trigger real-time refresh in EquipmentLibrary
          useEquipmentAttachmentStore.getState().triggerSync();
        }
    }
      // Work order signatures aren't in any store — DetailInfoSection reads them from
      // the DB only on mount or on this event, so tell it to reload now the row is written.
      if (WO_SIGNATURE_REFERENCE_TYPES.includes(Number(attachment?.reference_type))) {
        EventRegister.emit('WO_SIGNATURE_UPDATED', { sono: attachment?.reference_id });
      }
    }
    return kept;
};

export const SocketChangesFunction = async (data, saveFlagForSocketRender) => {
  // No NetInfo guard: an event that arrived over the socket proves we're
  // connected. On iOS a socket survives a short outage and flushes the server's
  // backlog the instant the radio returns — while NetInfo still reports
  // offline — so a guard here silently dropped exactly those events.
  const entries = Array.isArray(data) ? data : [data];
  const attachmentEntries = entries.filter(entry => entry?.tableName === 'attachment');
  // A multi-reference upload (e.g. a work-order-step photo that also fans out to the
  // work order and the customer) arrives as ONE array: [attachment, attachment_link, ...] —
  // not as two separate socket pushes. Without this, every non-primary link (most
  // importantly the customer one, which CustLibrary.js has no other way to learn about)
  // never reaches the local attachment_link table on a device receiving this over the socket.
  const linkEntries = entries.filter(
    entry => entry?.tableName === 'attachment_link' && entry?.objects?.length > 0,
  );

  if (attachmentEntries.length === 0 && linkEntries.length === 0) {
    return socketInsertBulkObjects(data, saveFlagForSocketRender);
  }

  // Attachments can also ride along at any position in a bundle led by another table,
  // e.g. a work order sync: [work_order, assignment, customer, contact, equipment,
  // contact, attachment, attachment_link]. Split them out and bulk-insert the rest.
  let committed = true;
  const otherEntries = entries.filter(entry => !ATTACHMENT_TABLES.includes(entry?.tableName));
  if (otherEntries.length > 0) {
    committed = await socketInsertBulkObjects(otherEntries);
  }

  const inScope = createScopeCheck();
  const attachmentInScope = new Map();
  const keptObjects = new Map();
  for (const attachmentEntry of attachmentEntries) {
    keptObjects.set(attachmentEntry, await applyAttachmentEntry(attachmentEntry, inScope, attachmentInScope));
  }
  for (const linkEntry of linkEntries) {
    keptObjects.set(linkEntry, await insertAttachmentLinkRecords(linkEntry.objects, inScope, attachmentInScope));
  }

  // Screens listening on the socket flag read the raw payload (WoResetHost,
  // Mediacenter, TopSocketSyncHandler), so pass on only the rows that were applied:
  // anything else would have them act on a work order this device doesn't hold.
  const scopedEntries = entries.flatMap(entry => {
    const kept = keptObjects.get(entry);
    if (!kept) return [entry];
    return kept.length > 0 ? [{...entry, objects: kept}] : [];
  });
  if (scopedEntries.length === 0 || typeof saveFlagForSocketRender !== 'function') {
    return committed;
  }

  await saveFlagForSocketRender({
    flag: true,
    data: Array.isArray(data) ? scopedEntries : scopedEntries[0],
  });
  return committed;
};

const AVATAR_REFERENCE_TYPES = [notesTagsTypes.contact, notesTagsTypes.technician];

const clearDeletedAvatar = (obj, attachId) => {
  if (attachId == null || !AVATAR_REFERENCE_TYPES.includes(Number(obj?.reference_type))) return;
  useWorkOrderListStore.getState().removeAttachmentById(attachId);
  notifyAvatarChanged(obj.reference_type, obj?.reference_id);
};

export const SocketDataDeleteFunction = async (
  data,
  saveFlagForSocketRender,
) => {
  const {tableName, objects} = data;
  if (!tableName || !Array.isArray(objects) || objects.length === 0) {
    return;
  }

  if (tableName === 'note' && objects[0]?.reference_type === notesTagsTypes.work_order_step) {
    const deleteResult = await deleteNotesBasedOnStepIds([objects[0]?.reference_id], notesTagsTypes.work_order_step, data?.work_order_id)
    if (deleteResult > 0) {
      await saveFlagForSocketRender({ flag: true, data });
      return
    }
  }

  for (const obj of objects) {
    const conditionStrings = [];
    const values = [];

    for (const [key, value] of Object.entries(obj)) {
      conditionStrings.push(`${key} = ?`);
      values.push(value);
    }

    const conditions = conditionStrings.join(' AND ');

    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM ${tableName} WHERE ${conditions}`,
        values,
        async (_, result) => {
          if (tableName === 'attachment') {
            clearDeletedAvatar(obj, obj?.id);
          }
          if (result.rowsAffected > 0) {
            if (tableName === 'attachment' && obj?.id != null) {
              markAttachmentDeleted(obj.id);
              // Only remove from work order store if it's a work-order-related attachment
              // Equipment/customer attachments aren't in the work order store anyway
              if (obj?.reference_type === notesTagsTypes.work_order || obj?.reference_type === notesTagsTypes.work_order_step) {
                useWorkOrderListStore.getState().removeAttachmentById(obj.id);
                removeAttachmentFromWorkflowStore(obj?.reference_type, obj?.reference_id, obj.id);
              } else if (obj?.reference_type === notesTagsTypes.equipment) {
                // Trigger real-time refresh in EquipmentLibrary when equipment attachment deleted
                useEquipmentAttachmentStore.getState().triggerSync();
              }
            } else if (tableName === 'attachment_link' && obj?.attachment_link_id != null) {
              markAttachmentLinkDeleted(obj.attachment_link_id);
            }
            await saveFlagForSocketRender({flag: true, data});
          }
        },
        error => {},
      );
    });
  }
};

// Mirrors SocketDataDeleteFunction, but for the bundled fan-out shape the backend uses for
// a delete that touches multiple tables in one push — an array of {tableName, operation,
// objects} records, e.g. [{tableName:'attachment', operation:'DELETE', ...}, {tableName:
// 'attachment_link', operation:'DELETE', ...}] — the same shape already handled for INSERT
// in SocketChangesFunction/insertAttachmentLinkRecords above. Deletes by primary key
// (attachment.id / attachment_link.attachment_link_id) rather than matching every field,
// since the delete payload only carries a subset of the row's columns.
export const SocketArrayDeleteFunction = async (data, saveFlagForSocketRender) => {
  let anyDeleted = false;

  for (const entry of data) {
    if (entry?.operation !== 'DELETE') continue;
    const {tableName, objects} = entry;
    if (!Array.isArray(objects) || objects.length === 0) continue;

    if (tableName === 'attachment') {
      for (const obj of objects) {
        const attachId = obj?.id ?? obj?.attachment_id;
        if (attachId == null) continue;
        // Wrapped like insertAttachmentLinkRecords — if db.transaction throws
        // synchronously for this item, don't let it abort the rest of the array
        // (remaining attachment ids, and the whole attachment_link branch below).
        try {
          await new Promise((resolve, reject) => {
            db.transaction(tx => {
              tx.executeSql(
                'DELETE FROM attachment WHERE id = ?',
                [attachId],
                (_, result) => {
                  if (result.rowsAffected > 0) {
                    anyDeleted = true;
                    markAttachmentDeleted(attachId);
                    if (obj?.reference_type === notesTagsTypes.work_order || obj?.reference_type === notesTagsTypes.work_order_step) {
                      useWorkOrderListStore.getState().removeAttachmentById(attachId);
                      removeAttachmentFromWorkflowStore(obj?.reference_type, obj?.reference_id, attachId);
                    } else if (obj?.reference_type === notesTagsTypes.equipment) {
                      useEquipmentAttachmentStore.getState().triggerSync();
                    }
                  }
                  clearDeletedAvatar(obj, attachId);
                  resolve();
                },
                (_, error) => reject(error),
              );
            });
          });
        } catch (err) {
          // Error deleting this attachment — continue with the rest of the array.
        }
      }
    } else if (tableName === 'attachment_link') {
      for (const obj of objects) {
        const linkId = obj?.attachment_link_id;
        if (linkId == null) continue;
        try {
          await new Promise((resolve, reject) => {
            db.transaction(tx => {
              tx.executeSql(
                'DELETE FROM attachment_link WHERE attachment_link_id = ?',
                [linkId],
                (_, result) => {
                  if (result.rowsAffected > 0) {
                    anyDeleted = true;
                    markAttachmentLinkDeleted(linkId);
                  }
                  resolve();
                },
                (_, error) => reject(error),
              );
            });
          });
        } catch (err) {
          // Error deleting this attachment_link — continue with the rest of the array.
        }
      }
    }
  }

  if (anyDeleted) {
    await saveFlagForSocketRender({flag: true, data});
  }
  return anyDeleted;
};

// True when a socket push carries link_relation rows (equipment-to-equipment links).
export const hasLinkRelationEntry = data =>
  (Array.isArray(data) ? data : [data]).some(
    entry => entry?.tableName === TABLE_NAMES.link_relation,
  );

// Applies a push that carries link_relation rows, e.g. a link made on another device:
// [{tableName:'link_relation', operation:'INSERT', objects:[...]},
//  {tableName:'equipment', operation:'UPDATE', objects:[...]}].
// The generic bulk upsert can't take these: a DELETE would be re-inserted, and a row
// carrying a column the local table lacks would fail the statement. The link rows are
// written by link_relation_id; the rest of the push goes through the usual paths. The
// event fires last so the equipment rows the linked list joins on are already written.
export const SocketLinkRelationFunction = async (data, saveFlagForSocketRender) => {
  const entries = Array.isArray(data) ? data : [data];
  const sourceIds = new Set();
  let linksChanged = false;

  for (const entry of entries) {
    if (entry?.tableName !== TABLE_NAMES.link_relation || !Array.isArray(entry?.objects)) {
      continue;
    }
    for (const obj of entry.objects) {
      if (obj?.link_relation_id == null) continue;
      if (entry.operation === 'DELETE') {
        const sourceId = obj?.source_id ?? (await getLinkRelationSourceId(obj.link_relation_id));
        if (await deleteLinkRelation(obj.link_relation_id)) {
          linksChanged = true;
          sourceIds.add(sourceId);
        }
      } else if (await applySocketLinkRelation(obj)) {
        linksChanged = true;
        sourceIds.add(obj?.source_id);
      }
    }
  }

  const otherEntries = entries.filter(entry => entry?.tableName !== TABLE_NAMES.link_relation);
  for (const entry of otherEntries.filter(e => e?.operation === 'DELETE')) {
    await SocketDataDeleteFunction(entry, saveFlagForSocketRender);
  }
  const upserts = otherEntries.filter(e => e?.operation !== 'DELETE');
  if (upserts.length > 0) {
    await SocketChangesFunction(upserts, saveFlagForSocketRender);
  }

  if (linksChanged) {
    EventRegister.emit(LINK_RELATION_UPDATED_EVENT, {
      sourceIds: [...new Set([...sourceIds].map(linkIdKey))].filter(id => id != null),
    });
  }
};

export const memoryBoardDeleteFunction = async (
  data,
  recentViewId,
  saveFlagForSocketRender,
) => {
    db.transaction(tx => {
      tx.executeSql(
        `DELETE FROM recent_view WHERE work_order_id = ? AND recent_view_id = ?`,
        [data?.work_order_id,recentViewId],
        async (_, result) => {
          if (result.rowsAffected > 0) {
            await saveFlagForSocketRender({flag: true, data});
          }
        },
        error => {},
      );
    });
  }

