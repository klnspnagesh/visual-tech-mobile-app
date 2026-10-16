import RNFS from 'react-native-fs';
import NetInfo from '@react-native-community/netinfo';
import { uploadMediaToBlob } from './AttachmentServices';
import { generateUuidGlobal } from './Uuid';
import {
  DeleteAttachmentByIdFromDb,
  DeleteAttachmentLinkFromDb,
  DeleteAttachmentsRecordInTransactionList,
  DeleteAttachmnetById,
  getUnsyncedTransactionDataByClientId,
} from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { MathTruncStringHandler } from '../components/MathTruncHandler';
import { notesTagsTypes } from '../utils/constants';
import {
  clearPendingAvatar,
  getAvatarRows,
  isRemote,
  normalizeAvatarKey,
  notifyAvatarChanged,
  setPendingAvatar,
} from './AvatarAttachmentService';

const isServerId = id => /^\d+(\.0+)?$/.test(String(id ?? ''));

const localPathsOf = row =>
  [row?.file_path, row?.thumbnail_url, row?.original_path_url]
    .filter(p => p && !isRemote(p))
    .map(p => String(p).replace(/^file:\/\//, '').split('?')[0]);

const getContactAvatarRows = contactId => getAvatarRows(notesTagsTypes.contact, contactId);

const discardLocalRows = async rows => {
  for (const row of rows) {
    const id = row?.attachment_id;
    if (id === null || id === undefined) continue;
    await DeleteAttachmentsRecordInTransactionList(id).catch(() => {});
    await DeleteAttachmentByIdFromDb(id).catch(() => {});
    await DeleteAttachmentLinkFromDb(id).catch(() => {});
    useWorkOrderListStore.getState().removeAttachmentById(id);
  }
};

const unlinkPaths = async (paths, keep = new Set()) => {
  for (const p of new Set(paths)) {
    if (keep.has(p)) continue;
    await RNFS.unlink(p).catch(() => {});
  }
};

const carriedServerIdOf = async pendingRows => {
  for (const row of pendingRows) {
    const tx = await getUnsyncedTransactionDataByClientId(row?.attachment_id).catch(() => null);
    if (isServerId(tx?.existing_attachment_id)) return MathTruncStringHandler(tx.existing_attachment_id);
  }
  return null;
};

export const saveContactAvatar = async (contactId, localUri, { fileType, displayName } = {}) => {
  const key = normalizeAvatarKey(contactId);
  if (!key || !localUri) return null;

  setPendingAvatar(notesTagsTypes.contact, key, localUri);
  try {
    return await uploadContactAvatar(key, localUri, { fileType, displayName });
  } finally {
    clearPendingAvatar(notesTagsTypes.contact, key);
  }
};

const uploadContactAvatar = async (key, localUri, { fileType, displayName }) => {
  const previous = await getContactAvatarRows(key);
  const serverRow = previous.find(r => isServerId(r?.attachment_id));
  const pendingRows = previous.filter(r => !isServerId(r?.attachment_id));
  const existingAttachmentId = serverRow
    ? MathTruncStringHandler(serverRow.attachment_id)
    : await carriedServerIdOf(pendingRows);

  await discardLocalRows(pendingRows);

  const result = await uploadMediaToBlob(localUri, {
    reference_id: key,
    reference_type: notesTagsTypes.contact,
    work_order_id: 0,
    uuid_uuid: await generateUuidGlobal(),
    file_type: fileType,
    display_name: displayName,
    existing_attachment_id: existingAttachmentId,
  });

  const current = await getContactAvatarRows(key);
  await unlinkPaths(previous.flatMap(localPathsOf), new Set(current.flatMap(localPathsOf)));
  notifyAvatarChanged(notesTagsTypes.contact, key);
  return result;
};

export const removeContactAvatar = async contactId => {
  const key = normalizeAvatarKey(contactId);
  if (!key) return;

  setPendingAvatar(notesTagsTypes.contact, key, null);
  try {
    await deleteContactAvatar(key);
  } finally {
    clearPendingAvatar(notesTagsTypes.contact, key);
  }
};

const deleteContactAvatar = async key => {
  const rows = await getContactAvatarRows(key);
  const serverIds = rows.filter(r => isServerId(r?.attachment_id)).map(r => MathTruncStringHandler(r.attachment_id));
  const carriedId = await carriedServerIdOf(rows.filter(r => !isServerId(r?.attachment_id)));
  if (carriedId && !serverIds.includes(carriedId)) serverIds.push(carriedId);

  const { isConnected } = await NetInfo.fetch();
  for (const id of serverIds) {
    await DeleteAttachmnetById(isConnected, await generateUuidGlobal(), id).catch(() => {});
  }

  await discardLocalRows(rows);
  await unlinkPaths(rows.flatMap(localPathsOf));
  notifyAvatarChanged(notesTagsTypes.contact, key);
};
