import ReactNativeBlobUtil from 'react-native-blob-util';
import Environment from "../config/Environment";
import { ACCEPT, APIMETHODS, CONTENT_TYPE} from "../utils/constants";
import { MathTruncHandler } from '../components/MathTruncHandler';
import { getToken } from '../store/globalStore';
import { Buffer } from 'buffer';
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
  const totalChunks = Math.ceil(fileSize / chunkSize);
  const blockIds = [];
  let uploadedBytes = 0;

  console.log(`File: ${filePath}`);
  console.log(`Size: ${fileSize} bytes | Chunks: ${totalChunks}`);

  // ── 2. Upload each block ──────────────────────────────────────────────────
  for (let i = 0; i < totalChunks; i++) {
    const start            = i * chunkSize;
    const end              = Math.min(start + chunkSize, fileSize);
    const currentChunkSize = end - start;

    const blockId = Buffer.from(String(i).padStart(6, '0')).toString('base64');
    blockIds.push(blockId);

    // ✅ RNFS.read reads exact bytes at offset — no padding issues
    console.log(`📖 Reading chunk ${i + 1} | offset: ${start} | length: ${currentChunkSize}`);
    const chunkBase64 = await RNFS.read(filePath, currentChunkSize, start, 'base64');
    console.log(`✓ Chunk ${i + 1} read | b64 length: ${chunkBase64.length}`);

    let lastErr;
    let success = false;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const blockUrl = sasBlobUrl.includes('?')
          ? `${sasBlobUrl}&comp=block&blockid=${encodeURIComponent(blockId)}`
          : `${sasBlobUrl}?comp=block&blockid=${encodeURIComponent(blockId)}`;

        console.log(`⬆️  Uploading chunk ${i + 1} attempt ${attempt + 1}...`);

        // ✅ Pass base64 string — RNBlobUtil sends it as binary automatically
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
        console.log(`📡 Chunk ${i + 1} response: ${status}`);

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
        console.log(`✅ Chunk ${i + 1}/${totalChunks} done — ${percent}%`);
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
  }

  // ── 3. Commit ─────────────────────────────────────────────────────────────
  console.log('📝 Committing block list...');

  const blockListXml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<BlockList>',
    ...blockIds.map(id => `  <Latest>${id}</Latest>`),
    '</BlockList>',
  ].join('');

  console.log('Block XML:', blockListXml);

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
  console.log(`📡 Commit status: ${commitStatus}`);

  if (commitStatus !== 201) {
    const body = typeof commitResp?.text === 'function'
      ? await commitResp.text()
      : 'no body';
    console.error('✗ Commit failed body:', body);
    throw new Error(`Commit failed [${commitStatus}]: ${body}`);
  }

  onProgress?.(100, fileSize, fileSize);
  console.log('✅ Video upload complete!');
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