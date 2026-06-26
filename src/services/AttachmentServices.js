console.log('[INIT] AttachmentServices.js loading...');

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
import { insertAttachment, insertAttachmentLink, insertOrUpdateAttachment, updateAttachment, updateAttachmentByUuid, updateAttachmentLinkByAttachmentId, updateAttachmentLink, batchInsertAttachments, batchInsertAttachmentLinks } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import moment from 'moment';
import { saveLoginTimeStampAsync } from './LocalStorage';
import { downloadAttachmentToCache, downloadThumbnailAttachmentToCache } from './LocalDeviceStorage';
import Strings from '../utils/Strings';
import { equipmentDataDuplicateDetails } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { isVideo } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
let RNBackgroundDownloader = null;
try {
  const module = require('@kesha-antonov/react-native-background-downloader');
  RNBackgroundDownloader = module.default || module;
  console.log('[DOWNLOAD] RNBackgroundDownloader module loaded:', typeof RNBackgroundDownloader);
  console.log('[DOWNLOAD] Module keys:', Object.keys(RNBackgroundDownloader || {}).sort());
  console.log('[DOWNLOAD] Module structure:', JSON.stringify({
    hasCreateDownloadTask: typeof RNBackgroundDownloader?.createDownloadTask,
    hasAddEventListener: typeof RNBackgroundDownloader?.addEventListener,
    hasOn: typeof RNBackgroundDownloader?.on,
    hasSetEventListener: typeof RNBackgroundDownloader?.setEventListener,
    hasGetExistingDownloadTasks: typeof RNBackgroundDownloader?.getExistingDownloadTasks,
  }));

  // Try setConfig to enable proper error handling and logging
  if (typeof RNBackgroundDownloader.setConfig === 'function') {
    console.log('[DOWNLOAD] ✓ Calling setConfig');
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
      console.warn('[DOWNLOAD] setConfig error:', err.message);
    }
  }

  // Note: completeHandler(taskId) marks a task as complete - it expects a task ID string
  // We'll call it after checking getExistingDownloadTasks
  console.log('[DOWNLOAD] ✓ Module ready for download operations');
} catch (e) {
  console.error('[DOWNLOAD] ❌ Failed to load RNBackgroundDownloader:', e.message);
}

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
    let url = `${Environment.middleWareUrl}/Maintenance/GetAttachmentsBySponsorId`;
    const requestBody = {
      SponsorId: String(sponsorId),
      Page: 0,
      PageSize: 0,
    };
    console.log('[API] Fetching attachments from:', url);
    console.log('[API] Request body:', JSON.stringify(requestBody));
    const response = await fetch(url, {
      method: APIMETHODS.POST,
      headers: { 'Content-Type': CONTENT_TYPE, Accept: ACCEPT, Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(requestBody),
    });
    console.log('[API] Response status:', response.status);
    if (!response.ok) {
      const errorText = await response.text();
      console.log('[API] Error response:', errorText);
      throw new Error(Req_Failed_Status + response.status);
    }
    const data = await response.json();
    console.log('[API] Attachments received:', data);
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
    console.log('[SYNC] Starting API fetch for attachments...');
    const apiStartTime = Date.now();
    const response = await getAllAttachmentsByTechId(sponsorId);
    const apiDuration = Date.now() - apiStartTime;

    const resultArr = Array.isArray(response) ? response : [];
    const attachmentData = resultArr.find(t => t.tableName === 'attachment')?.objects ?? [];
    const linkData = resultArr.find(t => t.tableName === 'attachment_link')?.objects ?? [];

    console.log('[SYNC] API fetch complete in', apiDuration, 'ms');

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
      };

      // Track enrichment success
      if (primaryLink) {
        enrichmentStats.withLink++;
      } else {
        enrichmentStats.withoutLink++;
      }
      if (!enrichedAtt.reference_id) {
        enrichmentStats.missingReference++;
        if (enrichmentStats.missingReference <= 5) {
          console.warn(`[SYNC] ⚠️ Attachment ${attachment.id} has NO reference_id - won't show in any workorder`);
        }
      }

      return enrichedAtt;
    });

    console.log('[SYNC] Enrichment complete:', enrichmentStats, '- Enriched', enrichedAttachments.length, 'attachments');

    // START DOWNLOADS IMMEDIATELY with API URLs (don't wait for DB/SAS)
    // This is the key to fast download start: queue before background sync
    if (enrichedAttachments.length > 0) {
      console.log('[SYNC] 🚀 STARTING DOWNLOADS IMMEDIATELY with API URLs...');
      const queueStartTime = Date.now();

      // Queue downloads with current API URLs (may not have SAS yet)
      queueAttachmentsForDownload(enrichedAttachments).catch((err) => {
        console.error('[SYNC] Error queuing downloads:', err);
      });

      const queueDuration = Date.now() - queueStartTime;
      console.log('[SYNC] Downloads queued in', queueDuration, 'ms');

      // THEN do DB + SAS in background (non-blocking, doesn't delay downloads)
      _syncToDbAndQueueDownloadsInBackground(enrichedAttachments, linkData).catch((err) => {
        console.error('[SYNC] Background sync error:', err);
      });
    }

    console.log('[SYNC] ✅ Returning to store immediately, downloads already queued!');
    return { success: true, attachments: enrichedAttachments };
  } catch (error) {
    console.error('[SYNC] Error in syncAllAttachmentsAfterLogin:', error);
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
  const syncStartTime = Date.now();
  try {
    console.log('[SYNC-BG] Starting background DB insert and download queue');

    if (linkData.length > 0) {
      console.log('[SYNC-BG] Total links:', linkData.length);
      console.log('[SYNC-BG] Link types:', [...new Set(linkData.map(l => l.reference_type))]);
    }

    if (attachmentData.length > 0) {
      console.log('[SYNC-BG] Total attachments:', attachmentData.length);

      // Batch insert attachment links (faster than sequential)
      const linksStartTime = Date.now();
      const linksInserted = await batchInsertAttachmentLinks(linkData);
      const linksDuration = Date.now() - linksStartTime;
      console.log('[SYNC-BG] Inserted', linksInserted, 'attachment links in', linksDuration, 'ms');

      // Attachments already enriched by caller, use directly
      const enrichedAttachments = attachmentData;

      // Batch insert enriched attachments (faster than sequential)
      const insertStartTime = Date.now();
      const inserted = await batchInsertAttachments(enrichedAttachments);
      const insertDuration = Date.now() - insertStartTime;
      console.log('[SYNC-BG] Inserted', inserted, 'attachments to local DB in', insertDuration, 'ms');

      // NOTE: Downloads already queued with API URLs in main sync
      // SAS URL caching will happen silently in background (see queueAttachmentsForDownload)
      console.log('[SYNC-BG] Downloads queued. SAS URL caching will continue in background silently.');
    }

    const totalDuration = Date.now() - syncStartTime;
    console.log('[SYNC-BG] Background sync complete. Total time:', totalDuration, 'ms');
  } catch (error) {
    console.error('[SYNC-BG] Error in background sync:', error);
  }
};

