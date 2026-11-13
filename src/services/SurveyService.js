// VT Survey v2 calls for the customer survey kiosk (middleware /api/Survey).
// Built on middlewareApi, so the tech's token, environment switching and the
// 401 refresh come for free. Every call resolves (never throws) to
//   { ok, data, message, offline, notSynced, packageRequired }
// where `offline` means the request never reached the server (no connection,
// timeout), `notSynced` means the work order it refers to is still local, and
// `packageRequired` means the account lacks the Visual Tech Survey package.
import { middlewareApi } from './ApiClient';
import { getToken } from '../store/globalStore';

/**
 * The ConnectionType claim of the tech's token (Dev / QA / Live ...). The public survey routes
 * (GetPublicSurvey, SubmitSurveyResponse) are anonymous and pick the database from
 * ?connectionType=, so the kiosk sends the same value its own token carries. undefined when unreadable.
 */
export const tokenConnectionType = (token = getToken()) => {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return undefined;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
    return JSON.parse(global.atob(b64))?.ConnectionType || undefined;
  } catch {
    return undefined;
  }
};

const publicQuery = code => {
  const connectionType = tokenConnectionType();
  return `code=${encodeURIComponent(code)}` + (connectionType ? `&connectionType=${encodeURIComponent(connectionType)}` : '');
};

// Same value as OfflineIdResolver.PARENT_NOT_SYNCED (the error code ApiClient
// throws when a body holds a local id not yet synced). Not imported, because
// that module opens the SQLite database on import.
const PARENT_NOT_SYNCED = 'PARENT_NOT_SYNCED';

const toResult = body => ({
  ok: body?.success === true,
  data: body?.data ?? null,
  message: body?.message || body?.reason || null,
  offline: false,
  notSynced: false,
  // The user's account lacks the Visual Tech Survey package.
  packageRequired: body?.package_required === true || body?.data?.package_required === true,
});

const call = async request => {
  try {
    const response = await request();
    return toResult(response?.data);
  } catch (err) {
    const body = err?.response?.data;
    if (body && typeof body === 'object') return toResult(body);
    if (err?.code === PARENT_NOT_SYNCED) {
      return { ...toResult(null), notSynced: true };
    }
    return {
      ...toResult(null),
      message: err?.message || null,
      // A response without a JSON body (e.g. a 502 page) still reached a server.
      offline: !err?.response,
    };
  }
};

/** Open surveys of the tech's sponsor that have an open kiosk link. */
export const getKioskSurveys = () => call(() => middlewareApi.get('/Survey/GetKioskSurveys'));

/** One survey by its link code, as a respondent sees it. */
export const getPublicSurvey = code =>
  call(() => middlewareApi.get(`/Survey/GetPublicSurvey?${publicQuery(code)}`));

/** Submits a response for the link `code`. `body` follows the contract (snake_case). */
export const submitSurveyResponse = (code, body) =>
  call(() => middlewareApi.post(`/Survey/SubmitSurveyResponse?${publicQuery(code)}`, body));
