// Shared timeout wrapper around the global fetch(). Field technicians are
// frequently on weak/intermittent connections, and a plain fetch() call has
// no time limit of its own — a single hung request can stall whatever
// awaited it indefinitely. Drop-in replacement: same signature as fetch(),
// same return value (a Response, or a rejected promise on failure/timeout).

export const DEFAULT_FETCH_TIMEOUT_MS = 3000000;

export const fetchWithTimeout = (url, options = {}, timeoutMs = DEFAULT_FETCH_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() =>
    clearTimeout(timer),
  );
};
