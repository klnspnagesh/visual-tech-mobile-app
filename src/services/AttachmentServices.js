
import { AppState, NativeModules } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Environment from "../config/Environment";
import { APIMETHODS, FULL_UPLOAD_TIMEOUT_MS, imagequality, notesTagsTypes, tableName, transactionType } from "../utils/constants";
import { Video, createVideoThumbnail } from 'react-native-compressor';
import ImageResizer from 'react-native-image-resizer';
import { Image, Platform } from 'react-native';
import { generateUuidGlobal } from './Uuid';
import { checkForExistedTransaction, getTransactionIdFun, insertTransactionFromObject, priorityValc, UpdateReqBodyInTransactionBasedOnClientId } from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import { DeleteTransactionTransactionUploader, UpdateTransactionFun } from './DbInteractor';
import { EventRegister } from 'react-native-event-listeners';
import db from '../sqlDatabase/SqliteMainDb';
import { addTransactionInUUID, UpdateTransactionIdInUUID, UpdateTransactionInUUID } from './uuidOperations';
import NetInfo from '@react-native-community/netinfo';
import { getCustomerIdByWOId } from '../sqlDatabase/LocalDbComponents/DbCustomer';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import { MathTruncHandler, MathTruncStringHandler } from '../components/MathTruncHandler';
import { useLoginDetailsStore } from '../store/globalStore';
import RNFS from 'react-native-fs';
import { insertAttachment, insertAttachmentLink, insertOrUpdateAttachment, updateAttachment, updateAttachmentByUuid, updateAttachmentLinkByAttachmentId, updateAttachmentLink, batchInsertAttachments, batchInsertAttachmentLinks, updateAttachmentUrlsById, attachmentIdMatchVariants, attachmentIdPlaceholders, dedupeAttachmentRows, DeleteAttachmentByIdFromDb, DeleteAttachmentLinkFromDb, deleteAttachmentsMissingFromServer } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import moment from 'moment';
import { saveLoginTimeStampAsync } from './LocalStorage';
import { getFormattedDate } from './AuthService';
import { downloadAttachmentToCache, downloadThumbnailAttachmentToCache } from './LocalDeviceStorage';
import Strings from '../utils/Strings';
import { fetchEquipmentDetails } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { unwrapDoubleEncodedSasUrl, normalizeId } from '../components/molecules/AttachmentUtils';
import useAttachmentDownloadStore from '../store/AttachmentDownloadStore';
import { notifyAvatarChanged } from './AvatarAttachmentService';
let RNBackgroundDownloader = null;
try {
  const module = require('@kesha-antonov/react-native-background-downloader');
  RNBackgroundDownloader = module.default || module;

  // Try setConfig to enable proper error handling and logging
  if (typeof RNBackgroundDownloader.setConfig === 'function') {
    try {
      RNBackgroundDownloader.setConfig({
        isLogsEnabled: false,
        maxConcurrentDownloads: 5,
        allowedInMetered: true,
        allowedInRoaming: true,
        showNotificationsEnabled: false,
        showCompletionNotification: false,
        showCancelAction: false,
      });
    } catch (err) {
      // setConfig error
    }
  }


} catch (e) {
  // RNBackgroundDownloader load failed
}
import { ninePackApi, middlewareApi } from './ApiClient';


const uploadsInFlight = new Map();
const UPLOAD_IN_FLIGHT_TTL_MS = 5 * 60 * 1000;

const uploadInFlightKey = (referenceType, referenceId) => {
  const id = normalizeId(referenceId);
  if (referenceType == null || id == null) return null;
  return `${referenceType}:${id}`;
};

const markUploadInFlight = (referenceType, referenceId) => {
  const key = uploadInFlightKey(referenceType, referenceId);
  if (!key) return null;
  const entry = uploadsInFlight.get(key);
  uploadsInFlight.set(key, {
    count: (entry?.count ?? 0) + 1,
    expiresAt: Date.now() + UPLOAD_IN_FLIGHT_TTL_MS,
  });
  return key;
};

const clearUploadInFlight = key => {
  if (!key) return;
  const entry = uploadsInFlight.get(key);
  if (!entry) return;
  if (entry.count <= 1) uploadsInFlight.delete(key);
  else uploadsInFlight.set(key, { ...entry, count: entry.count - 1 });
};

/**
 * The uploader's .then() — which swaps the placeholder for the server row — runs a
 * microtask AFTER the upload function returns, so clearing the flag immediately would
 * reopen the window. Holding it briefly lets that swap land first; after it, the
 * socket's own id check takes over. An echo arriving inside the grace period is not
 * lost, since the row is already in SQLite and shows on the next DB-backed render.
 */
const UPLOAD_IN_FLIGHT_GRACE_MS = 1500;
const clearUploadInFlightSoon = key => {
  if (!key) return;
  setTimeout(() => clearUploadInFlight(key), UPLOAD_IN_FLIGHT_GRACE_MS);
};

export const isUploadInFlight = (referenceType, referenceId) => {
  const key = uploadInFlightKey(referenceType, referenceId);
  if (!key) return false;
  const entry = uploadsInFlight.get(key);
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) {
    uploadsInFlight.delete(key);
    return false;
  }
  return true;
};

const recentLocalEdits = new Map();
const RECENT_LOCAL_EDIT_TTL_MS = 2 * 60 * 1000;

const markRecentLocalEdit = attachmentId => {
  const key = normalizeId(attachmentId);
  if (key != null) recentLocalEdits.set(key, Date.now() + RECENT_LOCAL_EDIT_TTL_MS);
};

export const isRecentLocalEdit = attachmentId => {
  const key = normalizeId(attachmentId);
  const expiresAt = key == null ? null : recentLocalEdits.get(key);
  if (!expiresAt) return false;
  if (expiresAt <= Date.now()) {
    recentLocalEdits.delete(key);
    return false;
  }
  return true;
};

const renamesInFlight = new Map();
const RENAME_IN_FLIGHT_TTL_MS = 2 * 60 * 1000;
const RENAME_IN_FLIGHT_GRACE_MS = 10 * 1000;

const markRenameInFlight = attachmentId => {
  const key = normalizeId(attachmentId);
  if (key == null) return null;
  renamesInFlight.set(key, { expiresAt: Date.now() + RENAME_IN_FLIGHT_TTL_MS });
  return key;
};

const clearRenameInFlightSoon = key => {
  if (key == null) return;
  renamesInFlight.set(key, { expiresAt: Date.now() + RENAME_IN_FLIGHT_GRACE_MS });
};

export const isRenameInFlight = attachmentId => {
  const key = normalizeId(attachmentId);
  if (key == null) return false;
  const entry = renamesInFlight.get(key);
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) {
    renamesInFlight.delete(key);
    return false;
  }
  return true;
};

// Strip only NTFS-illegal chars — preserve spaces so the display name reads naturally.
// Do NOT replace spaces with underscores; underscores are reserved for the _N incremental suffix.
export const sanitizeDisplayName = name => {
  if (!name) return '';
  return String(name)
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/[ .]+$/, '')
    .trim()
    .slice(0, 60);
};

export const ninepackSafeName = (fileName, fallback = 'attachment') => {
  const raw = String(fileName || fallback);
  const ext = raw.match(/\.[A-Za-z0-9]{1,6}$/)?.[0] ?? '';
  const base = ext ? raw.slice(0, -ext.length) : raw;
  return `${sanitizeDisplayName(base) || fallback}${ext}`;
};


const downloadRetryAttempts = new Map();
const MAX_DOWNLOAD_RETRIES = 3;

