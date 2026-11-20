import RNFS from 'react-native-fs';
import NetInfo from '@react-native-community/netinfo';
import db from '../../../sqlDatabase/SqliteMainDb';
import { idVariants } from '../../../components/MathTruncHandler';
import { notesTagsTypes } from '../../../utils/constants';
import { resolveAttachmentDownloadUrl } from '../../../services/AttachmentServices';
import { downloadAttachmentToCache, toLocalFileName } from '../../../services/LocalDeviceStorage';

// The step's form PDF is edited at ninepack/<name> on the device that edits it
// (View Form, signatures). Other devices get that edit as the step's PDF
// attachment, cached as ninepack/<id>_<name>, so their ninepack/<name> is missing
// or older and View Form rebuilt the form from the blank copy, dropping what was
// drawn on it (and then re-uploaded that blank over the attachment).

const STEP_ATTACHMENTS_QUERY =
  'SELECT id, file_name, original_path_url, path_url FROM attachment WHERE reference_type = ? AND reference_id IN (?, ?)';

const queryRows = (query, params) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        query,
        params,
        (_, res) => resolve(res.rows.raw()),
        () => resolve([]),
      );
    });
  });

const isLocalPath = value =>
  typeof value === 'string' && (value.startsWith('file://') || (value.startsWith('/') && !value.startsWith('//')));

const toPath = value => (value.startsWith('file://') ? value.slice(7) : value);

// The form file name an attachment is saved as, built the way resolvePdfFileName builds it.
export const formPdfFileName = name => {
  if (!name) return null;
  let fileName = String(name);
  if (!fileName.toLowerCase().endsWith('.pdf')) {
    fileName = `${fileName}.pdf`;
  }
  return toLocalFileName(fileName);
};

// Modified time (ms) of a non-empty file, or null when there is none.
const modifiedTime = async path => {
  try {
    const stat = await RNFS.stat(path);
    if (!(Number(stat?.size) > 0)) return null;
    return new Date(stat.mtime).getTime() || 0;
  } catch {
    return null;
  }
};

// Newest copy of the attachment already on this device.
const findLocalCopy = async (attachments, filePath) => {
  let source = null;
  for (const attachment of attachments) {
    for (const value of [attachment?.original_path_url, attachment?.file_path, attachment?.path_url]) {
      if (!isLocalPath(value)) continue;
      const path = toPath(value);
      if (path === filePath) continue;
      const mtime = await modifiedTime(path);
      if (mtime != null && (!source || mtime > source.mtime)) {
        source = { path, mtime };
      }
    }
  }
  return source;
};

// Online only: downloads the attachment. Any failure leaves the caller's flow as it was.
const downloadCopy = async (attachments, fileName) => {
  const attachment = attachments.find(resolveAttachmentDownloadUrl);
  if (!attachment) return null;
  try {
    const { isConnected } = await NetInfo.fetch();
    if (!isConnected) return null;
    const [attachmentId] = idVariants(attachment.id ?? attachment.attachment_id);
    const path = await downloadAttachmentToCache(
      resolveAttachmentDownloadUrl(attachment),
      fileName,
      attachmentId,
    );
    const mtime = await modifiedTime(path);
    return mtime != null ? { path, mtime } : null;
  } catch (error) {
    console.warn('[ViewForm] could not download the step form attachment', error?.message || String(error));
    return null;
  }
};

/**
 * Brings the step's form file at `filePath` up to date with the step's PDF
 * attachment named `fileName`, when this device holds a newer copy of that
 * attachment (synced from another device) than the file itself. A file edited
 * here after the attachment arrived is newer and is left alone, so a save that
 * hasn't uploaded yet is never overwritten.
 *
 * @returns {Promise<boolean>} true when the file was replaced
 */
export const syncFormPdfFromStepAttachment = async (step, fileName, filePath) => {
  try {
    const stepId = step?.workorder_step_id;
    if (!stepId || !fileName || !filePath) return false;

    const isFormAttachment = name => formPdfFileName(name) === fileName;
    const rows = (
      await queryRows(STEP_ATTACHMENTS_QUERY, [notesTagsTypes.work_order_step, ...idVariants(stepId)])
    ).filter(row => isFormAttachment(row?.file_name));
    const listed = (step?.attachment_list ?? []).filter(attachment =>
      isFormAttachment(attachment?.attachment_name || attachment?.filename || attachment?.file_name),
    );
    const attachments = [...rows, ...listed];
    if (attachments.length === 0) return false;

    const source =
      (await findLocalCopy(attachments, filePath)) ?? (await downloadCopy(attachments, fileName));
    if (!source || source.path === filePath) return false;

    const fileMtime = await modifiedTime(filePath);
    if (fileMtime != null && fileMtime >= source.mtime) return false;

    // Copy beside the file first, so a failed copy leaves the file as it was.
    const stagingPath = `${filePath}.sync`;
    await RNFS.unlink(stagingPath).catch(() => {});
    await RNFS.copyFile(source.path, stagingPath);
    await RNFS.unlink(filePath).catch(() => {});
    await RNFS.moveFile(stagingPath, filePath);
    return true;
  } catch (error) {
    console.warn('[ViewForm] could not refresh the form from the step attachment', error?.message || String(error));
    return false;
  }
};
