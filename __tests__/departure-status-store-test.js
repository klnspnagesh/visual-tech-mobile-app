jest.mock('@react-native-async-storage/async-storage', () => {
  const store = {};
  return {
    getItem: jest.fn((k) => Promise.resolve(store[k] ?? null)),
    setItem: jest.fn((k, v) => Promise.resolve((store[k] = v))),
    removeItem: jest.fn((k) => Promise.resolve(delete store[k])),
  };
});

import {
  isDepartureStatus,
  normalizeDepartureStatuses,
  useDepartureStatusStore,
} from '../src/store/DepartureStatusStore';

// The Departure list is no longer the hardcoded ALLOWED_STATUSES: it comes from the middleware
// (GET /WorkOrder/GetDepartureStatus) and is kept in DepartureStatusStore.
describe('DepartureStatusStore', () => {
  beforeEach(() => useDepartureStatusStore.getState().clearDepartureStatuses());

  it('normalizes the middleware answer: upper-case codes, server order, no duplicates or blanks', () => {
    const list = normalizeDepartureStatuses({
      success: true,
      source: 'erp',
      data: [
        { status: 'compl ', description: 'COMPL', color: null, order_seq: 7 },
        { status: 'INST', description: 'INSTALLED', color: '#00aa00', order_seq: 30 },
        { status: 'COMPL', description: 'dup', order_seq: 99 },
        { status: '', description: 'blank' },
      ],
    });
    expect(list.map((r) => r.status)).toEqual(['COMPL', 'INST']);
    expect(list[1]).toEqual({ status: 'INST', description: 'INSTALLED', color: '#00aa00', order_seq: 30 });
  });

  it('a failed or empty answer gives no rows', () => {
    expect(normalizeDepartureStatuses(undefined)).toEqual([]);
    expect(normalizeDepartureStatuses({ success: false, data: null })).toEqual([]);
  });

  it('isDepartureStatus uses only the stored list (nothing hardcoded)', () => {
    expect(isDepartureStatus('COMPL')).toBe(false);
    useDepartureStatusStore
      .getState()
      .setDepartureStatuses(normalizeDepartureStatuses({ data: [{ status: 'RESCH' }, { status: 'compl' }] }));
    expect(isDepartureStatus('resch')).toBe(true);
    expect(isDepartureStatus(' COMPL ')).toBe(true);
    expect(isDepartureStatus('REVIEW')).toBe(false);
    expect(isDepartureStatus(null)).toBe(false);
  });
});
