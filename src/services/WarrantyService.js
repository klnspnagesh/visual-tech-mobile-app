// POST CLAIMS ----------/api/claims ----------------FOR WEIBELT
// POST CLAIMS ----------/api/hoshizaki/claims ------FOR HOSHIZAKI


// GET /jobs/${jobId}
// GET /hoshizaki/jobs/${jobId} 


//GET /CommonData/GetSponsorWarrantyErpNames    for showing in EquipmentInfo screen for selecting warranty name in case of multiple warranty names




import Environment from '../config/Environment';
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE } from '../utils/constants';
import { getToken } from '../store/globalStore';

const getBaseUrl = () => Environment.middleWareUrl;

export const getVendorPrefix = warrantyName => {
  const isWelbilt = String(warrantyName || '').trim().toLowerCase() === 'welbilt';
  return isWelbilt ? '' : '/hoshizaki';
};

const getClaimsUrl = warrantyName => `${getBaseUrl()}${getVendorPrefix(warrantyName)}/claims`;

const getJobsUrl = (warrantyName, jobId) => `${getBaseUrl()}${getVendorPrefix(warrantyName)}/jobs/${jobId}`;
const getSponsorWarrantyErpNamesUrl = () => `${getBaseUrl()}/CommonData/GetSponsorWarrantyErpNames`;



const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export const createWarrantyClaim = async (payload, warrantyName) => {
  const url = getClaimsUrl(warrantyName);
  console.log('createWarrantyClaim URL:', url);
  console.log('createWarrantyClaim payload:', JSON.stringify(payload, null, 2));

  const response = await fetch(url, {
    method: APIMETHODS.POST,
    headers: {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${getToken()}`,
    },
    body: JSON.stringify(payload),
  });

  const rawText = await response.text();
  let resJson = null;
  if (rawText) {
    try {
      resJson = JSON.parse(rawText);
    } catch (_) {}
  }

  console.log('createWarrantyClaim response status:', response.status);
  console.log('createWarrantyClaim response body:', resJson);

  if (!response.ok) {
    const error = new Error(resJson?.message || `Failed to submit warranty claim (${response.status})`);
    error.status = response.status;
    error.data = resJson;
    console.log('createWarrantyClaim error:', error.message, error.data);
    throw error;
  }

  if (resJson?.jobId && String(resJson?.status).toLowerCase() === 'pending') {
    try {
      return await pollWarrantyClaimJob(resJson.jobId, warrantyName);
    } catch (pollError) {
      console.log('createWarrantyClaim poll error:', pollError?.message, pollError?.lastJob);
      if (pollError?.lastJob) return pollError.lastJob;
      throw pollError;
    }
  }

  return resJson;
};

export const getWarrantyClaimJob = async (jobId, warrantyName) => {
  const url = getJobsUrl(warrantyName, jobId);
  console.log('getWarrantyClaimJob URL:', url);

  const response = await fetch(url, {
    method: APIMETHODS.GET,
    headers: {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${getToken()}`,
    },
  });

  const rawText = await response.text();
  let resJson = null;
  if (rawText) {
    try {
      resJson = JSON.parse(rawText);
    } catch (_) {}
  }

  console.log('getWarrantyClaimJob response status:', response.status);
  console.log('getWarrantyClaimJob response body:', resJson);

  if (!response.ok) {
    const error = new Error(resJson?.message || `Failed to fetch warranty claim job (${response.status})`);
    error.status = response.status;
    error.data = resJson;
    console.log('getWarrantyClaimJob error:', error.message, error.data);
    throw error;
  }

  return resJson;
};

export const pollWarrantyClaimJob = async (jobId, warrantyName, { intervalMs = 3000, timeoutMs = 60000 } = {}) => {
  const startTime = Date.now();
  let attempt = 0;

  while (true) {
    attempt += 1;
    let job;
    try {
      job = await getWarrantyClaimJob(jobId, warrantyName);
    } catch (error) {
      console.log(`pollWarrantyClaimJob attempt ${attempt} error, retrying:`, error?.status, error?.message);
      await sleep(intervalMs);
      continue;
    }
    console.log(`pollWarrantyClaimJob attempt ${attempt} status:`, job?.status);

    if (job?.status && job.status.toLowerCase() !== 'pending') {
      console.log('pollWarrantyClaimJob finished:', job);
      return job;
    }
    await sleep(intervalMs);
  }
};




export const getSponsorWarrantyErpNames = async () => {
  const url = getSponsorWarrantyErpNamesUrl();
  console.log('getSponsorWarrantyErpNames URL:', url);

  const response = await fetch(url, {
    method: APIMETHODS.GET,
    headers: {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `${BEARER_VALUE} ${getToken()}`,
    },
  });

  const rawText = await response.text();
  let resJson = null;
  if (rawText) {
    try {
      resJson = JSON.parse(rawText);
    } catch (_) {}
  }

  console.log('getSponsorWarrantyErpNames response status:', response.status);
  console.log('getSponsorWarrantyErpNames response body:', resJson);


  return resJson;
};