/**
 * Fetch SAS URLs in parallel in background (doesn't block display)
 * Updates downloadQueue with authenticated URLs as they become available
 */
const _fetchSasUrlsInBackground = async (downloadQueue) => {
  try {
    console.log('[DOWNLOAD] Starting SAS URL fetch for', downloadQueue.length, 'attachments (storing in original_path_url)');

    const db = require('../sqlDatabase/SqliteMainDb').default;
    let stored = 0;

    // Fetch SAS URLs in parallel batches of 10
    const PARALLEL_BATCH = 10;
    for (let i = 0; i < downloadQueue.length; i += PARALLEL_BATCH) {
      const batch = downloadQueue.slice(i, i + PARALLEL_BATCH);

      await Promise.all(
        batch.map(async (item) => {
          try {
            if (item.initialUrl.includes('?sv=') || item.initialUrl.includes('&sv=')) {
              // Already has SAS token
              return;
            }

            const sasUrl = await getAttachmentSasUrlByPathUrl(item.attachment.path_url, item.attachment.id);
            item.initialUrl = sasUrl; // Update with SAS-authenticated URL for download

            // Store SAS URL in DB for offline access (only once during initial sync - no continuous refresh)
            await db.transaction(async () => {
              await db.executeSql(
                'UPDATE attachment SET original_path_url = ? WHERE id = ?',
                [sasUrl, item.attachment.id]
              );
              stored++;
            });
          } catch (err) {
            console.warn('[DOWNLOAD] Could not fetch SAS URL for', item.attachment.id, ':', err.message);
          }
        })
      );
    }

    console.log(`[DOWNLOAD] ✅ SAS fetch complete - stored ${stored} URLs in local DB (no continuous refresh needed)`);
  } catch (error) {
    console.error('[DOWNLOAD] Error in SAS fetch:', error);
  }
};