export const reconcileCachedAttachments = async () => {
  const isLocal = v =>
    typeof v === 'string' && (v.startsWith('file://') || (v.startsWith('/') && !v.startsWith('//')));

  const rows = await new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT id, file_name, original_path_url, thumbnail_url FROM attachment',
        [],
        (_, results) => {
          const out = [];
          for (let i = 0; i < results.rows.length; i++) out.push(results.rows.item(i));
          resolve(out);
        },
        () => resolve([]),
      );
    });
  });

  let originalsRecorded = 0;
  let thumbnailsRecorded = 0;
  const stillMissing = [];

  for (const row of rows) {
    if (row?.id == null) continue;

    if (!isLocal(row.original_path_url)) {
      const candidate = localAttachmentPath(row.id, row.file_name);
      if (await RNFS.exists(candidate).catch(() => false)) {
        await updateAttachmentLocalPath(row.id, candidate);
        originalsRecorded++;
      } else if (typeof row.original_path_url === 'string' && row.original_path_url.startsWith('http')) {

        stillMissing.push(row);
      }
    }

    if (!isLocal(row.thumbnail_url) && row.thumbnail_url) {
      const candidate = localThumbnailPath(row.id, row.file_name);
      const legacy = legacyThumbnailPath(row.id, row.file_name);
      let hasCandidate = await RNFS.exists(candidate).catch(() => false);
      if (!hasCandidate && legacy !== candidate && await RNFS.exists(legacy).catch(() => false)) {
        try {
          await RNFS.moveFile(legacy, candidate);
          hasCandidate = true;
        } catch (e) {}
      }
      if (hasCandidate) {
        await updateAttachmentThumbnailPath(row.id, candidate);
        thumbnailsRecorded++;
      }
    } else if (isLocal(row.thumbnail_url)) {
      const legacy = legacyThumbnailPath(row.id, row.file_name);
      const expected = localThumbnailPath(row.id, row.file_name);
      if (legacy !== expected && row.thumbnail_url.replace(/^file:\/\//, '') === legacy) {
        try {
          if (!(await RNFS.exists(expected))) await RNFS.moveFile(legacy, expected);
          await updateAttachmentThumbnailPath(row.id, expected);
          thumbnailsRecorded++;
        } catch (e) {}
      }
    }

    if (isLocal(row.thumbnail_url)) {
      const current = row.thumbnail_url.replace(/^file:\/\//, '');
      const baseName = current.slice(current.lastIndexOf('/') + 1);
      if (current.includes('/ninepack/') && baseName.includes('_thumb_') && !IMAGE_FILE_EXT_RE.test(baseName)) {
        const target = `${current}.jpg`;
        try {
          const hasTarget = await RNFS.exists(target).catch(() => false);
          const hasCurrent = await RNFS.exists(current).catch(() => false);
          if (!hasTarget && hasCurrent) {
            await RNFS.moveFile(current, target);
          } else if (hasTarget && hasCurrent) {
            await RNFS.unlink(current).catch(() => {});
          }
          if (hasTarget || hasCurrent) {
            await updateAttachmentThumbnailPath(
              row.id,
              row.thumbnail_url.startsWith('file://') ? `file://${target}` : target,
            );
            thumbnailsRecorded++;
          }
        } catch (e) {}
      }
    }
  }


  const retryable = stillMissing.filter(row => {
    const key = normalizeId(row.id);
    const attempts = downloadRetryAttempts.get(key) ?? 0;
    if (attempts >= MAX_DOWNLOAD_RETRIES) return false;
    downloadRetryAttempts.set(key, attempts + 1);
    return true;
  });

  if (retryable.length > 0) {
    cacheAttachmentsLocally(retryable).catch(err =>
      console.warn('[AttachmentCache] retry queue failed', err?.message || String(err)),
    );
  }

  return {
    scanned: rows.length,
    originalsRecorded,
    thumbnailsRecorded,
    stillMissing: stillMissing.length,
    reQueued: retryable.length,
  };
};

/**
 * Run reconcileCachedAttachments at startup and whenever the app returns to the
 * foreground.
 *
 * The foreground pass is the important one: a video download typically finishes
 * while the user is elsewhere (that is the whole point of a background
 * downloader), and that is exactly when its completion callback is most likely to
 * be lost. Reconciling on return means the row is pointing at the local file by
 * the time the user can tap the attachment.
 */
let reconcileSubscription = null;
export const startAttachmentCacheReconciler = () => {
  if (reconcileSubscription) return;

  const run = trigger =>
    reconcileCachedAttachments().catch(err =>
      console.warn(`[AttachmentCache] reconcile (${trigger}) failed`, err?.message || String(err)),
    );

  reconcileSubscription = AppState.addEventListener('change', state => {
    if (state === 'active') run('foreground');
  });

  // Startup pass, delayed so the DB is open.
  setTimeout(() => run('startup'), 5000);
};


export const cacheAttachmentsLocally = async attachments => {
  const list = Array.isArray(attachments) ? attachments : [attachments];
  if (list.length === 0) return;

  const enriched = list.filter(Boolean).map(attachment => ({
    ...attachment,
    original_path_url: unwrapDoubleEncodedSasUrl(
      attachment?.attachmentsas ?? attachment?.original_path_url ?? null,
    ) ?? attachment?.original_path_url,
  }));

  return queueAttachmentsForDownload(enriched);
};

const ensureUploadedAttachmentCached = async ({
  attachmentRecord,
  sasUrl,
  thumbnailUrl,
  fileName,
  sourceUri,
  moveSource = false,
  cacheId = null,
}) => {
  const attachmentId = attachmentRecord?.attachment_id;
  if (!attachmentId) {
    console.warn('[AttachmentCache] upload returned no attachment_id — cannot cache', {
      fileName,
    });
    return null;
  }


  const idForCache = cacheId ?? attachmentId;

  const localPath = await cacheUploadedAttachmentLocally({
    attachmentId: idForCache,
    fileName,
    sourceUri,
    moveSource,
    forceOverwrite: cacheId != null,
  });

  if (!localPath) {
    console.warn(
      '[AttachmentCache] could not copy the uploaded file — falling back to a background download',
      { attachmentId, fileName, sourceUri },
    );
  }

  // Always run the attachment through the normal queue afterwards. It is
  // idempotent and does two jobs here:
  //   - the ORIGINAL: skipped (and its local path re-recorded) when the copy
  //     above succeeded, downloaded from `attachmentsas` when it did not;
  //   - the THUMBNAIL: the upload path never had a local copy of it, so without
  //     this an uploaded image's grid thumbnail stayed remote and broke offline
  //     even though its original was cached.
  cacheAttachmentsLocally(
    [
      {
        ...attachmentRecord,
        id: idForCache,
        file_name: fileName,
        filename: fileName,
        attachmentsas: sasUrl,
        original_path_url: localPath || sasUrl,
        thumbnail_url: thumbnailUrl ?? attachmentRecord?.thumbnail_url ?? null,
      },
    ],
  ).catch(err =>
    console.warn('[AttachmentCache] post-upload cache request failed', err?.message || String(err)),
  );

  return localPath;
};

/**
 * Canonical on-device location for an attachment's ORIGINAL file.
 *
 * Upload and background download both write here, so a file cached by one path is
 * recognised by the other — queueAttachmentsForDownload skips the network entirely
 * when this path already exists, which is what makes "cache on upload" and "cache
 * on sync" two halves of one mechanism instead of two competing ones.
 */
export const localAttachmentPath = (attachmentId, fileName) => {
  const raw = String(fileName || `attachment_${attachmentId}`);

  // Sanitize the BASE name and re-attach the extension. sanitizeDisplayName
  // truncates at 60 chars, which on a long file name would otherwise eat the
  // extension — survivable for an image, but a local .mp4 that lost its suffix
  // is a video AVFoundation may refuse to open.
  const extMatch = raw.match(/\.[A-Za-z0-9]{1,6}$/);
  const ext = extMatch ? extMatch[0].toLowerCase() : '';
  const base = ext ? raw.slice(0, -ext.length) : raw;
  const safeBase = sanitizeDisplayName(base) || `attachment_${attachmentId}`;

  return `${RNFS.DocumentDirectoryPath}/${attachmentId}_${safeBase}${ext}`;
};

/**
 * Canonical on-device location for an attachment's THUMBNAIL.
 *
 * Deliberately keeps the original's full name (extension included), because that
 * is the shape already written to disk by earlier builds — changing it would
 * orphan every thumbnail currently cached. It is shared with
 * reconcileCachedAttachments so the download queue and the reconciler can never
 * disagree about where a thumbnail lives.
 */
export const localThumbnailPath = (attachmentId, fileName) => {
  const raw = fileName || `attachment_${attachmentId}`;
  return `${RNFS.DocumentDirectoryPath}/${attachmentId}_thumb_${thumbnailFileName(
    sanitizeDisplayName(raw),
    raw,
  )}`;
};

const legacyThumbnailPath = (attachmentId, fileName) =>
  `${RNFS.DocumentDirectoryPath}/${attachmentId}_thumb_${sanitizeDisplayName(
    fileName || `attachment_${attachmentId}`,
  )}`;

const IMAGE_FILE_EXT_RE = /\.(jpe?g|png|gif|webp|heic|heif|bmp)$/i;

export const thumbnailFileName = (name, originalName = name) =>
  IMAGE_FILE_EXT_RE.test(String(originalName)) ? name : `${name}.jpg`;

export const ninepackThumbName = (attachmentId, fileName) => {
  const safe = ninepackSafeName(fileName, `attachment_${attachmentId}`);
  return `${attachmentId}_thumb_${thumbnailFileName(safe)}`;
};

const createLocalVideoThumbnail = async (videoPath, attachmentId, fileName) => {
  try {
    const source = videoPath.startsWith('file://') ? videoPath : `file://${videoPath}`;
    const { path } = await createVideoThumbnail(source, { quality: 0.6 });
    if (!path) return null;
    const destination = localThumbnailPath(attachmentId, fileName);
    if (await RNFS.exists(destination)) await RNFS.unlink(destination);
    await RNFS.moveFile(path.replace(/^file:\/\//, ''), destination);
    return destination;
  } catch (e) {
    return null;
  }
};

// iOS picker/keepLocalCopy URIs are percent-encoded (`My%20File.pdf`); once the
// file:// scheme is stripped, PDFKit reads `%20` literally and can't open the file.
const toFileSystemPath = async uri => {
  const raw = uri.replace(/^file:\/\//, '');
  if (await RNFS.exists(raw)) return raw;
  try {
    return decodeURIComponent(raw);
  } catch (e) {
    return raw;
  }
};

const createLocalPdfThumbnail = async (pdfPath, attachmentId, fileName) => {
  if (!NativeModules.PdfThumbnail?.generate) {
    console.warn('[AttachmentServices] PdfThumbnail native module missing — rebuild the native app');
    return null;
  }
  try {
    const destination = localThumbnailPath(attachmentId, fileName);
    if (await RNFS.exists(destination)) await RNFS.unlink(destination);
    return await NativeModules.PdfThumbnail.generate(
      await toFileSystemPath(pdfPath),
      destination,
      512,
    );
  } catch (e) {
    console.warn('[AttachmentServices] PDF thumbnail failed:', pdfPath, e?.message);
    return null;
  }
};

/**
 * The URL to fetch an attachment's original from.
 *
 * `attachmentsas` is the SAS-signed original URL the API returns and is always
 * preferred. `original_path_url` is only usable while it is still an http URL —
 * once the file has been cached it holds a LOCAL path, and handing that to the
 * downloader as a "url" silently produces a dead task. A URL with no `?sv=`
 * token is unauthenticated and Azure answers 403, so callers log that case.
 */
export const resolveAttachmentDownloadUrl = attachment => {
  const candidates = [
    unwrapDoubleEncodedSasUrl(attachment?.attachmentsas ?? null),
    attachment?.original_path_url,
    attachment?.path_url,
  ];
  return candidates.find(u => typeof u === 'string' && u.startsWith('http')) ?? null;
};

/**
 * Put a just-uploaded file into the local cache and record it on the attachment
 * row, so the attachment is viewable offline immediately after upload without
 * downloading back the bytes we just sent.
 *
 * `moveSource` is for a temp file we own (a compression output); anything the
 * user still owns (a camera capture, a gallery pick) is copied, never moved.
 */
const cacheUploadedAttachmentLocally = async ({
  attachmentId,
  fileName,
  sourceUri,
  moveSource = false,
  forceOverwrite = false,
}) => {
  if (!attachmentId || !sourceUri) {
    console.warn('[AttachmentCache] cannot cache upload — missing id or source', {
      attachmentId,
      sourceUri,
    });
    return null;
  }

  const srcPath = sourceUri.startsWith('file://') ? sourceUri.slice(7) : sourceUri;
  const destPath = localAttachmentPath(attachmentId, fileName);

  try {
    if (srcPath === destPath) return destPath;
    const destExists = await RNFS.exists(destPath);
    if (destExists && !forceOverwrite) {
      await updateAttachmentLocalPath(attachmentId, destPath);
      return destPath;
    }
    if (destExists) {
      // forceOverwrite: a complete-form/signature step reuses this exact cache
      // path on every re-upload (its local row keeps one stable id — see
      // insertAttachment's COMPLETEFORM/SIGNATURE branch), so a file already
      // being here is the expected steady state, not a sign the fresh bytes can
      // be skipped. Replace it, or every edit after the first stays invisible.
      await RNFS.unlink(destPath).catch(() => {});
    }

    // Do NOT gate on RNFS.exists(srcPath). A gallery pick can arrive as an asset
    // URI with no path RNFS can stat, even though the upload just read it fine —
    // uploadFileToAzureBlob reads it through ReactNativeBlobUtil.wrap. Attempt the
    // copy and fall back to the same library that could read it.
    try {
      if (moveSource) {
        await RNFS.moveFile(srcPath, destPath);
      } else {
        await RNFS.copyFile(srcPath, destPath);
      }
    } catch (rnfsErr) {
      await ReactNativeBlobUtil.fs.cp(srcPath, destPath);
    }

    await updateAttachmentLocalPath(attachmentId, destPath);
    return destPath;
  } catch (err) {
    console.warn('[AttachmentCache] could not cache uploaded file locally', {
      attachmentId,
      fileName,
      sourceUri,
      error: err?.message || String(err),
    });
    return null;
  }
};

// Returns a compact timestamp with milliseconds: YYYYMMDD_HHmmssSSS
export const getFileTimestamp = () => {
  const d = new Date();
  const p2 = n => String(n).padStart(2, '0');
  const p3 = n => String(n).padStart(3, '0');
  return `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}T${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}${p3(d.getMilliseconds())}`;
};

// Returns the next incremental suffix (1-based) for a given entity + base name.
// Counts existing DB rows whose filename starts with `fileBase_` for the same reference.
//
// A work order and its customer are treated as one counting scope — a WO is
// commonly named after its customer (e.g. "Benz, Rose"), so a photo added from
// the work order screen (reference_type=work_order) and one added moments later
// from that customer's own library (reference_type=customer) end up with the
// SAME base name but were, before this fix, counted against completely
// different (reference_type, reference_id) pairs — each independently starting
// back at _1 instead of continuing _2, _3, etc.
const getNextSuffixForBase = (fileBase, referenceId, referenceType, excludeId = null, serverRowsOnly = false) =>
  new Promise(resolve => {
    const excludeKey = excludeId == null ? '' : String(excludeId);
    const idScope = serverRowsOnly ? " AND CAST(id AS TEXT) NOT GLOB '*[^0-9.]*'" : '';
    let settled = false;
    const safeResolve = (v) => {
      if (settled) return;
      settled = true;
      resolve(v);
    };
    const pattern = `${fileBase}_%`;
    // The attachment table only has a file_name column (no separate filename
    // column) — querying a nonexistent `filename` column throws a SQLITE_ERROR
    // that aborts the whole transaction, which used to leave this promise
    // (and the upload it blocks) hanging forever with no timeout or reject.
    const fallbackCount = (tx) =>
      tx.executeSql(
        `SELECT COUNT(*) AS cnt FROM attachment
         WHERE reference_type = ?
           AND (reference_id = ? OR CAST(reference_id AS TEXT) = CAST(? AS TEXT))
           AND file_name LIKE ?
           AND (id IS NULL OR CAST(id AS TEXT) != ?)${idScope}`,
        [referenceType, String(referenceId), String(referenceId), pattern, excludeKey],
        (_, rs) => safeResolve((rs.rows.item(0)?.cnt ?? 0) + 1),
        () => { safeResolve(1); return true; }
      );

    db.transaction(tx => {
      const countAcrossCustomer = (customerId) => {
        tx.executeSql(
          `SELECT COUNT(*) AS cnt FROM attachment
           WHERE file_name LIKE ?
             AND (id IS NULL OR CAST(id AS TEXT) != ?)${idScope}
             AND (
               (reference_type = ? AND reference_id = ?)
               OR (reference_type = ? AND reference_id IN (
                 SELECT work_order_id FROM work_order WHERE customer_id = ?
               ))
             )`,
          [pattern, excludeKey, notesTagsTypes.customer, customerId, notesTagsTypes.work_order, customerId],
          (_, rs) => safeResolve((rs.rows.item(0)?.cnt ?? 0) + 1),
          () => fallbackCount(tx)
        );
      };

      if (Number(referenceType) === notesTagsTypes.customer) {
        countAcrossCustomer(referenceId);
      } else if (Number(referenceType) === notesTagsTypes.work_order) {
        tx.executeSql(
          'SELECT customer_id FROM work_order WHERE work_order_id = ?',
          [referenceId],
          (_, rs) => {
            const customerId = rs.rows.length ? rs.rows.item(0).customer_id : null;
            if (customerId != null) {
              countAcrossCustomer(customerId);
            } else {
              fallbackCount(tx);
            }
          },
          () => fallbackCount(tx)
        );
      } else {
        fallbackCount(tx);
      }
    }, () => safeResolve(1));

    // Last-resort safety net: never leave the upload hanging forever on this lookup.
    setTimeout(() => safeResolve(1), 10000);
  });

export const insertAttachmentLinks = async (links) => {
  if (!Array.isArray(links)) return;
  for (const link of links) {
    await insertAttachmentLink(link);
  }
};

/**
 * Single API call that returns both attachments and attachment_links for a reference.
 * Response shape: { data: { attachments: [...], attachmentlinks: [...] } }
 */
export const getWoAttachmentsWithLinks = async (referenceId, referenceType, sponsorId) => {
  try {
    let url = `/Maintenance/download/attachmentlinks/attachments?referenceId=${referenceId}`;
    if (referenceType != null) url += `&referenceType=${referenceType}`;
    if (sponsorId != null) url += `&sponsorId=${sponsorId}`;
    const response = await middlewareApi.get(url);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const WO_SIGNATURE_SYNC_TYPES = [
  notesTagsTypes.work_order_pre_signature,
  notesTagsTypes.work_order_post_signature,
];

export const WO_ATTACHMENT_SYNC_TYPES = [...WO_SIGNATURE_SYNC_TYPES, notesTagsTypes.work_order];

const syncWoAttachmentTypeFromServer = async (workOrderId, referenceType, forceRefresh) => {
  const result = await getWoAttachmentsWithLinks(workOrderId, referenceType);
  const resultArr = Array.isArray(result) ? result : [];
  const attachments = (resultArr.find(t => t?.tableName === 'attachment')?.objects ?? [])
    .map(attachment => ({ ...attachment, work_order_id: workOrderId }));
  const links = resultArr.find(t => t?.tableName === 'attachment_link')?.objects ?? [];

  const removedIds = await deleteAttachmentsMissingFromServer(workOrderId, referenceType, resultArr)
    .catch(error => {
      console.warn('[AttachmentServices] remove deleted attachments failed', referenceType, error?.message);
      return [];
    });
  const { removeAttachmentById, setAttachmentsFromApi } = useWorkOrderListStore.getState();
  (removedIds ?? []).forEach(id => removeAttachmentById(id));

  let rows = [];
  if (attachments.length) {
    await insertAttachmentLinks(links);
    rows = await originalWoDownLoadAttachments(attachments, workOrderId, undefined, { forceRefresh });
  }

  if (referenceType === notesTagsTypes.work_order) {
    if (rows.length) setAttachmentsFromApi(rows);
  } else if (rows.length || removedIds?.length) {
    EventRegister.emit('WO_SIGNATURE_UPDATED', { sono: workOrderId });
  }
  return { rows, changed: rows.length > 0 || removedIds?.length > 0 };
};

export const syncWoAttachmentsFromServer = async (
  woId,
  referenceTypes = WO_ATTACHMENT_SYNC_TYPES,
  { forceRefresh = false } = {},
) => {
  const workOrderId = MathTruncStringHandler(woId);
  if (!workOrderId || !/^\d+$/.test(String(workOrderId))) return [];
  const results = await Promise.allSettled(
    referenceTypes.map(referenceType => syncWoAttachmentTypeFromServer(workOrderId, referenceType, forceRefresh)),
  );
  const saved = [];
  let changed = false;
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      saved.push(...result.value.rows);
      changed = changed || result.value.changed;
    } else {
      console.warn('[AttachmentServices] syncWoAttachmentsFromServer failed', referenceTypes[index], result.reason?.message);
    }
  });
  if (changed) {
    useWorkOrderListStore.getState().getWoStatsBasedOnId(workOrderId, { attachment: true });
  }
  return saved;
};

/**
 * Unified API: Fetch all attachments for a sponsor
 */
export const getAllAttachmentsByTechId = async (sponsorId) => {
  try {
    if (!sponsorId) throw new Error('Sponsor ID is required');

    const technicianCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
    if (!technicianCode) throw new Error('Technician code is required');

    const today = getFormattedDate();

    const requestBody = {
      TechnicianCode: String(technicianCode),
      TechDate: today,
      SponsorId: String(sponsorId),
      Page: 0,
      PageSize: 0,
    };
    const response = await middlewareApi.post(
      '/Maintenance/GetAttachmentsByTechnician',
      requestBody,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

let syncInProgress = false;

/**
 * FAST: Fetch attachments from API and return immediately with online URLs
 * Does NOT block on DB inserts or downloads — those happen in background
 */
export const syncAllAttachmentsAfterLogin = async (sponsorId) => {
  if (syncInProgress) return { success: false, attachments: [] };
  syncInProgress = true;

  try {
    if (!sponsorId) {
      return { success: false, attachments: [] };
    }

    // Collapse duplicate rows left by earlier syncs before inserting anything —
    // a duplicate holding the remote URL shadows the row that points at the
    // downloaded local file (see dedupeAttachmentRows). Cheap, and a no-op once
    // the backlog is clean.
    await dedupeAttachmentRows().catch(err =>
      console.warn('[AttachmentDedupe] failed', err?.message || String(err)),
    );

    // Adopt any file already sitting on disk whose row still points at Azure —
    // downloads whose completion callback was lost (see reconcileCachedAttachments).
    await reconcileCachedAttachments().catch(err =>
      console.warn('[AttachmentCache] reconcile failed', err?.message || String(err)),
    );

    // FAST: Fetch from API only (5 seconds)
    const response = await getAllAttachmentsByTechId(sponsorId);

    const resultArr = Array.isArray(response) ? response : [];
    const attachmentData = resultArr.find(t => t.tableName === 'attachment')?.objects ?? [];
    const linkData = resultArr.find(t => t.tableName === 'attachment_link')?.objects ?? [];

    // Enrich attachments with reference_id BEFORE returning to store
    // so filtering by woId works immediately
    const enrichmentStats = { withLink: 0, withoutLink: 0, missingReference: 0 };
    const enrichedAttachments = attachmentData.map(attachment => {
      const truncatedId = MathTruncHandler(attachment.id);
      const primaryLink = linkData.find(
        link => MathTruncHandler(link.attachment_id) === truncatedId && (link.is_primary === 1 || link.primary === 1)
      );

      const enrichedAtt = {
        ...attachment,
        reference_id: primaryLink?.reference_id ?? attachment.reference_id,
        reference_type: primaryLink?.reference_type ?? attachment.reference_type,
        work_order_id: primaryLink?.work_order_id ?? attachment.work_order_id,
        // API already returns SAS-signed URLs — thumbnail_url for the thumbnail,
        // attachmentsas for the original — no separate SAS lookup needed
        original_path_url: unwrapDoubleEncodedSasUrl(attachment.attachmentsas ?? attachment.original_path_url),
      };

      // Track enrichment success
      if (primaryLink) {
        enrichmentStats.withLink++;
      } else {
        enrichmentStats.withoutLink++;
      }
      if (!enrichedAtt.reference_id) {
        enrichmentStats.missingReference++;
      }

      return enrichedAtt;
    });

    // START DOWNLOADS IMMEDIATELY with API URLs (don't wait for DB/SAS)
    // This is the key to fast download start: queue before background sync
    if (enrichedAttachments.length > 0) {
      // Same entry point the upload and live-sync paths use.
      cacheAttachmentsLocally(enrichedAttachments).catch(err => {
        console.warn('[AttachmentDownload] login-sync cache request failed', err?.message || String(err));
      });

      // THEN do DB + SAS in background (non-blocking, doesn't delay downloads)
      _syncToDbAndQueueDownloadsInBackground(enrichedAttachments, linkData).catch((err) => {
        // Background sync error
      });
    }

    return { success: true, attachments: enrichedAttachments };
  } catch (error) {
    return { success: false, attachments: [] };
  } finally {
    syncInProgress = false;
  }
};

/**
 * BACKGROUND: Insert to DB and queue downloads (non-blocking)
 * Called by syncAllAttachmentsAfterLogin but doesn't block its return
 * Note: attachmentData already enriched with reference_id by caller
 */
const _syncToDbAndQueueDownloadsInBackground = async (attachmentData, linkData) => {
  try {
    if (linkData.length > 0) {
      // Batch insert attachment links (faster than sequential)
      await batchInsertAttachmentLinks(linkData);
    }

    if (attachmentData.length > 0) {
      // Attachments already enriched by caller, use directly
      const enrichedAttachments = attachmentData;

      // Batch insert enriched attachments (faster than sequential)
      await batchInsertAttachments(enrichedAttachments);

      // NOTE: Downloads already queued with API URLs in main sync
      // SAS URL caching will happen silently in background
    }
  } catch (error) {
    // Background sync error
  }
};

/**
 * Queue attachments for background download using @kesha-antonov/react-native-background-downloader
 * Uses batching to respect Android JobScheduler 150 job limit
 * Downloads happen in background; when complete, DB is updated with local file path
 * UI automatically switches from Azure URL to local file as downloads finish
 * Exported so other real-time sync paths (e.g. socket attachment updates) can reuse the
 * same instant-remote-then-local-download flow as the login sync.
 */
// forceRefresh: an existing file at this attachment's path means "already have it"
// for a brand-new attachment, but that's the WRONG read for an edited one — the
// path doesn't change when only the content does, so the exists-check would
// silently keep serving the pre-edit bytes forever. Callers that know this is an
// UPDATE (an edit, not a first-time insert) pass forceRefresh: true to skip that
// shortcut and always re-fetch.
export const queueAttachmentsForDownload = async (attachments, options = {}) => {
  const { forceRefresh = false, skipOriginal = false } = options;
  try {
    if (!RNBackgroundDownloader) {
      console.warn(
        '[AttachmentDownload] native background-downloader module unavailable — NOTHING will be cached for offline use',
      );
      return;
    }

    if (typeof RNBackgroundDownloader.createDownloadTask !== 'function') {
      console.warn(
        '[AttachmentDownload] background-downloader has no createDownloadTask — NOTHING will be cached for offline use',
      );
      return;
    }

    if (!Array.isArray(attachments) || attachments.length === 0) {
      return;
    }


    const downloadQueue = [];

    // Every attachment file on this app lives in one place — the ninepack folder
    // (ExternalDirectoryPath on Android) — never the internal DocumentDirectoryPath
    // root this queue used to write to. Keeping the attachment_id prefix already
    // used here (${attachment.id}_...) avoids the collision bug the plain-filename
    // ninepack cache (LocalDeviceStorage.js) has, since two attachments on
    // different work orders can legitimately share a file_name.
    //
    // Build the queue for thumbnails + ORIGINALS of every attachment type. Videos
    // used to be excluded here ("too large for background sync — download
    // on-demand when the user clicks"), but no on-demand download was ever
    // implemented: tapping a video only fetches a streaming SAS URL. The result
    // was that videos were never available offline at all. Every type is now
    // cached, and the stalled-progress timeout below is what keeps a large video
    // from being mistaken for a hung download.
    const ninepackDir = `${Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath}/ninepack`;
    await RNFS.mkdir(ninepackDir).catch(() => {});

    // The native downloader only takes http(s) URLs and throws on its own
    // thread for anything else - an uncatchable crash. A row whose url is
    // already a device path (/data/..., file://) is a file saved here before,
    // not something to download.
    const isRemoteUrl = url => typeof url === 'string' && /^https?:\/\//i.test(url.trim());

    for (const attachment of attachments) {
      const resolvedUrl = resolveAttachmentDownloadUrl(attachment);
      const originalUrl = isRemoteUrl(resolvedUrl) ? resolvedUrl : null;
      const thumbnailUrl = isRemoteUrl(attachment.thumbnail_url) ? attachment.thumbnail_url : null;
      if (!originalUrl && !thumbnailUrl) continue;

      const filename = attachment.filename || attachment.file_name || `attachment_${attachment.id}`;
      const cacheId = normalizeId(attachment.id) ?? attachment.id;
      const sanitized = ninepackSafeName(filename, `attachment_${cacheId}`);

      // Queue THUMBNAIL download if available (all files - images & videos)
      if (thumbnailUrl) {
        const thumbnailFilename = ninepackThumbName(cacheId, filename);
        const thumbnailLocalPath = `${ninepackDir}/${thumbnailFilename}`;

        const thumbExists = !forceRefresh && await RNFS.exists(thumbnailLocalPath).catch(() => false);
        if (!thumbExists) {
          const thumbUrl = thumbnailUrl;
          downloadQueue.push({
            attachment,
            initialUrl: thumbUrl,
            filename: thumbnailFilename,
            localPath: thumbnailLocalPath,
            stagingPath: forceRefresh ? `${thumbnailLocalPath}.download` : null,
            type: 'thumbnail', // Mark as thumbnail for later DB update
          });
        }
      }

      // Queue the ORIGINAL — for every file type, videos included — unless the
      // caller already has the correct bytes on disk for it (e.g.
      // updateAttachmentImage just wrote the freshly-edited file straight into
      // ninepack via cacheOriginalToNinepack) and only wants this queue to
      // refresh the thumbnail. Re-fetching the original in that case was
      // actively harmful: forceRefresh unlinks it first, and re-downloading the
      // same blob moments after it was just uploaded/edited reliably
      // 409-conflicts (still finalizing) — the file we just wrote correctly
      // would end up deleted with nothing to replace it.
      if (originalUrl && !skipOriginal) {
        const originalFilename = `${cacheId}_${sanitized}`;
        const originalLocalPath = `${ninepackDir}/${originalFilename}`;

        const fileExists = !forceRefresh && await RNFS.exists(originalLocalPath).catch(() => false);
        if (fileExists) {
          // Already on disk — from an earlier sync, or written straight to this
          // path by the upload that created the attachment. Just make sure the
          // row points at it (this is also what repairs rows left behind by the
          // id-matching bug described in attachmentIdMatchVariants).
          await updateAttachmentLocalPath(attachment.id, originalLocalPath).catch(() => {});
          continue;
        }

        if (!originalUrl.includes('?sv=')) {
          // No SAS token — Azure will answer 403 and the file will never arrive.
          console.warn('[AttachmentDownload] queueing an UNAUTHENTICATED original url', {
            attachmentId: attachment.id,
            filename,
            url: originalUrl,
          });
        }

        downloadQueue.push({
          attachment,
          initialUrl: originalUrl,
          filename: originalFilename,
          localPath: originalLocalPath,
          stagingPath: forceRefresh ? `${originalLocalPath}.download` : null,
          type: 'original', // Mark as original for later DB update
        });
      }
    }

    if (downloadQueue.length === 0) {
      return;
    }

    // Track active downloads for STALL detection - MUST BE DEFINED BEFORE QUEUEING.
    // Keyed by id -> { startTime, lastProgressAt, percent, expectedBytes, filename }
    const activeDownloads = new Map();

    // A download is only considered dead when it stops making progress. The old
    // rule cancelled on total elapsed time (30s once 1-2 tasks were left), which
    // is fine for a thumbnail and fatal for a video: a perfectly healthy 80 MB
    // download on a slow link was killed at the 30s mark, which is part of why
    // videos never made it to disk.
    const STALL_TIMEOUT_MS = 90 * 1000;

    // Snapshot already-running native download tasks so a repeat sync call (e.g. a second
    // syncAllAttachmentsAfterLogin invocation while the first call's downloads are still in
    // flight — syncInProgress only guards the ~5s API fetch, not this background queueing)
    // doesn't create a second task for the same attachment id.
    // On Android, getExistingDownloadTasks() also returns tasks whose native DownloadManager
    // entry is STATUS_SUCCESSFUL (already completed) — that entry is never cleared just
    // because the JS side finished handling it, so a plain id-based Set here would keep
    // reporting "existing" for attach_<id>_original FOREVER after its very first successful
    // download, permanently blocking every later forceRefresh re-download of an edited
    // attachment whose id doesn't change. Keep the task objects (not just ids) so a
    // forceRefresh item can explicitly stop/clear its stale entry below instead of skipping.
    let existingTasksById = new Map();
    try {
      const existingTasks = await RNBackgroundDownloader.getExistingDownloadTasks();
      existingTasksById = new Map((existingTasks || []).map(t => [t.id, t]));
    } catch (err) {
      // Could not get existing tasks — proceed without the dedup guard
    }

    // Batch queue: only queue 100 at a time to stay under JobScheduler limit (150 max)
    // As downloads complete, we'll queue more
    const BATCH_SIZE = 100;
    let batchIndex = 0;
    let totalQueued = 0;

    const queueNextBatch = async () => {
      const start = batchIndex * BATCH_SIZE;
      const end = Math.min(start + BATCH_SIZE, downloadQueue.length);

      if (start >= downloadQueue.length) {
        return;
      }

      // A re-fetch of the ORIGINAL right after an edit (forceRefresh) can hit the blob
      // storage while it's still finalizing the just-uploaded edited version and get a
      // transient HTTP 409 (confirmed on-device) even though the
      // blob is readable a moment later. Retry once after a short delay before giving
      // up. A forceRefresh download lands in a staging file, so the previous copy
      // stays readable until the new one is complete.
      const startDownloadTask = async (item, attempt = 0) => {
        const { attachment, initialUrl, filename, localPath, stagingPath, type } = item;
        try {
          if (stagingPath) await RNFS.unlink(stagingPath).catch(() => {});
          // A retry reuses the SAME logical download but must not reuse the same
          // native task id — the library persists per-id resumable state (byte
          // range/ETag), and reusing it right after a 409 is exactly the kind of
          // stale-state collision this is trying to avoid.
          const downloadId = attempt === 0
            ? `attach_${attachment.id}_${type}`
            : `attach_${attachment.id}_${type}_retry${attempt}_${Date.now()}`;

          if (attempt === 0) {
            const staleTask = existingTasksById.get(downloadId);
            if (staleTask) {
              if (!forceRefresh) {
                // Already queued/downloading from an earlier (still in-flight) sync call — skip.
                return;
              }
              // forceRefresh means this is a re-fetch of an EDITED attachment — the stale
              // entry here is almost always Android's DownloadManager still remembering
              // last time's now-completed download under this same id (it never clears
              // that on its own), which would otherwise block this id from ever queueing
              // again. Clear it so the fresh task below can actually be created.
              await staleTask.stop?.().catch(() => {});
              existingTasksById.delete(downloadId);
            }
          }

          const config = {
            id: downloadId,
            // Literal spaces must be percent-encoded before the URL reaches
            // NSURLSession — downloadAttachmentToCache does the same thing for the
            // same reason, and every attachment name here contains spaces.
            url: initialUrl.replace(/ /g, '%20'),
            destination: stagingPath ?? localPath,
          };

          const downloadTask = RNBackgroundDownloader.createDownloadTask(config);

          if (downloadTask && typeof downloadTask.begin === 'function') {
            const chainResult = downloadTask
              // This library hands its handlers an OBJECT, not a number:
              // begin({ expectedBytes, headers }) and
              // progress({ bytesDownloaded, bytesTotal }). Treating the argument
              // as a percentage produced NaN% on the thumbnail badge, and the
              // pre-existing `percent % 25` check was silently always false.
              .begin(({ expectedBytes } = {}) => {
                const startedAt = Date.now();
                activeDownloads.set(downloadId, {
                  startTime: startedAt,
                  lastProgressAt: startedAt,
                  percent: 0,
                  expectedBytes,
                  filename: `${filename} (${type})`,
                });
                // Only originals drive the UI: a thumbnail completes in one tick
                // and would just make the bar flash.
                if (type === 'original') {
                  useAttachmentDownloadStore
                    .getState()
                    .startDownload(attachment.id, expectedBytes);
                }
              })
              .progress(({ bytesDownloaded, bytesTotal } = {}) => {
                // Every tick counts as liveness, so a big file that is genuinely
                // transferring is never mistaken for a hung task.
                const total = Number(bytesTotal);
                const written = Number(bytesDownloaded);
                const pct =
                  Number.isFinite(total) && total > 0 && Number.isFinite(written)
                    ? (written / total) * 100
                    : null;

                const info = activeDownloads.get(downloadId);
                if (info) {
                  info.lastProgressAt = Date.now();
                  if (pct != null) info.percent = pct;
                  if (Number.isFinite(total) && total > 0) info.expectedBytes = total;
                }
                // A tick with no usable total still proves liveness above, but must
                // not reach the UI — that is what rendered as NaN%.
                if (type === 'original' && pct != null) {
                  useAttachmentDownloadStore.getState().setProgress(attachment.id, pct);
                }
              })
              .done(async () => {
                activeDownloads.delete(downloadId); // Remove from tracking
                // Update DB with local file path after successful download
                try {
                  if (stagingPath) {
                    await RNFS.unlink(localPath).catch(() => {});
                    await RNFS.moveFile(stagingPath, localPath);
                  }
                  if (type === 'thumbnail') {
                    // Update thumbnail path
                    await updateAttachmentThumbnailPath(attachment.id, localPath);
                  } else if (type === 'original') {
                    // Update original path
                    await updateAttachmentLocalPath(attachment.id, localPath);
                    if ([notesTagsTypes.work_order_pre_signature, notesTagsTypes.work_order_post_signature].includes(Number(attachment?.reference_type))) {
                      EventRegister.emit('WO_SIGNATURE_UPDATED', { sono: attachment?.reference_id });
                    }
                  }
                  notifyLocalAttachmentCached(attachment, attachment.id);
                } catch (dbErr) {
                  console.warn('[AttachmentDownload] DB update after download failed', {
                    attachmentId: attachment.id,
                    type,
                    error: dbErr?.message || String(dbErr),
                  });
                } finally {
                  if (type === 'original') {
                    useAttachmentDownloadStore.getState().finishDownload(attachment.id);
                  }
                }
              })
              .error((error) => {
                activeDownloads.delete(downloadId); // Remove from tracking
                // The error is unpacked rather than stringified: the native module
                // hands back a plain object, so `error.message` is undefined and
                // String(error) collapses to the useless '[object Object]'.
                // The handler receives { error, errorCode } — not an Error — so
                // `.message` is undefined and String() collapses to
                // '[object Object]'. Read the documented fields.
                console.warn('[AttachmentDownload] failed', {
                  attachmentId: attachment.id,
                  type,
                  filename,
                  hasSasToken: !!initialUrl?.includes('?sv='),
                  errorCode: error?.errorCode,
                  error: error?.error ?? error?.message ?? String(error),
                });
                // A re-fetch of the ORIGINAL right after an edit (forceRefresh) can
                // hit the blob storage while it's still finalizing the just-uploaded
                // edited version and get a transient HTTP 409 even though the blob is
                // readable a moment later — retry once before giving up. Only mark
                // the download store as failed once retries are
                // exhausted, so the progress UI doesn't flash "failed" right before
                // recovering. Any other failure isn't terminal either — the
                // reconcile pass will re-queue this attachment on the next sync.
                if (type === 'original' && attempt < 1) {
                  setTimeout(() => { startDownloadTask(item, attempt + 1); }, 2000);
                  return;
                }
                if (stagingPath) RNFS.unlink(stagingPath).catch(() => {});
                if (type === 'original') {
                  useAttachmentDownloadStore.getState().failDownload(attachment.id);
                }
              });

            if (typeof chainResult?.start === 'function') {
              try {
                await chainResult.start();
                totalQueued++;
              } catch (startErr) {
                totalQueued++;
              }
            } else {
              totalQueued++;
            }
          }
        } catch (error) {
          // Error queuing item
        }
      };

      for (let i = start; i < end; i++) {
        await startDownloadTask(downloadQueue[i]);
      }

      batchIndex++;
    };

    // Queue first batch immediately
    await queueNextBatch();

    // Monitor and queue next batches as downloads complete
    let stuckWarningCount = 0;
    let lastTaskCount = 0;
    let taskCountUnchanged = 0;
    const monitorInterval = setInterval(async () => {
      try {
        const tasksRemaining = await RNBackgroundDownloader.getExistingDownloadTasks();
        const remaining = tasksRemaining?.length || 0;
        const now = Date.now();

        // Detect if task count is stuck
        if (remaining === lastTaskCount) {
          taskCountUnchanged++;
        } else {
          taskCountUnchanged = 0;
        }
        lastTaskCount = remaining;

        // Cancel only downloads that have STALLED — no progress callback for
        // STALL_TIMEOUT_MS — regardless of how long the transfer has been running
        // or how many tasks are left.
        for (const [id, info] of activeDownloads.entries()) {
          const sinceProgress = now - (info.lastProgressAt ?? info.startTime);
          if (sinceProgress > STALL_TIMEOUT_MS) {
            stuckWarningCount++;

            console.warn('[AttachmentDownload] cancelling STALLED download', {
              downloadId: id,
              filename: info.filename,
              percent: info.percent,
              expectedBytes: info.expectedBytes,
              stalledForMs: sinceProgress,
              elapsedMs: now - info.startTime,
            });

            activeDownloads.delete(id);
            try {
              if (RNBackgroundDownloader.cancelDownloadTask) {
                await RNBackgroundDownloader.cancelDownloadTask(id);
              }
            } catch (e) {
              // Could not cancel task
            }
            // Don't break - let monitor continue checking other tasks
          }
        }

        // If stuck count increases for 5+ cycles, assume true stuck batch and clear all active downloads
        if (taskCountUnchanged > 5 && activeDownloads.size === 0 && remaining > 0) {
          clearInterval(monitorInterval);
          // Try to cancel all remaining tasks
          try {
            const allTasks = await RNBackgroundDownloader.getExistingDownloadTasks();
            if (allTasks && allTasks.length > 0) {
              for (const task of allTasks) {
                try {
                  if (RNBackgroundDownloader.cancelDownloadTask && task.id) {
                    await RNBackgroundDownloader.cancelDownloadTask(task.id);
                  }
                } catch (e) {
                  // Continue trying to cancel others
                }
              }
            }
          } catch (e) {
            // Could not cancel orphaned tasks
          }
        }

        // If less than 50 tasks active OR we just skipped a stuck file, queue next batch
        const needsMoreBatches = batchIndex * BATCH_SIZE < downloadQueue.length;
        if ((remaining < 50 || stuckWarningCount > 0) && needsMoreBatches) {
          if (stuckWarningCount > 0) {
            stuckWarningCount = 0;
          }
          await queueNextBatch();
        }

        // If all done
        if (remaining === 0 && batchIndex * BATCH_SIZE >= downloadQueue.length) {
          clearInterval(monitorInterval);

          // Clear native download notification icon
          try {
            if (RNBackgroundDownloader.cleanup) {
              await RNBackgroundDownloader.cleanup();
            }
          } catch (e) {
            // Could not clear notification
          }
        }
      } catch (err) {
        // Monitor error (will continue)
      }
    }, 5000);

    // Stop monitoring after 2 hours
    setTimeout(() => {
      clearInterval(monitorInterval);
    }, 2 * 60 * 60 * 1000);
  } catch (error) {
    // Error in queueAttachmentsForDownload
  }
};

/**
 * Update attachment's local file path in DB after successful download
 * UI will automatically use local file instead of streaming from Azure
 */
const updateAttachmentLocalPath = async (attachmentId, localPath) => {
  try {
    // MathTruncHandler used to be applied here, which silently matched 0 rows for
    // every id the iOS bridge stored as '<id>.0' — the download finished, the file
    // sat in Documents, but the DB kept pointing at the Azure URL, so the
    // attachment was unavailable offline. See attachmentIdMatchVariants.
    const idVariants = attachmentIdMatchVariants(attachmentId);
    if (idVariants.length === 0) return;

    const result = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `UPDATE attachment SET original_path_url = ? WHERE id IN (${attachmentIdPlaceholders(idVariants)})`,
          [localPath, ...idVariants],
          (_, res) => {
            resolve(res);
          },
          (_, error) => {
            reject(error);
          }
        );
      });
    });

    if (!result?.rowsAffected) {
      // Loud on purpose: a downloaded file that never gets recorded is invisible
      // until the user goes offline and sees a broken attachment.
      console.warn(
        '[AttachmentDownload] local path NOT recorded — no attachment row matched',
        { attachmentId, idVariants, localPath },
      );
    }
  } catch (error) {
    console.warn('[AttachmentDownload] failed to record local path', {
      attachmentId,
      localPath,
      error: error?.message || String(error),
    });
  }
};

const updateAttachmentThumbnailPath = async (attachmentId, thumbnailPath) => {
  try {
    // Same '<id>.0' mismatch as updateAttachmentLocalPath above.
    const idVariants = attachmentIdMatchVariants(attachmentId);
    if (idVariants.length === 0) return;

    const result = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `UPDATE attachment SET thumbnail_url = ? WHERE id IN (${attachmentIdPlaceholders(idVariants)})`,
          [thumbnailPath, ...idVariants],
          (_, res) => {
            resolve(res);
          },
          (_, error) => {
            reject(error);
          }
        );
      });
    });

    if (!result?.rowsAffected) {
      console.warn(
        '[AttachmentDownload] thumbnail path NOT recorded — no attachment row matched',
        { attachmentId, idVariants, thumbnailPath },
      );
    }
  } catch (error) {
    console.warn('[AttachmentDownload] failed to record thumbnail path', {
      attachmentId,
      thumbnailPath,
      error: error?.message || String(error),
    });
  }
};

