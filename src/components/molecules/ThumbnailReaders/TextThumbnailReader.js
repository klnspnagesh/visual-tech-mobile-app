// Reads the start of a text attachment (.txt, .csv, .html, .eml, ... - see
// TEXT_FORMATS) for its thumbnail.
//
// Only the first few KB are read: a thumbnail shows a handful of lines, and a
// log file can be megabytes. The device copy is used when there is one (most
// attachments are on the device after a sync); otherwise the start of the file
// is fetched from its SAS url with a Range request.

import RNFS from 'react-native-fs';
import ReactNativeBlobUtil from 'react-native-blob-util';
import NetInfo from '@react-native-community/netinfo';
import { localAttachmentPath } from '../../../services/AttachmentServices';
import { isLocalFilePath } from '../../../utils/attachmentIdentity';
import { resolveAttachmentUrl } from '../AttachmentUtils';
import { TEXT_FORMATS, canReadText, decodeText, detectTextFormat, toPreviewLines } from './textPreview';

export { canReadText };

const fileNameOf = item => item?.filename || item?.file_name || item?.attachment_name || '';

const plainPath = path => String(path || '').replace(/^file:\/\//, '');

const localCandidates = item => {
  const id = item?.attachment_id || item?.id;
  return [
    item?.local_file_path,
    item?.local_path,
    isLocalFilePath(item?.original_file_path) ? item.original_file_path : null,
    isLocalFilePath(item?.file_path) ? item.file_path : null,
    isLocalFilePath(item?.path_url) ? item.path_url : null,
    id ? localAttachmentPath(id, fileNameOf(item)) : null,
  ].filter(Boolean);
};

const readLocal = async (item, bytes) => {
  for (const candidate of localCandidates(item)) {
    const path = plainPath(candidate);
    if (await RNFS.exists(path).catch(() => false)) {
      return decodeText(await RNFS.read(path, bytes, 0, 'ascii'));
    }
  }
  return null;
};

const readRemote = async (item, bytes) => {
  const url = await resolveAttachmentUrl(item);
  if (!url) return null;
  const res = await ReactNativeBlobUtil.fetch('GET', url, {
    Range: `bytes=0-${bytes - 1}`,
  });
  const status = res.info()?.status;
  if (status !== 200 && status !== 206) return null;
  // A server that ignores Range sends the whole file; keep the start.
  const body = String(res.text() || '').slice(0, bytes);
  return res.info()?.rnfbEncode === 'base64' ? decodeText(body) : body;
};

export const readTextPreview = async item => {
  const format = detectTextFormat(item) || 'txt';
  const { bytes, badge, color } = TEXT_FORMATS[format];
  const raw =
    (await readLocal(item, bytes).catch(() => null)) ?? (await readRemote(item, bytes).catch(() => null));
  if (raw == null) {
    const network = await NetInfo.fetch();
    if (!(network.isConnected && network.isInternetReachable)) {
      throw new Error('Attachment text could not be read while offline');
    }
    return null;
  }
  const lines = toPreviewLines(raw, 14, format);
  return lines ? { kind: 'text', lines, badge, badgeColor: color } : null;
};
