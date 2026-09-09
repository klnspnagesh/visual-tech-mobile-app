
import ReactNativeBlobUtil from 'react-native-blob-util';
import Environment from "../config/Environment";
import { ACCEPT, APIMETHODS, CONTENT_TYPE, FULL_UPLOAD_TIMEOUT_MS, imagequality, notesTagsTypes, Req_Failed_Status, tableName, transactionType } from "../utils/constants";
import { Video } from 'react-native-compressor';
import ImageResizer from 'react-native-image-resizer';
import { Image, Platform } from 'react-native';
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
import { insertAttachment, insertAttachmentLink, insertOrUpdateAttachment, updateAttachment, updateAttachmentByUuid, updateAttachmentLinkByAttachmentId, updateAttachmentLink, batchInsertAttachments, batchInsertAttachmentLinks, updateAttachmentUrlsById } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import moment from 'moment';
import { saveLoginTimeStampAsync } from './LocalStorage';
import { getFormattedDate } from './AuthService';
import { downloadAttachmentToCache, downloadThumbnailAttachmentToCache } from './LocalDeviceStorage';
import Strings from '../utils/Strings';
import { equipmentDataDuplicateDetails } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { isVideo } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import { unwrapDoubleEncodedSasUrl } from '../components/molecules/AttachmentUtils';
let RNBackgroundDownloader = null;
try {
  const module = require('@kesha-antonov/react-native-background-downloader');
  RNBackgroundDownloader = module.default || module;

  // Try setConfig to enable proper error handling and logging
  if (typeof RNBackgroundDownloader.setConfig === 'function') {
    try {
      RNBackgroundDownloader.setConfig({
        enableLogging: true,
        maxConcurrentDownloads: 5,
        allowedInMetered: true,
        allowedInRoaming: true,
        // Hide notification when downloads complete
        notificationTitle: '',
        notificationDescription: '',
        showNotification: false,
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
const getNextSuffixForBase = (fileBase, referenceId, referenceType) =>
  new Promise(resolve => {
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
           AND file_name LIKE ?`,
        [referenceType, String(referenceId), String(referenceId), pattern],
        (_, rs) => safeResolve((rs.rows.item(0)?.cnt ?? 0) + 1),
        () => { safeResolve(1); return true; }
      );

    db.transaction(tx => {
      const countAcrossCustomer = (customerId) => {
        tx.executeSql(
          `SELECT COUNT(*) AS cnt FROM attachment
           WHERE file_name LIKE ?
             AND (
               (reference_type = ? AND reference_id = ?)
               OR (reference_type = ? AND reference_id IN (
                 SELECT work_order_id FROM work_order WHERE customer_id = ?
               ))
             )`,
          [pattern, notesTagsTypes.customer, customerId, notesTagsTypes.work_order, customerId],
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
      // Queue downloads with current API URLs (may not have SAS yet)
      queueAttachmentsForDownload(enrichedAttachments).catch((err) => {
        // Error queuing downloads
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
      return;
    }

    if (typeof RNBackgroundDownloader.createDownloadTask !== 'function') {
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
    const ninepackDir = `${Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath}/ninepack`;
    await RNFS.mkdir(ninepackDir).catch(() => {});

    // Build queue for thumbnails + images (but NOT video originals)
    // Strategy: Download thumbnails + images in background for offline
    // Videos too large for background sync - download on-demand when user clicks
    for (const attachment of attachments) {
      if (!attachment.path_url && !attachment.original_path_url) continue;

      const filename = attachment.filename || attachment.file_name || `attachment_${attachment.id}`;
      const sanitized = sanitizeDisplayName(filename);

      // Queue THUMBNAIL download if available (all files - images & videos)
      if (attachment.thumbnail_url) {
        const thumbnailFilename = `${attachment.id}_thumb_${sanitized}`;
        const thumbnailLocalPath = `${ninepackDir}/${thumbnailFilename}`;

        const thumbExists = !forceRefresh && await RNFS.exists(thumbnailLocalPath).catch(() => false);
        if (!thumbExists) {
          if (forceRefresh) await RNFS.unlink(thumbnailLocalPath).catch(() => {});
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

      // Queue ORIGINAL download (skip for videos - too large for background sync)
      // skipOriginal: caller already has the correct bytes on disk for the original
      // (e.g. updateAttachmentImage just wrote the freshly-edited file straight into
      // ninepack via cacheOriginalToNinepack) and only wants this queue to refresh the
      // thumbnail. Re-fetching the original here too was actively harmful: forceRefresh
      // unlinks it first, and re-downloading the same blob moments after it was just
      // uploaded/edited reliably 409-conflicts (still finalizing) — the file we just
      // wrote correctly would end up deleted with nothing to replace it.
      const isVideoFile = isVideo(attachment.file_type);
      if (!isVideoFile && !skipOriginal) {
        const originalFilename = `${attachment.id}_${sanitized}`;
        const originalLocalPath = `${ninepackDir}/${originalFilename}`;

        const fileExists = !forceRefresh && await RNFS.exists(originalLocalPath).catch(() => false);
        if (fileExists) {
          await updateAttachmentLocalPath(attachment.id, originalLocalPath).catch(() => {});
          continue;
        }
        if (forceRefresh) await RNFS.unlink(originalLocalPath).catch(() => {});

        // Prefer SAS URL (authenticated) over plain path_url
        // original_path_url should be set with SAS token by the time we get here
        const initialUrl = attachment.original_path_url || attachment.path_url;
        console.log('[TEMPDBG-DL] queueing original', { id: attachment.id, initialUrl, originalLocalPath, forceRefresh });
        downloadQueue.push({
          attachment,
          initialUrl,
          filename: originalFilename,
          localPath: originalLocalPath,
          type: 'original', // Mark as original for later DB update
        });
      }
    }

    if (downloadQueue.length === 0) {
      return;
    }

    // Track active downloads for timeout detection - MUST BE DEFINED BEFORE QUEUEING
    const activeDownloads = new Map(); // id -> { startTime, filename }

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
      // transient HTTP 409 (confirmed on-device — see TEMPDBG-DL logs) even though the
      // blob is readable a moment later. Retry once after a short delay before giving
      // up, instead of leaving the attachment's original permanently missing (the
      // forceRefresh unlink already removed whatever was there before this attempt).
      const startDownloadTask = async (item, attempt = 0) => {
        const { attachment, initialUrl, filename, localPath, type } = item;
        try {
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
                console.log('[TEMPDBG-DL] skip: stale existing task, not forceRefresh', { downloadId });
                return;
              }
              // forceRefresh means this is a re-fetch of an EDITED attachment — the stale
              // entry here is almost always Android's DownloadManager still remembering
              // last time's now-completed download under this same id (it never clears
              // that on its own), which would otherwise block this id from ever queueing
              // again. Clear it so the fresh task below can actually be created.
              console.log('[TEMPDBG-DL] clearing stale task before forceRefresh re-queue', { downloadId });
              await staleTask.stop?.().catch(() => {});
              existingTasksById.delete(downloadId);
            }
          }

          const config = {
            id: downloadId,
            url: initialUrl,  // Initial URL, SAS token will be added in background
            destination: localPath,
          };

          console.log('[TEMPDBG-DL] createDownloadTask', { downloadId, type, attempt, url: initialUrl, localPath });
          const downloadTask = RNBackgroundDownloader.createDownloadTask(config);
          console.log('[TEMPDBG-DL] createDownloadTask result', { downloadId, hasTask: !!downloadTask, hasBegin: typeof downloadTask?.begin });

          if (downloadTask && typeof downloadTask.begin === 'function') {
            const chainResult = downloadTask
              .begin((_expectedBytes) => {
                // Download started
                console.log('[TEMPDBG-DL] begin', { downloadId, expectedBytes: _expectedBytes });
                activeDownloads.set(downloadId, { startTime: Date.now(), filename: `${filename} (${type})` });
              })
              .progress((percent) => {
                if (percent % 25 === 0) {
                  // Progress update
                }
              })
              .done(async () => {
                console.log('[TEMPDBG-DL] done', { downloadId, type });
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
                  notifyLocalAttachmentCached(attachment, attachment.id);
                } catch (dbErr) {
                  console.log('[TEMPDBG-DL] done handler DB update failed', { downloadId, error: dbErr?.message });
                }
              })
              .error((error) => {
                console.log('[TEMPDBG-DL] error', { downloadId, type, error: error?.message ?? error, errorCode: error?.errorCode });
                activeDownloads.delete(downloadId); // Remove from tracking
                if (type === 'original' && attempt < 1) {
                  setTimeout(() => { startDownloadTask(item, attempt + 1); }, 2000);
                }
              });

            if (typeof chainResult?.start === 'function') {
              try {
                await chainResult.start();
                console.log('[TEMPDBG-DL] start ok', { downloadId });
                totalQueued++;
              } catch (startErr) {
                console.log('[TEMPDBG-DL] start threw', { downloadId, error: startErr?.message });
                totalQueued++;
              }
            } else {
              totalQueued++;
            }
          }
        } catch (error) {
          console.log('[TEMPDBG-DL] queueing item threw', { error: error?.message });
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

        // Check for stuck downloads - use aggressive timeout for final batches
        // Near end (1-2 tasks left): timeout 30s, Middle (3-5): 60s, Early (6+): 2min
        let TIMEOUT_MS = 2 * 60 * 1000; // Default 2 minutes for early batches
        if (remaining === 1 || remaining === 2) {
          TIMEOUT_MS = 30 * 1000; // 30 seconds for last files
        } else if (remaining >= 3 && remaining <= 5) {
          TIMEOUT_MS = 60 * 1000; // 60 seconds for near-end files
        }

        // Check timeout for ALL remaining downloads (not just 1-2)
        for (const [id, info] of activeDownloads.entries()) {
          const elapsed = now - info.startTime;
          if (elapsed > TIMEOUT_MS) {
            stuckWarningCount++;

            // Auto-skip stuck files immediately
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
    const truncatedId = MathTruncHandler(attachmentId);
    await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `UPDATE attachment SET original_path_url = ? WHERE id = ?`,
          [localPath, truncatedId],
          (_, result) => {
            resolve(result);
          },
          (_, error) => {
            reject(error);
          }
        );
      });
    });
  } catch (error) {
    // Error updating local path
  }
};

const updateAttachmentThumbnailPath = async (attachmentId, thumbnailPath) => {
  try {
    const truncatedId = MathTruncHandler(attachmentId);
    await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `UPDATE attachment SET thumbnail_url = ? WHERE id = ?`,
          [thumbnailPath, truncatedId],
          (_, result) => {
            resolve(result);
          },
          (_, error) => {
            reject(error);
          }
        );
      });
    });
  } catch (error) {
    // Error updating thumbnail path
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
const notifyLocalAttachmentCached = (attachment, attachmentId) => {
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
    const destPath = `${ninepackDir}/${attachmentId}_${fileName}`;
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
    // iOS <Image>/NSURLSession re-percent-encodes any URL containing a literal space,
    // which double-encodes existing %XX sequences (e.g. %2C → %252C) and breaks the
    // Azure SAS signature (403 AuthenticationFailed). Pre-encoding literal spaces to
    // %20 leaves the URL fully-encoded so iOS passes it through untouched.
    // (Same guard as uploadFileToAzureBlob.)
    return sasUrl.replace(/ /g, '%20');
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
    console.error('[TEMP DEBUG uploadFileToAzureBlob] status=', status, 'url=', safeUrl, 'rawUploadUrl=', uploadUrl);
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
        body: JSON.stringify({
          file_name: fileName,
          reference_type: referenceType ?? 0,
          reference_id: referenceId ?? 0,
          attachment_id: attachmentId ?? 0,
        }),
      }
    );

    let responseData = await sasResponse.json();
    if (typeof responseData === 'string') {
      try { responseData = JSON.parse(responseData); } catch (_) {}
    }
    if (!sasResponse.ok || !responseData?.upload_url) {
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
    // response.json() throws a raw "Unexpected end of input" SyntaxError when the
    // server returns an empty body (e.g. a gateway/timeout hiccup) — read as text
    // first so that case surfaces a clear, catchable error instead of a parser
    // exception bubbling straight up to the UI as "Rename failed: JSON Parse error...".
    const rawText = await response.text();
    if (!response.ok) {
      throw new Error(`AddAttachmentMobile failed [${response.status}]: ${rawText}`);
    }
    if (!rawText) {
      throw new Error(`Server returned an empty response (status ${response.status})`);
    }
    try {
      return JSON.parse(rawText);
    } catch (parseErr) {
      throw new Error(`Server returned an invalid response (status ${response.status})`);
    }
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
    const destPath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
    const srcPath = localUri.startsWith('file://') ? localUri.slice(7) : localUri;
    await RNFS.copyFile(srcPath, destPath);
    persistedUri = destPath;
  } catch (copyErr) {
    // Could not copy to persistent storage, using original path
  }

  const requestUrl = Environment.middleWareUrl + '/Attachment/AddAttachmentMobile';

  // Store local_uri so TransactionUploader can execute the full SAS blob upload on retry.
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
  let dimensionLimitedUri = localUri; // Default to original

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
        const freshSuffix = await getNextSuffixForBase(suffixMatch[1], meta.reference_id, meta.reference_type);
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
        sasData = await postMediaAttachByUrl(currentFileName, uuid, meta.reference_type, MathTruncStringHandler(meta.reference_id), 0);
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
      work_order_id:  MathTruncStringHandler(meta.work_order_id || meta.reference_id),
      reference_id:   MathTruncStringHandler(meta.reference_id),
      reference_type: meta.reference_type,
      uuid_uuid:      uuid,
      created_date:   `${new Date()}`,
      attachment_id:  0,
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
      // Direct online path: insert fresh record.
      await insertAttachment(recordToSave, recordToSave?.path_url, sasUrl, thumbnailUrl)
        .catch(e => {});
    }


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
    if (compressedUri && compressedUri !== localUri) {
      await RNFS.unlink(compressedUri).catch(() => {});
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
    const sasData = await postMediaAttachByUrl(fileName, uuid, meta.reference_type, MathTruncStringHandler(meta.reference_id), meta.attachment_id ?? 0)
      .catch(err => { if (err.code === 'FILENAME_EXISTS') err.attemptedFileName = fileName; throw err; });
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
      work_order_id: String(MathTruncStringHandler(meta.work_order_id ?? meta.reference_id)),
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
      attachment_id: meta.attachment_id ?? 0,
      path_url: blob_url,
      device_local_db_id: '2',
      action: APIMETHODS.POST,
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
    }

    // Store local path as original_path_url so VideoComponent reads locally;
    // fall back to Azure SAS URL if local copy could not be persisted.
    if (!skipDbInsert) {
      await insertAttachment(recordToSave, recordToSave.path_url, localVideoPath || sasUrl, thumbnailUrl)
        .catch(e => console.error('[_uploadAttachmentToBlob] insertAttachment:', e));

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
      if (!isVideo && attachmentRecord?.attachment_id) {
        const persistedFileName = recordToSave.file_name || recordToSave.filename || fileName;
        const localNinepackPath = await cacheOriginalToNinepack(cleanUpload, attachmentRecord.attachment_id, persistedFileName);
        if (localNinepackPath) {
          await updateAttachmentUrlsById(attachmentRecord.attachment_id, recordToSave.path_url, localNinepackPath, null)
            .catch(e => console.warn('[_uploadAttachmentToBlob] ninepack path update:', e));
          notifyLocalAttachmentCached(recordToSave, attachmentRecord.attachment_id);
        }
        // Thumbnail is server-generated — no local bytes to copy, so let the existing
        // background-downloader queue fetch it. It will see the original already exists
        // at the path above and skip re-downloading that half.
        queueAttachmentsForDownload([{ ...recordToSave, id: attachmentRecord.attachment_id, thumbnail_url: thumbnailUrl }])
          .catch(() => {});
      }
    }

    onProgress?.(100);
    return { attachmentRecord, sasUrl, attachmentlinkRecords };
  } finally {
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
 * Rename an existing attachment — no re-upload, just updates filename on the
 * server record and in local DB, following the same pattern as updateAttachmentImage.
 */
export const renameAttachment = async (oldAttachment, newFileName) => {
  const attachmentId = String(MathTruncStringHandler(oldAttachment?.id || oldAttachment?.attachment_id || ''));
  const { isConnected } = await NetInfo.fetch();

  const updateLocalFileName = () =>
    new Promise((resolve, reject) =>
      db.transaction(tx =>
        tx.executeSql(
          'UPDATE attachment SET file_name = ? WHERE id = ?',
          [newFileName, MathTruncStringHandler(attachmentId)],
          (_, r) => {
            console.log('[renameAttachment] DB rows updated:', r.rowsAffected);
            resolve(r);
          },
          (_, e) => { console.warn('[renameAttachment] DB update failed:', e); reject(e); return true; },
        )
      )
    );

  if (isConnected) {
    const renamePayload = {
      file_type:          oldAttachment.file_type,
      filename:           newFileName,
      file_name:          newFileName,
      // Customer/Equipment library screens build their attachment objects with a
      // `workorder_id` field (no underscore) instead of `work_order_id`, so reading
      // the latter here was always undefined for those screens — MathTruncStringHandler
      // passes undefined through untouched, and String(undefined) sends the literal
      // string "undefined" to the server, which the backend rejects with a 400.
      // Fall back the same way the upload/registration payload already does
      // (meta.work_order_id ?? meta.reference_id).
      work_order_id:      String(MathTruncStringHandler(
                             oldAttachment.work_order_id ?? oldAttachment.workorder_id ?? oldAttachment.reference_id
                           )),
      reference_id:       String(MathTruncStringHandler(oldAttachment.reference_id)),
      reference_type:     oldAttachment.reference_type,
      uuid_uuid:          await generateUuidGlobal(),
      attachment_id:      MathTruncStringHandler(attachmentId),
      path_url:           oldAttachment.path_url || oldAttachment.file_path || oldAttachment.original_file_path || oldAttachment.original_path_url,
      device_local_db_id: '2',
      action:             APIMETHODS.POST,
    };
    const res = await postMediaAttachForBlob(renamePayload);
    if (!res?.success) throw new Error(res?.message || 'Failed to rename attachment');
    await updateLocalFileName();
  } else {
    await updateLocalFileName();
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
        file_name:      newFileName,
        file_type:      oldAttachment.file_type,
        path_url:       oldAttachment.path_url || oldAttachment.file_path || oldAttachment.original_file_path || oldAttachment.original_path_url,
        work_order_id:  MathTruncStringHandler(oldAttachment.work_order_id),
        reference_id:   MathTruncStringHandler(oldAttachment.reference_id),
        reference_type: oldAttachment.reference_type,
      }),
      priority: priorityValc(transactionType.TYPE_EDIT_ATTACHMENT),
    }).catch(e => console.warn('[renameAttachment] queue transaction failed:', e));
  }

  const updatedRecord = {
    ...oldAttachment,
    id:              attachmentId,
    attachment_id:   attachmentId,
    attachment_name: newFileName,
    file_name:       newFileName,
    filename:        newFileName,
  };

  EventRegister.emit('EventListener for Library add', updatedRecord);

  if (oldAttachment.reference_type === notesTagsTypes.work_order_step) {
    const stepId = MathTruncStringHandler(oldAttachment.reference_id);
    const { stepsById, updateStep } = useWorkflowDataStore.getState();
    const curList = stepsById[stepId]?.attachment_list ?? [];
    const newList = curList.map(att =>
      String(att?.attachment_id ?? att?.id) === attachmentId
        ? { ...att, ...updatedRecord }
        : att
    );
    updateStep(stepId, { attachment_list: newList });
  }

  return updatedRecord;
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
  const fileName     = oldAttachment?.file_name || oldAttachment?.attachment_name || oldAttachment?.filename || '';

  if (isConnected) {
    // ── Online path ─────────────────────────────────────────────────────────
    // Upload with same filename → server replaces existing blob + record.
    // skipDbInsert = true so we do NOT insert a new local row; we update the
    // existing one below only after the server confirms success.
    const uploadMeta = {
      work_order_id:  MathTruncStringHandler(oldAttachment.work_order_id),
      reference_id:   MathTruncStringHandler(oldAttachment.reference_id),
      reference_type: oldAttachment.reference_type,
      attachment_id:  MathTruncStringHandler(attachmentId),
      display_name:   fileName,
      uuid_uuid:      await generateUuidGlobal(),
      file_name:      fileName,   // same filename → server updates existing record
      file_type:      oldAttachment.file_type,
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
  const destPath   = `${RNFS.DocumentDirectoryPath}/${fileName}`;
  await RNFS.copyFile(cleanPath, destPath)
    .catch(e => console.warn('[updateAttachmentImage offline] copy failed:', e));
  const persistedUri = `file://${destPath}`;

  // Remove the stale cached image + thumbnail so only the edited version is shown.
  const _offlineNinepackDir = `${Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath}/ninepack`;
  await RNFS.unlink(`${_offlineNinepackDir}/${fileName}`).catch(() => {});
  await RNFS.unlink(`${_offlineNinepackDir}/thumb_${fileName}`).catch(() => {});

  // Update local DB immediately so the UI shows the edited image. Set the
  // thumbnail to the local edited file too — passing null would make
  // updateAttachmentUrlsById's COALESCE keep the STALE old thumbnail, so
  // Library/CustLibrary (which prefer thumbnail_url) would show the pre-edit image.
  await updateAttachmentUrlsById(attachmentId, persistedUri, persistedUri, persistedUri)
    .catch(e => console.warn('[updateAttachmentImage offline] DB update:', e));

  // Queue for automatic sync when connectivity is restored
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
      filename:               fileName,
      file_type:              oldAttachment.file_type,
      work_order_id:          MathTruncStringHandler(oldAttachment.work_order_id),
      reference_id:           MathTruncStringHandler(oldAttachment.reference_id),
      reference_type:         oldAttachment.reference_type,
      uuid_uuid:              uuid,
      is_video:               false,
      device_local_db_id:     2,
      action:                 APIMETHODS.POST,
    }),
    priority: priorityValc(transactionType.TYPE_EDIT_ATTACHMENT),
  }).catch(e => console.warn('[updateAttachmentImage offline] queue transaction:', e));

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
      const existingId = String(jsonData.existing_attachment_id);
      const editMeta = {
        uuid_uuid:      await generateUuidGlobal(),
        is_video:       false,
        reference_id:   jsonData.reference_id,
        reference_type: jsonData.reference_type,
        work_order_id:  jsonData.work_order_id,
        file_name:      jsonData.filename,
        file_type:      jsonData.file_type ?? null,
      };
      const result = await _uploadAttachmentToBlob(localUri, editMeta, null, { skipDbInsert: true });
      if (!result?.attachmentRecord) throw new Error('uploadPendingBlobAttachment(edit): upload returned no record');

      await updateAttachmentUrlsById(
        existingId,
        result.attachmentRecord.path_url,
        result.sasUrl ?? result.attachmentRecord.path_url,
        result.attachmentRecord.thumbnail_url ?? null,
      ).catch(e => console.warn('[uploadPendingBlobAttachment edit] DB update:', e));

      // Notify mounted screens that the offline-edited image is now synced
      const syncedRecord = {
        id:                 existingId,
        attachment_id:      existingId,
        file_path:          result.attachmentRecord.path_url,
        path_url:           result.attachmentRecord.path_url,
        original_file_path: result.sasUrl ?? result.attachmentRecord.path_url,
        original_path_url:  result.sasUrl ?? result.attachmentRecord.path_url,
        thumbnail_url:      result.attachmentRecord.thumbnail_url ?? null,
        file_name:          jsonData.filename,
        attachment_name:    jsonData.filename,
        file_type:          jsonData.file_type,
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
      file_type: jsonData?.file_type ?? null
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
      const equipmentMap = new Map();
      for (const obj of equipmentTable.objects) {
        if (obj.equipment_id && obj.work_order_id) {
          equipmentMap.set(obj.equipment_id, obj.work_order_id);
        }
      }

      const uniqueEquipIds = [...equipmentMap.keys()];

      for (const equipId of uniqueEquipIds) {
        const workOrderId = equipmentMap.get(equipId);
        try {
          const equipmentList = await equipmentDataDuplicateDetails(equipId);
          upsertEquipmentById(equipmentList, workOrderId);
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
