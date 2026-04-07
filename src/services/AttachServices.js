import ReactNativeBlobUtil from 'react-native-blob-util';
import Environment from "../config/Environment";
import { ACCEPT, APIMETHODS, CONTENT_TYPE} from "../utils/constants";
import { MathTruncHandler } from '../components/MathTruncHandler';
import { getToken } from '../store/globalStore';
import { Buffer } from 'buffer';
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
        Authorization: `Bearer ${getToken()}`, // safer than BEARER_VALUE + token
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



// export async function uploadVideoToAzureBlob({ videoUri, sasBlobUrl }) {
//   const filePath = videoUri.replace('file://', '');
//   const MAX_RETRIES = 3;

//   // get file size
//   const stat = await ReactNativeBlobUtil.fs.stat(filePath);
//   const fileSize = Number(stat.size);

//   let lastErr;

//   for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
//     try {
//       const resp = await ReactNativeBlobUtil.fetch(
//         'PUT',
//         sasBlobUrl,
//         {
//           'x-ms-blob-type': 'BlockBlob',
//           'Content-Type': 'video/mp4',
//           'Content-Length': String(fileSize),

//           // optional but sometimes helps with some proxies:
//           'Connection': 'keep-alive',
//         },
//         ReactNativeBlobUtil.wrap(filePath)
//       );

//       const status = resp?.respInfo?.status;

//       // read body if not 201
//       if (status !== 201) {
//         const body = typeof resp?.text === 'function' ? await resp.text() : '';
//         console.warn('Azure error body:', body);
//         throw new Error(`Azure upload failed: ${status} ${body}`);
//       }

//       return true;
//     } catch (err) {
//       lastErr = err;
//       console.error(`Upload failed attempt ${attempt + 1}/${MAX_RETRIES}:`, err);

//       if (attempt < MAX_RETRIES - 1) {
//         const delay = 1000 * Math.pow(2, attempt);
//         await new Promise(r => setTimeout(r, delay));
//       }
//     }
//   }

//   throw lastErr;
// }



export async function uploadLargeVideoToAzure({
  videoUri,
  sasBlobUrl,
  chunkSize = 4 * 1024 * 1024,
  onProgress,
}) {
  // Strip file:// prefix
  const filePath = videoUri.startsWith('file://')
    ? videoUri.slice(7)
    : videoUri;

  const MAX_RETRIES = 3;

  // ── 1. File size ──────────────────────────────────────────────────────────
  const stat = await RNFS.stat(filePath);
  const fileSize = Number(stat.size);
  const blockIds = [];
  let uploadedBytes = 0;


  // ── 2. Upload each block via ReactNativeBlobUtil readStream ──────────────
  // iOS: RNFS.read() fails with "NSInteger is unsupported" for large offsets;
  // ReactNativeBlobUtil.fs.readStream avoids the native bridge issue entirely.
  await new Promise((resolve, reject) => {
    let chunkIdx = 0;
    let uploadQueue = Promise.resolve();

    ReactNativeBlobUtil.fs.readStream(filePath, 'base64', chunkSize)
      .then(ifstream => {
        ifstream.open();

        ifstream.onData(chunkBase64 => {
          const i = chunkIdx++;
          const start = i * chunkSize;
          const currentChunkSize = Math.min(chunkSize, fileSize - start);

          const blockId = Buffer.from(String(i).padStart(6, '0')).toString('base64');
          blockIds.push(blockId);

          uploadQueue = uploadQueue.then(async () => {
            let lastErr;
            let success = false;

            for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
              try {
                const blockUrl = sasBlobUrl.includes('?')
                  ? `${sasBlobUrl}&comp=block&blockid=${encodeURIComponent(blockId)}`
                  : `${sasBlobUrl}?comp=block&blockid=${encodeURIComponent(blockId)}`;

                const resp = await ReactNativeBlobUtil.fetch(
                  'PUT',
                  blockUrl,
                  {
                    'Content-Type':   'application/octet-stream',
                    'Content-Length': String(currentChunkSize),
                  },
                  chunkBase64
                );

                const status = resp?.respInfo?.status;

                if (status !== 201) {
                  const body = typeof resp?.text === 'function'
                    ? await resp.text()
                    : 'no body';
                  console.error(`✗ Chunk ${i + 1} Azure error:`, body);
                  throw new Error(`Block upload failed [${status}]: ${body}`);
                }

                uploadedBytes += currentChunkSize;
                const percent = Math.round((uploadedBytes / fileSize) * 100);
                onProgress?.(percent, uploadedBytes, fileSize);
                success = true;
                break;

              } catch (err) {
                lastErr = err;
                console.warn(`✗ Chunk ${i + 1} attempt ${attempt + 1} failed:`, err.message);
                if (attempt < MAX_RETRIES - 1) {
                  await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempt)));
                }
              }
            }

            if (!success) {
              console.error(`❌ Chunk ${i + 1} exhausted all retries. Aborting.`);
              throw lastErr;
            }
          });
        });

        ifstream.onEnd(() => {
          uploadQueue.then(resolve).catch(reject);
        });

        ifstream.onError(reject);
      })
      .catch(reject);
  });

  // ── 3. Commit ─────────────────────────────────────────────────────────────

  const blockListXml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<BlockList>',
    ...blockIds.map(id => `  <Latest>${id}</Latest>`),
    '</BlockList>',
  ].join('');


  const commitUrl = sasBlobUrl.includes('?')
    ? `${sasBlobUrl}&comp=blocklist`
    : `${sasBlobUrl}?comp=blocklist`;

  const commitResp = await ReactNativeBlobUtil.fetch(
    'PUT',
    commitUrl,
    {
      'Content-Type':           'application/xml',  // ✅ required for commit
      'x-ms-blob-content-type': 'video/mp4',
    },
    blockListXml
  );

  const commitStatus = commitResp?.respInfo?.status;

  if (commitStatus !== 201) {
    const body = typeof commitResp?.text === 'function'
      ? await commitResp.text()
      : 'no body';
    console.error('✗ Commit failed body:', body);
    throw new Error(`Commit failed [${commitStatus}]: ${body}`);
  }

  onProgress?.(100, fileSize, fileSize);
  return true;
}

export const postVideoAttachByUrl = async (fileName) => {

  try {  
    const sasResponse = await fetch(
            Environment.middleWareUrl +
              `/Attachment/Upload/Url`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ file_name: fileName }),
      }
    );

    const responseData = await sasResponse.json();
    if (!sasResponse.ok) throw new Error('Failed to get upload URL')
    return responseData;
  } catch (error) {
    console.error('Error in postVideoAttachByUrl:', error);
    throw error;
  }
};


export const postVideoAttachForBlob = async (attachmentData) => {
  const requestUrl =
    Environment.middleWareUrl + '/attachment/AddAttachmentUUID';
  try {
    const response = await fetch(requestUrl, {
      method: APIMETHODS.POST,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify(attachmentData),
    });
    return await response.json();

  } catch (fetchError) {
    console.error(
      'Error during ReactNativeBlobUtil fetch:',
      fetchError.message || fetchError,
    );
    // return false;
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

