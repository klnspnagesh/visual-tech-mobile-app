import Environment from '../config/Environment';
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE } from '../utils/constants';
import { getToken } from '../store/globalStore';

const getBaseUrl = () => Environment.middleWareUrl;

export const getVendorPrefix = warrantyName => {
  const normalized = String(warrantyName || '').trim().toLowerCase();
  if (normalized === 'welbilt') return '';
  if (normalized.includes('global')) return '/globalwarranty';
  return '/hoshizaki';
};


const getClaimsUrl = warrantyName =>
`${getBaseUrl()}/warranty/claims?vendor=${encodeURIComponent(warrantyName)}`;


const getJobsUrl = (jobId) => `${getBaseUrl()}/warranty/jobs/${jobId}`;

const getSponsorWarrantyErpNamesUrl = () => `${getBaseUrl()}/CommonData/GetSponsorWarrantyErpNames`;
const getWarrantyAccountsUrl = (vendor, mfgCode) => {
  return `${getBaseUrl()}/warranty/accounts?vendor=${encodeURIComponent(vendor)}&mfgCode=${encodeURIComponent(mfgCode)}`;
};

const getWarrantyTypesUrl = (vendor, mfgCode) =>
  `${getBaseUrl()}/warranty/types?vendor=${encodeURIComponent(vendor)}&mfgCode=${encodeURIComponent(mfgCode)}`;

const getAddAndUpdateWarrantyUrl = () => `${getBaseUrl()}/WorkOrder/AddAndUpdateWarranty`;




const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// export const createWarrantyClaim = async (payload, warrantyName, { onSubmitted } = {}) => {
export const createWarrantyClaim = async (payload, warrantyName) => {
  const url = getClaimsUrl(warrantyName);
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

  // if (!response.ok) {
  //   const error = new Error(resJson?.message || `Failed to submit warranty claim (${response.status})`);
  //   error.status = response.status;
  //   error.data = resJson;
  //   console.log('createWarrantyClaim error:', error.message, error.data);
  //   throw error;
  // }

  // if (resJson?.jobId && String(resJson?.status).toLowerCase() === 'pending') {
  //   Alert.alert(
  //     'Warranty claim submitted',
  //     'Your warranty claim has been submitted and is being processed. You will be notified when the processing is complete.',
  //     [{ text: 'OK', onPress: () => onSubmitted?.(resJson) }]
  //   );
  //   // try {
  //   //   return await pollWarrantyClaimJob(resJson.jobId, warrantyName);
  //   // } catch (pollError) {
  //   //   console.log('createWarrantyClaim poll error:', pollError?.message, pollError?.lastJob);
  //   //   if (pollError?.lastJob) return pollError.lastJob;
  //   //   throw pollError;
  //   // }
  // }
  // Pending-claim submission is now surfaced via ShowMessageModal in CreateWarrantyScreen instead of an Alert here.
  return resJson;
};

// Saves/updates the warranty record on our own backend. Called right after
// createWarrantyClaim so the warranty is persisted locally before the vendor
// job is polled to completion in the background.
export const addAndUpdateWarranty = async payload => {
  const url = getAddAndUpdateWarrantyUrl();
  console.log('[WarrantyClaim] AddAndUpdateWarranty request:', JSON.stringify(payload));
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

  console.log(`[WarrantyClaim] AddAndUpdateWarranty response: httpStatus=${response.status} body=${rawText}`);

  if (!response.ok) {
    const error = new Error(resJson?.message || `Failed to save warranty (${response.status})`);
    error.status = response.status;
    error.data = resJson;
    throw error;
  }

  return resJson;
};




export const getWarrantyClaimJob = async (jobId, warrantyName) => {
  const url = getJobsUrl(jobId);
  console.log(`[WarrantyClaimPoll] GET ${url}`);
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

  console.log(`[WarrantyClaimPoll] jobId=${jobId} httpStatus=${response.status} body=${rawText}`);

  if (!response.ok) {
    const error = new Error(resJson?.message || `Failed to fetch warranty claim job (${response.status})`);
    error.status = response.status;
    error.data = resJson;
    throw error;
  }

  return resJson;
};

// The job endpoint is observed to return a sequence like: pending -> 404 (not
// yet indexed) -> ... -> done. Any non-"done" status, including a thrown
// 404/network error, means "keep polling" - only an explicit "done" status
// ends the loop.
export const pollWarrantyClaimJob = async (jobId, warrantyName, { intervalMs = 3000, maxAttempts = 60 } = {}) => {
  let attempt = 0;
  console.log(`[WarrantyClaimPoll] start jobId=${jobId} warrantyName=${warrantyName}`);

  while (attempt < maxAttempts) {
    attempt += 1;
    let job;
    try {
      job = await getWarrantyClaimJob(jobId, warrantyName);
    } catch (error) {
      console.log(`[WarrantyClaimPoll] jobId=${jobId} attempt=${attempt} error status=${error?.status} message=${error?.message} - retrying`);
      await sleep(intervalMs);
      continue;
    }

    // The jobs endpoint wraps the job resource under a "job" key
    // (e.g. {"job":{"status":"pending",...}}), unlike the flat shape the
    // initial claims POST returns - unwrap it so status checks see it.
    const jobData = job?.job ?? job;
    const status = String(jobData?.status ?? '').toLowerCase();
    console.log(`[WarrantyClaimPoll] jobId=${jobId} attempt=${attempt} status=${status || '(none)'}`);

    if (status === 'done') {
      console.log(`[WarrantyClaimPoll] jobId=${jobId} done after ${attempt} attempt(s):`, JSON.stringify(jobData));
      return jobData;
    }

    await sleep(intervalMs);
  }

  console.log(`[WarrantyClaimPoll] jobId=${jobId} gave up after ${attempt} attempt(s) without a done status`);
  const timeoutError = new Error(`Warranty claim job ${jobId} did not complete after ${attempt} attempts`);
  timeoutError.jobId = jobId;
  throw timeoutError;
};




export const getWarrantyAccounts = async (vendor, mfgCode) => {
  const url = getWarrantyAccountsUrl(vendor, mfgCode);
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

  if (!response.ok) {
    const error = new Error(resJson?.message || `Failed to fetch warranty accounts (${response.status})`);
    error.status = response.status;
    error.data = resJson;
    throw error;
  }
  const entities = resJson?.data?.payLoad?.entities || [];
  const accounts = entities.flatMap(entity => entity?.lstLoginManufacturer || []);
  return accounts.filter(acc => acc?.manufacturerCode === mfgCode);
};




export const getWarrantyTypes = async (vendor, mfgCode) => {
  const url = getWarrantyTypesUrl(vendor, mfgCode);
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

  if (!response.ok) {
    const error = new Error(resJson?.message || `Failed to fetch warranty types (${response.status})`);
    error.status = response.status;
    error.data = resJson;
    throw error;
  }
  const list = Array.isArray(resJson?.data) ? resJson.data : [];
  return list;
};





export const getSponsorWarrantyErpNames = async () => {
  const url = getSponsorWarrantyErpNamesUrl();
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
  return resJson;
};
