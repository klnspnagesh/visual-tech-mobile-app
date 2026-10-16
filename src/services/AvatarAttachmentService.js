import { EventRegister } from 'react-native-event-listeners';
import { getAttachmentsByReferenceIdAndType } from '../sqlDatabase/LocalDbComponents/DbAttachments';

export const AVATAR_CHANGED = 'AVATAR_CHANGED';

export const normalizeAvatarKey = referenceId =>
  referenceId === null || referenceId === undefined || referenceId === ''
    ? null
    : String(referenceId).replace(/\.0+$/, '');

export const byNewest = (a, b) => new Date(b?.created_date) - new Date(a?.created_date);

export const isRemote = value => /^https?:/i.test(String(value));

const toImageUri = value => {
  const clean = String(value).split('?v=')[0];
  return /^(file|content|https?):/i.test(clean) ? clean : `file://${clean}`;
};

const pendingAvatars = new Map();

const pendingAvatarKey = (referenceType, referenceId) =>
  `${Number(referenceType)}|${normalizeAvatarKey(referenceId)}`;

export const getPendingAvatar = (referenceType, referenceId) =>
  pendingAvatars.get(pendingAvatarKey(referenceType, referenceId));

export const setPendingAvatar = (referenceType, referenceId, uri) => {
  pendingAvatars.set(pendingAvatarKey(referenceType, referenceId), { uri: uri || null });
  notifyAvatarChanged(referenceType, referenceId);
};

export const clearPendingAvatar = (referenceType, referenceId) => {
  if (pendingAvatars.delete(pendingAvatarKey(referenceType, referenceId))) {
    notifyAvatarChanged(referenceType, referenceId);
  }
};

export const notifyAvatarChanged = (referenceType, referenceId) =>
  EventRegister.emit(AVATAR_CHANGED, {
    referenceType: Number(referenceType),
    referenceId: normalizeAvatarKey(referenceId),
  });

export const avatarUri = row => {
  if (!row) return null;
  const localOriginal =
    row.local_file_path || (row.file_path && !isRemote(row.file_path) ? row.file_path : null);
  const candidate =
    localOriginal || row.thumbnail_url || row.original_path_url || row.attachmentsas || row.path_url;
  return candidate ? toImageUri(candidate) : null;
};

export const findStoreAvatar = (attachmentsById, referenceType, referenceKey) => {
  if (!referenceKey || !attachmentsById) return null;
  const matches = Object.values(attachmentsById).filter(
    att =>
      Number(att?.reference_type) === Number(referenceType) &&
      normalizeAvatarKey(att?.reference_id) === referenceKey,
  );
  return matches.sort(byNewest)[0] ?? null;
};

export const getAvatarRows = async (referenceType, referenceId) => {
  const key = normalizeAvatarKey(referenceId);
  if (!key) return [];
  const rows = await getAttachmentsByReferenceIdAndType(key, referenceType).catch(() => []);
  return [...(rows || [])].sort(byNewest);
};
