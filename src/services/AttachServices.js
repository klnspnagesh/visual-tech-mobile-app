import ReactNativeBlobUtil from 'react-native-blob-util';
import Environment from "../config/Environment";
import { ACCEPT, APIMETHODS, CONTENT_TYPE, TOKEN } from "../utils/constants";
import { getUserFromStorageAsync } from "./LocalStorage";
import { MathTruncHandler } from '../components/MathTruncHandler';

export const getAttachmentSasUrlByPathUrl = async (blobUrl, attachment_id) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const truncatedId = MathTruncHandler(attachment_id);
    const url =
      `${Environment.middleWareUrl}/Attachment/attachment/sas/url?pathurl=${encodeURIComponent(blobUrl)}&attachment_id=${encodeURIComponent(truncatedId)}`;


    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: {
        Accept: "text/plain",
        Authorization: `Bearer ${token}`, // safer than BEARER_VALUE + token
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



export async function uploadVideoToAzureBlob({ videoUri, sasBlobUrl }) {
  const filePath = videoUri.replace('file://', '');
  const MAX_RETRIES = 3;

  // get file size
  const stat = await ReactNativeBlobUtil.fs.stat(filePath);
  const fileSize = Number(stat.size);

  let lastErr;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const resp = await ReactNativeBlobUtil.fetch(
        'PUT',
        sasBlobUrl,
        {
          'x-ms-blob-type': 'BlockBlob',
          'Content-Type': 'video/mp4',
          'Content-Length': String(fileSize),

          // optional but sometimes helps with some proxies:
          'Connection': 'keep-alive',
        },
        ReactNativeBlobUtil.wrap(filePath)
      );

      const status = resp?.respInfo?.status;

      // read body if not 201
      if (status !== 201) {
        const body = typeof resp?.text === 'function' ? await resp.text() : '';
        console.warn('Azure error body:', body);
        throw new Error(`Azure upload failed: ${status} ${body}`);
      }

      return true;
    } catch (err) {
      lastErr = err;
      console.error(`Upload failed attempt ${attempt + 1}/${MAX_RETRIES}:`, err);

      if (attempt < MAX_RETRIES - 1) {
        const delay = 1000 * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, delay));
      }
    }
  }

  throw lastErr;
}

export const postVideoAttachByUrl = async (fileName) => {
  const token = await getUserFromStorageAsync(TOKEN);

  try {  
    const sasResponse = await fetch(
            Environment.middleWareUrl +
              `/Attachment/Upload/Url`,
      {
        method: APIMETHODS.POST,
        headers: {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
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
  const token = await getUserFromStorageAsync(TOKEN);
  const requestUrl =
    Environment.middleWareUrl + '/attachment/AddAttachmentUUID';
  try {
    const response = await fetch(requestUrl, {
      method: APIMETHODS.POST,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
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
  const token = await getUserFromStorageAsync(TOKEN);

    const url = `${Environment.middleWareUrl}/Attachment/attachment/delete?attachment_id=${attachmentId}`;

  try {
    const response = await fetch(url, {
      method: APIMETHODS.DELETE,
      headers: {
        'Content-Type': CONTENT_TYPE,
        Accept: ACCEPT,
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      console.error("Failed to delete attachment:", response.status, response.statusText);
      return false;
    }

    const responseData = await response.json();
    console.log(responseData, "deleteVideoAttachmentById responseData");
    return responseData.success;
  } catch (error) {
    console.error("Error deleting attachment:", error);
    return false;
  }
}