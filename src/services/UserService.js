import RNFS from 'react-native-fs';
import Environment from '../config/Environment';
import { getToken, useLoginDetailsStore } from '../store/globalStore';
import { setUserThemeColors, themeColorsClearCount } from '../store/themeColorStore';
import { userColorsFromSettingData } from '../theme/themeColors';
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE, notesTagsTypes } from '../utils/constants';
import Strings from '../utils/Strings';
import { getAttachmentsByReferenceIdAndType } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { uploadMediaToBlob, getFileTimestamp } from './AttachmentServices';
import { storeLocalDeviceAttachments } from './LocalDeviceStorage';
import { generateUuidGlobal } from './Uuid';

export const getUserSettingAsync = async () => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const user_id = useLoginDetailsStore.getState()?.[Strings.USER_ID];
  try {
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/usersetting/fetch?sponsor_id=${sponsor_id}&user_id=${user_id}`,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
      },
    );
    if (!response.ok) throw new Error('Failed to fetch user setting');
    const resJson = await response.json();
    console.log('User setting fetched successfully:', resJson);
    return resJson;
  } catch (error) {
    throw error;
  }
};



const isNoSettingRow = resp => resp?.success === false && /no setting found/i.test(resp?.reason || '');

// usersetting/fetch gave an answer to trust: the user's row, or none at all.
// Anything else (token expired, an error) says nothing about their colours.
export const userSettingAnswered = resp => resp?.success === true || isNoSettingRow(resp);

// The user's colours as the server has them now, applied to the app. Login is
// the only other place they are read, and a PIN unlock or relaunch does not
// log in again, so a change saved from web would otherwise wait for the next
// full sign-in. A failed fetch (offline) leaves the colours as they were.
export const syncUserThemeColorsAsync = async () => {
  const clears = themeColorsClearCount();
  const resp = await getUserSettingAsync().catch(() => null);
  // Logged out while the fetch was in flight: don't bring the colours back.
  if (themeColorsClearCount() !== clears) return null;
  if (!userSettingAnswered(resp)) return null;
  const userColors = userColorsFromSettingData(isNoSettingRow(resp) ? null : (resp?.data ?? resp)?.setting_data);
  setUserThemeColors(userColors);
  return userColors;
};

export const getUserSetupAsync = async () => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const user_id = useLoginDetailsStore.getState()?.[Strings.USER_ID];
  const response = await fetch(
    Environment.middleWareUrl + `/Maintenance/user/setup/fetch?sponsorId=${sponsor_id}`,
    {
      method: APIMETHODS.GET,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `${BEARER_VALUE} ${getToken()}`,
      },
    },
  );
  if (!response.ok) throw new Error('Failed to fetch user setup');
  const resJson = await response.json();
  const users = Array.isArray(resJson?.data) ? resJson.data : [];
  return users.find(user => String(user?.user_id) === String(user_id)) ?? null;
};

const postJson = async (url, payload, fallbackMessage) => {
  const response = await fetch(url, {
    method: APIMETHODS.POST,
    headers: {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${getToken()}`,
    },
    body: JSON.stringify(payload),
  });
  const resJson = await response.json().catch(() => null);
  if (!response.ok || resJson?.success === false) {
    throw new Error(resJson?.message || resJson?.reason || fallbackMessage);
  }
  return resJson;
};

// Details tab save - the user record itself.
export const saveUserSetupAsync = payload =>
  postJson(Environment.ninePackUrl + '/maintenance/user/setup', payload, 'Unable to save user');

// Schedule tab save - setting_data holds one key per section (currently "schedule").
export const saveUserSettingAsync = (payload, fallbackMessage = 'Unable to save schedule') =>
  postJson(Environment.middleWareUrl + '/Maintenance/usersetting/add', payload, fallbackMessage);

// setting_data as fetched: an object, web's [object], or a JSON string of either.
const settingDataObject = raw => {
  let value = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      value = null;
    }
  }
  if (Array.isArray(value)) value = value[0];
  return value && typeof value === 'object' ? value : {};
};

