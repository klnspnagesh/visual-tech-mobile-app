import ReactNativeBlobUtil from 'react-native-blob-util';
import Environment from "../config/Environment";
import { ACCEPT, APIMETHODS, CONTENT_TYPE, Req_Failed_Status } from "../utils/constants";
import { MathTruncHandler, MathTruncStringHandler } from '../components/MathTruncHandler';
import { getToken } from '../store/globalStore';
import RNFS from 'react-native-fs';
export const getWoThumbnails = async woNo => {
  try {
    const TechncianDate = await getLoginTimeStampStorageAsync(Strings.FORMATTEDLOGINDATE);
    const modifiedDate = TechncianDate ? `?modified_date=${encodeURIComponent(TechncianDate)}` : '';
    const url = Environment.ninePackUrl + `/attachment/getthumbnails/${Number(woNo)}${modifiedDate}`;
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

export const getWoOriginalImages = async woNo => {
  try {
    const TechncianDate = await getLoginTimeStampStorageAsync(Strings.FORMATTEDLOGINDATE);
    const modifiedDate = TechncianDate ? `?modified_date=${encodeURIComponent(TechncianDate)}` : '';
    const url = Environment.ninePackUrl + `/attachment/getoriginalattachment/${Number(woNo)}${modifiedDate}`;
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

export const getWoAttachmentLinks = async woNo => {
  try {
    const url = Environment.middleWareUrl + `/Maintenance/attachment/links?workorder_id=${Number(woNo)}`;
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

export const getMediaOriginalImg = async id => {
  try {
    const url = Environment.ninePackUrl + `/attachment/getbyattachment_id/${Number(id)}`;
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

export const originalWoDownLoadAttachments = async (inputList, woId) => {
  try {
    const updatedList = [];
    for (const attachment of inputList) {
      if (isVideo(attachment?.file_type)) {
        const sasUrl = await getAttachmentSasUrlByPathUrl(attachment?.path_url, attachment.attachment_id);
        if (!sasUrl) continue;
        await insertAttachment(attachment, attachment?.path_url, sasUrl);
        updatedList.push({ ...attachment, path_url: attachment?.path_url, original_path_url: sasUrl });
        continue;
      }
      const localFileThumbnail = await storeLocalDeviceAttachments(attachment.filename, attachment.thumbnail_content);
      const localFileOriginal = await storeLocalDeviceAttachments(
        attachment?.filename?.includes('original') ? attachment?.filename : 'original_' + attachment.filename,
        attachment.content,
      );
      await insertAttachment(attachment, localFileThumbnail, localFileOriginal);
      updatedList.push({ ...attachment, path_url: localFileThumbnail, original_path_url: localFileOriginal });
    }
    return updatedList;
  } catch (error) {
    throw error;
  }
};
import { insertAttachment, insertAttachmentLink } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import moment from 'moment';
import { getLoginTimeStampStorageAsync, saveLoginTimeStampAsync } from './LocalStorage';
import { storeLocalDeviceAttachments } from './LocalDeviceStorage';
import { isVideo } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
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
  const cleanPath = filePath.startsWith('file://')
    ? filePath.replace('file://', '')
    : filePath;

  const start = Number(offset);
  const end = start + Number(size) - 1;

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    throw new Error(`Invalid range: ${start} - ${end}`);
  }

  let lastErr;

  for (let attempt = 0; attempt < MAX_BLOCK_RETRIES; attempt++) {
    try {
      const resp = await ReactNativeBlobUtil.fetch(
        'PUT',
        blockUrl,
        {
          'Content-Type': 'application/octet-stream',
          'Content-Range': `bytes ${start}-${end}/*`,
        },
        ReactNativeBlobUtil.wrap(cleanPath),
      );

      const status = resp?.respInfo?.status;

      if (status !== 201) {
        const text = typeof resp?.text === 'function'
          ? await resp.text()
          : '';
        throw new Error(`Block upload failed [${status}]: ${text}`);
      }

      return;
    } catch (err) {
      lastErr = err;

      console.warn(
        `[Azure Upload] Block ${blockId} attempt ${attempt + 1}/${MAX_BLOCK_RETRIES} failed:`,
        err.message
      );

      if (attempt < MAX_BLOCK_RETRIES - 1) {
        await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }

  throw lastErr;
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
 * Single-PUT upload to Azure Blob Storage with progress callback.
 * `onProgress(written, total)` is called as bytes are sent.
 */
export const uploadVideoToAzureBlob = async (filePath, uploadUrl, onProgress) => {
  const cleanPath = filePath.startsWith('file://') ? filePath.slice(7) : filePath;

  const task = ReactNativeBlobUtil.config({ timeout: FULL_UPLOAD_TIMEOUT_MS }).fetch(
    'PUT',
    uploadUrl,
    {
      'Content-Type': 'application/octet-stream',
      'x-ms-blob-type': 'BlockBlob',
    },
    ReactNativeBlobUtil.wrap(cleanPath),
  );

  task.uploadProgress((written, total) => {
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


/**
 * POST image/document attachment record to the backend.
 * Used by PostAttachMediaAsync for images (ninePackUrl).
 */
export const postAttachmentUUID = async (newObj) => {
  const response = await fetch(
    Environment.ninePackUrl + '/attachment/AddAttachmentUUID',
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

export const getWorkFlowsAttachments = async (sono, workorder_workflow_id, work_order_step_id) => {
  try {
    const res = await ReactNativeBlobUtil.fetch(
      APIMETHODS.GET,
      Environment.ninePackUrl +
        `/workorder_workflow/getAttachmentsByStepID/${MathTruncHandler(sono)}/${MathTruncHandler(workorder_workflow_id)}/${work_order_step_id}`,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      },
    )
      .then(resp => resp.json())
      .then(resJson => resJson);
    return res;
  } catch (error) {}
};

export const getEquipmentLibrary = async equipmentId => {
  try {
    const res = await ReactNativeBlobUtil.fetch(
      APIMETHODS.GET,
      Environment.ninePackUrl +
        `/attachment/library/equipment/${MathTruncHandler(equipmentId)}`,
      {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      },
    )
      .then(resp => resp.json())
      .then(resJson => resJson);
    return res;
  } catch (error) {
    throw error;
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

