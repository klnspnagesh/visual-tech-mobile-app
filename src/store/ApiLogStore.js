import { create } from 'zustand';
import ReactNativeBlobUtil from 'react-native-blob-util';

let logsBuffer = [];
let flushTimer = null;

const scheduleFlush = () => {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    useApiLogStore.setState({ logs: [...logsBuffer] });
  }, 150);
};

const cancelScheduledFlush = () => {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
};

// Always up to date, unlike the throttled `logs` state.
export const getCurrentLogs = () => logsBuffer;

export const useApiLogStore = create((set) => ({
  logs: [],
  isCapturing: false,
  startCapture: () => {
    cancelScheduledFlush();
    logsBuffer = [];
    set({ logs: [], isCapturing: true });
  },
  stopCapture: () => {
    cancelScheduledFlush();
    set({ logs: [...logsBuffer], isCapturing: false });
  },
  startLog: (entry) => {
    if (!useApiLogStore.getState().isCapturing) return null;
    const id = logsBuffer.length + 1;
    logsBuffer.push({ id, status: 'PENDING', startedAt: Date.now(), ...entry });
    scheduleFlush();
    return id;
  },
  finishLog: (id, patch) => {
    if (id == null) return;
    const index = id - 1;
    if (!logsBuffer[index]) return;
    logsBuffer[index] = { ...logsBuffer[index], ...patch, finishedAt: Date.now() };
    scheduleFlush();
  },
}));

export const withStep = async (label, fn) => {
  const id = useApiLogStore.getState().startLog({ method: 'STEP', endpoint: label });
  try {
    const result = await fn();
    useApiLogStore.getState().finishLog(id, { status: 'OK' });
    return result;
  } catch (err) {
    useApiLogStore.getState().finishLog(id, { status: 'ERR' });
    throw err;
  }
};

const toEndpoint = (url) => {
  if (typeof url !== 'string') return String(url ?? '');
  return url.replace(/^https?:\/\/[^/]+/i, '') || url;
};

let patched = false;
export const initApiLogger = () => {
  if (patched) return;
  patched = true;

  const originalFetch = global.fetch;
  global.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input?.url;
    const method = (init?.method || input?.method || 'GET').toUpperCase();
    const logId = useApiLogStore.getState().startLog({ method, endpoint: toEndpoint(url) });
    try {
      const response = await originalFetch(input, init);
      useApiLogStore.getState().finishLog(logId, { status: response.status });
      return response;
    } catch (error) {
      useApiLogStore.getState().finishLog(logId, { status: 'ERR' });
      throw error;
    }
  };

  const originalBlobFetch = ReactNativeBlobUtil.fetch.bind(ReactNativeBlobUtil);
  ReactNativeBlobUtil.fetch = (method, url, ...rest) => {
    const logId = useApiLogStore.getState().startLog({
      method: (method || 'GET').toUpperCase(),
      endpoint: toEndpoint(url),
    });
    const task = originalBlobFetch(method, url, ...rest);
    task.then(
      response => {
        useApiLogStore.getState().finishLog(logId, { status: response?.respInfo?.status ?? 'N/A' });
      },
      () => {
        useApiLogStore.getState().finishLog(logId, { status: 'ERR' });
      },
    );
    return task;
  };
};

initApiLogger();
