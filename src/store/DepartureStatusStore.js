import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

/* The statuses a technician can pick on Departure, from the middleware (GET /WorkOrder/GetDepartureStatus):
   the sponsor's ERP list (VT_GetDepartureStatus), else VT's statuses with complete_status = 1.
   Replaces the hardcoded ALLOWED_STATUSES. Persisted so the Departure picker works offline; refreshed at login
   and whenever the picker opens online. Rows: { status, description, color, order_seq }. */
export const useDepartureStatusStore = create(
  persist(
    (set) => ({
      departureStatuses: [],
      setDepartureStatuses: (list) => set({ departureStatuses: Array.isArray(list) ? list : [] }),
      clearDepartureStatuses: () => set({ departureStatuses: [] }),
    }),
    {
      name: 'departure-status-list',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// { success, data: [...] } -> rows with an upper-case trimmed status code, in the server's order.
export const normalizeDepartureStatuses = (body) => {
  const rows = Array.isArray(body?.data) ? body.data : Array.isArray(body) ? body : [];
  const seen = new Set();
  return rows
    .map((row) => ({
      status: String(row?.status ?? '').toUpperCase().trim(),
      description: String(row?.description ?? row?.status ?? '').trim(),
      color: row?.color || null,
      order_seq: row?.order_seq ?? null,
    }))
    .filter((row) => row.status && !seen.has(row.status) && seen.add(row.status));
};

export const getDepartureStatusCodes = () =>
  useDepartureStatusStore.getState().departureStatuses.map((row) => row.status);

export const isDepartureStatus = (status) => {
  const code = String(status ?? '').toUpperCase().trim();
  return Boolean(code) && getDepartureStatusCodes().includes(code);
};