/**
 * Queue attachments for background download using @kesha-antonov/react-native-background-downloader
 * Uses batching to respect Android JobScheduler 150 job limit
 * Downloads happen in background; when complete, DB is updated with local file path
 * UI automatically switches from Azure URL to local file as downloads finish
 * NOTE: SAS URLs are fetched in background in parallel, doesn't block queue
 */
const queueAttachmentsForDownload = async (attachments) => {
  try {
    if (!RNBackgroundDownloader) {
      console.error('[DOWNLOAD] ❌ RNBackgroundDownloader is not available - native module not linked');
      return;
    }

    if (typeof RNBackgroundDownloader.createDownloadTask !== 'function') {
      console.error('[DOWNLOAD] ❌ RNBackgroundDownloader.createDownloadTask is not a function');
      console.error('[DOWNLOAD] Available methods:', Object.keys(RNBackgroundDownloader));
      return;
    }

    if (!Array.isArray(attachments) || attachments.length === 0) {
      return;
    }

    const downloadQueue = [];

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
        const thumbnailLocalPath = `${RNFS.DocumentDirectoryPath}/${thumbnailFilename}`;

        const thumbExists = await RNFS.exists(thumbnailLocalPath).catch(() => false);
        if (!thumbExists) {
          const thumbUrl = attachment.thumbnail_url;
          console.log(`[DOWNLOAD] Queuing THUMBNAIL: ${filename}`);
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
      const isVideoFile = isVideo(attachment.file_type);
      if (!isVideoFile) {
        const originalFilename = `${attachment.id}_${sanitized}`;
        const originalLocalPath = `${RNFS.DocumentDirectoryPath}/${originalFilename}`;

        const fileExists = await RNFS.exists(originalLocalPath).catch(() => false);
        if (fileExists) {
          await updateAttachmentLocalPath(attachment.id, originalLocalPath).catch(() => {});
          continue;
        }

        // Prefer SAS URL (authenticated) over plain path_url
        // original_path_url should be set with SAS token by the time we get here
        const initialUrl = attachment.original_path_url || attachment.path_url;
        const hasSas = initialUrl?.includes('?sv=');
        console.log(`[DOWNLOAD] Queuing ORIGINAL: ${filename}: hasSAS=${hasSas}, urlLength=${initialUrl?.length || 0}`);
        downloadQueue.push({
          attachment,
          initialUrl,
          filename: originalFilename,
          localPath: originalLocalPath,
          type: 'original', // Mark as original for later DB update
        });
      } else {
        console.log(`[DOWNLOAD] SKIPPING VIDEO ORIGINAL: ${filename} (too large, will download on-demand)`);
      }
    }

    // Fetch SAS URLs in parallel in background (don't block queue)
    _fetchSasUrlsInBackground(downloadQueue).catch(err => {
      console.error('[DOWNLOAD] Background SAS fetch error:', err);
    });

    if (downloadQueue.length === 0) {
      console.log('[DOWNLOAD] All attachments already exist locally');
      return;
    }

    console.log('[DOWNLOAD] Starting background downloads for', downloadQueue.length, 'files (batched to avoid JobScheduler limit)');

    // Track active downloads for timeout detection - MUST BE DEFINED BEFORE QUEUEING
    const activeDownloads = new Map(); // id -> { startTime, filename }

    // Check existing tasks
    try {
      const existingTasks = await RNBackgroundDownloader.getExistingDownloadTasks();
      console.log('[DOWNLOAD] Existing download tasks before queue:', existingTasks?.length || 0);
    } catch (err) {
      console.log('[DOWNLOAD] Could not get existing tasks');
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
        console.log('[DOWNLOAD] ✅ All batches queued. Total:', totalQueued);
        return;
      }

      console.log(`[DOWNLOAD] Queuing batch ${batchIndex + 1} (items ${start + 1}-${end})`);

      for (let i = start; i < end; i++) {
        const { attachment, initialUrl, filename, localPath, type } = downloadQueue[i];
        try {
          // Use initialUrl (will be updated with SAS token in background)
          const downloadId = `attach_${attachment.id}_${type}`;

          const hasSasToken = initialUrl?.includes('?sv=') || initialUrl?.includes('&sv=');
          const config = {
            id: downloadId,
            url: initialUrl,  // Initial URL, SAS token will be added in background
            destination: localPath,
          };

          const downloadTask = RNBackgroundDownloader.createDownloadTask(config);
          if (i < 5) {
            console.log(`[DOWNLOAD] Task [${i+1}] URL for ${filename}(${type}):`,
              `\n  hasSAS=${hasSasToken}`,
              `\n  url=${initialUrl?.substring(0, 80) || 'MISSING'}...`);
          }
          console.log(`[DOWNLOAD] Task created, hasBegin: ${typeof downloadTask?.begin}, hasStart: ${typeof downloadTask?.start}`);

          if (downloadTask && typeof downloadTask.begin === 'function') {
            const chainResult = downloadTask
              .begin((_expectedBytes) => {
                console.log(`[DOWNLOAD] ✓ Started: ${filename} (${type})`);
                // Track download start time for timeout detection
                activeDownloads.set(downloadId, { startTime: Date.now(), filename: `${filename} (${type})` });
              })
              .progress((percent) => {
                if (percent % 25 === 0) {
                  console.log(`[DOWNLOAD] ⏳ ${filename} (${type}): ${percent}%`);
                }
              })
              .done(async () => {
                console.log(`[DOWNLOAD] ✅ Completed: ${filename} (${type}) → ${localPath}`);
                activeDownloads.delete(downloadId); // Remove from tracking
                // Update DB with local file path after successful download
                try {
                  if (type === 'thumbnail') {
                    // Update thumbnail path
                    await updateAttachmentThumbnailPath(attachment.id, localPath);
                    console.log(`[DOWNLOAD] 💾 Updated DB with thumbnail path for attachment ${attachment.id}`);
                  } else if (type === 'original') {
                    // Update original path
                    await updateAttachmentLocalPath(attachment.id, localPath);
                    console.log(`[DOWNLOAD] 💾 Updated DB with original path for attachment ${attachment.id}`);
                  }
                } catch (dbErr) {
                  console.error(`[DOWNLOAD] Error updating DB for ${attachment.id}:`, dbErr.message);
                }
              })
              .error((error) => {
                let errorMsg = 'Unknown error';
                if (error?.message) {
                  errorMsg = error.message;
                } else if (typeof error === 'string') {
                  errorMsg = error;
                } else if (error) {
                  try {
                    errorMsg = JSON.stringify(error);
                  } catch (e) {
                    errorMsg = String(error);
                  }
                }
                activeDownloads.delete(downloadId); // Remove from tracking
                // Log CRITICAL: First 10 errors, then sample every 50th
                const errorCount = (window._downloadErrorCount || 0) + 1;
                window._downloadErrorCount = errorCount;
                if (errorCount <= 10 || errorCount % 50 === 0) {
                  console.error(`[DOWNLOAD] ❌ [${errorCount}] ${filename} (${type}): ${errorMsg}`);
                  if (initialUrl.length > 100) {
                    console.error('[DOWNLOAD] URL:', initialUrl.substring(0, 100) + '...');
                  } else {
                    console.error('[DOWNLOAD] URL:', initialUrl);
                  }
                }
              });

            if (typeof chainResult?.start === 'function') {
              try {
                const startResult = await chainResult.start();
                console.log('[DOWNLOAD] .start() ok, result:', typeof startResult);
                totalQueued++;
              } catch (startErr) {
                console.error('[DOWNLOAD] .start() threw:', startErr?.message);
                totalQueued++;
              }
            } else {
              console.warn('[DOWNLOAD] No .start() on chain');
              totalQueued++;
            }
          } else {
            console.error('[DOWNLOAD] Task has no .begin():', typeof downloadTask);
          }
        } catch (error) {
          console.error('[DOWNLOAD] Error queuing item', i);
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
        const activeCount = activeDownloads.size;

        // Detect if task count is stuck
        if (remaining === lastTaskCount) {
          taskCountUnchanged++;
        } else {
          taskCountUnchanged = 0;
        }
        lastTaskCount = remaining;

        // Log: Show actual active downloads being tracked
        console.log(`[DOWNLOAD] Tasks: ${remaining} queued, ${activeCount} tracked, Batch: ${batchIndex}, Total queued: ${totalQueued}/${downloadQueue.length}, Stuck: ${taskCountUnchanged > 0 ? taskCountUnchanged + ' cycles' : 'NO'}`);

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
            console.error(`[DOWNLOAD] ❌ TIMEOUT: Download stuck ${Math.round(elapsed/1000)}s: ${info.filename}`);

            // Auto-skip stuck files immediately
            console.warn(`[DOWNLOAD] Auto-skipping stuck file to continue: ${info.filename}`);
            activeDownloads.delete(id);
            try {
              if (RNBackgroundDownloader.cancelDownloadTask) {
                await RNBackgroundDownloader.cancelDownloadTask(id);
              }
            } catch (e) {
              console.warn('[DOWNLOAD] Could not cancel task:', e.message);
            }
            // Don't break - let monitor continue checking other tasks
          }
        }

        // If stuck count increases for 5+ cycles, assume true stuck batch and clear all active downloads
        if (taskCountUnchanged > 5 && activeDownloads.size === 0 && remaining > 0) {
          console.error(`[DOWNLOAD] 🔴 CRITICAL: ${remaining} tasks queued but 0 tracked - library may have lost them. Force-closing monitor.`);
          clearInterval(monitorInterval);
          // Try to cancel all remaining tasks
          try {
            const allTasks = await RNBackgroundDownloader.getExistingDownloadTasks();
            if (allTasks && allTasks.length > 0) {
              console.log(`[DOWNLOAD] Attempting to cancel ${allTasks.length} orphaned tasks...`);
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
            console.warn('[DOWNLOAD] Could not cancel orphaned tasks:', e.message);
          }
        }

        // If less than 50 tasks active OR we just skipped a stuck file, queue next batch
        const needsMoreBatches = batchIndex * BATCH_SIZE < downloadQueue.length;
        if ((remaining < 50 || stuckWarningCount > 0) && needsMoreBatches) {
          if (stuckWarningCount > 0) {
            console.log('[DOWNLOAD] Queueing next batch after skipping stuck file');
            stuckWarningCount = 0;
          }
          await queueNextBatch();
        }

        // If all done
        if (remaining === 0 && batchIndex * BATCH_SIZE >= downloadQueue.length) {
          clearInterval(monitorInterval);
          console.log('[DOWNLOAD] ✅ All downloads completed!');

          // Clear native download notification icon
          try {
            if (RNBackgroundDownloader.cleanup) {
              await RNBackgroundDownloader.cleanup();
              console.log('[DOWNLOAD] Notification cleared');
            }
          } catch (e) {
            console.warn('[DOWNLOAD] Could not clear notification:', e.message);
          }
        }
      } catch (err) {
        console.error('[DOWNLOAD] ❌ Monitor error (will continue):', err.message);
        console.error('[DOWNLOAD] Stack:', err.stack);
      }
    }, 5000);

    // Stop monitoring after 2 hours
    setTimeout(() => {
      clearInterval(monitorInterval);
      console.log('[DOWNLOAD] Stopped monitoring');
    }, 2 * 60 * 60 * 1000);
  } catch (error) {
    console.error('[DOWNLOAD] ❌ Error in queueAttachmentsForDownload:', error);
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
            console.log(`[DOWNLOAD] 💾 DB updated attachment ${attachmentId}: local path stored`);
            resolve(result);
          },
          (_, error) => {
            console.error(`[DOWNLOAD] DB error updating attachment ${attachmentId}:`, error.message);
            reject(error);
          }
        );
      });
    });
  } catch (error) {
    console.error('[DOWNLOAD] Error updating local path for', attachmentId, ':', error.message);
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
            console.log(`[DOWNLOAD] 💾 DB updated attachment ${attachmentId}: thumbnail path stored`);
            resolve(result);
          },
          (_, error) => {
            console.error(`[DOWNLOAD] DB error updating thumbnail for attachment ${attachmentId}:`, error.message);
            reject(error);
          }
        );
      });
    });
  } catch (error) {
    console.error('[DOWNLOAD] Error updating thumbnail path for', attachmentId, ':', error.message);
  }
};

