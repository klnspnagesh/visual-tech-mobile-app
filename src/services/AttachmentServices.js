
import { AppState } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Environment from "../config/Environment";
import { ACCEPT, APIMETHODS, CONTENT_TYPE, FULL_UPLOAD_TIMEOUT_MS, imagequality, notesTagsTypes, Req_Failed_Status, tableName, transactionType } from "../utils/constants";
import { Image, Video } from 'react-native-compressor';
import { generateUuidGlobal } from './Uuid';
import { getTransactionIdFun, insertTransactionFromObject, priorityValc } from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import { UpdateTransactionFun } from './DbInteractor';
import { EventRegister } from 'react-native-event-listeners';
import db from '../sqlDatabase/SqliteMainDb';
import { addTransactionInUUID, UpdateTransactionIdInUUID, UpdateTransactionInUUID } from './uuidOperations';
import NetInfo from '@react-native-community/netinfo';
import { getCustomerIdByWOId } from '../sqlDatabase/LocalDbComponents/DbCustomer';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import { MathTruncHandler, MathTruncStringHandler } from '../components/MathTruncHandler';
import { getToken, useLoginDetailsStore } from '../store/globalStore';
import RNFS from 'react-native-fs';
import { insertAttachment, insertAttachmentLink, insertOrUpdateAttachment, updateAttachment, updateAttachmentByUuid, updateAttachmentLinkByAttachmentId, updateAttachmentLink, batchInsertAttachments, batchInsertAttachmentLinks, attachmentIdMatchVariants, attachmentIdPlaceholders, dedupeAttachmentRows, DeleteAttachmentByIdFromDb, DeleteAttachmentLinkFromDb } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import moment from 'moment';
import { saveLoginTimeStampAsync } from './LocalStorage';
import { getFormattedDate } from './AuthService';
import { downloadAttachmentToCache, downloadThumbnailAttachmentToCache } from './LocalDeviceStorage';
import Strings from '../utils/Strings';
import { fetchEquipmentDetails } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { unwrapDoubleEncodedSasUrl, normalizeId } from '../components/molecules/AttachmentUtils';
import useAttachmentDownloadStore from '../store/AttachmentDownloadStore';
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
        // Zero download notifications is a hard product requirement. These three
        // keys are what 4.6.2 actually reads (the pre-4.6 `showNotification` /
        // `notificationTitle` keys are ignored), and the native patch in
        // patches/@kesha-antonov+react-native-background-downloader+4.6.2.patch
        // keys its remaining guards off them. Do not flip these on.
        showNotificationsEnabled: false,
        showCompletionNotification: false,
        showCancelAction: false,
      });
    } catch (err) {
      // setConfig error
    }
  }

  // Note: completeHandler(taskId) marks a task as complete - it expects a task ID string
  // We'll call it after checking getExistingDownloadTasks
} catch (e) {
  // RNBackgroundDownloader load failed
}

/**
 * References (reference_type:reference_id) with an upload in flight from THIS device.
 *
 * The server echoes an attachment INSERT back to the uploading device, and it can beat
 * the upload's own HTTP response (measured on an iPad at 446 ms and 523 ms ahead). The
 * socket handler cannot recognise that echo: the optimistic placeholder holds a client
 * uuid and no attachment_id, and the payload's uuid_id is null, so the two share no key.
 * It appended, and the upload's callback then turned the placeholder into a second copy
 * of the same row. The uploader flags itself instead, and the socket defers to it.
 *
 * Same tombstone shape as recentlyDeletedAttachmentIds in SocketChanges.js. The TTL is
 * what keeps a lost callback (backgrounding mid-upload is a known way to lose one) from
 * suppressing socket updates for that reference forever.
 */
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

// Strip only NTFS-illegal chars — preserve spaces so the display name reads naturally.
// Do NOT replace spaces with underscores; underscores are reserved for the _YYYYMMDD suffix.
export const sanitizeDisplayName = name => {
  if (!name) return '';
  return String(name)
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/[ .]+$/, '')
    .trim()
    .slice(0, 60);
};