// A background download for this attachment (original or thumbnail) just finished
// and the DB row was updated to point at the local ninepack file — tell any open
// screen (Library.js, WoListAttachments.js, etc. all listen on this channel) so it
// swaps from the remote SAS URL to the local copy instead of waiting for an
// unrelated refetch. Original and thumbnail downloads finish independently and out
// of order, so this re-reads the CURRENT row from DB rather than trusting whichever
// of the two just completed — spreading a stale copy of the other field here would
// silently undo whatever the other download already wrote.
export const notifyLocalAttachmentCached = (attachment, attachmentId) => {
  const truncatedId = MathTruncHandler(attachmentId);
  db.transaction(tx => {
    tx.executeSql(
      `SELECT path_url, original_path_url, thumbnail_url, file_name FROM attachment WHERE id = ?`,
      [truncatedId],
      (_, rs) => {
        if (rs.rows.length === 0) return;
        const row = rs.rows.item(0);
        EventRegister.emit('EventListener for Library add', {
          ...attachment,
          id: attachmentId,
          attachment_id: attachmentId,
          attachment_name: row.file_name,
          file_name: row.file_name,
          file_path: row.path_url,
          original_file_path: row.original_path_url,
          original_path_url: row.original_path_url,
          thumbnail_url: row.thumbnail_url,
          // A synced-then-downloaded edit lands at the SAME ninepack path as the
          // pre-edit file this device may have already cached (id/filename don't
          // change on edit — see feedback_ninepack_filename_stability), so
          // Library.js's thumbnail (buildEditedImageSource) needs a fresh cache-bust
          // key here or it keeps showing the stale bitmap forever despite the new
          // bytes now being on disk.
          editTime: String(Date.now()),
        });
      },
      () => true,
    );
  });
};

// After an online upload or edit succeeds, the app already has the exact bytes
// that were just sent to Azure sitting on disk — copying that straight into
// ninepack is a plain filesystem copy, not a re-download of what we just
// uploaded. Same attachment_id-prefixed key as queueAttachmentsForDownload uses,
// so both paths agree on where a given attachment's file lives. Videos are
// intentionally excluded here too, matching queueAttachmentsForDownload's
// existing policy (too large to keep a second local copy of).
const cacheOriginalToNinepack = async (localUri, attachmentId, fileName) => {
  try {
    const ninepackDir = `${Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath}/ninepack`;
    await RNFS.mkdir(ninepackDir).catch(() => {});
    const destPath = `${ninepackDir}/${attachmentId}_${ninepackSafeName(fileName, `attachment_${attachmentId}`)}`;
    const srcPath = localUri.startsWith('file://') ? localUri.slice(7) : localUri;
    // An edit re-caches into the SAME path a previous upload/download already used.
    // iOS's copyFile throws if the destination already exists (unlike Android, which
    // just overwrites) — unlink first so a re-edit doesn't silently fail to update.
    await RNFS.unlink(destPath).catch(() => {});
    await RNFS.copyFile(srcPath, destPath);
    return destPath;
  } catch (e) {
    return null;
  }
};

