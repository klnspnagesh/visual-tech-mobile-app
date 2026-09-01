import {getUserFromStorageAsync} from '../services/LocalStorage';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {insertAttachment, updateSignatureAttachment, insertAttachmentLink, attachmentExistsById} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import socketInsertBulkObjects from '../sqlDatabase/SocketDBComponents/SocketDownloadDb';
import db from '../sqlDatabase/SqliteMainDb';
import NetInfo from '@react-native-community/netinfo';
import {notesTagsTypes, PREFERENCES} from '../utils/constants';
import Strings from '../utils/Strings';
import { getAttachCountBasedOnReferenceId } from '../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { useLoginDetailsStore } from '../store/globalStore';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import { queueAttachmentsForDownload } from '../services/AttachmentServices';
import { unwrapDoubleEncodedSasUrl } from './molecules/AttachmentUtils';
import { deleteNotesBasedOnStepIds } from '../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import useEquipmentAttachmentStore from '../screens/equipment/library/EquipmentAttachmentStore';
import { EventRegister } from 'react-native-event-listeners';

// Library.js's Gallery only repaints from the reactive attachmentsById-driven effect while
// the screen is the focused tab — a socket delete landing while a *different* tab is active
// (or a same-millisecond DB round-trip race) can leave it visibly stale until the user leaves
// and returns. Inserts already avoid this by firing this same event for instant optimistic
// local-state updates (see DynamicHeader.js, AttachmentServices.js) — Library.js's own
// listener already treats {local_id, _remove:true} as "filter this id/local_id out now",
// so reusing it here gives deletes the same instant, focus-independent update as inserts.
const emitInstantAttachmentRemoval = (attachId) => {
  if (attachId == null) return;
  EventRegister.emit('EventListener for Library add', { local_id: attachId, _remove: true });
};

