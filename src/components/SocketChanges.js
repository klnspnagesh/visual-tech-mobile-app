import {getUserFromStorageAsync} from '../services/LocalStorage';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {insertAttachment, updateSignatureAttachment} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import socketInsertBulkObjects from '../sqlDatabase/SocketDBComponents/SocketDownloadDb';
import db from '../sqlDatabase/SqliteMainDb';
import NetInfo from '@react-native-community/netinfo';
import {notesTagsTypes, PREFERENCES} from '../utils/constants';
import Strings from '../utils/Strings';
import { getAttachCountBasedOnReferenceId } from '../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { useLoginDetailsStore } from '../store/globalStore';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { queueAttachmentsForDownload } from '../services/AttachmentServices';
import { deleteNotesBasedOnStepIds } from '../sqlDatabase/LocalDbComponents/WorkflowsRepository';

export const SocketChangesFunction = async (data, saveFlagForSocketRender) => {
  const netState = await NetInfo.fetch();

  if (!netState.isConnected) {
    return false; // or handle offline case as required
  }
  if (Array.isArray(data) && data[0].tableName !== 'attachment') {
    if(data[0].tableName === 'attachment_link'){
      const linkObjects = data?.[0]?.objects ?? [];
      console.log(
        '[SocketChanges] attachment_link array — count:',
        linkObjects.length,
        'entries:',
        linkObjects.map(o => ({ reference_type: o?.reference_type, reference_id: o?.reference_id, attachment_id: o?.attachment_id })),
      );
      const device_id = useLoginDetailsStore.getState()?.[Strings.DEVICE_ID];
      if(Number(device_id) === data?.[0]?.objects?.[0]?.created_by) {
        return;
      }
    }
    const socketData = await socketInsertBulkObjects(
      data,
      saveFlagForSocketRender,
    );
    return socketData;
  } else {
    let attachments = data[0]?.objects ? data[0]?.objects : [];
    for (let rawAttachment of attachments) {
      // Backend now sends every attachment (image, doc, video, signature) as a signed-URL
      // object — thumbnail_url and attachmentsas — same shape as the login sync response.
      // No more inline base64 (thumbnail_content/content).
      // NOTE: this payload uses attachment_id/filename, not id/file_name like the login
      // sync response — normalize once so every downstream consumer sees a consistent shape.
      const attachment = {
        ...rawAttachment,
        id: rawAttachment.id ?? rawAttachment.attachment_id,
        file_name: rawAttachment.file_name ?? rawAttachment.filename,
      };
      const thumbnailUrl = attachment?.thumbnail_url ?? null;
      const originalUrl = attachment?.attachmentsas ?? attachment?.original_path_url ?? null;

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
        // Show instantly with the signed remote URLs, then cache locally in the background
        // (queueAttachmentsForDownload skips the original download for videos — same as login sync).
        await insertAttachment(
          attachment,
          attachment?.path_url,
          originalUrl,
          thumbnailUrl,
        );
        // Keep the Zustand attachments store (read by screens like WoListAttachments)
        // in sync with the DB — it isn't auto-updated by SQLite writes.
        useWorkOrderListStore.getState().upsertAttachment({
          ...attachment,
          original_path_url: originalUrl,
          thumbnail_url: thumbnailUrl,
        });
        queueAttachmentsForDownload([
          { ...attachment, original_path_url: originalUrl, thumbnail_url: thumbnailUrl },
        ]).catch(() => {});

        if (attachment?.reference_type === notesTagsTypes.work_order_step || attachment?.reference_type === notesTagsTypes.work_order) {
          const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
          getWoStatsBasedOnId(attachment?.work_order_id, { attachment: true });
        }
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
              // Zustand attachmentsById isn't touched by the raw SQLite delete — remove it explicitly
              useWorkOrderListStore.getState().removeAttachmentById(obj.id);
            }
            await saveFlagForSocketRender({flag: true, data});
          }
        },
        error => {},
      );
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