export const getMediaOriginalImg = async id => {
  try {
    const numericId = Math.trunc(Number(id));
    if (!Number.isFinite(numericId) || numericId <= 0) {
      return { success: false, data: null, reason: 'Invalid attachment ID' };
    }
    const url = Environment.ninePackUrl + `/attachment/getbyattachment_id/${numericId}`;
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
        console.error('Error downloading thumbnail:', e);
      }

      await insertAttachment(normalized, sasUrl, localFilePath, localThumbnailPath);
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
      console.error("Failed to fetch SAS URL:", response.status, response.statusText);
      return '';
    }

    const sasUrl = await response.text();
    return sasUrl;
  } catch (error) {
    console.error("Error fetching SAS URL:", error);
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
    console.error('Error in postMediaAttachByUrl:', error);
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
    return await response.json();
  } catch (fetchError) {
    console.error(
      'Error during ReactNativeBlobUtil fetch:',
      fetchError.message || fetchError,
    );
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
    console.warn('[_buildPendingRecord] Could not copy to persistent storage, using original path:', copyErr);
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
    console.error('[Offline UUID Transaction Error]', e);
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
        console.warn('[_uploadToBlobDirect] Could not stat video for compression check:', statErr?.message);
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
          } else {
            console.warn('[_uploadToBlobDirect] Image file not found, skipping compression:', localUri);
          }
        } catch (compressErr) {
          console.warn('[_uploadToBlobDirect] Image compression failed, uploading original:', compressErr?.message);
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
    let sasUrl = null;
    try {
      sasUrl = await getAttachmentSasUrlByPathUrl(
        attachmentRecord?.path_url,
        attachmentRecord?.attachment_id,
      );
    } catch (e) {
      console.warn('[uploadMediaToBlob] SAS read URL failed:', e);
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
      ).catch(e => console.error('[uploadToBlobDirect] updateAttachmentByUuid:', e));
      // Swing the pending attachment_link row to the real server ID.
      await updateAttachmentLinkByAttachmentId(pendingUuid, attachmentRecord?.attachment_id)
        .catch(e => console.error('[uploadToBlobDirect] updateAttachmentLinkByAttachmentId:', e));
    } else {
      // Direct online path: insert fresh record.
      await insertAttachment(recordToSave, recordToSave?.path_url, sasUrl, thumbnailUrl)
        .catch(e => console.error('[uploadMediaToBlob] insertAttachment:', e));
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
      .catch(e => console.error('[uploadMediaToBlob] insertAttachmentLinks:', e));
    if (attachmentRecord?.reference_type === notesTagsTypes.work_order_step || attachmentRecord?.reference_type === notesTagsTypes.work_order) {
      const { getWoStatsBasedOnId } = useWorkOrderListStore.getState();
      getWoStatsBasedOnId(MathTruncStringHandler(attachmentRecord?.work_order_id), { attachment: true });
    }
    onProgress?.(100);
    return { attachmentRecord, sasUrl, attachmentlinkRecords };
  } catch (error) {
    console.error('Error in uploadMediaToBlob:', error);
    throw error;
  } finally {
    if (compressedUri && compressedUri !== localUri) {
      await RNFS.unlink(compressedUri).catch(() => {});
    }
  }
};

