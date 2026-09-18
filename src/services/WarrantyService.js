// POST CLAIMS ----------/api/claims ----------------FOR WEIBELT
// POST CLAIMS ----------/api/hoshizaki/claims ------FOR HOSHIZAKI


// GET /jobs/${jobId}
// GET /hoshizaki/jobs/${jobId} 


//GET /CommonData/GetSponsorWarrantyErpNames    for showing in EquipmentInfo screen for selecting warranty name in case of multiple warranty names




import { Alert } from 'react-native';
import { middlewareApi } from './ApiClient';

export const getVendorPrefix = warrantyName => {
  const isWelbilt = String(warrantyName || '').trim().toLowerCase() === 'welbilt';
  return isWelbilt ? '' : '/hoshizaki';
};

const getClaimsUrl = warrantyName => `${getVendorPrefix(warrantyName)}/claims`;

const getJobsUrl = (warrantyName, jobId) => `${getVendorPrefix(warrantyName)}/jobs/${jobId}`;
const getSponsorWarrantyErpNamesUrl = () => `/CommonData/GetSponsorWarrantyErpNames`;



const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export const createWarrantyClaim = async (payload, warrantyName, { onSubmitted } = {}) => {
  const url = getClaimsUrl(warrantyName);

  const response = await middlewareApi.post(url, payload);
  // Claim endpoints can answer with an empty body; axios leaves that as ''.
  const resJson = response.data || null;

  // if (!response.ok) {
  //   const error = new Error(resJson?.message || `Failed to submit warranty claim (${response.status})`);
  //   error.status = response.status;
  //   error.data = resJson;
  //   console.log('createWarrantyClaim error:', error.message, error.data);
  //   throw error;
  // }

  if (resJson?.jobId && String(resJson?.status).toLowerCase() === 'pending') {
    Alert.alert(
      'Warranty claim submitted',
      'Your warranty claim has been submitted and is being processed. You will be notified when the processing is complete.',
      [{ text: 'OK', onPress: () => onSubmitted?.(resJson) }]
    );
    // try {
    //   return await pollWarrantyClaimJob(resJson.jobId, warrantyName);
    // } catch (pollError) {
    //   console.log('createWarrantyClaim poll error:', pollError?.message, pollError?.lastJob);
    //   if (pollError?.lastJob) return pollError.lastJob;
    //   throw pollError;
    // }
  }

  return resJson;
};

export const getWarrantyClaimJob = async (jobId, warrantyName) => {
  const url = getJobsUrl(warrantyName, jobId);
  try {
    const response = await middlewareApi.get(url);
    return response.data;
  } catch (err) {
    if (err.response) {
      const error = new Error(err.response.data?.message || `Failed to fetch warranty claim job (${err.response.status})`);
      error.status = err.response.status;
      error.data = err.response.data;
      throw error;
    }
    throw err;
  }
};

// Max attempts default (40) x default 3s interval => ~2 minutes total before giving up.
// If a caller passes a custom intervalMs, the effective wait time changes accordingly;
// 40 attempts keeps the total wait in the ~1.5-3 minute range for the default interval,
// which is a reasonable amount of time for a user to wait on a warranty claim status check
// before the app gives up and lets the caller react (rather than polling forever).
export const pollWarrantyClaimJob = async (jobId, warrantyName, { intervalMs = 3000, maxAttempts = 40 } = {}) => {
  let attempt = 0;
  let lastJob;

  while (attempt < maxAttempts) {
    attempt += 1;
    try {
      lastJob = await getWarrantyClaimJob(jobId, warrantyName);
    } catch (error) {
      await sleep(intervalMs);
      continue;
    }
    if (lastJob?.status && lastJob.status.toLowerCase() !== 'pending') {
      return lastJob;
    }
    await sleep(intervalMs);
  }

  console.error(`[WarrantyService] pollWarrantyClaimJob: gave up after ${maxAttempts} attempts for job ${jobId}`);
  const timeoutError = new Error('Warranty claim status check timed out');
  timeoutError.lastJob = lastJob;
  throw timeoutError;
};




export const getSponsorWarrantyErpNames = async () => {
  const url = getSponsorWarrantyErpNamesUrl();
  const response = await middlewareApi.get(url);
  return response.data;
};