// forceRefresh: pass true from an explicit user "get me the latest" action (Library.js's
// pull-to-refresh) so a since-edited attachment's stale cached file actually gets
// replaced instead of the exists-check assuming it's still current. Left false (default)
// for the login-time bulk-sync callers, where re-downloading everything unconditionally
// every login would defeat the point of caching at all.
export const originalWoDownLoadAttachments = async (inputList, _woId, onItemReady, options = {}) => {
  const { forceRefresh = false } = options;
  const settled = await Promise.allSettled(
    inputList.map(async attachment => {
      const attachmentId = attachment.attachment_id ?? attachment.id;
      const normalized = { ...attachment, attachment_id: attachmentId };

      if (!attachment?.path_url) {
        await insertAttachment(normalized, null, null).catch(error => {
          console.error('[AttachmentServices] originalWoDownLoadAttachments insertAttachment failed:', error);
        });
        const result = normalized;
        onItemReady?.(result);
        return result;
      }

      const sasUrl = await getAttachmentSasUrlByPathUrl(attachment.path_url, attachmentId);

      if (!sasUrl) {
        // SAS unavailable — insert with blob URL so DB-backed screens can show it
        await insertAttachment(normalized, attachment.path_url, null).catch(error => {
          console.error('[AttachmentServices] originalWoDownLoadAttachments insertAttachment (no SAS) failed:', error);
        });
        const result = normalized;
        onItemReady?.(result);
        return result;
      }

      let localFilePath;
      try {
        const filename = attachment.filename || attachment.file_name;
        localFilePath = await downloadAttachmentToCache(sasUrl, filename, attachmentId, forceRefresh);
      } catch (e) {
        localFilePath = sasUrl;
      }

      const thumbnailUrl = attachment?.thumbnail_url ?? null;
      let localThumbnailPath;
      try {
        if (thumbnailUrl) {
          localThumbnailPath = await downloadThumbnailAttachmentToCache(
            thumbnailUrl,
            `thumb_${attachment.filename || attachment.file_name}`,
            attachmentId,
            forceRefresh,
          );
        }
      } catch (e) {
        // Error downloading thumbnail
      }

      // Store the REMOTE thumbnail URL (not the local cached file) so list screens
      // (Library/CustLibrary) load thumbnails via iOS NSURLCache, which refreshes on
      // edit. A local file:// thumbnail is cached by PATH in the iOS decode cache and
      // goes stale after an edit (shows the old image until app restart). This mirrors
      // what WoListAttachments already does deliberately. Fall back to the original
      // (localFilePath) when the server provides no thumbnail.
      const thumbForDb = thumbnailUrl ?? localFilePath;
      // Persist the stable blob path (attachment.path_url), not the freshly-minted,
      // time-limited sasUrl — a later server-side op keyed on path_url (e.g. rename)
      // sends whatever's in this column, and an expired SAS gets rejected as
      // "Blob not found". sasUrl is only needed transiently to download the file above.
      await insertAttachment(normalized, attachment.path_url, localFilePath, thumbForDb).catch(() => {});
      const result = { ...normalized, path_url: attachment.path_url, original_path_url: localFilePath, thumbnail_url: thumbForDb };
      onItemReady?.(result);
      return result;
    }),
  );

  return settled
    .filter(r => r.status === 'fulfilled')
    .map(r => r.value);
};


export const getAttachmentSasUrlByPathUrl = async (blobUrl, attachment_id) => {
  try {
    const truncatedId = MathTruncHandler(attachment_id);
    if (!blobUrl || !truncatedId || truncatedId <= 0) return '';

    const url =
      `/Attachment/attachment/sas/url?pathurl=${encodeURIComponent(blobUrl)}&attachment_id=${encodeURIComponent(truncatedId)}`;

    const response = await middlewareApi.get(url, {
      headers: { Accept: "text/plain" },
    });

    // iOS <Image>/NSURLSession re-percent-encodes any URL containing a literal space,
    // which double-encodes existing %XX sequences (e.g. %2C → %252C) and breaks the
    // Azure SAS signature (403 AuthenticationFailed). Pre-encoding literal spaces to
    // %20 leaves the URL fully-encoded so iOS passes it through untouched.
    // (Same guard as uploadFileToAzureBlob.)
    return (unwrapDoubleEncodedSasUrl(response.data) || '').replace(/ /g, '%20');
  } catch (error) {
    return '';
  }
};

// ── Azure Block Blob parallel upload ─────────────────────────────────────────
//
// For files > SINGLE_PUT_THRESHOLD we split into BLOCK_SIZE chunks and upload
// up to CONCURRENCY blocks at a time. Each block is read as base64 via RNFS,
// written to a temp file, then streamed to Azure with ReactNativeBlobUtil.wrap()
// (binary, no encoding overhead). After all blocks succeed we commit the list.
// For smaller files we fall back to a single PUT (fewer round trips).
//




/**
 * Single-PUT upload to Azure Blob Storage with progress callback.
 * `onProgress(written, total)` is called as bytes are sent.
 */
export const uploadFileToAzureBlob = async (filePath, uploadUrl, onProgress) => {
  const cleanPath = filePath.startsWith('file://') ? filePath.slice(7) : filePath;
  // iOS NSURLSession rejects URLs with literal spaces in the path — it falls back to
  // stringByAddingPercentEncodingWithAllowedCharacters which double-encodes any existing
  // %XX sequences (e.g. %2C → %252C), causing Azure SAS signature mismatches.
  // Encoding only literal spaces here avoids that without touching already-encoded chars.
  const safeUrl = uploadUrl.replace(/ /g, '%20');

  const task = ReactNativeBlobUtil.config({ timeout: FULL_UPLOAD_TIMEOUT_MS }).fetch(
    'PUT',
    safeUrl,
    {
      'Content-Type': 'application/octet-stream',
      'x-ms-blob-type': 'BlockBlob',
    },
    ReactNativeBlobUtil.wrap(cleanPath),
  );

  task.uploadProgress({ interval: 100 }, (written, total) => {
    onProgress?.(written, total);
  });

  const resp = await task;
  const status = resp?.respInfo?.status;

  if (status !== 201) {
    const text = typeof resp?.text === 'function' ? await resp.text() : '';
    throw new Error(`Upload failed [${status}]: ${text}`);
  }
};

/**
 * Request a SAS upload URL from the backend.
 * Pass the same `idempotencyKey` (uuid) on retry so the server returns the
 * same URL rather than creating a duplicate entry.
 */
export const postMediaAttachByUrl = async (fileName, idempotencyKey, referenceType, referenceId, attachmentId) => {
  try {
    const config = idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined;
    let responseData;
    try {
      const sasResponse = await middlewareApi.post(
        '/Attachment/Upload/Url',
        {
          file_name: fileName,
          reference_type: referenceType ?? 0,
          reference_id: referenceId ?? 0,
          attachment_id: attachmentId ?? 0,
        },
        config,
      );
      responseData = sasResponse.data;
    } catch (requestError) {
      if (!requestError?.response) throw requestError;
      responseData = requestError.response.data;
    }
    if (typeof responseData === 'string') {
      try { responseData = JSON.parse(responseData); } catch (_) {}
    }
    if (!responseData?.upload_url) {
      const err = new Error(responseData?.reason || 'Failed to get upload URL');
      if (String(responseData?.reason ?? '').toLowerCase().includes('already exists')) {
        err.code = 'FILENAME_EXISTS';
      }
      throw err;
    }
    return responseData;
  } catch (error) {
    throw error;
  }
};

/**
 * Register the uploaded blob as an attachment record in the backend.
 * The idempotency key prevents a duplicate record if the request is retried.
 */
export const postMediaAttachForBlob = async (attachmentData, idempotencyKey) => {
  try {
    const config = idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined;
    const response = await middlewareApi.post('/Attachment/AddAttachmentMobile', attachmentData, config);
    // An empty body (e.g. a gateway/timeout hiccup) must surface as a clear,
    // catchable error instead of reaching the UI as "Rename failed: JSON Parse error...".
    let data = response.data;
    if (data == null || data === '') {
      throw new Error(`Server returned an empty response (status ${response.status})`);
    }
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data);
      } catch (parseErr) {
        throw new Error(`Server returned an invalid response (status ${response.status})`);
      }
    }
    return data;
  } catch (err) {
    console.error(
      'Error during ReactNativeBlobUtil fetch:',
      err.message || err,
    );
    if (err.response) {
      throw new Error(`AddAttachmentMobile failed [${err.response?.status}]: ${JSON.stringify(err.response?.data ?? '')}`);
    }
    throw err;
  }
};

/**
 * Upload any media file (image, document) to Azure Blob Storage and register
 * it as an attachment in the backend.
 *
 * @param {string} localUri  - Local file path (file:// prefix is handled)
 * @param {{ reference_id, reference_type, work_order_id, uuid_uuid? }} meta
 * @param {(percent: number) => void} [onProgress] - Called 0 → 100
 * @returns {{ attachmentRecord, sasUrl, attachmentlinkRecords }}
 */
export const MIME_BY_EXT = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
  heic: 'image/heic', webp: 'image/webp',
  pdf: 'application/pdf',
  mp4: 'video/mp4', mov: 'video/quicktime',
  mp3: 'audio/mpeg', wav: 'audio/wav', aac: 'audio/aac', m4a: 'audio/mp4',
  txt: 'text/plain',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  // Text documents a technician is sent day to day. Without an entry here a
  // file is stored as ".bin" with no type, which nothing can open or preview.
  csv: 'text/csv',
  tsv: 'text/tab-separated-values',
  html: 'text/html',
  htm: 'text/html',
  xml: 'application/xml',
  json: 'application/json',
  eml: 'message/rfc822',
  ics: 'text/calendar',
  vcf: 'text/vcard',
  rtf: 'application/rtf',
  md: 'text/markdown',
  yml: 'application/x-yaml',
  yaml: 'application/x-yaml',
  log: 'text/plain',
  ini: 'text/plain',
  cfg: 'text/plain',
  conf: 'text/plain',
};