// Manually insert attachment_link records (socketInsertBulkObjects doesn't handle UPDATE properly).
// Shared by both wire shapes: a standalone `attachment_link` push, and the `attachment_link`
// element that rides along inside a combined `[attachment, attachment_link]` array — a new
// attachment upload that fans out to multiple references (e.g. work order + step + customer)
// arrives as ONE array with both elements, not as two separate socket pushes.
const insertAttachmentLinkRecords = async (linkObjects) => {
  for (const link of linkObjects) {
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
};

export const SocketChangesFunction = async (data, saveFlagForSocketRender) => {
  const netState = await NetInfo.fetch();

  if (!netState.isConnected) {
    return false; // or handle offline case as required
  }
  console.log('TEMPDBG_DEL_SYNC SocketChangesFunction entry, data[0]?.tableName=', data?.[0]?.tableName, 'data[0]?.operation=', data?.[0]?.operation);
  if (Array.isArray(data) && data[0].tableName !== 'attachment') {
    if(data[0].tableName === 'attachment_link'){
      const linkObjects = data?.[0]?.objects ?? [];
      if(linkObjects.length > 0) {
        await insertAttachmentLinkRecords(linkObjects);
        await saveFlagForSocketRender({ flag: true, data });
        return true;
      }
    }
    const socketData = await socketInsertBulkObjects(
      data,
      saveFlagForSocketRender,
    );
    return socketData;
  } else {
    console.log('TEMPDBG_DEL_SYNC SocketChangesFunction attachment-branch (treated as INSERT regardless of operation), operation=', data?.[0]?.operation);
    let attachments = data[0]?.objects ? data[0]?.objects : [];

    for (let rawAttachment of attachments) {
      const attachment = {
        ...rawAttachment,
        id: rawAttachment.id ?? rawAttachment.attachment_id,
        file_name: rawAttachment.file_name ?? rawAttachment.filename,
      };
      const thumbnailUrl = attachment?.thumbnail_url ?? null;
      const originalUrl = unwrapDoubleEncodedSasUrl(attachment?.attachmentsas ?? attachment?.original_path_url ?? null);

      if(attachment?.file_type === 'Signature' && data[0]?.operation === 'UPDATE'){
        const items = await getAttachCountBasedOnReferenceId(attachment?.reference_id);
        const signatureAttachment = items?.find(i => i?.file_type?.includes('Signature'))
        if (signatureAttachment) {
          await updateSignatureAttachment(
            attachment,
            signatureAttachment,
            attachment?.path_url,
            originalUrl,
            thumbnailUrl,
          );
        }
      }else{
        // An UPDATE for an attachment id that isn't in the local DB means this device
        // already deleted it (or never synced it) — the backend has been observed
        // re-sending a stale/duplicate UPDATE for an already-deleted attachment after a
        // relogin, and upserting unconditionally would resurrect it. Only a genuine INSERT
        // should ever create a row; skip UPDATEs that have nothing to update.
        if (data[0]?.operation === 'UPDATE' && !(await attachmentExistsById(attachment?.id))) {
          continue;
        }

        // Show instantly with the signed remote URLs, then cache locally in the background
        // (queueAttachmentsForDownload skips the original download for videos — same as login sync).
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
        };
        // Only add work-order-related attachments to the work order store
        // Equipment/customer attachments should NOT be in the work order store
        if (attachment?.reference_type === notesTagsTypes.work_order || attachment?.reference_type === notesTagsTypes.work_order_step) {
          useWorkOrderListStore.getState().upsertAttachment(storeUpdateData);
        }
        queueAttachmentsForDownload([
          { ...attachment, original_path_url: originalUrl, thumbnail_url: thumbnailUrl },
        ]).catch(() => {});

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
              const attachmentExists = currentAttachments.some(att => att.id === attachment.id);
              if (!attachmentExists) {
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
    }
    // A multi-reference upload (e.g. a work-order-step photo that also fans out to the
    // work order and the customer) arrives as ONE array: [attachment, attachment_link, ...] —
    // not as two separate socket pushes. Without this, every non-primary link (most
    // importantly the customer one, which CustLibrary.js has no other way to learn about)
    // never reaches the local attachment_link table on a device receiving this over the socket.
    const linkEntries = data.filter(entry => entry?.tableName === 'attachment_link');
    for (const linkEntry of linkEntries) {
      const linkObjects = linkEntry?.objects ?? [];
      if (linkObjects.length > 0) {
        await insertAttachmentLinkRecords(linkObjects);
      }
    }
    await saveFlagForSocketRender({
      flag: true,
      data: data,
    });
    return true;
  }
};

export const SocketDataDeleteFunction = async (
  data,
  saveFlagForSocketRender,
) => {
  const netState = await NetInfo.fetch();

  if (!netState.isConnected) {
    return false; // Handle this as needed (e.g., throw error, show alert, etc.)
  }

  const {tableName, objects} = data;
  console.log('TEMPDBG_DEL_SYNC SocketDataDeleteFunction entry, tableName=', tableName, 'objects=', JSON.stringify(objects));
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
          if (result.rowsAffected > 0) {
            if (tableName === 'attachment' && obj?.id != null) {
              // Only remove from work order store if it's a work-order-related attachment
              // Equipment/customer attachments aren't in the work order store anyway
              if (obj?.reference_type === notesTagsTypes.work_order || obj?.reference_type === notesTagsTypes.work_order_step) {
                useWorkOrderListStore.getState().removeAttachmentById(obj.id);
              } else if (obj?.reference_type === notesTagsTypes.equipment) {
                // Trigger real-time refresh in EquipmentLibrary when equipment attachment deleted
                useEquipmentAttachmentStore.getState().triggerSync();
              }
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
  const netState = await NetInfo.fetch();
  console.log('TEMPDBG_DEL_SYNC SocketArrayDeleteFunction entry, isConnected=', netState.isConnected);

  if (!netState.isConnected) {
    console.log('TEMPDBG_DEL_SYNC SocketArrayDeleteFunction ABORTED — NetInfo reports not connected');
    return false;
  }

  let anyDeleted = false;

  for (const entry of data) {
    if (entry?.operation !== 'DELETE') continue;
    const {tableName, objects} = entry;
    if (!Array.isArray(objects) || objects.length === 0) continue;

    if (tableName === 'attachment') {
      for (const obj of objects) {
        const attachId = obj?.id ?? obj?.attachment_id;
        if (attachId == null) continue;
        await new Promise(resolve => {
          db.transaction(tx => {
            tx.executeSql(
              'DELETE FROM attachment WHERE id = ?',
              [attachId],
              (_, result) => {
                console.log('TEMPDBG_DEL_SYNC attachment DELETE result, attachId=', attachId, 'rowsAffected=', result.rowsAffected);
                if (result.rowsAffected > 0) {
                  anyDeleted = true;
                  if (obj?.reference_type === notesTagsTypes.work_order || obj?.reference_type === notesTagsTypes.work_order_step) {
                    useWorkOrderListStore.getState().removeAttachmentById(attachId);
                  } else if (obj?.reference_type === notesTagsTypes.equipment) {
                    useEquipmentAttachmentStore.getState().triggerSync();
                  }
                }
                resolve();
              },
              (_, error) => {
                console.error('TEMPDBG_DEL_SYNC attachment DELETE SQL error, attachId=', attachId, error);
                resolve();
              },
            );
          });
        });
      }
    } else if (tableName === 'attachment_link') {
      for (const obj of objects) {
        const linkId = obj?.attachment_link_id;
        if (linkId == null) continue;
        await new Promise(resolve => {
          db.transaction(tx => {
            tx.executeSql(
              'DELETE FROM attachment_link WHERE attachment_link_id = ?',
              [linkId],
              (_, result) => {
                console.log('TEMPDBG_DEL_SYNC attachment_link DELETE result, linkId=', linkId, 'rowsAffected=', result.rowsAffected);
                if (result.rowsAffected > 0) anyDeleted = true;
                resolve();
              },
              (_, error) => {
                console.error('TEMPDBG_DEL_SYNC attachment_link DELETE SQL error, linkId=', linkId, error);
                resolve();
              },
            );
          });
        });
      }
    }
  }

  console.log('TEMPDBG_DEL_SYNC SocketArrayDeleteFunction done, anyDeleted=', anyDeleted);
  if (anyDeleted) {
    await saveFlagForSocketRender({flag: true, data});
  }
  return anyDeleted;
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