// Unified upload function for media and video
const _uploadAttachmentToBlob = async (localUri, meta, onProgress, options = {}) => {
  const { isVideo = false, maxSizeMB = 1500, onSpeed = null, onCompressionProgress = null } = options;
  const cleanOriginal = localUri.startsWith('file://') ? localUri.slice(7) : localUri;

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
  console.error('[UUID Transaction Insert Error]', e);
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
  console.error('[UUID TransactionId Update Error]', e);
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
      attachment_id: 0,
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
  console.error('[UUID Final Sync Error]', e);
}
    const attachmentRecord = res?.data?.attachment;
    const attachmentlinkRecords = res?.data?.attachment_link;
    const thumbnailUrl = attachmentRecord?.thumbnail_url ?? null;
    let sasUrl = null;
    try {
      sasUrl = await getAttachmentSasUrlByPathUrl(
        attachmentRecord?.path_url,
        attachmentRecord?.attachment_id,
      );
    } catch (e) {
      console.warn('[_uploadAttachmentToBlob] SAS read URL failed:', e);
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
        console.warn('[_uploadAttachmentToBlob] Could not persist local video copy:', moveErr?.message);
        // compressedUri stays set → finally block will clean it up
      }
    }

    // Store local path as original_path_url so VideoComponent reads locally;
    // fall back to Azure SAS URL if local copy could not be persisted.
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
    if(!(meta?.signature_exists || meta?.pdf_exists)){
      await insertAttachmentLinks(linksToSave)
        .catch(e => console.error('[_uploadAttachmentToBlob] insertAttachmentLinks:', e));
    }
    if (attachmentRecord?.reference_type === notesTagsTypes.work_order_step || attachmentRecord?.reference_type === notesTagsTypes.work_order) {
      const { getWoStatsBasedOnId } = useWorkOrderListStore.getState();
      getWoStatsBasedOnId(MathTruncStringHandler(attachmentRecord?.work_order_id), { attachment: true });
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
    console.error('Error in uploadPendingBlobAttachment:', e);
    throw e;
  }
};


