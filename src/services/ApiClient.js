// Single axios client for all calls to the app's own backends. Centralizes
// what every service file used to duplicate by hand: auth header, default
// JSON headers, and request timeout. Two backends exist (ninePackUrl and
// middleWareUrl) and the active environment can change at runtime via
// EnvSwitchModal, so base URLs are read fresh per call rather than baked
// into the client at creation time.
//
// Out of scope on purpose - these call third-party endpoints or need
// transport features this client doesn't provide, so they keep using
// fetch/ReactNativeBlobUtil directly:
//   - Azure Blob Storage SAS uploads (AttachmentServices.js) - no auth token,
//     10-minute timeout, upload-progress callback
//   - Firebase Cloud Messaging (AuthService.js) - authenticates with
//     FIREBASE_SERVER_KEY, not the user's token
//   - Socket.IO (useSocketInit.js) - different protocol entirely

import axios from 'axios';
import Environment from '../config/Environment';
import { getToken } from '../store/globalStore';
import { CONTENT_TYPE, ACCEPT, BEARER_VALUE } from '../utils/constants';
import { DEFAULT_FETCH_TIMEOUT_MS } from '../utils/FetchWithTimeout';

const apiClient = axios.create({
  timeout: DEFAULT_FETCH_TIMEOUT_MS,
});

apiClient.interceptors.request.use(config => {
  config.headers.set('Accept', ACCEPT, false);
  if (!(config.data instanceof FormData)) {
    config.headers.set('Content-Type', CONTENT_TYPE, false);
  }
  const token = getToken();
  if (token) {
    config.headers.Authorization = `${BEARER_VALUE} ${token}`;
  }
  return config;
});

const WRITE_METHODS = ['post', 'put', 'patch', 'delete'];

apiClient.interceptors.request.use(async config => {
  const method = String(config?.method || 'get').toLowerCase();
  const url = String(config?.url || '');
  if (
    !WRITE_METHODS.includes(method) ||
    config._offlineResolved ||
    url.includes('/auth/') ||
    config.data instanceof FormData
  ) {
    return config;
  }
  const { resolveOfflineIds, PARENT_NOT_SYNCED } = require('./OfflineIdResolver');
  const isObjectBody = config.data !== null && typeof config.data === 'object';
  let resolved;
  try {
    resolved = await resolveOfflineIds(
      { request_uri: url, transaction_id: Number.MAX_SAFE_INTEGER },
      isObjectBody ? JSON.stringify(config.data) : config.data,
    );
  } catch {
    return config;
  }
  if (resolved.held) {
    const error = new Error(`Parent not synced yet: ${resolved.heldOn}`);
    error.code = PARENT_NOT_SYNCED;
    error.heldOn = resolved.heldOn;
    throw error;
  }
  if (resolved.replaced.length) {
    config.url = resolved.url;
    config.data = isObjectBody ? JSON.parse(resolved.body) : resolved.body;
  }
  return config;
});

// ─── Token refresh ───────────────────────────────────────────────────────────
// A 401 means the token this client attached has expired. Rather than every
// caller handling that, the response interceptor renews the token once and
// replays the failed request. Concurrent 401s share a single refresh (the
// in-flight promise) so a burst of parallel calls triggers one login, not one
// per request, and each request is only ever retried once - if the replay
// 401s again the error is passed through so the caller can react.
let refreshPromise = null;

const refreshTokenOnce = () => {
  if (!refreshPromise) {
    // Required lazily: AuthService imports this module, so importing it at the
    // top level would be a cycle and leave refreshAuthToken undefined here.
    refreshPromise = require('./AuthService')
      .refreshAuthToken()
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

apiClient.interceptors.response.use(undefined, async error => {
  const config = error?.config;
  // /auth/refreshtoken answers 401 once the renewal grace period has passed,
  // and /auth/login 401s on bad credentials - neither is retryable, and
  // refreshing on them would recurse.
  const url = String(config?.url || '');
  const isAuthCall = url.includes('/auth/login') || url.includes('/auth/refreshtoken');

  if (error?.response?.status !== 401 || !config || config._retried || isAuthCall) {
    return Promise.reject(error);
  }

  const token = await refreshTokenOnce();
  if (!token) {
    return Promise.reject(error);
  }

  config._retried = true;
  // Drop the stale header so the request interceptor re-attaches the new token.
  delete config.headers?.Authorization;
  return apiClient(config);
});

const buildClient = getBaseUrl => ({
  get: (path, config) => apiClient.get(`${getBaseUrl()}${path}`, config),
  post: (path, data, config) => apiClient.post(`${getBaseUrl()}${path}`, data, config),
  put: (path, data, config) => apiClient.put(`${getBaseUrl()}${path}`, data, config),
  patch: (path, data, config) => apiClient.patch(`${getBaseUrl()}${path}`, data, config),
  delete: (path, config) => apiClient.delete(`${getBaseUrl()}${path}`, config),
});

// Calls to the main 9Pack API (Environment.ninePackUrl)
export const ninePackApi = buildClient(() => Environment.ninePackUrl);

// Calls to the middleware API (Environment.middleWareUrl)
export const middlewareApi = buildClient(() => Environment.middleWareUrl);

export default apiClient;
