//GET /CommonData/GetSponsorWarrantyErpNames    for showing in EquipmentInfo screen for selecting warranty name in case of multiple warranty names

import { ninePackApi, middlewareApi } from './ApiClient';
import { renameText } from '../Hooks/usePageNames';

export const getVendorPrefix = warrantyName => {
  const normalized = String(warrantyName || '').trim().toLowerCase();
  if (normalized === 'welbilt') return '';
  if (normalized.includes('global')) return '/globalwarranty';
  return '/hoshizaki';
};

// vendor is now passed as a query param rather than a path prefix, so a single
// route (unlike getVendorPrefix's path-based routing, still used for the
// per-serial-number claims lookup in EquipmentServices.js) covers Welbilt,
// Hoshizaki and the newer global-warranty vendor.
const getClaimsUrl = warrantyName => `/warranty/claims?vendor=${encodeURIComponent(warrantyName)}`;

const getJobsUrl = jobId => `/warranty/jobs/${jobId}`;
const getSponsorWarrantyErpNamesUrl = () => `/CommonData/GetSponsorWarrantyErpNames`;
const getWarrantyAccountsUrl = (vendor, mfgCode) =>
  `/warranty/accounts?vendor=${encodeURIComponent(vendor)}&mfgCode=${encodeURIComponent(mfgCode)}`;

const getWarrantyTypesUrl = (vendor, mfgCode) =>
  `/warranty/types?vendor=${encodeURIComponent(vendor)}&mfgCode=${encodeURIComponent(mfgCode)}`;

const getValidateSerialUrl = (vendor, mfgCode, serial) =>
  `/warranty/serial/validate?vendor=${encodeURIComponent(vendor)}&mfgCode=${encodeURIComponent(mfgCode)}&serial=${encodeURIComponent(serial)}`;

const getAddAndUpdateWarrantyUrl = () => `/WorkOrder/AddAndUpdateWarranty`;
const getUpdateWarrantyUrl = () => `/Maintenance/warranty/update`;
const getWarrantyNotifyUrl = () => `/warranty/notify`;

// The new row's id from AddAndUpdateWarranty's response. The shape isn't
// confirmed, so this accepts the likely wrappers (same as VTWeb's extractWarrantyId).
export const extractWarrantyId = res => {
  const id =
    res?.warranty_id ??
    res?.data?.warranty_id ??
    res?.id ??
    res?.data?.id ??
    (typeof res?.data === 'number' || typeof res?.data === 'string' ? res.data : null);
  return id === undefined || id === null || id === '' || id === 0 ? null : id;
};

// PUT /Maintenance/warranty/update - links the finished vendor job's claim
// number to the warranty row AddAndUpdateWarranty created.
export const updateWarrantyClaimId = async ({ warranty_id, claim_id }) => {
  const response = await middlewareApi.put(getUpdateWarrantyUrl(), { warranty_id, claim_id });
  return response.data;
};

// POST /warranty/notify (ninePack API) - tells the vendor a claim was received.
export const notifyWarrantyClaim = async ({ erpName, subject, body, attachmentId = null }) => {
  const response = await ninePackApi.post(getWarrantyNotifyUrl(), { erpName, subject, body, attachmentId });
  return response.data;
};



const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// export const createWarrantyClaim = async (payload, warrantyName, { onSubmitted } = {}) => {
export const createWarrantyClaim = async (payload, warrantyName) => {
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
  try {
    const response = await middlewareApi.post(url, payload);
    console.log(`[WarrantyClaim] AddAndUpdateWarranty response: httpStatus=${response.status} body=${JSON.stringify(response.data)}`);
    return response.data;
  } catch (err) {
    if (err.response) {
      console.log(`[WarrantyClaim] AddAndUpdateWarranty response: httpStatus=${err.response.status} body=${JSON.stringify(err.response.data)}`);
      const error = new Error(err.response.data?.message || `${renameText('Failed to save warranty')} (${err.response.status})`);
      error.status = err.response.status;
      error.data = err.response.data;
      throw error;
    }
    throw err;
  }
};