/**
 * Point attachment rows at files that are already on this device.
 *
 * The background downloader finishes natively, but the JS `.done()` callback that
 * records the local path is not guaranteed to run — a task that outlives the JS
 * context (which in practice means a video, because it is big enough to still be
 * running when the app is backgrounded) completes with the file written to disk
 * and the DB still holding the remote SAS url. Observed exactly: attachment 46682,
 * 12,159,543 bytes on disk at 18:41, row still pointing at Azure.
 *
 * So instead of trusting the callback, this reconciles ground truth: for every row
 * whose path is not already local, look for the canonical file and record it if it
 * is there. Cheap (a stat per candidate), idempotent, and it repairs the whole
 * historical backlog on first run.
 */
// Per-session retry budget, keyed by normalized attachment id. Session-scoped on
// purpose: a fresh launch is allowed to try again, since the cause may have been
// no connectivity rather than a bad blob.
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
        // Remote, and nothing on disk: this attachment's download either failed
        // or never ran. Nothing retries a failed download — the queue only fires
        // on login, a socket push, or an upload — so without this a single
        // transient failure left the attachment stranded on its SAS url forever.
        stillMissing.push(row);
      }
    }

    if (!isLocal(row.thumbnail_url) && row.thumbnail_url) {
      const candidate = localThumbnailPath(row.id, row.file_name);
      if (await RNFS.exists(candidate).catch(() => false)) {
        await updateAttachmentThumbnailPath(row.id, candidate);
        thumbnailsRecorded++;
      }
    }
  }

  // Re-queue what is still missing, capped per session so a permanently broken
  // item (deleted blob, 404) cannot spin forever on every foreground.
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

/**
 * THE single entry point for getting attachments onto local storage.
 *
 * All three moments an attachment can reach this device go through here, so there
 * is one mechanism to reason about and one place to instrument:
 *
 *   1. login sync   — syncAllAttachmentsAfterLogin
 *   2. live sync in — SocketChanges (work order, step, equipment, customer)
 *   3. upload out   — _uploadAttachmentToBlob / _uploadToBlobDirect
 *
 * It performs the same enrichment the login sync always did — `attachmentsas` is
 * the SAS-signed original the API returns, and it is what the downloader must be
 * given — then hands off to the background downloader.
 */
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

