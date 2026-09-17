import { create } from 'zustand';
import ReactNativeBlobUtil from 'react-native-blob-util';

export const useApiLogStore = create((set, get) => ({
  logs: [],
  isCapturing: false,
  startCapture: () => set({ logs: [], isCapturing: true }),
  stopCapture: () => set({ isCapturing: false }),
  // Logged the instant a request goes out, as PENDING, rather than only on
  // completion — a call that hangs forever (the exact case that leaves the
  // login screen stuck) then stays visible as PENDING instead of vanishing.
  startLog: (entry) => {
    if (!get().isCapturing) return null;
    const id = get().logs.length + 1;
    set(state => ({
      logs: [...state.logs, { id, status: 'PENDING', startedAt: Date.now(), ...entry }],
    }));
    return id;
  },
  finishLog: (id, patch) => {
    if (id == null) return;
    set(state => ({
      logs: state.logs.map(log =>
        log.id === id ? { ...log, finishedAt: Date.now(), ...patch } : log,
      ),
    }));
  },
}));

// Strips scheme + host so long Azure URLs read as short API paths, e.g.
// "https://vtapi-dev.azurewebsites.net/workorder/getUserData" -> "/workorder/getUserData".
const toEndpoint = (url) => {
  if (typeof url !== 'string') return String(url ?? '');
  return url.replace(/^https?:\/\/[^/]+/i, '') || url;
};

// Patches the two HTTP clients used across the app (global fetch and
// ReactNativeBlobUtil.fetch) once, at module load, so every request is
// captured with no per-call-site wiring. Capture is gated by isCapturing so
// this has no effect outside the window a screen explicitly opts into.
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
    // Attached as a side observer only — the original task is returned
    // untouched so callers keep using its upload/download progress helpers.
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