/**
 * POST image/document attachment record to the backend.
 * Used by PostAttachMediaAsync for images (ninePackUrl).
 */
export const postAttachmentUUID = async (newObj) => {
  const response = await fetch(
    Environment.ninePackUrl + '/Attachment/AddAttachmentMobile',
    {
      method: APIMETHODS.POST,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify(newObj),
    },
  );
  return await response.json();
};

/**
 * DELETE an attachment record via the transactional ninePackUrl endpoint.
 * Used by DeleteAttachmnetById (DbAttachments).
 */
export const deleteAttachmentRecord = async (attachId, uuidNo) => {
  const requestUrl =
    Environment.ninePackUrl + `/attachment/attachment/${attachId}/delete/${uuidNo}`;
  return await ReactNativeBlobUtil.fetch(
    APIMETHODS.DELETE,
    requestUrl,
    {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    },
  ).then(resp => resp.json());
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
      console.error("Failed to delete attachment:", response.status, response.statusText);
      return false;
    }

    const responseData = await response.json();
    return responseData.success;
  } catch (error) {
    console.error("Error deleting attachment:", error);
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
          // Update stats for each workflow’s work order
          getWoStatsBasedOnId(workOrderId, { workflow: true });
        } catch (err) {
          console.error(
            'Error syncing workflow for workflowId:',
            workflowId,
            'workOrderId:',
            workOrderId,
            err
          );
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
          console.error(
            'Error syncing equipment for equipmentId:',
            equipId,
            'workOrderId:',
            workOrderId,
            err
          );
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
        console.error(
          '[BottomTab] attachment sync error for workOrderId:',
          workOrderId,
          err
        );
      }
    }
  } catch (error) {
    console.error('Error in syncAttachmentsForCustomers:', error);
  }
};