/**
 * Guarantee a just-uploaded attachment ends up cached locally.
 *
 * First choice is copying the bytes we already have on device (free, instant).
 * If that is impossible — a gallery pick can be an asset URI with no path the
 * filesystem APIs can copy, even though the upload streamed it fine — fall back
 * to pulling it back down from `attachmentsas` through the normal background
 * queue, so "uploaded" and "synced" both end in the same place.
 */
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

  // A complete-form/signature step's local `attachment` row keeps ONE stable id
  // across every re-upload (see insertAttachment's COMPLETEFORM/SIGNATURE branch
  // in DbAttachments.js) — the server still mints a fresh `attachment_id` each
  // time, but that id is never written to the row. Caching under the fresh id
  // would write the edited bytes to a path the row doesn't reference, while the
  // original upload's file keeps sitting at the stable id's path for
  // reconcileCachedAttachments to re-adopt as "local" — silently reverting every
  // edit. `cacheId` (the caller-resolved stable id) is what must be used to key
  // the cache file and the DB path update.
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
export const localThumbnailPath = (attachmentId, fileName) =>
  `${RNFS.DocumentDirectoryPath}/${attachmentId}_thumb_${sanitizeDisplayName(
    fileName || `attachment_${attachmentId}`,
  )}`;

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
    let url = `${Environment.middleWareUrl}/Maintenance/download/attachmentlinks/attachments?referenceId=${referenceId}`;
    if (referenceType != null) url += `&referenceType=${referenceType}`;
    if (sponsorId != null) url += `&sponsorId=${sponsorId}`;
    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: { 'Content-Type': CONTENT_TYPE, Accept: ACCEPT, Authorization: `Bearer ${getToken()}` },
    });
    if (!response.ok) throw new Error(Req_Failed_Status + response.status);
    return await response.json();
  } catch (error) {
    throw error;
  }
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

    let url = `${Environment.middleWareUrl}/Maintenance/GetAttachmentsByTechnician`;
    const requestBody = {
      TechnicianCode: String(technicianCode),
      TechDate: today,
      SponsorId: String(sponsorId),
      Page: 0,
      PageSize: 0,
    };
    const response = await fetch(url, {
      method: APIMETHODS.POST,
      headers: { 'Content-Type': CONTENT_TYPE, Accept: ACCEPT, Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(requestBody),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(Req_Failed_Status + response.status);
    }
    const data = await response.json();
    return data;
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
export const queueAttachmentsForDownload = async (attachments) => {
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

    // Build the queue for thumbnails + ORIGINALS of every attachment type.
    // Videos used to be excluded here ("too large for background sync — download
    // on-demand when the user clicks"), but no on-demand download was ever
    // implemented: tapping a video only fetches a streaming SAS URL. The result
    // was that videos were never available offline at all. Every type is now
    // cached, and the stalled-progress timeout below is what keeps a large video
    // from being mistaken for a hung download.
    for (const attachment of attachments) {
      const originalUrl = resolveAttachmentDownloadUrl(attachment);
      if (!originalUrl && !attachment.thumbnail_url) continue;

      const filename = attachment.filename || attachment.file_name || `attachment_${attachment.id}`;

      // Queue THUMBNAIL download if available (all files - images & videos)
      if (attachment.thumbnail_url) {
        const thumbnailLocalPath = localThumbnailPath(attachment.id, filename);
        const thumbnailFilename = thumbnailLocalPath.split('/').pop();

        const thumbExists = await RNFS.exists(thumbnailLocalPath).catch(() => false);
        if (!thumbExists) {
          const thumbUrl = attachment.thumbnail_url;
          downloadQueue.push({
            attachment,
            initialUrl: thumbUrl,
            filename: thumbnailFilename,
            localPath: thumbnailLocalPath,
            type: 'thumbnail', // Mark as thumbnail for later DB update
          });
        }
      }

      // Queue the ORIGINAL — for every file type, videos included.
      if (originalUrl) {
        const originalLocalPath = localAttachmentPath(attachment.id, filename);
        const originalFilename = originalLocalPath.split('/').pop();

        const fileExists = await RNFS.exists(originalLocalPath).catch(() => false);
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
    let existingTaskIds = new Set();
    try {
      const existingTasks = await RNBackgroundDownloader.getExistingDownloadTasks();
      existingTaskIds = new Set((existingTasks || []).map(t => t.id));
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

      for (let i = start; i < end; i++) {
        const { attachment, initialUrl, filename, localPath, type } = downloadQueue[i];
        try {
          // Use initialUrl (will be updated with SAS token in background)
          const downloadId = `attach_${attachment.id}_${type}`;

          if (existingTaskIds.has(downloadId)) {
            // Already queued/downloading from an earlier (still in-flight) sync call — skip.
            continue;
          }

          const config = {
            id: downloadId,
            // Literal spaces must be percent-encoded before the URL reaches
            // NSURLSession — downloadAttachmentToCache does the same thing for the
            // same reason, and every attachment name here contains spaces.
            url: initialUrl.replace(/ /g, '%20'),
            destination: localPath,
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
                  if (type === 'thumbnail') {
                    // Update thumbnail path
                    await updateAttachmentThumbnailPath(attachment.id, localPath);
                  } else if (type === 'original') {
                    // Update original path
                    await updateAttachmentLocalPath(attachment.id, localPath);
                  }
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
                if (type === 'original') {
                  useAttachmentDownloadStore.getState().failDownload(attachment.id);
                }
                // A failed download is the difference between an attachment that
                // works offline and one that shows an error, so it must not be
                // swallowed. The reconcile pass will re-queue this attachment, so
                // one failure is not terminal.
                //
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

export const originalWoDownLoadAttachments = async (inputList, _woId, onItemReady) => {
  const settled = await Promise.allSettled(
    inputList.map(async attachment => {
      const attachmentId = attachment.attachment_id ?? attachment.id;
      const normalized = { ...attachment, attachment_id: attachmentId };

      if (!attachment?.path_url) {
        await insertAttachment(normalized, null, null).catch(() => {});
        const result = normalized;
        onItemReady?.(result);
        return result;
      }

      const sasUrl = await getAttachmentSasUrlByPathUrl(attachment.path_url, attachmentId);

      if (!sasUrl) {
        // SAS unavailable — insert with blob URL so DB-backed screens can show it
        await insertAttachment(normalized, attachment.path_url, null).catch(() => {});
        const result = normalized;
        onItemReady?.(result);
        return result;
      }

      let localFilePath;
      try {
        const filename = attachment.filename || attachment.file_name;
        localFilePath = await downloadAttachmentToCache(sasUrl, filename);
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
          );
        }
      } catch (e) {
        // Error downloading thumbnail
      }

      await insertAttachment(normalized, sasUrl, localFilePath, localThumbnailPath).catch(() => {});
      const result = { ...normalized, path_url: sasUrl, original_path_url: localFilePath, thumbnail_url: localThumbnailPath };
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
      `${Environment.middleWareUrl}/Attachment/attachment/sas/url?pathurl=${encodeURIComponent(blobUrl)}&attachment_id=${encodeURIComponent(truncatedId)}`;

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: {
        Accept: "text/plain",
        Authorization: `Bearer ${getToken()}`,
      },
    });

    if (!response.ok) {
      return '';
    }

    const sasUrl = unwrapDoubleEncodedSasUrl(await response.text());
    return sasUrl;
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
export const postMediaAttachByUrl = async (fileName, idempotencyKey) => {
  try {
    const sasResponse = await fetch(
      Environment.middleWareUrl + `/Attachment/Upload/Url`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
          ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
        },
        body: JSON.stringify({ file_name: fileName }),
      }
    );

    const responseData = await sasResponse.json();
    if (!sasResponse.ok) throw new Error('Failed to get upload URL');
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
  const requestUrl = Environment.middleWareUrl + '/Attachment/AddAttachmentMobile';
  try {
    const response = await fetch(requestUrl, {
      method: APIMETHODS.POST,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: JSON.stringify(attachmentData),
    });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`AddAttachmentMobile failed [${response.status}]: ${text}`);
    }
    return await response.json();
  } catch (fetchError) {
    throw fetchError;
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
const MIME_BY_EXT = {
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
};

// Saves a local-only attachment record and queues the upload via the Transactions table.
// Returns the same shape as uploadMediaToBlob so callers can show the item immediately.
const _buildPendingRecord = async (localUri, meta) => {
  const uuid    = meta.uuid_uuid ?? await generateUuidGlobal();
  const isVideo = meta.is_video === true;
  const rawExt  = localUri.split('.').pop()?.split('?')[0]?.toLowerCase() ?? 'bin';
  const mime    = isVideo ? 'video/mp4' : (meta.file_type ?? MIME_BY_EXT[rawExt] ?? 'application/octet-stream');
  const ext     = MIME_BY_EXT[rawExt] ? rawExt : (Object.entries(MIME_BY_EXT).find(([, v]) => v === mime)?.[0] ?? 'bin');
  const fileBase = sanitizeDisplayName(meta.display_name) || String(meta.reference_id);
  const timestamp = getFileTimestamp();
  const fileName = meta?.file_name
    ? meta.file_name
    : isVideo
      ? `${fileBase}_${timestamp}.mp4`
      : `${fileBase}_${timestamp}.${ext}`;

  // Copy to persistent storage — temp camera files in /cache are cleared by Android
  // when the app is backgrounded, so we need a stable path for the retry upload.
  let persistedUri = localUri;
  try {
    const destPath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
    const srcPath = localUri.startsWith('file://') ? localUri.slice(7) : localUri;
    await RNFS.copyFile(srcPath, destPath);
    persistedUri = destPath;
  } catch (copyErr) {
    // Could not copy to persistent storage, using original path
  }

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
    work_order_id:  MathTruncStringHandler(meta.work_order_id || meta.reference_id),
    reference_id:   MathTruncStringHandler(meta.reference_id),
    reference_type: meta.reference_type,
    uuid_uuid:      uuid,
    device_local_db_id: 2,
    action: APIMETHODS.POST,
    ...(meta.existing_attachment_id ? { existing_attachment_id: meta.existing_attachment_id } : {}),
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
    work_order_id:  MathTruncStringHandler(meta.work_order_id || meta.reference_id),
    reference_id:   MathTruncStringHandler(meta.reference_id),
    reference_type: meta.reference_type,
    created_date:   `${new Date()}`,
  };

  if (meta.existing_attachment_id) {
    // This save is replacing a signature/complete-form that's already synced.
    // Drop its row now instead of leaving it alongside this new uuid-keyed
    // pending one — otherwise, once the retry syncs and the server hands back
    // the SAME attachment_id (an in-place update, not a new record), the
    // reconciliation UPDATE below would try to give two local rows that same
    // id and silently fail, leaving the pending row stuck under its temp uuid
    // forever. Its cached file is cleaned up separately by the caller.
    await DeleteAttachmentByIdFromDb(meta.existing_attachment_id).catch(() => {});
    await DeleteAttachmentLinkFromDb(meta.existing_attachment_id).catch(() => {});
  }

  await insertAttachment(pendingRecord, persistedUri, persistedUri).catch(() => {});
    await insertAttachmentLinksfirsttime({
    uuid_uuid:      uuid,
    reference_id:   MathTruncStringHandler(meta.reference_id),
    reference_type: meta.reference_type,
    work_order_id:  MathTruncStringHandler(meta.work_order_id || meta.reference_id),
    sponsor_id:     meta.sponsor_id ?? null,
    created_by:     meta.created_by ?? null,
    created_date:   `${new Date()}`,
    signature_exists: meta?.signature_exists,
    pdf_exists: meta?.pdf_exists,
  }).catch(() => {});
  if (pendingRecord?.reference_type === notesTagsTypes.work_order_step || pendingRecord?.reference_type === notesTagsTypes.work_order) {
    const { getWoStatsBasedOnId } = useWorkOrderListStore.getState();
    getWoStatsBasedOnId(MathTruncStringHandler(pendingRecord?.work_order_id), { attachment: true });
  }

  return { attachmentRecord: pendingRecord, sasUrl: persistedUri, isPending: true };
};

// Core upload — no connectivity check. Handles both images and videos.
// Used by the online path (uploadMediaToBlob) and the offline retry path
// (uploadPendingBlobAttachment via TransactionUploader).
const _uploadToBlobDirect = async (localUri, meta, onProgress, pendingUuid = null) => {
  const isVideo = meta.is_video === true;
  let compressedUri;
  // The offline-retry path reaches the server the same way the live path does, so
  // it races the socket echo the same way and needs the same flag.
  const inFlightKey = markUploadInFlight(meta?.reference_type, meta?.reference_id);
  try {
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
      const isImage = /\.(jpg|jpeg|png|heic|webp)$/i.test(localUri.split('?')[0]);
      if (isImage) {
        try {
          const cleanPath = localUri.startsWith('file://') ? localUri.slice(7) : localUri;
          const fileExists = await RNFS.exists(cleanPath);
          if (fileExists) {
            const compressInput = localUri.startsWith('file://') ? localUri : `file://${localUri}`;
            compressedUri = await Image.compress(compressInput, { compressionMethod: 'manual', quality: imagequality.CompressQuality });
          }
        } catch (compressErr) {
          // Image compression failed, uploading original
        }
      }
    }

    const uploadUri = compressedUri ?? localUri;

    // ── 2. UUID + filename ────────────────────────────────────────────────
    const uuid   = meta.uuid_uuid ?? await generateUuidGlobal();
    const rawExt = localUri.split('.').pop()?.split('?')[0]?.toLowerCase() ?? 'bin';
    const ext    = MIME_BY_EXT[rawExt] ? rawExt : 'bin';
    const mime   = isVideo ? 'video/mp4' : (meta.file_type ?? MIME_BY_EXT[rawExt] ?? 'application/octet-stream');
    // Always prefer the stored filename from the pending record so the retry path
    // uses the same name that was generated (and shown to the user) during offline capture.
    const fileName = meta?.file_name
      ?? (isVideo
        ? `${sanitizeDisplayName(meta.display_name) || String(meta.reference_id)}_${getFileTimestamp()}.mp4`
        : `${sanitizeDisplayName(meta.display_name) || String(meta.reference_id)}_${getFileTimestamp()}.${ext}`);
    // ── 3. SAS upload URL ─────────────────────────────────────────────────
    const sasData = await postMediaAttachByUrl(fileName, uuid);
    const { upload_url, blob_url, filename } = sasData;
    if (!upload_url) throw new Error('No upload URL returned from server');

    // ── 4. Upload to Azure (0 → 90%) ─────────────────────────────────────
    const filePath = uploadUri.startsWith('file://') ? uploadUri.slice(7) : uploadUri;
    await uploadFileToAzureBlob(filePath, upload_url, (written, total) => {
      if (total > 0) onProgress?.(Math.round((written / total) * 90));
    });
    onProgress?.(90);

    // ── 5. Register in backend ─────────────────────────────────────────────
    const regData = {
      file_type: mime, filename,
      work_order_id:  MathTruncStringHandler(meta.work_order_id || meta.reference_id),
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
      // Retry path: UPDATE the existing offline record in-place — no duplicate row.
      await updateAttachmentByUuid(
        pendingUuid,
        attachmentRecord?.attachment_id,
        recordToSave?.path_url,
        sasUrl,
        recordToSave?.reference_id,
        thumbnailUrl,
      ).catch(e => {});
      // Swing the pending attachment_link row to the real server ID.
      await updateAttachmentLinkByAttachmentId(pendingUuid, attachmentRecord?.attachment_id)
        .catch(e => {});
    } else {
      // Direct online path: insert fresh record. A complete-form/signature
      // re-upload updates its one stable row in place and hands back that
      // row's unchanging local id — the cache must be keyed off it, not the
      // fresh server attachment_id (see insertAttachment's COMPLETEFORM branch).
      const insertResult = await insertAttachment(recordToSave, recordToSave?.path_url, sasUrl, thumbnailUrl)
        .catch(e => null);
      cacheId = insertResult?.localId ?? null;
    }

    // Same local cache as the online path — an attachment captured offline must
    // stay viewable offline after its queued upload finally goes through
    // (updateAttachmentByUuid above just overwrote original_path_url with the SAS
    // URL, so this restores the local path).
    await ensureUploadedAttachmentCached({
      attachmentRecord,
      sasUrl,
      thumbnailUrl,
      cacheId,
      fileName: recordToSave?.file_name || recordToSave?.filename || fileName,
      sourceUri: uploadUri,
      moveSource: false,
    });


    // If the server returned no attachment_link records, build a minimal one so the
    // getAttachmentByWoId JOIN query can find this record after reload.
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
    if (compressedUri && compressedUri !== localUri) {
      await RNFS.unlink(compressedUri).catch(() => {});
    }
  }
};

// Unified upload function for media and video
const _uploadAttachmentToBlob = async (localUri, meta, onProgress, options = {}) => {
  const { isVideo = false, maxSizeMB = 1500, onSpeed = null, onCompressionProgress = null } = options;
  const cleanOriginal = localUri.startsWith('file://') ? localUri.slice(7) : localUri;
  const inFlightKey = markUploadInFlight(meta?.reference_type, meta?.reference_id);

  if (isVideo) {
    const stat = await RNFS.stat(cleanOriginal);
    const fileSizeMB = stat.size / (1024 * 1024);
    if (fileSizeMB > maxSizeMB) {
      throw new Error(`Video too large (max ${maxSizeMB} MB)`);
    }
  }

  let compressedUri = null;
  try {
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
      const isImage = /\.(jpg|jpeg|png|heic|webp)$/i.test(localUri.split('?')[0]);
      if (isImage) {
        compressedUri = await Image.compress(localUri, { compressionMethod: 'manual', quality: imagequality.CompressQuality });
      }
    }
    const uploadUri = compressedUri ?? localUri;
    const cleanUpload = uploadUri.startsWith('file://') ? uploadUri.slice(7) : uploadUri;

    const uuid = meta.uuid_uuid ?? await generateUuidGlobal();


    const rawExt = localUri.split('.').pop()?.split('?')[0]?.toLowerCase() ?? 'bin';
    const ext = MIME_BY_EXT[rawExt] ? rawExt : 'bin';
    const mime = isVideo ? 'video/mp4' : (meta.file_type ?? MIME_BY_EXT[rawExt] ?? 'application/octet-stream');
    const fileBase = sanitizeDisplayName(meta.display_name) || String(meta.reference_id);
    const timestamp = getFileTimestamp();
    const fileName = meta?.file_name
      ? meta.file_name
      : isVideo
        ? `${fileBase}_${timestamp}.mp4`
        : `${fileBase}_${timestamp}.${ext}`;
    // ── UUID + Transaction Sync ─────────────────────────────
const requestUrl = Environment.middleWareUrl + '/Attachment/AddAttachmentMobile';

    const transactionPayload = {
      local_uri: localUri,
      is_video: isVideo,
      file_type: mime,
      filename: fileName,
      work_order_id: MathTruncStringHandler(meta.work_order_id ?? meta.reference_id),
      reference_id: MathTruncStringHandler(meta.reference_id),
      reference_type: meta.reference_type,
      uuid_uuid: uuid,
      device_local_db_id: 2,
      action: APIMETHODS.POST,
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
    const { upload_url, blob_url, filename } = await postMediaAttachByUrl(fileName, uuid);
    if (!upload_url) throw new Error('No upload URL returned from server');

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
      work_order_id: MathTruncStringHandler(meta.work_order_id ?? meta.reference_id),
      reference_id: MathTruncStringHandler(meta.reference_id),
      reference_type: meta.reference_type,
      uuid_uuid: uuid,
      created_date: `${new Date()}`,
      // Passing the PREVIOUS attachment's real id (instead of always 0) makes the
      // backend update that record in place rather than minting a new one — used
      // for signature re-saves/edits so a WO keeps one row per signature stage
      // instead of accumulating a new attachment on every edit.
      attachment_id: meta?.existing_attachment_id ?? 0,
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

    // Keep a local copy of exactly what we just uploaded, for EVERY attachment
    // type. This used to run only for `isVideo && compressedUri` — i.e. only
    // videos over the 30 MB compression threshold — which is why one video in a
    // work order would be available offline while its smaller siblings, and every
    // image and document, were remote-only.
    //
    // `uploadUri` is the exact byte stream that went to Azure (the compressed
    // output when one was produced), so the cached file matches the server copy.
    // A compression temp is ours to move; the user's own capture/pick is copied.
    const uploadedFileName = recordToSave?.file_name || recordToSave?.filename || fileName;
    let localCopyPath = null;
    const movingCompressedTemp = !!compressedUri && uploadUri === compressedUri;

    // Insert first: cacheUploadedAttachmentLocally records the local path with an
    // UPDATE, so the row has to exist. path_url keeps the blob URL and
    // original_path_url keeps the SAS URL, so a lost local file still streams.
    // A complete-form/signature re-upload updates its one stable row in place
    // (see insertAttachment) and hands back that row's unchanging local id —
    // the cache must be keyed off it, not the fresh server attachment_id.
    const insertResult = await insertAttachment(recordToSave, recordToSave.path_url, sasUrl, thumbnailUrl)
      .catch(e => null);

    localCopyPath = await ensureUploadedAttachmentCached({
      attachmentRecord,
      sasUrl,
      thumbnailUrl,
      cacheId: insertResult?.localId ?? null,
      fileName: uploadedFileName,
      sourceUri: uploadUri,
      moveSource: movingCompressedTemp,
    });
    if (localCopyPath && movingCompressedTemp) {
      compressedUri = null; // moved, not copied — nothing left for finally to delete
    }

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
    if(!(meta?.signature_exists || meta?.pdf_exists)){
      await insertAttachmentLinks(linksToSave)
        .catch(e => {});
    }
    if (attachmentRecord?.reference_type === notesTagsTypes.work_order_step || attachmentRecord?.reference_type === notesTagsTypes.work_order) {
      const { getWoStatsBasedOnId } = useWorkOrderListStore.getState();
      getWoStatsBasedOnId(MathTruncStringHandler(attachmentRecord?.work_order_id), { attachment: true });
    }

    onProgress?.(100);
    return { attachmentRecord, sasUrl, attachmentlinkRecords, localPath: localCopyPath };
  } finally {
    clearUploadInFlightSoon(inFlightKey);
    if (compressedUri && compressedUri !== localUri) {
      const p = compressedUri.startsWith('file://') ? compressedUri.slice(7) : compressedUri;
      await RNFS.unlink(p).catch(() => {});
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
 * Called by TransactionUploader when it finds a pending blob attachment
 * (transaction_data contains a local_uri). Performs the full SAS upload flow
 * and marks the Transactions row as synced upon success.
 */
export const uploadPendingBlobAttachment = async (transaction) => {
  try {
    const jsonData = JSON.parse(transaction.transaction_data);
    const localUri = jsonData.local_uri;
    const uuid = jsonData.uuid_uuid;
    const meta = {
      uuid_uuid:      uuid,
      is_video:       jsonData.is_video === true,
      reference_id:   jsonData.reference_id,
      reference_type: jsonData.reference_type,
      work_order_id:  jsonData.work_order_id,
      file_name: jsonData?.filename,
      file_type: jsonData?.file_type ?? null,
      existing_attachment_id: jsonData?.existing_attachment_id ?? null,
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

    // Clean up the file we copied to DocumentDirectoryPath in _buildPendingRecord.
    try {
      const cleanPath = localUri.startsWith('file://') ? localUri.slice(7) : localUri;
      if (cleanPath.startsWith(RNFS.DocumentDirectoryPath)) {
        await RNFS.unlink(cleanPath).catch(() => {});
      }
    } catch (_) {}

  } catch (e) {
    throw e;
  }
};




export const deleteVideoAttachmentById = async (attachmentId) => {

    const url = `${Environment.middleWareUrl}/Attachment/attachment/delete?attachment_id=${MathTruncStringHandler(attachmentId)}`;

  try {
    const response = await fetch(url, {
      method: APIMETHODS.DELETE,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      },
    });

    if (!response.ok) {
      return false;
    }

    const responseData = await response.json();
    return responseData.success;
  } catch (error) {
    return false;
  }
}


export const formattedDateHandler = async () => {

    const formattedLoginDate = moment()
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