export const getWarrantyClaimJob = async (jobId, warrantyName) => {
  const url = getJobsUrl(jobId);
  try {
    const response = await middlewareApi.get(url);
    return response.data;
  } catch (err) {
    if (err.response) {
      const error = new Error(err.response.data?.message || `${renameText('Failed to fetch warranty claim job')} (${err.response.status})`);
      error.status = err.response.status;
      error.data = err.response.data;
      throw error;
    }
    throw err;
  }
};

// The job endpoint is observed to return a sequence like: pending -> 404 (not
// yet indexed) -> ... -> done. Any non-"done" status, including a thrown
// 404/network error, means "keep polling" - only an explicit "done" status
// ends the loop.
export const pollWarrantyClaimJob = async (jobId, warrantyName, { intervalMs = 3000, maxAttempts = 60 } = {}) => {
  let attempt = 0;
  let lastJob;
  console.log(`[WarrantyClaimPoll] start jobId=${jobId} warrantyName=${warrantyName}`);

  while (attempt < maxAttempts) {
    attempt += 1;
    let job;
    try {
      job = await getWarrantyClaimJob(jobId, warrantyName);
    } catch (error) {
      console.error(`[WarrantyClaimPoll] jobId=${jobId} attempt=${attempt} error status=${error?.status} message=${error?.message} - retrying`);
      await sleep(intervalMs);
      continue;
    }

    // The jobs endpoint wraps the job resource under a "job" key
    // (e.g. {"job":{"status":"pending",...}}), unlike the flat shape the
    // initial claims POST returns - unwrap it so status checks see it.
    const jobData = job?.job ?? job;
    lastJob = jobData;
    const status = String(jobData?.status ?? '').toLowerCase();


    if (status === 'done') {
     
      return jobData;
    }

    await sleep(intervalMs);
  }

  console.error(`[WarrantyClaimPoll] jobId=${jobId} gave up after ${attempt} attempt(s) without a done status`);
  const timeoutError = new Error(`Warranty claim job ${jobId} did not complete after ${attempt} attempts`);
  timeoutError.jobId = jobId;
  // WarrantyInfo.jsx reads pollError.lastJob on timeout to show the last-seen
  // job state - keep this alongside Feature's .jobId, don't drop it.
  timeoutError.lastJob = lastJob;
  throw timeoutError;
};




const ACCOUNT_NUMBER_KEYS = ['accountNumber', 'AccountNumber', 'accountNo', 'AccountNo', 'account', 'Account', 'value'];
const ACCOUNT_NAME_KEYS = ['serviceAgentName', 'ServiceAgentName', 'accountName', 'AccountName', 'SAName', 'loginName', 'LoginName', 'name', 'Name'];
const ACCOUNT_MFG_KEYS = ['manufacturerCode', 'ManufacturerCode', 'mfgCodeName', 'MfgCodeName', 'mfgCode'];

const firstValue = (item, keys) => {
  const key = keys.find(k => item?.[k] != null && item[k] !== '');
  return key ? String(item[key]).trim() : '';
};

const normalizeMfgCode = value => String(value ?? '').trim().replace(/^\*+/, '').toLowerCase();

const toWarrantyAccount = item => {
  if (typeof item === 'string' || typeof item === 'number') {
    return { accountNumber: String(item).trim(), description: '', manufacturerCode: '', isActive: true };
  }
  const manufacturerCode = firstValue(item, ACCOUNT_MFG_KEYS);
  return {
    accountNumber: firstValue(item, ACCOUNT_NUMBER_KEYS),
    description: [manufacturerCode, firstValue(item, ACCOUNT_NAME_KEYS), firstValue(item, ['city', 'City'])]
      .filter(Boolean)
      .join(' · '),
    manufacturerCode,
    isActive: item?.active !== false,
  };
};