const limitImageDimensions = async (imageUri) => {
  try {
    const cleanUri = imageUri.startsWith('file://') ? imageUri : `file://${imageUri}`;
    const filePath = cleanUri.replace('file://', '');
    // Image.getSize / ImageResizer parse the argument as a URL, so a literal '#'
    // (fragment separator) or space truncates the path → "Failed to getSize".
    // Encode them for those native calls; keep the RAW cleanUri as the return value
    // so callers that strip file:// get the real on-disk path.
    const encodedUri = cleanUri.replace(/ /g, '%20').replace(/#/g, '%23');

    // Get actual dimensions to check limits and determine orientation
    const { width, height } = await new Promise((resolve, reject) =>
      Image.getSize(encodedUri, (w, h) => resolve({ width: w, height: h }), reject)
    );
    const longSide = Math.max(width, height);
    const shortSide = Math.min(width, height);

    // Skip re-encoding entirely if already within limits
    if (shortSide <= 1500 && longSide <= 2000) {
      return cleanUri;
    }

    // Swap maxWidth/maxHeight based on orientation so landscape photos aren't
    // over-shrunk — a landscape 4000×3000 should become 2000×1500, not 1500×1125
    const isPortrait = height >= width;
    const maxW = isPortrait ? 1500 : 2000;
    const maxH = isPortrait ? 2000 : 1500;

    // Preserve input format — avoid converting JPEG to PNG (slow, no quality gain)
    const ext = filePath.split('.').pop()?.toLowerCase();
    const outputFormat = ext === 'png' ? 'PNG' : 'JPEG';

    // Use ImageResizer instead of react-native-compressor here.
    // react-native-compressor's ImageCompressor.manualCompressHandler raises an
    // uncaught Objective-C NSException on iOS for some capture-only images, which
    // propagates across the TurboModule queue and calls abort() (SIGABRT) — a
    // native crash that a JS try/catch CANNOT intercept. ImageResizer is already
    // used successfully in the capture path (CameraModal) and rejects its promise
    // on failure instead of aborting, so the catch below can actually handle it.
    const resized = await ImageResizer.createResizedImage(
      encodedUri,
      maxW,
      maxH,
      outputFormat,
      90,       // quality
      0,        // rotation
    );
    const resizedUri = resized?.uri || (resized?.path ? `file://${resized.path}` : cleanUri);

    return resizedUri;
  } catch (err) {
    // ImageResizer rejects (rather than aborting) on failure, so this block now
    // actually runs — fall back to the original image instead of crashing.
    console.warn('⚠️ Dimension limit failed:', err?.message);
    return imageUri;
  }
};
// Estimate / proposal media belongs to no work order: without this the
// reference_id (estimate_id / proposal_id) would be stored as a work_order_id.
// (incl. estimate workflow 112 / step 113 media from the shared Workflows screen).
const ESTIMATE_REFERENCE_TYPES = [
  notesTagsTypes.estimate,
  notesTagsTypes.proposal,
  notesTagsTypes.estimate_workflow,
  notesTagsTypes.estimate_workflow_step,
];
const isEstimateMeta = meta => ESTIMATE_REFERENCE_TYPES.includes(Number(meta?.reference_type));
// Estimate workflow / step media (112 / 113) never carries a work order id, whatever the
// caller passed; estimate / proposal media (110 / 111) keeps its earlier behaviour.
const ESTIMATE_WORKFLOW_TYPES = [notesTagsTypes.estimate_workflow, notesTagsTypes.estimate_workflow_step];
const isEstimateWorkflowMeta = meta => ESTIMATE_WORKFLOW_TYPES.includes(Number(meta?.reference_type));
const attachmentWorkOrderId = meta => {
  if (isEstimateMeta(meta)) return 0;
  return meta.work_order_id === 0 || meta.work_order_id === '0'
    ? 0
    : meta.work_order_id || meta.reference_id;
};
const resolveUploadWorkOrderId = meta =>
  MathTruncStringHandler(attachmentWorkOrderId(meta));

// Saves a local-only attachment record and queues the upload via the Transactions table.
// Returns the same shape as uploadMediaToBlob so callers can show the item immediately.
const _buildPendingRecord = async (localUri, meta) => {
  const uuid    = meta.uuid_uuid ?? await generateUuidGlobal();
  const isVideo = meta.is_video === true;
  const rawExt  = localUri.split('.').pop()?.split('?')[0]?.toLowerCase() ?? 'bin';
  const mime    = isVideo ? 'video/mp4' : (meta.file_type ?? MIME_BY_EXT[rawExt] ?? 'application/octet-stream');
  const ext     = MIME_BY_EXT[rawExt] ? rawExt : (Object.entries(MIME_BY_EXT).find(([, v]) => v === mime)?.[0] ?? 'bin');
  const fileBase = sanitizeDisplayName(meta.display_name) || String(meta.reference_id);
  const dbSuffix = await getNextSuffixForBase(fileBase, meta.reference_id, meta.reference_type);
  const suffix = dbSuffix != null && meta?.starting_suffix != null
    ? Math.max(dbSuffix, meta.starting_suffix)
    : dbSuffix;
  const fileName = meta?.file_name
    ? meta.file_name
    : isVideo
      ? `${fileBase}_${suffix}.mp4`
      : `${fileBase}_${suffix}.${ext}`;

  // Copy to persistent storage — temp camera files in /cache are cleared by Android
  // when the app is backgrounded, so we need a stable path for the retry upload.
  let persistedUri = localUri;
  try {
    const destPath = `${RNFS.DocumentDirectoryPath}/${uuid}_${fileName}`;
    const srcPath = localUri.startsWith('file://') ? localUri.slice(7) : localUri;
    await RNFS.copyFile(srcPath, destPath);
    persistedUri = destPath;
  } catch (copyErr) {
    // Could not copy to persistent storage, using original path
  }

  const localThumbPath = mime.startsWith('video/')
    ? await createLocalVideoThumbnail(persistedUri, uuid, fileName)
    : mime === MIME_BY_EXT.pdf
      ? await createLocalPdfThumbnail(persistedUri, uuid, fileName)
      : null;

  const requestUrl = Environment.middleWareUrl + '/Attachment/AddAttachmentMobile';

  // Store local_uri so TransactionUploader can execute the full SAS blob upload on retry.
  // existing_attachment_id carries through the same way, so the eventual retry
  // registers as an update to that record instead of a new one (see the
  // matching attachment_id passthrough in _uploadToBlobDirect).
  const transactionPayload = {
    local_uri:    persistedUri,
    is_video:     isVideo,
    file_type:    mime,
    filename:     fileName,
    work_order_id:  resolveUploadWorkOrderId(meta),
    reference_id:   MathTruncStringHandler(meta.reference_id),
    reference_type: meta.reference_type,
    uuid_uuid:      uuid,
    device_local_db_id: 2,
    action: APIMETHODS.POST,
    ...(meta.existing_attachment_id ? { existing_attachment_id: meta.existing_attachment_id } : {}),
    ...(meta.reference_type === notesTagsTypes.equipment && meta?.is_dataplate
      ? { is_dataplate: meta.is_dataplate }
      : {}),
  };

  const transaction_object = {
    table_name:       tableName.attachment,
    transaction_type: transactionType.TYPE_ADD,
    server_sync:      false,
    client_id:        uuid,
    request_uri:      requestUrl,
    transaction_data: JSON.stringify(transactionPayload),
    priority:         priorityValc(transactionType.TYPE_ADD),
  };

  try {
    // await addTransactionInUUID(transactionPayload, uuid);
    await insertTransactionFromObject(transaction_object);
    // const transRes = await getTransactionIdFun(uuid);
    // const transactionId = transRes?.[0]?.transaction_id;
    // if (transactionId) {
    //   await UpdateTransactionIdInUUID(transactionId, uuid);
    // }
  } catch (e) {
    // Offline UUID Transaction Error
  }

  const pendingRecord = {
    attachment_id:     uuid,
    uuid_uuid:         uuid,
    filename:          fileName,
    file_name:         fileName,
    file_type:         mime,
    path_url:          persistedUri,
    original_path_url: persistedUri,
    thumbnail_url:     localThumbPath,
    work_order_id:  resolveUploadWorkOrderId(meta),
    reference_id:   MathTruncStringHandler(meta.reference_id),
    reference_type: meta.reference_type,
    created_date:   `${new Date()}`,
  };

  if (meta.existing_attachment_id) {
    await DeleteAttachmentByIdFromDb(meta.existing_attachment_id).catch(() => {});
    await DeleteAttachmentLinkFromDb(meta.existing_attachment_id).catch(() => {});
  }

  await insertAttachment(pendingRecord, persistedUri, persistedUri, localThumbPath).catch(error => {
    console.error('[AttachmentServices] _buildPendingRecord insertAttachment failed:', error);
  });
    await insertAttachmentLinksfirsttime({
    uuid_uuid:      uuid,
    reference_id:   MathTruncStringHandler(meta.reference_id),
    reference_type: meta.reference_type,
    work_order_id:  resolveUploadWorkOrderId(meta),
    sponsor_id:     meta.sponsor_id ?? null,
    created_by:     meta.created_by ?? null,
    created_date:   `${new Date()}`,
    signature_exists: meta?.signature_exists && !meta.existing_attachment_id,
    pdf_exists: meta?.pdf_exists && !meta.existing_attachment_id,
  }).catch(error => {
    console.error('[AttachmentServices] _buildPendingRecord insertAttachmentLinksfirsttime failed:', error);
  });
  if (pendingRecord?.reference_type === notesTagsTypes.work_order_step || pendingRecord?.reference_type === notesTagsTypes.work_order) {
    const { getWoStatsBasedOnId } = useWorkOrderListStore.getState();
    getWoStatsBasedOnId(MathTruncStringHandler(pendingRecord?.work_order_id), { attachment: true });
  }

  return { attachmentRecord: pendingRecord, sasUrl: persistedUri, isPending: true };
};


const _uploadToBlobDirect = async (localUri, meta, onProgress, pendingUuid = null) => {
  const isVideo = meta.is_video === true;
  let compressedUri;
  let dimensionLimitedUri = localUri; // Default to original
  // The offline-retry path reaches the server the same way the live path does, so
  // it races the socket echo the same way and needs the same flag.
  const inFlightKey = markUploadInFlight(meta?.reference_type, meta?.reference_id);

  try {
    // ── 0. Limit Image Dimensions ─────────────────────────────────────────
    // Ensure all images are ≤ 1500×2000 for consistent performance
    if (!isVideo) {
      const isImage = /\.(jpg|jpeg|png|heic|webp)$/i.test(localUri.split('?')[0]);
      if (isImage) {
        dimensionLimitedUri = await limitImageDimensions(localUri);
      }
    }

    // ── 1. Compress ───────────────────────────────────────────────────────
    if (isVideo) {
      try {
        const cleanPath = localUri.startsWith('file://') ? localUri.slice(7) : localUri;
        const stat = await RNFS.stat(cleanPath);
        const fileSizeMB = stat.size / (1024 * 1024);
        if (fileSizeMB > 80) {
          compressedUri = await Video.compress(localUri, { compressionMethod: 'auto' });
        }
      } catch (statErr) {
        // File missing or unreadable — skip compression; the upload step will surface the real error.
      }
    } else {
      // limitImageDimensions already capped size — upload the file as-is, no additional compression
    }

    const uploadUri = compressedUri ?? dimensionLimitedUri;

    // ── 2. UUID + filename ────────────────────────────────────────────────
    const uuid   = meta.uuid_uuid ?? await generateUuidGlobal();
    const rawExt = localUri.split('.').pop()?.split('?')[0]?.toLowerCase() ?? 'bin';
    const ext    = MIME_BY_EXT[rawExt] ? rawExt : 'bin';
    const mime   = isVideo ? 'video/mp4' : (meta.file_type ?? MIME_BY_EXT[rawExt] ?? 'application/octet-stream');
    // Always prefer the stored filename from the pending record so the retry path
    // uses the same name that was generated (and shown to the user) during offline capture.
    const _ftBase = sanitizeDisplayName(meta.display_name) || String(meta.reference_id);
    const _ftSuffix = meta?.file_name ? null : await getNextSuffixForBase(_ftBase, meta.reference_id, meta.reference_type);
    const fileName = meta?.file_name
      ?? (isVideo
        ? `${_ftBase}_${_ftSuffix}.mp4`
        : `${_ftBase}_${_ftSuffix}.${ext}`);
    // ── 3. SAS upload URL (silent retry on filename conflict) ─────────────
    // Refresh the starting filename from the current DB count so offline-captured
    // stale names (e.g. _1 when DB now has 21 rows) don't waste retries from _1.
    let currentFileName = fileName;
    if (meta?.file_name) {
      const dotIdx = fileName.lastIndexOf('.');
      const nameNoExt = dotIdx > 0 ? fileName.slice(0, dotIdx) : fileName;
      const fileExt   = dotIdx > 0 ? fileName.slice(dotIdx)    : '';
      const suffixMatch = nameNoExt.match(/^(.*?)_(\d+)$/);
      if (suffixMatch) {
        const freshSuffix = await getNextSuffixForBase(suffixMatch[1], meta.reference_id, meta.reference_type, pendingUuid ?? meta?.uuid_uuid, true);
        const staleSuffix = parseInt(suffixMatch[2], 10);
        const startSuffix = Math.max(staleSuffix, freshSuffix);
        currentFileName = `${suffixMatch[1]}_${startSuffix}${fileExt}`;
        console.log('[sync] stale:', fileName, '→ refreshed to:', currentFileName, '(staleSuffix:', staleSuffix, 'freshSuffix:', freshSuffix, ')');
      }
    }
    let sasData;
    let silentRetries = 0;
    while (true) {
      try {
        console.log('[sync] uploading:', currentFileName, '(attempt', silentRetries, ')');
        sasData = await postMediaAttachByUrl(currentFileName, uuid, meta.reference_type, MathTruncStringHandler(meta.reference_id), meta?.existing_attachment_id ?? 0);
        console.log('[sync] success:', currentFileName);
        break;
      } catch (err) {
        if (err.code === 'FILENAME_EXISTS' && silentRetries < 20) {
          silentRetries++;
          const attempted = err.attemptedFileName || currentFileName;
          const dotIdx = attempted.lastIndexOf('.');
          const nameNoExt = dotIdx > 0 ? attempted.slice(0, dotIdx) : attempted;
          const fileExt = dotIdx > 0 ? attempted.slice(dotIdx) : '';
          const suffixMatch = nameNoExt.match(/^(.*?)_(\d+)$/);
          currentFileName = suffixMatch
            ? `${suffixMatch[1]}_${parseInt(suffixMatch[2]) + 1}${fileExt}`
            : `${nameNoExt}_2${fileExt}`;
          console.log('[sync] conflict, retrying with:', currentFileName);
        } else {
          console.error('[sync] failed after', silentRetries, 'retries. err.code:', err.code, 'message:', err.message);
          throw err;
        }
      }
    }
    const { upload_url, blob_url, filename } = sasData;

    // ── 4. Upload to Azure (0 → 90%) ─────────────────────────────────────
    const filePath = uploadUri.startsWith('file://') ? uploadUri.slice(7) : uploadUri;
    await uploadFileToAzureBlob(filePath, upload_url, (written, total) => {
      if (total > 0) onProgress?.(Math.round((written / total) * 90));
    });
    onProgress?.(90);

    // ── 5. Register in backend ─────────────────────────────────────────────
    const regData = {
      file_type: mime, filename,
      work_order_id:  resolveUploadWorkOrderId(meta),
      reference_id:   MathTruncStringHandler(meta.reference_id),
      reference_type: meta.reference_type,
      uuid_uuid:      uuid,
      created_date:   `${new Date()}`,
      // Same reasoning as _uploadAttachmentToBlob's regData: a real previous
      // attachment_id here makes the backend update that record in place.
      attachment_id:  meta?.existing_attachment_id ?? 0,
      path_url:       blob_url,
      device_local_db_id: '2',
      action: APIMETHODS.POST,
      ...(meta.reference_type === notesTagsTypes.equipment && meta?.is_dataplate
        ? { is_dataplate: meta.is_dataplate }
        : {}),
    };
    const res = await postMediaAttachForBlob(regData, uuid);
    if (!res?.success) throw new Error(res?.message || 'Failed to register attachment');
    onProgress?.(95);

    const attachmentRecord      = res?.data?.attachment;
    const attachmentlinkRecords = res?.data?.attachment_link;
    const thumbnailUrl          = attachmentRecord?.thumbnail_url ?? null;

    // ── 6. SAS read URL ────────────────────────────────────────────────────
    // API already returns the SAS-signed original URL as attachmentsas — no extra fetch needed
    let sasUrl = unwrapDoubleEncodedSasUrl(attachmentRecord?.attachmentsas ?? null);
    if (!sasUrl) {
      try {
        sasUrl = await getAttachmentSasUrlByPathUrl(
          attachmentRecord?.path_url,
          attachmentRecord?.attachment_id,
        );
      } catch (e) {
        // SAS read URL failed
      }
    }

    // ── 7. Save to local DB ────────────────────────────────────────────────
    // Ensure reference_id / reference_type use the values we sent — the server
    // may normalize or omit them in the response.
    const recordToSave = {
      ...attachmentRecord,
      reference_id:   attachmentRecord?.reference_id   ?? MathTruncStringHandler(meta.reference_id),
      reference_type: attachmentRecord?.reference_type ?? meta.reference_type,
    };

    let cacheId = null;
    if (pendingUuid) {
      const pendingThumbPath = localThumbnailPath(pendingUuid, fileName);
      let cachedThumbPath = null;
      if (
        attachmentRecord?.attachment_id != null &&
        await RNFS.exists(pendingThumbPath).catch(() => false)
      ) {
        const serverThumbPath = localThumbnailPath(
          attachmentRecord.attachment_id,
          recordToSave?.file_name || recordToSave?.filename || fileName,
        );
        try {
          if (await RNFS.exists(serverThumbPath)) {
            await RNFS.unlink(serverThumbPath);
          }
          await RNFS.moveFile(pendingThumbPath, serverThumbPath);
          cachedThumbPath = serverThumbPath;
        } catch (e) {}
      }
      // Retry path: UPDATE the existing offline record in-place — no duplicate row.
      await updateAttachmentByUuid(
        pendingUuid,
        attachmentRecord?.attachment_id,
        recordToSave?.path_url,
        sasUrl,
        recordToSave?.reference_id,
        cachedThumbPath ?? thumbnailUrl,
      ).catch(e => {});
      // Swing the pending attachment_link row to the real server ID.
      await updateAttachmentLinkByAttachmentId(pendingUuid, attachmentRecord?.attachment_id)
        .catch(e => {});
      const serverFileName = attachmentRecord?.file_name || recordToSave?.file_name;
      const fileNameIdVariants = [
        ...attachmentIdMatchVariants(attachmentRecord?.attachment_id),
        ...(attachmentRecord?.attachment_id != null ? [MathTruncHandler(attachmentRecord.attachment_id)] : []),
        String(pendingUuid),
      ];
      if (serverFileName) {
        await new Promise(resolve =>
          db.transaction(tx =>
            tx.executeSql(
              `UPDATE attachment SET file_name = ? WHERE id IN (${attachmentIdPlaceholders(fileNameIdVariants)})`,
              [serverFileName, ...fileNameIdVariants],
              () => resolve(),
              () => { resolve(); return true; },
            )
          )
        );
      }
    } else {
  
      const insertResult = await insertAttachment(recordToSave, recordToSave?.path_url, sasUrl, thumbnailUrl)
        .catch(e => null);
      const localId = normalizeId(insertResult?.localId);
      cacheId = localId && localId !== normalizeId(attachmentRecord?.attachment_id) ? localId : null;
    }


    await ensureUploadedAttachmentCached({
      attachmentRecord,
      sasUrl,
      thumbnailUrl,
      cacheId,
      fileName: recordToSave?.file_name || recordToSave?.filename || fileName,
      sourceUri: uploadUri,
      moveSource: false,
    });


    const linksToSave =
      Array.isArray(attachmentlinkRecords) && attachmentlinkRecords.length > 0
        ? attachmentlinkRecords
        : [{
            attachment_id:      attachmentRecord?.attachment_id,
            reference_id:       MathTruncStringHandler(meta.reference_id),
            reference_type:     meta.reference_type,
            is_primary:         1,
            sponsor_id:         attachmentRecord?.sponsor_id,
            created_by:         attachmentRecord?.created_by,
            created_date:       attachmentRecord?.created_date ?? `${new Date()}`,
            attachment_link_id: null,
          }];
    await insertAttachmentLinks(linksToSave)
      .catch(e => {});
    if (attachmentRecord?.reference_type === notesTagsTypes.work_order_step || attachmentRecord?.reference_type === notesTagsTypes.work_order) {
      const { getWoStatsBasedOnId } = useWorkOrderListStore.getState();
      getWoStatsBasedOnId(MathTruncStringHandler(attachmentRecord?.work_order_id), { attachment: true });
    }
    onProgress?.(100);
    return { attachmentRecord, sasUrl, attachmentlinkRecords };
  } catch (error) {
    throw error;
  } finally {
    clearUploadInFlightSoon(inFlightKey);
    const stripScheme = p => (p?.startsWith('file://') ? p.slice(7) : p);
    const resizedPath = stripScheme(dimensionLimitedUri);
    if (resizedPath && resizedPath !== stripScheme(localUri)) {
      await RNFS.unlink(resizedPath).catch(() => {});
    }
    if (compressedUri && compressedUri !== localUri) {
      await RNFS.unlink(compressedUri).catch(error => {
        console.error('[AttachmentServices] _uploadToBlobDirect compressed file cleanup failed:', error);
      });
    }
  }
};

// Unified upload function for media and video
const _uploadAttachmentToBlob = async (localUri, meta, onProgress, options = {}) => {
  const { isVideo = false, maxSizeMB = 1500, onSpeed = null, onCompressionProgress = null, skipDbInsert = false } = options;
  const cleanOriginal = localUri.startsWith('file://') ? localUri.slice(7) : localUri;

  if (isVideo) {
    const stat = await RNFS.stat(cleanOriginal);
    const fileSizeMB = stat.size / (1024 * 1024);
    if (fileSizeMB > maxSizeMB) {
      throw new Error(`Video too large (max ${maxSizeMB} MB)`);
    }
  }

  const inFlightKey = markUploadInFlight(meta?.reference_type, meta?.reference_id);
  let dimensionLimitedUri = localUri;
  let compressedUri = null;
  try {
    // ── 0. Limit Image Dimensions ─────────────────────────────────────────
    if (!isVideo) {
      const isImage = /\.(jpg|jpeg|png|heic|webp)$/i.test(localUri.split('?')[0]);
      if (isImage) {
        dimensionLimitedUri = await limitImageDimensions(localUri);
      }
    }

    if (isVideo) {
      const stat = await RNFS.stat(cleanOriginal);
      const fileSizeMB = stat.size / (1024 * 1024);
      if (fileSizeMB > 30) {
        compressedUri = await Video.compress(
          localUri,
          { compressionMethod: 'auto' },
          (p) => onCompressionProgress?.(Math.round(p * 100)),
        );
      }
    } else {
      // limitImageDimensions already capped size — upload the file as-is, no additional compression
    }
    const uploadUri = compressedUri ?? dimensionLimitedUri;
    const cleanUpload = uploadUri.startsWith('file://') ? uploadUri.slice(7) : uploadUri;

    const uuid = meta.uuid_uuid ?? await generateUuidGlobal();


    const rawExt = localUri.split('.').pop()?.split('?')[0]?.toLowerCase() ?? 'bin';
    const ext = MIME_BY_EXT[rawExt] ? rawExt : 'bin';
    const mime = isVideo ? 'video/mp4' : (meta.file_type ?? MIME_BY_EXT[rawExt] ?? 'application/octet-stream');
    const fileBase = sanitizeDisplayName(meta.display_name) || String(meta.reference_id);
    const dbSuffix = meta?.file_name ? null : await getNextSuffixForBase(fileBase, meta.reference_id, meta.reference_type);
    const suffix = dbSuffix != null && meta?.starting_suffix != null
      ? Math.max(dbSuffix, meta.starting_suffix)
      : dbSuffix;
    const fileName = meta?.file_name
      ? meta.file_name
      : isVideo
        ? `${fileBase}_${suffix}.mp4`
        : `${fileBase}_${suffix}.${ext}`;
    // ── UUID + Transaction Sync ─────────────────────────────
const requestUrl = Environment.middleWareUrl + '/Attachment/AddAttachmentMobile';

    const transactionPayload = {
      local_uri: localUri,
      is_video: isVideo,
      file_type: mime,
      filename: fileName,
      work_order_id: MathTruncStringHandler(isEstimateWorkflowMeta(meta) ? 0 : meta.work_order_id ?? attachmentWorkOrderId(meta)),
      reference_id: MathTruncStringHandler(meta.reference_id),
      reference_type: meta.reference_type,
      uuid_uuid: uuid,
      device_local_db_id: 2,
      action: APIMETHODS.POST,
      ...(meta?.attachment_id
        ? { is_edit: true, existing_attachment_id: String(MathTruncStringHandler(meta.attachment_id)) }
        : {}),
    };

      const transaction_object = {
      table_name: tableName.attachment,
      transaction_type: transactionType.TYPE_ADD,
      server_sync: false,
      client_id: uuid,
      request_uri: requestUrl,
      transaction_data: JSON.stringify(transactionPayload),
      priority: priorityValc(transactionType.TYPE_ADD),
    }
try {
  await addTransactionInUUID(transactionPayload, uuid);

  await insertTransactionFromObject(transaction_object);


} catch (e) {
  // UUID Transaction Insert Error
}

let transId = null;

try {
  const transactionRes = await getTransactionIdFun(uuid);

  transId = transactionRes?.[0]?.transaction_id ?? null;

  if (transId) {
    await UpdateTransactionIdInUUID(
      transId,
      uuid,
    );
  }
} catch (e) {
  // UUID TransactionId Update Error
}
    const sasData = await postMediaAttachByUrl(fileName, uuid, meta.reference_type, MathTruncStringHandler(meta.reference_id), meta.attachment_id ?? 0)
      .catch(async err => {
        if (err.code === 'FILENAME_EXISTS') {
          err.attemptedFileName = fileName;
          await DeleteTransactionTransactionUploader(uuid).catch(() => {});
        }
        throw err;
      });
    const { upload_url, blob_url, filename } = sasData;

    let speedLastWritten = 0;
    let speedLastTime = Date.now();
    await uploadFileToAzureBlob(cleanUpload, upload_url, (written, total) => {
      if (onSpeed && isVideo) {
        const now = Date.now();
        const elapsed = (now - speedLastTime) / 1000;
        const delta = written - speedLastWritten;
        if (elapsed >= 1 && delta > 0) {
          onSpeed(delta / elapsed);
          speedLastWritten = written;
          speedLastTime = now;
        }
      }
      if (total > 0) onProgress?.(Math.round((written / total) * 90));
    });
    onProgress?.(90);

    const regData = {
      file_type: mime,
      filename,
      // Server expects STRING ids here — sending a numeric id made the edit
      // register throw a backend NullReference on iOS while Android (strings)
      // succeeded. MathTruncStringHandler returns a number on iOS (needed for
      // local SQLite), so String()-wrap only for this server payload.
      work_order_id: String(MathTruncStringHandler(isEstimateWorkflowMeta(meta) ? 0 : meta.work_order_id ?? attachmentWorkOrderId(meta))),
      reference_id: String(MathTruncStringHandler(meta.reference_id)),
      reference_type: meta.reference_type,
      uuid_uuid: uuid,
      created_date: `${new Date()}`,
      // Was hardcoded to 0 — always telling the server "this is a brand-new
      // attachment" even when updateAttachmentImage passed a real existing
      // attachment_id to update in place. That's why every edit created a
      // fresh duplicate attachment server-side instead of replacing the
      // original. meta.attachment_id is already correctly threaded through
      // to the SAS/upload-url step above; it just never reached this final
      // registration call. Genuine new uploads never set meta.attachment_id,
      // so this still defaults to 0 for them.
      // Passing the PREVIOUS attachment's real id (instead of always 0) makes the
      // backend update that record in place rather than minting a new one — used
      // for signature re-saves/edits so a WO keeps one row per signature stage
      // instead of accumulating a new attachment on every edit.
      attachment_id: meta?.attachment_id ?? meta?.existing_attachment_id ?? 0,
      path_url: blob_url,
      device_local_db_id: '2',
      action: APIMETHODS.POST,
      ...(meta.reference_type === notesTagsTypes.equipment && meta?.is_dataplate
        ? { is_dataplate: meta.is_dataplate }
        : {}),
    };
    const res = await postMediaAttachForBlob(regData, uuid);
    if (!res?.success) throw new Error(res?.message || 'Failed to register attachment');
    onProgress?.(95);
// ── Update UUID + Transaction Sync ─────────────────────
try {
  const attachmentResponse = res?.data?.attachment;
  if (transId) {
    await UpdateTransactionFun(
      transId,
      res?.data ? JSON.stringify(res?.data) : null,
      attachmentResponse?.attachment_id != null ? MathTruncStringHandler(attachmentResponse?.attachment_id) : 0,
      0,
      null,
    );
    await UpdateTransactionInUUID(attachmentResponse, transId, uuid);
  }
} catch (e) {
  // UUID Final Sync Error
}
    const attachmentRecord = res?.data?.attachment;
    const attachmentlinkRecords = res?.data?.attachment_link;
    const thumbnailUrl = attachmentRecord?.thumbnail_url ?? null;
    // API already returns the SAS-signed original URL as attachmentsas — no extra fetch needed
    let sasUrl = unwrapDoubleEncodedSasUrl(attachmentRecord?.attachmentsas ?? null);
    if (!sasUrl) {
      try {
        sasUrl = await getAttachmentSasUrlByPathUrl(
          attachmentRecord?.path_url,
          attachmentRecord?.attachment_id,
        );
      } catch (e) {
        // SAS read URL failed
      }
    }

    const recordToSave = {
      ...attachmentRecord,
      reference_id: attachmentRecord?.reference_id ?? MathTruncStringHandler(meta.reference_id),
      reference_type: attachmentRecord?.reference_type ?? meta.reference_type,
    };
    let localCopyPath = null;

    // For videos: instead of deleting the compressed file (done in finally),
    // move it to DocumentDirectory so VideoComponent can play it instantly
    // from local storage rather than streaming from Azure on every open.
    let localVideoPath = null;
    if (isVideo && compressedUri) {
      const srcPath = compressedUri.startsWith('file://') ? compressedUri.slice(7) : compressedUri;
      const destName = `video_${attachmentRecord?.attachment_id || uuid}.mp4`;
      const destPath = `${RNFS.DocumentDirectoryPath}/${destName}`;
      try {
        await RNFS.moveFile(srcPath, destPath);
        localVideoPath = `file://${destPath}`;
        compressedUri = null; // already moved — skip deletion in finally
      } catch (moveErr) {
        // Could not persist local video copy
        // compressedUri stays set → finally block will clean it up
      }
    } else if (isVideo) {
      const destPath = `${RNFS.DocumentDirectoryPath}/video_${attachmentRecord?.attachment_id || uuid}.mp4`;
      try {
        await RNFS.unlink(destPath).catch(() => {});
        await RNFS.copyFile(cleanUpload, destPath);
        localVideoPath = `file://${destPath}`;
      } catch (copyErr) {
        localVideoPath = null;
      }
    }

    // Store local path as original_path_url so VideoComponent reads locally;
    // fall back to Azure SAS URL if local copy could not be persisted.
    if (!skipDbInsert) {
      const insertResult = await insertAttachment(recordToSave, recordToSave.path_url, localVideoPath || sasUrl, thumbnailUrl)
        .catch(e => { console.error('[_uploadAttachmentToBlob] insertAttachment:', e); return null; });
      const serverAttachmentId = normalizeId(attachmentRecord?.attachment_id);
      const cacheId = normalizeId(insertResult?.localId) ?? serverAttachmentId;
      const reusedStableRow = cacheId != null && cacheId !== serverAttachmentId;

      const linksToSave =
        Array.isArray(attachmentlinkRecords) && attachmentlinkRecords.length > 0
          ? attachmentlinkRecords
          : [{
              attachment_id: attachmentRecord?.attachment_id,
              reference_id: MathTruncStringHandler(meta.reference_id),
              reference_type: meta.reference_type,
              is_primary: 1,
              sponsor_id: attachmentRecord?.sponsor_id,
              created_by: attachmentRecord?.created_by,
              created_date: attachmentRecord?.created_date ?? `${new Date()}`,
              attachment_link_id: null,
            }];
      if (!(meta?.signature_exists || meta?.pdf_exists)) {
        await insertAttachmentLinks(linksToSave)
          .catch(e => console.error('[_uploadAttachmentToBlob] insertAttachmentLinks:', e));
      }
      if (attachmentRecord?.reference_type === notesTagsTypes.work_order_step || attachmentRecord?.reference_type === notesTagsTypes.work_order) {
        const { getWoStatsBasedOnId } = useWorkOrderListStore.getState();
        getWoStatsBasedOnId(MathTruncStringHandler(attachmentRecord?.work_order_id), { attachment: true });
      }

      // We already have the exact bytes we just uploaded sitting on disk (cleanUpload) —
      // copy them straight into ninepack instead of leaving this device to fall back to
      // the remote SAS URL like every other device does. Images only, matching
      // queueAttachmentsForDownload's existing video exclusion (too large to double-cache).
      if (!isVideo && cacheId) {
        const persistedFileName = recordToSave.file_name || recordToSave.filename || fileName;
        const localNinepackPath = await cacheOriginalToNinepack(cleanUpload, cacheId, persistedFileName);
        if (localNinepackPath) {
          await updateAttachmentUrlsById(cacheId, recordToSave.path_url, localNinepackPath, null)
            .catch(e => console.warn('[_uploadAttachmentToBlob] ninepack path update:', e));
          notifyLocalAttachmentCached(recordToSave, cacheId);
          localCopyPath = localNinepackPath;
        }
        // Thumbnail is server-generated — no local bytes to copy, so let the existing
        // background-downloader queue fetch it. It will see the original already exists
        // at the path above and skip re-downloading that half.
        queueAttachmentsForDownload(
          [{ ...recordToSave, id: cacheId, thumbnail_url: thumbnailUrl }],
          reusedStableRow ? { forceRefresh: true, skipOriginal: true } : undefined,
        ).catch(() => {});
      }
    }

    onProgress?.(100);
    return { attachmentRecord, sasUrl, attachmentlinkRecords, localPath: localCopyPath };
  } finally {
    clearUploadInFlightSoon(inFlightKey);
    const stripScheme = p => (p?.startsWith('file://') ? p.slice(7) : p);
    const resizedPath = stripScheme(dimensionLimitedUri);
    if (resizedPath && resizedPath !== stripScheme(localUri)) {
      await RNFS.unlink(resizedPath).catch(() => {});
    }
    if (compressedUri && compressedUri !== localUri) {
      const p = compressedUri.startsWith('file://') ? compressedUri.slice(7) : compressedUri;
      await RNFS.unlink(p).catch(error => {
        console.error('[AttachmentServices] _uploadAttachmentToBlob compressed file cleanup failed:', error);
      });
    }
  }
};

export const uploadMediaToBlob = async (localUri, meta, onProgress) => {
  const { isConnected } = await NetInfo.fetch();
  if (!isConnected) return _buildPendingRecord(localUri, meta);
  return _uploadAttachmentToBlob(localUri, meta, onProgress, { isVideo: false });
};

export const uploadVideoToBlob = async (videoPath, meta, { onProgress, onSpeed, maxSizeMB = 1500, onCompressionProgress = null } = {}) => {
  const { isConnected } = await NetInfo.fetch();
  if (!isConnected) return _buildPendingRecord(videoPath, { ...meta, is_video: true });
  return _uploadAttachmentToBlob(videoPath, meta, onProgress, { isVideo: true, maxSizeMB, onSpeed, onCompressionProgress });
};

/**
 * Rename an existing attachment — no re-upload, just updates filename on the
 * server record and in local DB, following the same pattern as updateAttachmentImage.
 */
const ninepackDirPath = () =>
  `${Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath}/ninepack`;

const isRemoteAttachmentUrl = value => typeof value === 'string' && value.startsWith('http');

const attachmentHomeRef = (row, attachment) => {
  const referenceId = row?.reference_id ?? attachment?.home_reference_id ?? attachment?.reference_id;
  const referenceType = row?.reference_type ?? attachment?.home_reference_type ?? attachment?.reference_type;
  const workOrderId = row?.work_order_id || attachment?.work_order_id || attachment?.workorder_id || referenceId;
  return { referenceId, referenceType, workOrderId };
};

const removeStaleCachedCopies = async (attachmentId, fileName) => {
  if (!attachmentId || !fileName) return;
  const ninepackDir = ninepackDirPath();
  const paths = [
    `${ninepackDir}/${fileName}`,
    `${ninepackDir}/thumb_${fileName}`,
    localAttachmentPath(attachmentId, fileName),
    localThumbnailPath(attachmentId, fileName),
    legacyThumbnailPath(attachmentId, fileName),
  ];
  new Set([fileName, sanitizeDisplayName(fileName), ninepackSafeName(fileName)]).forEach(name => {
    paths.push(
      `${ninepackDir}/${attachmentId}_${name}`,
      `${ninepackDir}/${attachmentId}_thumb_${name}`,
      `${ninepackDir}/${attachmentId}_thumb_${thumbnailFileName(name)}`,
    );
  });
  await Promise.all(paths.map(path => RNFS.unlink(path).catch(() => {})));
};

const findPendingEditTransaction = attachmentId =>
  new Promise(resolve =>
    db.transaction(tx =>
      tx.executeSql(
        `SELECT transaction_id, transaction_data FROM Transactions WHERE server_sync = 0 AND table_name = ? AND transaction_data LIKE '%"is_edit":true%' AND transaction_data LIKE ? ORDER BY transaction_id DESC LIMIT 1`,
        [tableName.attachment, `%"existing_attachment_id":"${attachmentId}"%`],
        (_, rs) => {
          if (rs.rows.length === 0) return resolve(null);
          const item = rs.rows.item(0);
          try {
            resolve({ transactionId: item.transaction_id, data: JSON.parse(item.transaction_data) });
          } catch (_e) {
            resolve(null);
          }
        },
        () => { resolve(null); return true; },
      )
    )
  );

const updateTransactionDataById = (transactionId, data) =>
  new Promise((resolve, reject) =>
    db.transaction(tx =>
      tx.executeSql(
        'UPDATE Transactions SET transaction_data = ? WHERE transaction_id = ?',
        [JSON.stringify(data), transactionId],
        (_, r) => resolve(r),
        (_, e) => { reject(e); return true; },
      )
    )
  );

export const readAttachmentRowForRename = attachmentId =>
  new Promise(resolve =>
    db.transaction(tx =>
      tx.executeSql(
        'SELECT id, file_name, file_type, path_url, original_path_url, thumbnail_url, work_order_id, reference_id, reference_type, created_date FROM attachment WHERE id = ?',
        [MathTruncStringHandler(attachmentId)],
        (_, rs) => resolve(rs.rows.length > 0 ? rs.rows.item(0) : null),
        () => { resolve(null); return true; },
      )
    )
  );

const readAttachmentRowByUuid = uuid =>
  new Promise(resolve =>
    db.transaction(tx =>
      tx.executeSql(
        'SELECT id, file_name, file_type, path_url, original_path_url, thumbnail_url, work_order_id, reference_id, reference_type, created_date FROM attachment WHERE uuid_id = ? LIMIT 1',
        [String(uuid)],
        (_, rs) => resolve(rs.rows.length > 0 ? rs.rows.item(0) : null),
        () => { resolve(null); return true; },
      )
    )
  );

const findPendingUploadForAttachment = async rawId => {
  if (rawId == null || rawId === '') return null;
  const data = await checkForExistedTransaction(String(rawId)).catch(() => null);
  return data?.local_uri && !data?.is_rename && !data?.is_edit ? data : null;
};

const resolveAttachmentForSync = async rawId => {
  const idStr = String(rawId ?? '');
  const pendingUpload = await findPendingUploadForAttachment(idStr);
  if (pendingUpload) {
    return { pendingUpload, id: idStr, row: await readAttachmentRowForRename(idStr) };
  }
  const row = (await readAttachmentRowForRename(idStr)) ?? (await readAttachmentRowByUuid(idStr));
  return {
    pendingUpload: null,
    row,
    id: String(MathTruncStringHandler(row?.id ?? idStr)),
  };
};

const setPendingUploadFileName = (rawId, pendingUpload, newFileName) =>
  UpdateReqBodyInTransactionBasedOnClientId(
    String(rawId),
    JSON.stringify({ ...pendingUpload, filename: newFileName }),
  );

export const moveRenamedCacheFiles = async (attachmentId, oldFileName, newFileName) => {
  const moved = [];
  if (!attachmentId || !oldFileName || !newFileName || oldFileName === newFileName) return moved;
  const ninepackDir = ninepackDirPath();
  const documentsDir = RNFS.DocumentDirectoryPath;
  const documentsName = path => path.slice(documentsDir.length + 1);
  const newSafeName = ninepackSafeName(newFileName);
  const oldNames = [...new Set([ninepackSafeName(oldFileName), oldFileName, sanitizeDisplayName(oldFileName)])];
  const candidates = [
    ...oldNames.map(name => [ninepackDir, `${attachmentId}_${name}`, `${attachmentId}_${newSafeName}`]),
    ...oldNames.map(name => [ninepackDir, `${attachmentId}_thumb_${thumbnailFileName(name)}`, ninepackThumbName(attachmentId, newFileName)]),
    ...oldNames.map(name => [ninepackDir, `${attachmentId}_thumb_${name}`, ninepackThumbName(attachmentId, newFileName)]),
    [documentsDir, documentsName(localAttachmentPath(attachmentId, oldFileName)), documentsName(localAttachmentPath(attachmentId, newFileName))],
    [documentsDir, documentsName(localThumbnailPath(attachmentId, oldFileName)), documentsName(localThumbnailPath(attachmentId, newFileName))],
    [documentsDir, documentsName(legacyThumbnailPath(attachmentId, oldFileName)), documentsName(localThumbnailPath(attachmentId, newFileName))],
  ];
  const seen = new Set();
  const movedTargets = new Set();
  for (const [dir, fromName, toName] of candidates) {
    const fromPath = `${dir}/${fromName}`;
    const toPath = `${dir}/${toName}`;
    if (fromName === toName || seen.has(fromPath) || movedTargets.has(toPath)) continue;
    seen.add(fromPath);
    try {
      if (!(await RNFS.exists(fromPath))) continue;
      await RNFS.unlink(toPath).catch(() => {});
      await RNFS.moveFile(fromPath, toPath);
      movedTargets.add(toPath);
      moved.push({ dir, inNinepack: dir === ninepackDir, fromName, toName });
    } catch (e) {
      console.warn('[renameAttachment] cache move failed:', e?.message || String(e));
    }
  }
  return moved;
};

const restoreRenamedCacheFiles = async moved => {
  for (const { dir, fromName, toName } of moved) {
    await RNFS.moveFile(`${dir}/${toName}`, `${dir}/${fromName}`).catch(() => {});
  }
};

const isMovedCacheFile = (value, m) =>
  m.inNinepack
    ? value.endsWith(`/ninepack/${m.fromName}`)
    : value.endsWith(`/${m.fromName}`) && !value.endsWith(`/ninepack/${m.fromName}`);

const renamedPathValue = (field, value, moved, server) => {
  if (!value) return value;
  if (!isRemoteAttachmentUrl(value)) {
    const match = moved.find(m => isMovedCacheFile(value, m));
    return match ? `${value.slice(0, -match.fromName.length)}${match.toName}` : value;
  }
  if (field === 'path_url' || field === 'file_path') return server.pathUrl || value;
  if (field === 'thumbnail_url') return server.thumbnailUrl || value;
  return server.sasUrl || value;
};

const applyRenameLocally = async (attachmentId, row, oldFileName, newFileName, serverAttachment) => {
  const server = {
    pathUrl: serverAttachment?.path_url || null,
    sasUrl: unwrapDoubleEncodedSasUrl(serverAttachment?.attachmentsas ?? null) || null,
    thumbnailUrl: serverAttachment?.thumbnail_url || null,
  };
  const moved = await moveRenamedCacheFiles(attachmentId, oldFileName, newFileName);
  const pathUrl = server.pathUrl || row?.path_url || null;
  const movedOriginals = moved.filter(m => !m.fromName.startsWith(`${attachmentId}_thumb_`));
  const movedOriginal = movedOriginals.find(m => m.inNinepack) ?? movedOriginals[0];
  let originalPathUrl = renamedPathValue('original_path_url', row?.original_path_url, moved, server) || null;
  if (movedOriginal && (!originalPathUrl || isRemoteAttachmentUrl(originalPathUrl))) {
    originalPathUrl = `${movedOriginal.dir}/${movedOriginal.toName}`;
  }
  const thumbnailUrl = renamedPathValue('thumbnail_url', row?.thumbnail_url, moved, server) || null;
  try {
    await new Promise((resolve, reject) =>
      db.transaction(tx =>
        tx.executeSql(
          'UPDATE attachment SET file_name = ?, path_url = COALESCE(?, path_url), original_path_url = COALESCE(?, original_path_url), thumbnail_url = COALESCE(?, thumbnail_url) WHERE id = ?',
          [newFileName, pathUrl, originalPathUrl, thumbnailUrl, MathTruncStringHandler(attachmentId)],
          (_, r) => {
            console.log('[renameAttachment] DB rows updated:', r.rowsAffected);
            resolve(r);
          },
          (_, e) => { console.warn('[renameAttachment] DB update failed:', e); reject(e); return true; },
        )
      )
    );
  } catch (e) {
    await restoreRenamedCacheFiles(moved);
    throw e;
  }
  return { moved, server, pathUrl, originalPathUrl, thumbnailUrl };
};

const RENAME_PATH_FIELDS = ['path_url', 'file_path', 'original_path_url', 'original_file_path', 'local_file_path', 'thumbnail_url'];

const buildRenamedRecord = (baseRecord, attachmentId, newFileName, local) => {
  const record = {
    ...baseRecord,
    id:              attachmentId,
    attachment_id:   attachmentId,
    attachment_name: newFileName,
    file_name:       newFileName,
    filename:        newFileName,
  };
  RENAME_PATH_FIELDS.forEach(field => {
    if (record[field]) record[field] = renamedPathValue(field, record[field], local.moved, local.server);
  });
  if (local.pathUrl) record.path_url = local.pathUrl;
  if (local.originalPathUrl) {
    record.original_path_url = local.originalPathUrl;
    record.original_file_path = local.originalPathUrl;
  }
  if (local.thumbnailUrl) record.thumbnail_url = local.thumbnailUrl;
  return record;
};

const publishRenamedAttachment = (record, attachmentId, { skipStore = false } = {}) => {
  EventRegister.emit('EventListener for Library add', record);

  if (
    !skipStore && (
      record.reference_type === notesTagsTypes.work_order ||
      record.reference_type === notesTagsTypes.work_order_step ||
      record.reference_type === notesTagsTypes.customer
    )
  ) {
    const existing = useWorkOrderListStore.getState().attachmentsById?.[normalizeId(attachmentId)];
    useWorkOrderListStore.getState().upsertAttachment({ ...(existing ?? {}), ...record });
  }

  if (record.reference_type === notesTagsTypes.work_order_step) {
    const stepId = MathTruncStringHandler(record.reference_id);
    const { stepsById, updateStep } = useWorkflowDataStore.getState();
    const curList = stepsById[stepId]?.attachment_list ?? [];
    const newList = curList.map(att =>
      String(att?.attachment_id ?? att?.id) === attachmentId
        ? { ...att, ...record }
        : att
    );
    updateStep(stepId, { attachment_list: newList });
  }
};

export const renameAttachment = async (oldAttachment, newFileName) => {
  const inFlightKey = markRenameInFlight(oldAttachment?.id || oldAttachment?.attachment_id);
  try {
    return await _renameAttachment(oldAttachment, newFileName);
  } finally {
    clearRenameInFlightSoon(inFlightKey);
  }
};

const _renameAttachment = async (oldAttachment, newFileName) => {
  const attachmentId = String(MathTruncStringHandler(oldAttachment?.id || oldAttachment?.attachment_id || ''));
  const { isConnected } = await NetInfo.fetch();
  const row = await readAttachmentRowForRename(attachmentId);
  const oldFileName = row?.file_name || oldAttachment?.file_name || oldAttachment?.attachment_name || oldAttachment?.filename;
  const currentPathUrl = isRemoteAttachmentUrl(row?.path_url)
    ? row.path_url
    : (oldAttachment.path_url || oldAttachment.file_path || oldAttachment.original_file_path || oldAttachment.original_path_url);
  let serverAttachment = null;

  const rawId = oldAttachment?.id ?? oldAttachment?.attachment_id;
  const pendingUpload = await findPendingUploadForAttachment(rawId);
  if (pendingUpload) {
    await setPendingUploadFileName(rawId, pendingUpload, newFileName);
    const pendingLocal = await applyRenameLocally(attachmentId, row, oldFileName, newFileName, null);
    const pendingRecord = buildRenamedRecord(oldAttachment, attachmentId, newFileName, pendingLocal);
    publishRenamedAttachment(pendingRecord, attachmentId, { skipStore: true });
    return pendingRecord;
  }

  const homeRef = attachmentHomeRef(row, oldAttachment);

  if (isConnected) {
    const renamePayload = {
      file_type:          row?.file_type ?? oldAttachment.file_type,
      filename:           newFileName,
      file_name:          newFileName,
      // Customer/Equipment library screens build their attachment objects with a
      // `workorder_id` field (no underscore) instead of `work_order_id`, so reading
      // the latter here was always undefined for those screens — MathTruncStringHandler
      // passes undefined through untouched, and String(undefined) sends the literal
      // string "undefined" to the server, which the backend rejects with a 400.
      // Fall back the same way the upload/registration payload already does
      // (meta.work_order_id ?? meta.reference_id).
      work_order_id:      String(MathTruncStringHandler(homeRef.workOrderId)),
      reference_id:       String(MathTruncStringHandler(homeRef.referenceId)),
      reference_type:     homeRef.referenceType,
      uuid_uuid:          await generateUuidGlobal(),
      attachment_id:      MathTruncStringHandler(attachmentId),
      path_url:           currentPathUrl,
      device_local_db_id: '2',
      action:             APIMETHODS.POST,
    };
    const res = await postMediaAttachForBlob(renamePayload);
    if (!res?.success) throw new Error(res?.message || 'Failed to rename attachment');
    serverAttachment = res?.data?.attachment ?? null;
  }

  const latestRow = isConnected ? ((await readAttachmentRowForRename(attachmentId)) ?? row) : row;
  const local = await applyRenameLocally(attachmentId, latestRow, oldFileName, newFileName, serverAttachment);

  if (!isConnected) {
    const uuid = await generateUuidGlobal();
    await insertTransactionFromObject({
      table_name:       tableName.attachment,
      transaction_type: transactionType.TYPE_EDIT_ATTACHMENT,
      server_sync:      false,
      client_id:        uuid,
      request_uri:      `${Environment.middleWareUrl}/Attachment/AddAttachmentMobile`,
      transaction_data: JSON.stringify({
        is_rename:      true,
        attachment_id:  MathTruncStringHandler(attachmentId),
        filename:       newFileName,
        file_name:      newFileName,
        file_type:      row?.file_type ?? oldAttachment.file_type,
        path_url:       currentPathUrl,
        work_order_id:  MathTruncStringHandler(homeRef.workOrderId),
        reference_id:   MathTruncStringHandler(homeRef.referenceId),
        reference_type: homeRef.referenceType,
      }),
      priority: priorityValc(transactionType.TYPE_EDIT_ATTACHMENT),
    }).catch(e => console.warn('[renameAttachment] queue transaction failed:', e));
  }

  const updatedRecord = buildRenamedRecord(oldAttachment, attachmentId, newFileName, local);
  publishRenamedAttachment(updatedRecord, attachmentId);
  return updatedRecord;
};

export const syncPendingRename = async transaction => {
  const jsonData = transaction?.transaction_data ? JSON.parse(transaction.transaction_data) : {};
  const inFlightKey = markRenameInFlight(jsonData.attachment_id);
  try {
    return await _syncPendingRename(transaction, jsonData);
  } finally {
    clearRenameInFlightSoon(inFlightKey);
  }
};

const _syncPendingRename = async (transaction, jsonData) => {
  const rawId = jsonData.attachment_id ?? '';
  const newFileName = jsonData.filename || jsonData.file_name;
  if (!rawId || !newFileName) throw new Error('syncPendingRename: missing attachment id or file name');

  const target = await resolveAttachmentForSync(rawId);
  if (target.pendingUpload) {
    await setPendingUploadFileName(rawId, target.pendingUpload, newFileName);
    await UpdateTransactionFun(transaction.transaction_id, JSON.stringify({ folded_into_upload: true }), 0, 0, null);
    return;
  }

  const attachmentId = target.id;
  const row = target.row;
  const serverKey = markRenameInFlight(attachmentId);
  try {
    await _postPendingRename(transaction, jsonData, attachmentId, row, newFileName);
  } finally {
    clearRenameInFlightSoon(serverKey);
  }
};

const _postPendingRename = async (transaction, jsonData, attachmentId, row, newFileName) => {
  const res = await postMediaAttachForBlob({
    file_type:          row?.file_type ?? jsonData.file_type,
    filename:           newFileName,
    file_name:          newFileName,
    work_order_id:      String(MathTruncStringHandler(
                          row?.work_order_id ?? jsonData.work_order_id ?? row?.reference_id ?? jsonData.reference_id
                        )),
    reference_id:       String(MathTruncStringHandler(row?.reference_id ?? jsonData.reference_id)),
    reference_type:     row?.reference_type ?? jsonData.reference_type,
    uuid_uuid:          await generateUuidGlobal(),
    attachment_id:      MathTruncStringHandler(attachmentId),
    path_url:           isRemoteAttachmentUrl(row?.path_url) ? row.path_url : jsonData.path_url,
    device_local_db_id: '2',
    action:             APIMETHODS.POST,
  });
  if (!res?.success) throw new Error(res?.message || 'Failed to sync attachment rename');

  const latestRow = (await readAttachmentRowForRename(attachmentId)) ?? row;
  const local = await applyRenameLocally(attachmentId, latestRow, row?.file_name || newFileName, newFileName, res?.data?.attachment ?? null);
  const baseRecord = row
    ? {
        file_type:      row.file_type,
        work_order_id:  row.work_order_id,
        reference_id:   row.reference_id,
        reference_type: row.reference_type,
        created_date:   row.created_date,
      }
    : {
        file_type:      jsonData.file_type,
        work_order_id:  jsonData.work_order_id,
        reference_id:   jsonData.reference_id,
        reference_type: jsonData.reference_type,
      };
  publishRenamedAttachment(buildRenamedRecord(baseRecord, attachmentId, newFileName, local), attachmentId);

  await UpdateTransactionFun(transaction.transaction_id, JSON.stringify(res), MathTruncStringHandler(attachmentId), 0, null);
};

/**
 * Replace an already-uploaded image with an edited version.
 *
 * Online:  Uploads the edited file using the SAME filename so the server
 *          updates the existing attachment record. Local DB is updated after
 *          a successful server response — nothing is changed if the upload fails.
 *
 * Offline: Copies the edited file to DocumentDirectory, updates the local DB
 *          record immediately, and queues a TYPE_EDIT_ATTACHMENT transaction
 *          so the upload runs automatically when connectivity is restored.
 */
export const updateAttachmentImage = async (oldAttachment, editedLocalPath, onProgress) => {
  const { isConnected } = await NetInfo.fetch();

  // Strip any trailing ".0" (ids arrive as floats like "43820.0" on iOS) so the
  // DB WHERE id = ? matches and the server doesn't get a malformed id.
  const attachmentId = String(MathTruncStringHandler(oldAttachment?.id || oldAttachment?.attachment_id || ''));
  const row          = await readAttachmentRowForRename(attachmentId);
  const fileName     = row?.file_name || oldAttachment?.file_name || oldAttachment?.attachment_name || oldAttachment?.filename || '';
  const fileType     = row?.file_type ?? oldAttachment.file_type;
  const homeRef      = attachmentHomeRef(row, oldAttachment);
  const pendingUpload = await findPendingUploadForAttachment(oldAttachment?.id ?? oldAttachment?.attachment_id);

  if (isConnected && !pendingUpload) {
    // ── Online path ─────────────────────────────────────────────────────────
    // Upload with same filename → server replaces existing blob + record.
    // skipDbInsert = true so we do NOT insert a new local row; we update the
    // existing one below only after the server confirms success.
    const uploadMeta = {
      work_order_id:  MathTruncStringHandler(homeRef.workOrderId),
      reference_id:   MathTruncStringHandler(homeRef.referenceId),
      reference_type: homeRef.referenceType,
      attachment_id:  MathTruncStringHandler(attachmentId),
      display_name:   fileName,
      uuid_uuid:      await generateUuidGlobal(),
      file_name:      fileName,   // same filename → server updates existing record
      file_type:      fileType,
    };
    const { attachmentRecord, sasUrl } = await _uploadAttachmentToBlob(
      editedLocalPath,
      uploadMeta,
      onProgress,
      { skipDbInsert: true },
    );

    const newSasUrl    = sasUrl ?? attachmentRecord.path_url;

    // We already have the freshly-edited bytes on disk (editedLocalPath) — write them
    // straight into ninepack instead of leaving this device (and every other device)
    // to keep serving the pre-edit copy that's already cached at this same path.
    // cacheOriginalToNinepack unlinks any existing file at that path first, so this
    // correctly overwrites rather than silently failing (iOS) or leaving stale bytes.
    const localNinepackPath = await cacheOriginalToNinepack(editedLocalPath, attachmentId, fileName);
    if (localNinepackPath) markRecentLocalEdit(attachmentId);
    const newOriginalPath = localNinepackPath ?? newSasUrl;
    // Show the edited image everywhere: if the server hasn't produced a fresh
    // thumbnail yet, use the edited original so the list doesn't fall back to the
    // stale old thumbnail.
    const newThumbnail = attachmentRecord.thumbnail_url ?? newOriginalPath;

    // Server confirmed → update local DB in-place (path + thumbnail).
    await updateAttachmentUrlsById(
      attachmentId,
      attachmentRecord.path_url,
      newOriginalPath,
      newThumbnail,
    ).catch(e => console.warn('[updateAttachmentImage online] DB update:', e));

    // Remove the legacy plain-filename cache entry from before ninepack was keyed
    // by attachment_id — no longer written to, just cleaning up an orphaned file.
    const _ninepackDir = `${Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath}/ninepack`;
    await RNFS.unlink(`${_ninepackDir}/${fileName}`).catch(() => {});
    await RNFS.unlink(`${_ninepackDir}/thumb_${fileName}`).catch(() => {});

    // Thumbnail is server-generated — no local bytes to copy. forceRefresh:true
    // because a stale thumbnail from BEFORE this edit may already sit at the same
    // path; without it the exists-check would wrongly keep the old one.
    // skipOriginal:true — cacheOriginalToNinepack (above) already wrote the correct
    // edited bytes for the original on THIS device; re-queueing it here too used to
    // force-unlink that just-written file and then fail to re-fetch it (the blob is
    // still finalizing right after this same edit's upload, reliably 409s), leaving
    // the original permanently missing while only the thumbnail came back.
    if (localNinepackPath) {
      queueAttachmentsForDownload(
        [{ ...attachmentRecord, id: attachmentId, file_name: fileName, thumbnail_url: attachmentRecord.thumbnail_url }],
        { forceRefresh: true, skipOriginal: true },
      ).catch(() => {});
    }

    const updatedRecord = {
      ...oldAttachment,
      id:                 attachmentId,
      attachment_id:      String(attachmentRecord.attachment_id ?? attachmentId),
      file_path:          attachmentRecord.path_url,
      path_url:           attachmentRecord.path_url,
      original_file_path: newOriginalPath,
      original_path_url:  newOriginalPath,
      thumbnail_url:      newThumbnail,
      attachment_name:    fileName,
      file_name:          fileName,
      editTime:           String(Date.now()),
    };

    EventRegister.emit('EventListener for Library add', updatedRecord);

    // Persist editTime into the Zustand store too, not just the one-shot event above —
    // Library.js's own listener patches editTime straight into its local component state,
    // which is why the edit shows correctly right away in that same screen instance. But
    // a fresh remount (navigate away and back) rebuilds its list from DB (no editTime
    // column) merged with this store — without upsertAttachment here, that rebuilt item
    // has no cache-bust key, and the ninepack file keeps the exact same path/filename
    // (see feedback_ninepack_filename_stability), so Android's native image cache (Fresco)
    // serves the stale pre-edit bitmap for that same URI. Mirrors what SocketChanges.js
    // already does for remote-device edits via upsertAttachment.
    useWorkOrderListStore.getState().upsertAttachment(updatedRecord);

    // Keep WorkflowDataStore in sync so RenderWorkFlowAttachments re-renders immediately
    if (oldAttachment.reference_type === notesTagsTypes.work_order_step) {
      const stepId = MathTruncStringHandler(oldAttachment.reference_id);
      const { stepsById, updateStep } = useWorkflowDataStore.getState();
      const curList = stepsById[stepId]?.attachment_list ?? [];
      const newList = curList.map(att =>
        String(att?.attachment_id ?? att?.id) === attachmentId ||
        (att?.attachment_name ?? att?.file_name) === fileName
          ? { ...att, ...updatedRecord }
          : att
      );
      updateStep(stepId, { attachment_list: newList });
    }

    return updatedRecord;
  }

  // ── Offline path ───────────────────────────────────────────────────────────
  // Persist the edited file locally using the SAME filename so it overwrites the
  // previous pending copy if the user edits again before going online.
  const cleanPath  = editedLocalPath.startsWith('file://') ? editedLocalPath.slice(7) : editedLocalPath;
  const pendingLocalPath = pendingUpload?.local_uri
    ? (pendingUpload.local_uri.startsWith('file://') ? pendingUpload.local_uri.slice(7) : pendingUpload.local_uri)
    : null;
  const pendingRawId = String(oldAttachment?.id ?? oldAttachment?.attachment_id ?? '');
  const pendingEdit = pendingUpload ? null : await findPendingEditTransaction(attachmentId);
  const safeFileName = fileName.replace(/[\\/]/g, '_');
  const destPath   = pendingUpload
    ? `${RNFS.DocumentDirectoryPath}/${pendingRawId}_${Date.now()}_${safeFileName}`
    : `${RNFS.DocumentDirectoryPath}/${attachmentId}_edit_${safeFileName}`;
  const stagingPath = `${destPath}.tmp`;
  try {
    await RNFS.unlink(stagingPath).catch(() => {});
    await RNFS.copyFile(cleanPath, stagingPath);
    await RNFS.unlink(destPath).catch(() => {});
    await RNFS.moveFile(stagingPath, destPath);
  } catch (e) {
    await RNFS.unlink(stagingPath).catch(() => {});
    console.warn('[updateAttachmentImage offline] copy failed:', e);
    throw new Error('Could not save the edited image');
  }
  if (pendingUpload) {
    await UpdateReqBodyInTransactionBasedOnClientId(
      pendingRawId,
      JSON.stringify({ ...pendingUpload, local_uri: destPath }),
    );
    if (pendingLocalPath && pendingLocalPath !== destPath && pendingLocalPath.startsWith(RNFS.DocumentDirectoryPath)) {
      await RNFS.unlink(pendingLocalPath).catch(() => {});
    }
  }
  const persistedUri = `file://${destPath}`;

  // Remove the stale cached image + thumbnail so only the edited version is shown.
  await removeStaleCachedCopies(attachmentId, fileName);

  // Update local DB immediately so the UI shows the edited image. Set the
  // thumbnail to the local edited file too — passing null would make
  // updateAttachmentUrlsById's COALESCE keep the STALE old thumbnail, so
  // Library/CustLibrary (which prefer thumbnail_url) would show the pre-edit image.
  await updateAttachmentUrlsById(attachmentId, persistedUri, persistedUri, persistedUri)
    .catch(e => console.warn('[updateAttachmentImage offline] DB update:', e));

  const editRef = {
    filename:       fileName,
    file_type:      fileType,
    work_order_id:  MathTruncStringHandler(homeRef.workOrderId),
    reference_id:   MathTruncStringHandler(homeRef.referenceId),
    reference_type: homeRef.referenceType,
  };
  if (pendingEdit) {
    await updateTransactionDataById(pendingEdit.transactionId, { ...pendingEdit.data, ...editRef, local_uri: persistedUri });
    const previousEditPath = pendingEdit.data?.local_uri?.startsWith('file://')
      ? pendingEdit.data.local_uri.slice(7)
      : pendingEdit.data?.local_uri;
    if (previousEditPath && previousEditPath !== destPath && previousEditPath.startsWith(RNFS.DocumentDirectoryPath)) {
      await RNFS.unlink(previousEditPath).catch(() => {});
    }
  } else if (!pendingUpload) {
    const uuid = await generateUuidGlobal();
    await insertTransactionFromObject({
      table_name:       tableName.attachment,
      transaction_type: transactionType.TYPE_EDIT_ATTACHMENT,
      server_sync:      false,
      client_id:        uuid,
      request_uri:      `${Environment.middleWareUrl}/Attachment/AddAttachmentMobile`,
      transaction_data: JSON.stringify({
        local_uri:              persistedUri,
        is_edit:                true,
        existing_attachment_id: attachmentId,
        ...editRef,
        uuid_uuid:              uuid,
        is_video:               false,
        device_local_db_id:     2,
        action:                 APIMETHODS.POST,
      }),
      priority: priorityValc(transactionType.TYPE_EDIT_ATTACHMENT),
    }).catch(e => console.warn('[updateAttachmentImage offline] queue transaction:', e));
  }

  const offlineRecord = {
    ...oldAttachment,
    id:                 attachmentId,
    attachment_id:      attachmentId,
    file_path:          persistedUri,
    path_url:           persistedUri,
    original_file_path: persistedUri,
    original_path_url:  persistedUri,
    // Override the stale (remote) thumbnail so Library/CustLibrary show the edit.
    thumbnail_url:      persistedUri,
    attachment_name:    fileName,
    file_name:          fileName,
    editTime:           String(Date.now()),
  };

  EventRegister.emit('EventListener for Library add', offlineRecord);

  // See the matching comment in the online branch above — persists editTime so a
  // fresh Library.js remount still cache-busts past Fresco's stale bitmap for this
  // unchanged ninepack path/filename.
  useWorkOrderListStore.getState().upsertAttachment(offlineRecord);

  if (oldAttachment.reference_type === notesTagsTypes.work_order_step) {
    const stepId = MathTruncStringHandler(oldAttachment.reference_id);
    const { stepsById, updateStep } = useWorkflowDataStore.getState();
    const curList = stepsById[stepId]?.attachment_list ?? [];
    const newList = curList.map(att =>
      String(att?.attachment_id ?? att?.id) === attachmentId ||
      (att?.attachment_name ?? att?.file_name) === fileName
        ? { ...att, ...offlineRecord }
        : att
    );
    updateStep(stepId, { attachment_list: newList });
  }

  return offlineRecord;
};

/**
 * Called by TransactionUploader when it finds a pending blob attachment
 * (transaction_data contains a local_uri). Performs the full SAS upload flow
 * and marks the Transactions row as synced upon success.
 */
export const uploadPendingBlobAttachment = async (transaction) => {
  try {
    const jsonData = JSON.parse(transaction.transaction_data);
    const localUri = jsonData.local_uri;
    const uuid = jsonData.uuid_uuid;

    // ── Offline-edit sync path ─────────────────────────────────────────────
    // When an image was edited offline the transaction carries is_edit: true
    // and the existing server attachment_id. Upload with the same filename so
    // the server replaces the record, then update the local DB row in-place.
    if (jsonData.is_edit === true) {
      const editTarget = await resolveAttachmentForSync(jsonData.existing_attachment_id);
      if (editTarget.pendingUpload) {
        const stripScheme = p => (p && p.startsWith('file://') ? p.slice(7) : p);
        const pendingPath = stripScheme(editTarget.pendingUpload.local_uri);
        const editedPath = stripScheme(localUri);
        if (editedPath && pendingPath !== editedPath && await RNFS.exists(editedPath).catch(() => false)) {
          await UpdateReqBodyInTransactionBasedOnClientId(
            String(jsonData.existing_attachment_id),
            JSON.stringify({ ...editTarget.pendingUpload, local_uri: editedPath }),
          );
          if (pendingPath && pendingPath.startsWith(RNFS.DocumentDirectoryPath)) {
            await RNFS.unlink(pendingPath).catch(() => {});
          }
        }
        await UpdateTransactionFun(transaction.transaction_id, JSON.stringify({ folded_into_upload: true }), 0, 0, null);
        return;
      }
      const existingId = editTarget.id;
      const editRow = editTarget.row;
      const editFileName = editRow?.file_name || jsonData.filename;
      const editMeta = {
        uuid_uuid:      await generateUuidGlobal(),
        is_video:       false,
        reference_id:   editRow?.reference_id ?? jsonData.reference_id,
        reference_type: editRow?.reference_type ?? jsonData.reference_type,
        work_order_id:  editRow?.work_order_id || jsonData.work_order_id,
        attachment_id:  jsonData.existing_attachment_id != null ? MathTruncStringHandler(existingId) : undefined,
        file_name:      editFileName,
        file_type:      editRow?.file_type ?? jsonData.file_type ?? null,
      };
      const result = await _uploadAttachmentToBlob(localUri, editMeta, null, { skipDbInsert: true });
      if (!result?.attachmentRecord) throw new Error('uploadPendingBlobAttachment(edit): upload returned no record');

      const remoteOriginal = result.sasUrl ?? result.attachmentRecord.path_url;
      const cachedOriginal = await cacheOriginalToNinepack(localUri, existingId, editFileName);
      if (cachedOriginal) markRecentLocalEdit(existingId);
      const syncedOriginal = cachedOriginal ?? remoteOriginal;
      const syncedThumbnail = result.attachmentRecord.thumbnail_url ?? syncedOriginal;

      await updateAttachmentUrlsById(
        existingId,
        result.attachmentRecord.path_url,
        syncedOriginal,
        syncedThumbnail,
      ).catch(e => console.warn('[uploadPendingBlobAttachment edit] DB update:', e));

      if (cachedOriginal && result.attachmentRecord.thumbnail_url) {
        queueAttachmentsForDownload(
          [{ ...result.attachmentRecord, id: existingId, file_name: editFileName }],
          { forceRefresh: true, skipOriginal: true },
        ).catch(() => {});
      }

      // Notify mounted screens that the offline-edited image is now synced
      const syncedRecord = {
        id:                 existingId,
        attachment_id:      existingId,
        file_path:          result.attachmentRecord.path_url,
        path_url:           result.attachmentRecord.path_url,
        original_file_path: syncedOriginal,
        original_path_url:  syncedOriginal,
        thumbnail_url:      syncedThumbnail,
        file_name:          editFileName,
        attachment_name:    editFileName,
        file_type:          editMeta.file_type,
        reference_type:     jsonData.reference_type,
        reference_id:       jsonData.reference_id,
        editTime:           String(Date.now()),
      };
      EventRegister.emit('EventListener for Library add', syncedRecord);
      // See the matching comment in updateAttachmentImage above — persists editTime so a
      // fresh Library.js remount still cache-busts past Fresco's stale bitmap.
      useWorkOrderListStore.getState().upsertAttachment(syncedRecord);
      if (
        jsonData.reference_type === notesTagsTypes.work_order ||
        jsonData.reference_type === notesTagsTypes.work_order_step
      ) {
        const { getWoStatsBasedOnId } = useWorkOrderListStore.getState();
        getWoStatsBasedOnId(MathTruncStringHandler(jsonData.work_order_id), { attachment: true });
      }

      await UpdateTransactionFun(transaction.transaction_id, JSON.stringify(result), result.attachmentRecord?.attachment_id ?? 0, 0, null);

      // Clean up the locally persisted copy
      try {
        const cleanPath = localUri.startsWith('file://') ? localUri.slice(7) : localUri;
        if (cleanPath.startsWith(RNFS.DocumentDirectoryPath)) {
          await RNFS.unlink(cleanPath).catch(() => {});
        }
      } catch (_) {}
      return;
    }

    // ── Original new-upload sync path ──────────────────────────────────────
    const meta = {
      uuid_uuid:      uuid,
      is_video:       jsonData.is_video === true,
      reference_id:   jsonData.reference_id,
      reference_type: jsonData.reference_type,
      work_order_id:  jsonData.work_order_id,
      file_name: jsonData?.filename,
      file_type: jsonData?.file_type ?? null,
      existing_attachment_id: jsonData?.existing_attachment_id ?? null,
      is_dataplate: jsonData?.is_dataplate,
    };

    const result = await _uploadToBlobDirect(localUri, meta, null, uuid);
    if (!result?.attachmentRecord) throw new Error('uploadPendingBlobAttachment: upload returned no record');

    await UpdateTransactionFun(
      transaction.transaction_id,
      JSON.stringify(result),
      result.attachmentRecord?.attachment_id ?? 0,
      0,
      null,
    );
    await UpdateTransactionInUUID(result.attachmentRecord, transaction.transaction_id, uuid);

    // Notify Library if it is currently mounted so the pending item is replaced
    // with the real server record (correct SAS URL → video becomes playable).
    EventRegister.emit('EventListener for Library add', {
      ...result.attachmentRecord,
      file_path:          result.attachmentRecord?.path_url,
      original_file_path: result.sasUrl,
      id:                 result.attachmentRecord?.attachment_id,
      local_id:           uuid,
    });
    useWorkOrderListStore.getState().removeAttachmentById(uuid);

    if (
      Number(meta.reference_type) === notesTagsTypes.contact ||
      Number(meta.reference_type) === notesTagsTypes.technician
    ) {
      notifyAvatarChanged(meta.reference_type, result.attachmentRecord?.reference_id ?? meta.reference_id);
    }

    if (
      Number(meta.reference_type) === notesTagsTypes.work_order_pre_signature ||
      Number(meta.reference_type) === notesTagsTypes.work_order_post_signature
    ) {
      EventRegister.emit('WO_SIGNATURE_UPDATED', {
        sono: result.attachmentRecord?.reference_id ?? meta.reference_id,
      });
    }

    // Clean up the file we copied to DocumentDirectoryPath in _buildPendingRecord.
    try {
      const cleanPath = localUri.startsWith('file://') ? localUri.slice(7) : localUri;
      if (cleanPath.startsWith(RNFS.DocumentDirectoryPath)) {
        await RNFS.unlink(cleanPath).catch(error => {
          console.error('[AttachmentServices] uploadPendingBlobAttachment persisted file cleanup failed:', error);
        });
      }
    } catch (_) {
      console.error('[AttachmentServices] uploadPendingBlobAttachment cleanup failed:', _);
    }

  } catch (e) {
    throw e;
  }
};




export const deleteVideoAttachmentById = async (attachmentId) => {

    const url = `/Attachment/attachment/delete?attachment_id=${MathTruncStringHandler(attachmentId)}`;

  try {
    const response = await middlewareApi.delete(url);
    return response.data.success;
  } catch (error) {
    return false;
  }
}


export const formattedDateHandler = async (date) => {

    const formattedLoginDate = moment(date)
      .local()
      .format('YYYY-MM-DD HH:mm:ssZ');
    await saveLoginTimeStampAsync(
      formattedLoginDate,
      Strings.FORMATTEDLOGINDATE,
    );
  }

export const syncAttachmentsForCustomers = async (workOrders) => {
  try {
    const { getWoStatsBasedOnId, upsertEquipmentById } = useWorkOrderListStore.getState();

    if (!Array.isArray(workOrders) || workOrders.length === 0) return;

    // Extract tables
    const workOrderTable = workOrders.find(entry => entry.tableName === 'work_order');
    const equipmentTable = workOrders.find(entry => entry.tableName === 'work_order_equipment');
    const workFlowTable = workOrders.find(entry => entry.tableName === 'work_order_workflow');

    // Handle workflow table
    if (workFlowTable?.objects?.length) {
      // Build a map of workflow_id → work_order_id
      const workflowMap = new Map();
      for (const obj of workFlowTable.objects) {
        if (obj.workflow_id && obj.work_order_id) {
          workflowMap.set(obj.workflow_id, obj.work_order_id);
        }
      }

      const uniqueWorkflowIds = [...workflowMap.keys()];

      for (const workflowId of uniqueWorkflowIds) {
        const workOrderId = workflowMap.get(workflowId);
        try {
          // Update stats for each workflow's work order
          getWoStatsBasedOnId(workOrderId, { workflow: true });
        } catch (err) {
          // Error syncing workflow
        }
      }
    }

    // Handle equipment table
    if (equipmentTable?.objects?.length) {
      // Read the real rows back per work order. equipmentDataDuplicateDetails is for
      // duplicating a work order - it mints a fresh UUID equipment_id, which landed in
      // the store as a second copy of every equipment.
      const workOrderIds = new Set();
      for (const obj of equipmentTable.objects) {
        if (obj.equipment_id && obj.work_order_id) {
          workOrderIds.add(obj.work_order_id);
        }
      }

      for (const workOrderId of workOrderIds) {
        try {
          const equipments = await fetchEquipmentDetails(workOrderId);
          equipments?.forEach(equipment => upsertEquipmentById(equipment, workOrderId));
        } catch (err) {
          // Error syncing equipment
        }
      }
    }

    // Handle work orders
    const workOrderObjects = workOrderTable?.objects ?? [];
    if (workOrderObjects.length === 0) return;

    const uniqueWorkOrders = [
      ...new Map(workOrderObjects.map(item => [item.work_order_id, item])).values(),
    ];

    for (const workOrder of uniqueWorkOrders) {
      const workOrderId = workOrder?.work_order_id;
      if (!workOrderId) continue;

      try {
        const result = await getWoAttachmentsWithLinks(workOrderId, notesTagsTypes.work_order);
        const resultArr = Array.isArray(result) ? result : [];
        const attachments = resultArr.find(t => t.tableName === 'attachment')?.objects ?? [];
        const links = resultArr.find(t => t.tableName === 'attachment_link')?.objects ?? [];

        if (!attachments.length) continue;

        const attachmentsWithWoId = attachments.map(a => ({ ...a, work_order_id: MathTruncStringHandler(workOrderId) }));

        await insertAttachmentLinks(links);
        await originalWoDownLoadAttachments(attachmentsWithWoId);

        getWoStatsBasedOnId(workOrderId, { attachment: true });
      } catch (err) {
        // Attachment sync error
      }
    }
  } catch (error) {
    // Error in syncAttachmentsForCustomers
  }
};

const insertAttachmentLinksfirsttime = async inpObj => {
  try {
    if (inpObj?.pdf_exists || inpObj?.signature_exists) {
      return;
    }
    const customer_id = inpObj?.reference_type === notesTagsTypes?.customer ? inpObj?.reference_id : await getCustomerIdByWOId(inpObj?.work_order_id);
    const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const baseObj = {
      sponsor_id: inpObj?.sponsor_id || sponsorId,
      attachment_id: inpObj?.uuid_uuid, // temporary UUID
      primary: 0,
      created_by: inpObj?.created_by,
      created_date: inpObj?.created_date,
    };

    let refs = [];

    switch (inpObj?.reference_type) {
      case notesTagsTypes?.work_order_workflow_step:
        refs = [
          { id: inpObj?.reference_id, type: notesTagsTypes?.work_order_workflow_step, primary: 1 },
          { id: MathTruncStringHandler(inpObj?.work_order_id), type: notesTagsTypes?.work_order },
          { id: customer_id, type: notesTagsTypes?.customer },
        ];
        break;

      case notesTagsTypes?.work_order:
        refs = [
          { id: inpObj?.reference_id, type: notesTagsTypes?.work_order, primary: 1 },
          { id: customer_id, type: notesTagsTypes?.customer },
        ];
        break;

      case notesTagsTypes?.equipment:
        refs = [
          { id: MathTruncStringHandler(inpObj?.reference_id), type: notesTagsTypes?.equipment, primary: 1 },
          { id: customer_id, type: notesTagsTypes?.customer },
        ];
        break;

      case notesTagsTypes?.customer:
        refs = [
          { id: inpObj?.reference_id, type: notesTagsTypes?.customer, primary: 1 },
        ];
        break;

      default:
        return;
    }
    const localattachmentLinks = refs.map(r => ({
      ...baseObj,
      reference_id: r.id,
      reference_type: r.type,
      primary: r.primary == 1 ? 1 : 0,
    }));
    // Sequential to avoid race condition: parallel SELECTs all see 0 rows → all INSERT → duplicates
    await insertAttachmentLinks(localattachmentLinks);
  } catch (err) {
    // insertAttachmentLinksfirsttime error
  }
};

export const processStepInstructionAttachments = async (stepList) => {
  if (!stepList?.length) return;

  await Promise.all(
    stepList.map(async item => {
      const step_id = MathTruncStringHandler(item?.workflow_step_id);
      try {
        const result = await getWoAttachmentsWithLinks(step_id, notesTagsTypes.work_flow_step);
        const resultArr = Array.isArray(result) ? result : [];
        const attachments = resultArr.find(t => t.tableName === 'attachment')?.objects ?? [];
        const links = resultArr.find(t => t.tableName === 'attachment_link')?.objects ?? [];
        if (!attachments.length && !links.length) return;
        await insertAttachmentLinks(links);
        await originalWoDownLoadAttachments(attachments);
      } catch (err) {
        // step instruction attachment error
      }
    }),
  );
};

export const processEquipmentAttachments = async (equipmentList) => {
  if (!equipmentList?.length) return;

  await Promise.all(
    equipmentList.map(async item => {
      const equipment_id = MathTruncStringHandler(item?.equipment_id);

      try {
        const result = await getWoAttachmentsWithLinks(equipment_id, notesTagsTypes.equipment);
        const resultArr = Array.isArray(result) ? result : [];
        const attachments = (resultArr.find(t => t.tableName === 'attachment')?.objects ?? [])
          .map(att => ({ ...att, work_order_id: 0 }));
        const links = resultArr.find(t => t.tableName === 'attachment_link')?.objects ?? [];

        await insertAttachmentLinks(links);
        await originalWoDownLoadAttachments(attachments, equipment_id);
      } catch (err) {
        // equipment error
      }
    }),
  );
};

// Downloads the attachments linked to a customer (reference_type customer) into SQLite.
// Downloads the attachments linked to one non-work-order reference (customer,
// equipment) into SQLite, removing the ones deleted on web first.
const syncReferenceAttachmentsFromServer = async (referenceId, referenceType) => {
  const refId = MathTruncStringHandler(referenceId);
  if (!refId) return [];

  const result = await getWoAttachmentsWithLinks(refId, referenceType);
  const resultArr = Array.isArray(result) ? result : [];
  const attachments = (resultArr.find(t => t.tableName === 'attachment')?.objects ?? [])
    .map(att => ({ ...att, work_order_id: 0 }));
  const links = resultArr.find(t => t.tableName === 'attachment_link')?.objects ?? [];

  // Drop attachments deleted on web before re-inserting, same as the work order Library refresh.
  const removedIds = await deleteAttachmentsMissingFromServer(refId, referenceType, resultArr)
    .catch(error => {
      console.error('[AttachmentServices] Error removing attachments deleted on server:', error);
      return [];
    });
  const { removeAttachmentById } = useWorkOrderListStore.getState();
  (removedIds ?? []).forEach(id => removeAttachmentById(id));

  await insertAttachmentLinks(links);
  return originalWoDownLoadAttachments(attachments, refId, undefined, { forceRefresh: true });
};

export const syncCustomerAttachmentsFromServer = customerId =>
  syncReferenceAttachmentsFromServer(customerId, notesTagsTypes.customer);

export const syncEquipmentAttachmentsFromServer = equipmentId =>
  syncReferenceAttachmentsFromServer(equipmentId, notesTagsTypes.equipment);