const selectUUID = async () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM Transactions',
        [],
        (_, {rows}) => {
          resolve(rows.raw());
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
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
    console.error('insertAttachmentLinksfirsttime error', err);
  }
};

export const PostAttachMediaAsync = async (inpObj, handleAttachmentTable) => {
  const netState = await NetInfo.fetch();
  try {
    let UpdatedDBStatus;
    const newObj = {
      file_type: inpObj.file_type,
      filename: inpObj.filename,
      content: inpObj?.content,
      work_order_id: inpObj.reference_type === notesTagsTypes.equipment ? 0 : isNaN(Number(inpObj.work_order_id))
        ? String(inpObj.work_order_id)
        : MathTruncStringHandler(inpObj.work_order_id),
      reference_id: isNaN(Number(inpObj.reference_id))
        ? String(inpObj.reference_id)
        : MathTruncStringHandler(inpObj.reference_id),
      reference_type: inpObj.reference_type,
      uuid_uuid: inpObj.uuid_uuid,
      device_local_db_id: 2,
      action: APIMETHODS.POST,
    };
    const requestUrl =
      Environment.ninePackUrl + '/attachment/AddAttachmentUUID';

    await addTransactionInUUID(inpObj, inpObj?.uuid_uuid);
    const results = await insertTransactionFun(
      'attachment',
      'Add',
      0,
      inpObj?.isConnected,
      inpObj?.uuid_uuid,
      requestUrl,
      newObj,
      inpObj?.isConnected,
    );
    const transId = await getTransactionIdFun(inpObj?.uuid_uuid);
    await UpdateTransactionIdInUUID(
      transId[0]?.transaction_id,
      inpObj?.uuid_uuid,
    );
    UpdatedDBStatus = await insertOrUpdateAttachment(
      inpObj,
      handleAttachmentTable,
      inpObj?.isConnected,
    );
    await insertAttachmentLinksfirsttime(inpObj);
    if (results.rowsAffected > 0) {
      await selectUUID();
    }

    let res = null;
    if (netState.isConnected) {
      try {
        res = await postAttachmentUUID(newObj);
      } catch (fetchError) {
        console.error(
          'Error during ReactNativeBlobUtil fetch:',
          fetchError.message || fetchError,
        );
        return false;
      }
    }
    if (res?.success) {
      const attachmentData = res?.data?.attachment?.attachResponses;
      if (inpObj?.file_type?.toLowerCase() === 'signature') {
        const { stepsById: _sBg, updateStep: _updateBg } = useWorkflowDataStore.getState();
        const _bgList = _sBg[attachmentData?.reference_id]?.attachment_list ?? [];
        _updateBg(attachmentData?.reference_id, {
          attachment_list: _bgList.map(att =>
            att?.id === inpObj?.id || att?.attachment_name === inpObj?.attachment_name
              ? { ...att, id: attachmentData?.attachment_id } : att
          ),
        });
      }
      await updateAttachment(
        attachmentData,
        inpObj?.uuid_uuid,
        handleAttachmentTable,
      );
      if (Array.isArray(res?.data?.attachment?.attachment_link)) {
        for (const attachLink of res?.data?.attachment?.attachment_link) {
          await updateAttachmentLink(attachLink, inpObj?.uuid_uuid);
        }
      }
      if (attachmentData?.reference_type === notesTagsTypes.work_order_step || attachmentData?.reference_type === notesTagsTypes.work_order) {
        const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
        getWoStatsBasedOnId(MathTruncStringHandler(attachmentData?.work_order_id), { attachment: true });
      }
      await UpdateTransactionFun(
        inpObj?.isConnected,
        attachmentData?.attachment_id != null
          ? MathTruncStringHandler(attachmentData?.attachment_id)
          : 0,
        inpObj?.uuid_uuid,
        res?.data ? JSON.stringify(res?.data) : null,
      );

      await UpdateTransactionInUUID(
        res?.data?.attachment,
        transId[0]?.transaction_id,
        inpObj?.uuid_uuid,
      );

      return res;
    } else if (
      UpdatedDBStatus === 'inserted' ||
      UpdatedDBStatus === 'updated'
    ) {
      return true;
    } else {
      return false;
    }
  } catch (error) {
    return false;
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
        console.error('step instruction attachment error:', step_id, err);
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
        console.error('equipment error:', equipment_id, err);
      }
    }),
  );
};

