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
import { insertAttachment, insertAttachmentLink, insertOrUpdateAttachment, updateAttachment, updateAttachmentByUuid, updateAttachmentLinkByAttachmentId, updateAttachmentLink } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import moment from 'moment';
import { saveLoginTimeStampAsync } from './LocalStorage';
import { downloadAttachmentToCache, downloadThumbnailAttachmentToCache } from './LocalDeviceStorage';
import Strings from '../utils/Strings';
import { equipmentDataDuplicateDetails } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import RNBackgroundDownloader from '@kesha-antonov/react-native-background-downloader';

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
 * Sync all attachments after login: fetch via unified API and store in local DB
 */
export const syncAllAttachmentsAfterLogin = async (sponsorId) => {
  if (syncInProgress) return { success: false, attachments: [] };
  syncInProgress = true;

  try {
    if (!sponsorId) {
      return { success: false, attachments: [] };
    }

    const response = await getAllAttachmentsByTechId(sponsorId);
    const resultArr = Array.isArray(response) ? response : [];

    const attachmentData = resultArr.find(t => t.tableName === 'attachment')?.objects ?? [];
    const linkData = resultArr.find(t => t.tableName === 'attachment_link')?.objects ?? [];

    if (linkData.length > 0) {
      console.log('[SYNC] Link sample:', JSON.stringify(linkData[0]));
    }

    // Store in local DB
    if (attachmentData.length > 0) {
      for (const link of linkData) {
        await insertAttachmentLink(link).catch(() => {});
      }

      for (const attachment of attachmentData) {
        await insertAttachment(attachment, attachment.path_url, null, attachment.thumbnail_url)
          .catch(() => {});
      }

      // Queue attachments for background download
      queueAttachmentsForDownload(attachmentData).catch(() => {});
    }

    return { success: true, attachments: attachmentData };
  } catch (error) {
    return { success: false, attachments: [] };
  } finally {
    syncInProgress = false;
  }
};

/**
 * Queue attachments for background download using @kesha-antonov/react-native-background-downloader
 * Downloads happen in background; when complete, DB is updated with local file path
 * UI automatically switches from Azure URL to local file as downloads finish
 */
const queueAttachmentsForDownload = async (attachments) => {
  try {
    if (!Array.isArray(attachments) || attachments.length === 0) {
      return;
    }

    const downloadQueue = [];

    for (const attachment of attachments) {
      if (!attachment.path_url) continue;

      const sasUrl = attachment.original_path_url || attachment.path_url;
      if (!sasUrl) continue;

      const filename = attachment.filename || attachment.file_name || `attachment_${attachment.id}`;
      const sanitized = sanitizeDisplayName(filename);
      const uniqueFilename = `${attachment.id}_${sanitized}`;
      const localPath = `${RNFS.DocumentDirectoryPath}/${uniqueFilename}`;

      const fileExists = await RNFS.exists(localPath).catch(() => false);
      if (fileExists) {
        await updateAttachmentLocalPath(attachment.id, localPath).catch(() => {});
        continue;
      }

      downloadQueue.push({ attachment, sasUrl, filename, localPath });
    }

    if (downloadQueue.length === 0) return;

    // Start background downloads
    for (const { attachment, sasUrl, filename, localPath } of downloadQueue) {
      try {
        const safeUrl = sasUrl.replace(/ /g, '%20');
        console.log('[DOWNLOAD] Queueing:', filename);

        const downloadTask = RNBackgroundDownloader.download({
          id: String(attachment.id),
          url: safeUrl,
          destination: localPath,
          priority: 'high',
        });

        downloadTask
          .begin((expectedBytes) => {
            console.log(`[DOWNLOAD] Started: ${filename} (${expectedBytes} bytes)`);
          })
          .progress((percent) => {
            console.log(`[DOWNLOAD] Progress ${filename}: ${percent}%`);
          })
          .done(async () => {
            console.log('[DOWNLOAD] Completed:', filename);
            await updateAttachmentLocalPath(attachment.id, localPath).catch(() => {});
          })
          .error((error) => {
            console.error('[DOWNLOAD] Error downloading', filename, ':', error);
          });
      } catch (error) {
        console.error('[DOWNLOAD] Error queuing', filename, ':', error);
      }
    }
  } catch (error) {
    console.error('[DOWNLOAD] Error in queueAttachmentsForDownload:', error);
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
    // Silently catch errors to avoid blocking queue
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