const accountsFromResponse = body => {
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.accounts)) return body.accounts;
  if (Array.isArray(body?.data)) return body.data;
  const entities = body?.data?.payLoad?.entities ?? body?.payLoad?.entities;
  return Array.isArray(entities) ? entities.flatMap(entity => entity?.lstLoginManufacturer || []) : [];
};

export const getWarrantyAccounts = async (vendor, mfgCode) => {
  const url = getWarrantyAccountsUrl(vendor, mfgCode);
  try {
    const response = await middlewareApi.get(url);
    const target = normalizeMfgCode(mfgCode);
    if (!target) return [];
    const seen = new Set();
    return accountsFromResponse(response.data)
      .map(toWarrantyAccount)
      .filter(acc => {
        if (!acc.accountNumber || !acc.isActive || normalizeMfgCode(acc.manufacturerCode) !== target) return false;
        if (seen.has(acc.accountNumber)) return false;
        seen.add(acc.accountNumber);
        return true;
      });
  } catch (err) {
    if (err.response) {
      const error = new Error(err.response.data?.message || `${renameText('Failed to fetch warranty accounts')} (${err.response.status})`);
      error.status = err.response.status;
      error.data = err.response.data;
      throw error;
    }
    throw err;
  }
};




export const getWarrantyTypes = async (vendor, mfgCode) => {
  const url = getWarrantyTypesUrl(vendor, mfgCode);
  try {
    const response = await middlewareApi.get(url);
    return Array.isArray(response.data?.data) ? response.data.data : [];
  } catch (err) {
    if (err.response) {
      const error = new Error(err.response.data?.message || `${renameText('Failed to fetch warranty types')} (${err.response.status})`);
      error.status = err.response.status;
      error.data = err.response.data;
      throw error;
    }
    throw err;
  }
};





// The response shape isn't confirmed, so this reads the likely flags and
// returns undefined when none is there - the caller treats that as an unknown
// result, neither valid nor invalid.
const VALID_FLAG_KEYS = ['isValid', 'valid', 'IsValid', 'Valid'];
const readValidFlag = body => {
  for (const source of [body, body?.data]) {
    if (!source || typeof source !== 'object') continue;
    for (const key of VALID_FLAG_KEYS) {
      if (typeof source[key] === 'boolean') return source[key];
    }
  }
  return typeof body?.data === 'boolean' ? body.data : undefined;
};

const readSerialMessage = body =>
  body && typeof body === 'object' ? body.message || body.data?.message || body.errorMessage || '' : '';

// Statuses the vendor may use to reject a serial. Only counted as invalid when
// the body says so with an explicit false flag; a bare message (route not
// found, a missing parameter) or an auth/server error is a failed check and
// doesn't block the claim.
const INVALID_SERIAL_STATUSES = [400, 404, 422];

// Resolves to { isValid: true | false, message }. Throws when the check
// failed or the reply has no valid flag, so the screen shows nothing and
// checks again next time.
export const validateWarrantySerial = async (vendor, mfgCode, serial) => {
  const url = getValidateSerialUrl(vendor, mfgCode, serial);
  try {
    const response = await middlewareApi.get(url);
    const body = response.data;
    const isValid = readValidFlag(body);
    if (isValid === undefined) throw new Error('Serial validation reply has no valid flag');
    return { isValid, message: readSerialMessage(body) };
  } catch (err) {
    if (err.response) {
      const { status, data } = err.response;
      if (INVALID_SERIAL_STATUSES.includes(status) && readValidFlag(data) === false) {
        return { isValid: false, message: readSerialMessage(data) };
      }
      const error = new Error(err.response.data?.message || `Failed to validate serial number (${err.response.status})`);
      error.status = err.response.status;
      error.data = err.response.data;
      throw error;
    }
    throw err;
  }
};

export const getSponsorWarrantyErpNames = async () => {
  const url = getSponsorWarrantyErpNamesUrl();
  const response = await middlewareApi.get(url);
  return response.data;
};
