import ReactNativeBlobUtil from 'react-native-blob-util';
import Environment from "../config/Environment";
import { ACCEPT, APIMETHODS, CONTENT_TYPE} from "../utils/constants";
import { MathTruncHandler } from '../components/MathTruncHandler';
import { getToken } from '../store/globalStore';
import RNFS from 'react-native-fs';
import { getWoAttachmentLinks, getWoOriginalImages, getWoThumbnails, originalWoDownLoadAttachments } from './AuthService';
import { insertAttachmentLink } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import moment from 'moment';
import { saveLoginTimeStampAsync } from './LocalStorage';
import Strings from '../utils/Strings';
import { equipmentDataDuplicateDetails } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';

export const getAttachmentSasUrlByPathUrl = async (blobUrl, attachment_id) => {
  try {

    const truncatedId = MathTruncHandler(attachment_id);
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
const SINGLE_PUT_THRESHOLD = 20 * 1024 * 1024;  // 20 MB
const BLOCK_SIZE            =  4 * 1024 * 1024;  //  4 MB per block
const UPLOAD_CONCURRENCY    = 4;                  // parallel block uploads
const BLOCK_TIMEOUT_MS      = 90_000;             // 90 s per block
const FULL_UPLOAD_TIMEOUT_MS = 600_000;           // 10 min for single-PUT
const MAX_BLOCK_RETRIES     = 3;

/** Upload one block with retry. Reads `size` bytes at `offset` from `filePath`. */
async function uploadOneBlock(filePath, blockId, blockUrl, offset, size) {
  const tempPath = `${RNFS.CachesDirectoryPath}/vtm_blk_${blockId}.bin`;
  try {
    // Read the slice as base64, write to a temp binary file, then stream it
    const b64 = await RNFS.read(filePath, size, offset, 'base64');
    await RNFS.writeFile(tempPath, b64, 'base64');

    let lastErr;
    for (let attempt = 0; attempt < MAX_BLOCK_RETRIES; attempt++) {
      try {
        const resp = await ReactNativeBlobUtil
          .config({ timeout: BLOCK_TIMEOUT_MS })
          .fetch(
            'PUT',
            blockUrl,
            { 'Content-Type': 'application/octet-stream' },
            ReactNativeBlobUtil.wrap(tempPath),
          );

        const status = resp?.respInfo?.status;
        if (status !== 201) {
          const body = typeof resp?.text === 'function' ? await resp.text() : '';
          throw new Error(`Block upload failed [${status}]: ${body}`);
        }
        return; // success
      } catch (err) {
        lastErr = err;
        console.warn(`[Azure Upload] Block ${blockId} attempt ${attempt + 1}/${MAX_BLOCK_RETRIES} failed:`, err.message);
        if (attempt < MAX_BLOCK_RETRIES - 1) {
          await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
        }
      }
    }
    throw lastErr;
  } finally {
    await RNFS.unlink(tempPath).catch(() => {});
  }
}

export async function uploadLargeVideoToAzure({
  videoUri,
  sasBlobUrl,
  chunkSize = BLOCK_SIZE,
  concurrency = UPLOAD_CONCURRENCY,
  onProgress,
}) {
  const filePath = videoUri.startsWith('file://') ? videoUri.slice(7) : videoUri;

  // ── 1. Stat the file ────────────────────────────────────────────────────────
  let fileSize;
  try {
    const stat = await RNFS.stat(filePath);
    fileSize = Number(stat.size);
    console.log(`[Azure Upload] ${(fileSize / 1_048_576).toFixed(2)} MB  path=${filePath}`);
  } catch (e) {
    throw new Error(`Cannot access video file: ${e.message}`);
  }

  onProgress?.(0, 0, fileSize);

  // ── 2. Small-file fast path: single PUT (with retry) ───────────────────────
  if (fileSize <= SINGLE_PUT_THRESHOLD) {
    let lastErr;
    for (let attempt = 0; attempt < MAX_BLOCK_RETRIES; attempt++) {
      try {
        const task = ReactNativeBlobUtil.config({ timeout: FULL_UPLOAD_TIMEOUT_MS }).fetch(
          'PUT',
          sasBlobUrl,
          {
            'Content-Type':   'application/octet-stream',
            'x-ms-blob-type': 'BlockBlob',
          },
          ReactNativeBlobUtil.wrap(filePath),
        );

        task.uploadProgress((written, total) => {
          onProgress?.(Math.round((written / total) * 100), written, total);
        });

        const resp   = await task;
        const status = resp?.respInfo?.status;
        if (status !== 201) {
          const body = typeof resp?.text === 'function' ? await resp.text() : 'no body';
          throw new Error(`Upload failed [${status}]: ${body}`);
        }

        onProgress?.(100, fileSize, fileSize);
        return true;
      } catch (err) {
        lastErr = err;
        console.warn(`[Azure Upload] Single PUT attempt ${attempt + 1}/${MAX_BLOCK_RETRIES} failed:`, err.message);
        if (attempt < MAX_BLOCK_RETRIES - 1) {
          onProgress?.(0, 0, fileSize); // reset progress for retry
          await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
        }
      }
    }
    throw lastErr;
  }

  // ── 3. Large-file path: parallel block upload ───────────────────────────────
  const totalBlocks = Math.ceil(fileSize / chunkSize);
  // Block IDs must be base64-encoded and all the same length
  const toBlockId = (i) => btoa(String(i).padStart(8, '0'));
  const blockIds  = Array.from({ length: totalBlocks }, (_, i) => toBlockId(i));

  // Split the SAS URL into base + query so we can append block params
  const qIdx      = sasBlobUrl.indexOf('?');
  const blobBase  = qIdx >= 0 ? sasBlobUrl.slice(0, qIdx) : sasBlobUrl;
  const sasQuery  = qIdx >= 0 ? sasBlobUrl.slice(qIdx + 1) : '';
  const blockUrl  = (id) =>
    `${blobBase}?comp=block&blockid=${encodeURIComponent(id)}&${sasQuery}`;

  let uploadedBytes = 0;
  console.log(`[Azure Upload] Parallel block upload: ${totalBlocks} blocks, concurrency=${concurrency}`);

  for (let batchStart = 0; batchStart < totalBlocks; batchStart += concurrency) {
    const batchEnd = Math.min(batchStart + concurrency, totalBlocks);
    await Promise.all(
      Array.from({ length: batchEnd - batchStart }, async (_, j) => {
        const i         = batchStart + j;
        const offset    = i * chunkSize;
        const blockSize = Math.min(chunkSize, fileSize - offset);
        await uploadOneBlock(filePath, blockIds[i], blockUrl(blockIds[i]), offset, blockSize);
        uploadedBytes += blockSize;
        onProgress?.(Math.round((uploadedBytes / fileSize) * 100), uploadedBytes, fileSize);
      }),
    );
  }

  // ── 4. Commit the block list ─────────────────────────────────────────────────
  const commitUrl = `${blobBase}?comp=blocklist&${sasQuery}`;
  const blockListXml =
    '<?xml version="1.0" encoding="utf-8"?>\n<BlockList>\n' +
    blockIds.map(id => `  <Latest>${id}</Latest>`).join('\n') +
    '\n</BlockList>';

  const commitResp = await fetch(commitUrl, {
    method: 'PUT',
    headers: {
      'Content-Type':           'application/xml',
      'x-ms-blob-content-type': 'video/mp4',
    },
    body: blockListXml,
  });

  if (!commitResp.ok) {
    const errBody = await commitResp.text().catch(() => '');
    throw new Error(`Block-list commit failed [${commitResp.status}]: ${errBody}`);
  }

  onProgress?.(100, fileSize, fileSize);
  return true;
}

/**
 * Request a SAS upload URL from the backend.
 * Pass the same `idempotencyKey` (uuid) on retry so the server returns the
 * same URL rather than creating a duplicate entry.
 */
export const postVideoAttachByUrl = async (fileName, idempotencyKey) => {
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
    console.error('Error in postVideoAttachByUrl:', error);
    throw error;
  }
};

/**
 * Register the uploaded blob as an attachment record in the backend.
 * The idempotency key prevents a duplicate record if the request is retried.
 */
export const postVideoAttachForBlob = async (attachmentData, idempotencyKey) => {
  const requestUrl = Environment.middleWareUrl + '/attachment/AddAttachmentUUID';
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
  }
};


export const deleteVideoAttachmentById = async (attachmentId) => {

    const url = `${Environment.middleWareUrl}/Attachment/attachment/delete?attachment_id=${attachmentId}`;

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
        const Woattachments = await getWoThumbnails(workOrderId);

        if (!Woattachments?.data) continue;

        const originalImagesOfWo = await getWoOriginalImages(workOrderId);
        const CustomerAttachmentLinks = await getWoAttachmentLinks(workOrderId);

        const updatedAttachments = Woattachments.data.map(attachment => {
          const originalImage = originalImagesOfWo.data.find(
            img => img.attachment_id === attachment.attachment_id,
          );
          return originalImage
            ? {
                ...attachment,
                content: originalImage.content,
                work_order_id: Number(workOrderId),
              }
            : attachment;
        });

        if (Array.isArray(CustomerAttachmentLinks?.data)) {
          for (const link of CustomerAttachmentLinks.data) {
            await insertAttachmentLink(link);
          }
        }

        await originalWoDownLoadAttachments(updatedAttachments);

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

