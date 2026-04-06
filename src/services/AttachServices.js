import ReactNativeBlobUtil from 'react-native-blob-util';
import Environment from "../config/Environment";
import { ACCEPT, APIMETHODS, CONTENT_TYPE} from "../utils/constants";
import { MathTruncHandler } from '../components/MathTruncHandler';
import { getToken } from '../store/globalStore';
import RNFS from 'react-native-fs';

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
  onProgress,
}) {
  // Strip file:// — RNFS and ReactNativeBlobUtil.wrap both need the raw POSIX path
  const filePath = videoUri.startsWith('file://')
    ? videoUri.slice(7)
    : videoUri;

  // ── 1. File size ──────────────────────────────────────────────────────────
  let fileSize;
  try {
    const stat = await RNFS.stat(filePath);
    fileSize = Number(stat.size);
    console.log(`[Azure Upload] File: ${filePath}, Size: ${(fileSize / (1024 * 1024)).toFixed(2)} MB`);
  } catch (e) {
    console.error('[Azure Upload Step 1] RNFS.stat failed:', e);
    throw new Error(`Cannot access video file: ${e.message}`);
  }

  onProgress?.(0, 0, fileSize);

  // ── 2. Stream file directly to Azure — no base64, no temp files ──────────
  // Azure PutBlob supports up to 5 GB in a single request.
  // ReactNativeBlobUtil.wrap() streams the binary file natively and sets
  // Content-Length from the actual file size, avoiding any encoding mismatch.
  try {
    const fetchStart = Date.now();
    console.log(`[Azure Upload Step 2] Starting direct upload, SAS host: ${sasBlobUrl.split('/')[2]}`);

    const task = ReactNativeBlobUtil.config({ timeout: 600000 }).fetch(
      'PUT',
      sasBlobUrl,
      {
        'Content-Type':      'application/octet-stream',
        'x-ms-blob-type':    'BlockBlob',
      },
      ReactNativeBlobUtil.wrap(filePath)
    );

    task.uploadProgress((written, total) => {
      const percent = Math.round((written / total) * 100);
      console.log(`[Azure Upload] Progress: ${percent}% — ${(written/1024/1024).toFixed(2)}MB / ${(total/1024/1024).toFixed(2)}MB`);
      onProgress?.(percent, written, total);
    });

    const resp = await task;
    console.log(`[Azure Upload Step 2] Response status: ${resp?.respInfo?.status}, took ${Date.now() - fetchStart}ms`);

    const status = resp?.respInfo?.status;
    if (status !== 201) {
      const body = typeof resp?.text === 'function' ? await resp.text() : 'no body';
      console.error('[Azure Upload Step 2] Azure error:', body);
      throw new Error(`Upload failed [${status}]: ${body}`);
    }
  } catch (e) {
    console.error('[Azure Upload Step 2] Upload failed:', e);
    throw e;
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