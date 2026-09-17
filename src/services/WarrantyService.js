import Environment from '../config/Environment';
import { ACCEPT, APIMETHODS, BEARER_VALUE, CONTENT_TYPE } from '../utils/constants';
import { getToken } from '../store/globalStore';
// import { Alert } from 'react-native';

const getBaseUrl = () => Environment.middleWareUrl;

export const getVendorPrefix = warrantyName => {
  const normalized = String(warrantyName || '').trim().toLowerCase();
  if (normalized === 'welbilt') return '';
  if (normalized.includes('global')) return '/globalwarranty';
  return '/hoshizaki';
};

// POST CLAIMS ----------/api/claims ----------------FOR WEIBELT
// POST CLAIMS ----------/api/hoshizaki/claims ------FOR HOSHIZAKI
const getClaimsUrl = warrantyName =>
  // `${getBaseUrl()}${getVendorPrefix(warrantyName)}/claims`;


`${getBaseUrl()}/warranty/claims?vendor=${encodeURIComponent(warrantyName)}`;

// https://vtmiddleware-dev-axa7bdhfc6ajaeb7.canadacentral-01.azurewebsites.net/api/warranty/claims?vendor=globalwarranty

// GET /jobs/${jobId}
// GET /hoshizaki/jobs/${jobId}
const getJobsUrl = (warrantyName, jobId) => `${getBaseUrl()}${getVendorPrefix(warrantyName)}/jobs/${jobId}`;

//GET /CommonData/GetSponsorWarrantyErpNames    for showing in EquipmentInfo screen for selecting warranty name in case of multiple warranty names
const getSponsorWarrantyErpNamesUrl = () => `${getBaseUrl()}/CommonData/GetSponsorWarrantyErpNames`;
const getWarrantyAccountsUrl = (vendor, mfgCode) => {
  return `${getBaseUrl()}/warranty/accounts?vendor=${encodeURIComponent(vendor)}&mfgCode=${encodeURIComponent(mfgCode)}`;
};

const getWarrantyTypesUrl = (vendor, mfgCode) =>
  `${getBaseUrl()}/warranty/types?vendor=${encodeURIComponent(vendor)}&mfgCode=${encodeURIComponent(mfgCode)}`;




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

export const getWarrantyClaimJob = async (jobId, warrantyName) => {
  const url = getJobsUrl(warrantyName, jobId);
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
    const error = new Error(resJson?.message || `Failed to fetch warranty claim job (${response.status})`);
    error.status = response.status;
    error.data = resJson;
    throw error;
  }

  return resJson;
};

export const pollWarrantyClaimJob = async (jobId, warrantyName, { intervalMs = 3000 } = {}) => {
  let attempt = 0;

  while (true) {
    attempt += 1;
    let job;
    try {
      job = await getWarrantyClaimJob(jobId, warrantyName);
    } catch (error) {
      await sleep(intervalMs);
      continue;
    }
    if (job?.status && job.status.toLowerCase() !== 'pending') {
      return job;
    }
    await sleep(intervalMs);
  }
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

  // Unlike /warranty/accounts, `data` here is a flat array directly
  // (confirmed via {"success":true,"vendor":"globalwarranty","data":[]}).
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
