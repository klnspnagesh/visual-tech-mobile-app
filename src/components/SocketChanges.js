import {storeLocalDeviceAttachments} from '../services/LocalDeviceStorage';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import insertOrReplaceBulkObjects from '../sqlDatabase/DownloadWoData';
import {insertAttachment, updateSignatureAttachment} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import socketInsertBulkObjects from '../sqlDatabase/SocketDBComponents/SocketDownloadDb';
import db from '../sqlDatabase/SqliteMainDb';
import NetInfo from '@react-native-community/netinfo';
import {notesTagsTypes, PREFERENCES} from '../utils/constants';
import Strings from '../utils/Strings';
import { getAttachCountBasedOnReferenceId } from '../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { isVideo } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import { useLoginDetailsStore } from '../store/globalStore';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { getAttachmentSasUrlByPathUrl } from '../services/AttachmentServices';
import { deleteNotesBasedOnStepIds } from '../sqlDatabase/LocalDbComponents/WorkflowsRepository';

export const SocketChangesFunction = async (data, saveFlagForSocketRender) => {
  const netState = await NetInfo.fetch();

  if (!netState.isConnected) {
    return false; // or handle offline case as required
  }
  if (Array.isArray(data) && data[0].tableName !== 'attachment') {
    if(data[0].tableName === 'attachment_link'){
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
    for (let attachment of attachments) {
      const localfileattachmentsthumbnail = await storeLocalDeviceAttachments(
        attachment.filename,
        attachment.thumbnail_content,
      );
      const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
        attachment?.filename?.includes('original') ? attachment?.filename : 'original_' + attachment.filename,
        attachment.content,
      );

      if(attachment?.file_type === 'Signature' && data[0]?.operation === 'UPDATE'){
        const items = await getAttachCountBasedOnReferenceId(attachment?.reference_id);
        const signatureAttachment = items?.find(i => i?.file_type?.includes('Signature'))
        if (signatureAttachment) {
          attachment = {
            ...attachment,
             file_path: localfileattachmentsthumbnail,
             original_file_path: localfileattachmentsoriginal
          }
            await updateSignatureAttachment(attachment, signatureAttachment);
        }
      }else{
        if (isVideo(attachment?.file_type)) {
          const sasUrl = await getAttachmentSasUrlByPathUrl(attachment?.path_url, attachment?.attachment_id);
          if(!sasUrl) continue;
          await insertAttachment(
            attachment,
            attachment?.path_url,
            sasUrl,
          );
        } else {
          await insertAttachment(
            attachment,
            localfileattachmentsthumbnail,
            localfileattachmentsoriginal,
          );
        }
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

