import RNFetchBlob from "rn-fetch-blob";
import Environment from "../config/Environment";
import { ACCEPT, APIMETHODS, CONTENT_TYPE, TOKEN } from "../utils/constants";
import { getUserFromStorageAsync } from "./LocalStorage";

export const getAttachmentSasUrlByPathUrl = async (blobUrl, attachment_id) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const url =
      `${Environment.middleWareUrl}/Attachment/attachment/sas/url?pathurl=${encodeURIComponent(blobUrl)}&attachment_id=${encodeURIComponent(attachment_id)}`;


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



export async function uploadVideoToAzureBlob({
  videoUri,
  sasBlobUrl,
}) {
  let filePath = videoUri.replace('file://', '');
  const MAX_RETRIES = 3;
  let retry = 0;
  try {
    // Step 2: Upload video directly to Azure
    const resp = await RNFetchBlob.fetch(
      "PUT",
      sasBlobUrl,
      {
        "x-ms-blob-type": "BlockBlob",
        "Content-Type": "video/mp4"
      },
      RNFetchBlob.wrap(filePath)
    );
 
    // Optional: log more detail on failure
    if (resp.respInfo.status !== 201) {
      console.warn('Chunk failed response:', resp.respInfo, await resp.text?.());
      throw new Error(`Chunk ${idx} failed with ${resp.respInfo.status}`);
    }

  } catch (err) {
    console.error(`Chunk ${idx} error (retry ${retry}):`, err);
    if (retry < MAX_RETRIES) {
      const delay = 1000 * Math.pow(2, retry);
      await new Promise(r => setTimeout(r, delay));
    }
    throw err;
  }
};


export const postVideoAttachByUrl = async (fileName) => {
  const token = await getUserFromStorageAsync(TOKEN);
  const url = `${Environment.middleWareUrl}/Attachment/attachment/sas/url?filename=${encodeURIComponent(fileName)}`;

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
      'Error during RNFetchBlob fetch:',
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
    return responseData.success;
  } catch (error) {
    console.error("Error deleting attachment:", error);
    return false;
  }
}