// usersetting/add replaces the whole setting_data blob (schedule, colors and the
// web's tables/display/tutorials...), so a section save merges into what the
// server has - same as the web's UserSettingMerge. No row yet starts from {};
// any other failed fetch stops the save rather than wiping the other sections.
export const mergeUserSettingAsync = async (payload, fallbackMessage) => {
  const current = await getUserSettingAsync();
  const hasRow = current?.success === true;
  const noRow = current?.success === false && /no setting found/i.test(current?.reason || '');
  if (!hasRow && !noRow) {
    throw new Error(current?.reason || current?.message || fallbackMessage);
  }
  return saveUserSettingAsync(
    {
      ...payload,
      setting_data: {
        ...settingDataObject(hasRow ? current?.data?.setting_data : null),
        ...(payload?.setting_data || {}),
      },
    },
    fallbackMessage,
  );
};

// Profile signature and image - attachments (reference_type user, reference_id
// user_id), same as the web. Both share the reference type, so the file name
// prefix (also the web's) tells them apart.
export const USER_SIGNATURE_PREFIX = 'user_signature_';
export const USER_IMAGE_PREFIX = 'user_image_';

// Latest profile row with this prefix in the local DB, a pending offline save included.
export const getLocalUserAttachmentAsync = async (userId, prefix) => {
  const rows = await getAttachmentsByReferenceIdAndType(userId, notesTagsTypes.user).catch(() => []);
  return [...(rows || [])]
    .filter(row => String(row?.file_name ?? '').startsWith(prefix))
    .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))[0] || null;
};

// Same flow as WoSignatureService's saveWoSignature: uploadMediaToBlob - online
// it uploads, registers and writes the attachment/link rows; offline it writes a
// pending row and queues the upload.
const uploadUserAttachment = async ({ userId, prefix, fileType, localPath, fileName, existingAttachmentId }) => {
  const previous = await getLocalUserAttachmentAsync(userId, prefix);

  // Only a real numeric server id updates that record in place - an unsynced
  // row's id is a temporary uuid the server doesn't know.
  const isServerId = /^\d+$/.test(String(existingAttachmentId ?? ''));
  const result = await uploadMediaToBlob(localPath, {
    reference_id: userId,
    reference_type: notesTagsTypes.user,
    work_order_id: 0,
    uuid_uuid: await generateUuidGlobal(),
    file_type: fileType,
    file_name: fileName,
    existing_attachment_id: isServerId ? existingAttachmentId : null,
  });

  // The previous file's cached copy would otherwise stay on the device.
  // Skipped while that row is still pending (local path_url): its queued
  // upload reads that file.
  const oldPath = previous?.original_path_url;
  if (oldPath && !previous.local_file_path && !oldPath.startsWith('http')) {
    await RNFS.unlink(oldPath.startsWith('file://') ? oldPath.slice(7) : oldPath).catch(() => {});
  }
  return result;
};

// The drawn PNG is written to device storage first, then uploaded.
export const saveUserSignatureAsync = async ({ userId, signatureData, existingAttachmentId }) => {
  const fileName = `${USER_SIGNATURE_PREFIX}${userId}_${getFileTimestamp()}.png`;
  const localPath = await storeLocalDeviceAttachments('original_' + fileName, signatureData.split(',')[1]);
  return uploadUserAttachment({
    userId,
    prefix: USER_SIGNATURE_PREFIX,
    fileType: 'Signature',
    localPath,
    fileName,
    existingAttachmentId,
  });
};

// localUri: the picked/captured photo (file://...).
export const saveUserImageAsync = async ({ userId, localUri, existingAttachmentId }) => {
  const ext = /\.([a-z0-9]+)$/i.exec(localUri.split('?')[0])?.[1]?.toLowerCase() || 'jpg';
  const fileName = `${USER_IMAGE_PREFIX}${userId}_${getFileTimestamp()}.${ext}`;
  return uploadUserAttachment({
    userId,
    prefix: USER_IMAGE_PREFIX,
    fileType: 'Image',
    localPath: localUri,
    fileName,
    existingAttachmentId,
  });
};

export const getUserDetailsAsync = async () => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const user_id = useLoginDetailsStore.getState()?.[Strings.USER_ID];
  try {
    const response = await fetch(
      Environment.middleWareUrl + `/Maintenance/get/user?userid=${user_id}&sponsorId=${sponsor_id}`,
      {
        method: APIMETHODS.GET,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `${BEARER_VALUE} ${getToken()}`,
        },
      },
    );
    if (!response.ok) throw new Error('Failed to fetch user setting');
    const resJson = await response.json();
    console.log('User setting fetched successfully:', resJson);
    return resJson;
  } catch (error) {
    throw error;
  }
};
