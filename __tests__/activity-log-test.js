jest.mock('../src/services/ApiClient', () => ({
  ninePackApi: { get: jest.fn() },
}));

import { ninePackApi } from '../src/services/ApiClient';
import { getActivityLog, getActivityLogFilters } from '../src/services/ActivityLogService';
import { isInvertedRange, rangeParams, RANGE_PRESETS } from '../src/screens/logs/activityLogRange';
import {
  RECORD_ID_KEYS,
  RECORD_LOGS_FROM,
  recordLogParams,
  rowMatchesRecord,
} from '../src/screens/logs/recordLogParams';

// All Logs (Settings drawer): the range presets must ask VTAPI for the same
// window as web's Settings > Logs, and the service must surface VTAPI's reason
// when it refuses (no permission, bad range) instead of an axios message.

describe('rangeParams', () => {
  const now = Date.UTC(2026, 10, 25, 12, 0, 0);

  it.each(Object.keys(RANGE_PRESETS))('preset %s sends only `from`, ending now', preset => {
    const params = rangeParams(preset, {}, now);
    expect(params).toEqual({ from: new Date(now - RANGE_PRESETS[preset]).toISOString() });
  });

  it('an unknown preset falls back to the last 24 hours', () => {
    expect(rangeParams('nope', {}, now)).toEqual(rangeParams('24h', {}, now));
  });

  it('a custom range covers whole local days', () => {
    const params = rangeParams('custom', { customFrom: '2026-11-01', customTo: '2026-11-03' });
    expect(params.from).toBe(new Date('2026-11-01T00:00:00').toISOString());
    expect(params.to).toBe(new Date('2026-11-03T23:59:59.999').toISOString());
  });

  it('a custom range may leave either end blank', () => {
    expect(rangeParams('custom', { customFrom: '', customTo: '' })).toEqual({});
    expect(Object.keys(rangeParams('custom', { customFrom: '2026-11-01' }))).toEqual(['from']);
    expect(Object.keys(rangeParams('custom', { customTo: '2026-11-03' }))).toEqual(['to']);
  });
});

describe('isInvertedRange', () => {
  it('is true only when both ends are set and from is after to', () => {
    expect(isInvertedRange({ customFrom: '2026-11-05', customTo: '2026-11-01' })).toBe(true);
    expect(isInvertedRange({ customFrom: '2026-11-01', customTo: '2026-11-05' })).toBe(false);
    expect(isInvertedRange({ customFrom: '2026-11-01', customTo: '2026-11-01' })).toBe(false);
    expect(isInvertedRange({ customFrom: '2026-11-05' })).toBe(false);
    expect(isInvertedRange()).toBe(false);
  });
});

// Logs section on a details page: one record's history, never another's.
describe('recordLogParams', () => {
  it.each(Object.keys(RECORD_ID_KEYS))('%s asks for record_type + record_id, from the start', type => {
    expect(recordLogParams(type, 42)).toEqual({ from: RECORD_LOGS_FROM, record_type: type, record_id: '42' });
  });

  it('sends Android\'s \'402038.0\' as 402038', () => {
    expect(recordLogParams('work_order', '402038.0').record_id).toBe('402038');
    expect(recordLogParams('work_order', 402038.0).record_id).toBe('402038');
    expect(recordLogParams('work_order', ' 402038 ').record_id).toBe('402038');
  });

  it('an unknown record type or a missing id asks for nothing', () => {
    expect(recordLogParams('invoice', 42)).toBeNull();
    expect(recordLogParams('work_order', undefined)).toBeNull();
    expect(recordLogParams('work_order', null)).toBeNull();
    expect(recordLogParams('work_order', '')).toBeNull();
  });

  it('keeps id 0', () => {
    expect(recordLogParams('work_order', 0)).toEqual({ from: RECORD_LOGS_FROM, record_type: 'work_order', record_id: '0' });
  });
});

describe('rowMatchesRecord', () => {
  it('matches the record by its id field, number or string', () => {
    expect(rowMatchesRecord({ record_type: 'work_order', work_order_id: 1001 }, 'work_order', '1001')).toBe(true);
    expect(rowMatchesRecord({ record_type: 'work_order', work_order_id: '1001' }, 'work_order', 1001)).toBe(true);
    expect(rowMatchesRecord({ record_type: 'work_order', work_order_id: 1001 }, 'work_order', '1001.0')).toBe(true);
  });

  it('matches a row that carries only record_type + record_id', () => {
    expect(rowMatchesRecord({ record_type: 'work_order', record_id: '1001' }, 'work_order', 1001)).toBe(true);
    expect(rowMatchesRecord({ record_type: 'work_order', record_id: 1002 }, 'work_order', 1001)).toBe(false);
  });

  it('drops a row that names another record of this type', () => {
    expect(rowMatchesRecord({ record_type: 'work_order', work_order_id: 1002 }, 'work_order', 1001)).toBe(false);
    expect(rowMatchesRecord({ work_order_id: 1001, record_type: 'work_order', record_id: 9 }, 'work_order', 1001)).toBe(false);
  });

  it('keeps a row with no id for this type (VTAPI already filtered it)', () => {
    expect(rowMatchesRecord({ record_type: 'customer', customer_id: 1001 }, 'work_order', 1001)).toBe(true);
    expect(rowMatchesRecord({ record_type: 'customer', record_id: 77 }, 'work_order', 1001)).toBe(true);
    expect(rowMatchesRecord({}, 'equipment', 5)).toBe(true);
  });

  it('drops nothing-rows and unknown record types', () => {
    expect(rowMatchesRecord(null, 'equipment', 5)).toBe(false);
    expect(rowMatchesRecord({ equipment_id: 5 }, 'invoice', 5)).toBe(false);
  });
});

describe('ActivityLogService', () => {
  beforeEach(() => ninePackApi.get.mockReset());

  it('getActivityLog sends the filters as query params and unwraps data', async () => {
    const page = { items: [{ log_no: 1 }], total: 1, page: 1, page_size: 25 };
    ninePackApi.get.mockResolvedValue({ data: { data: page } });
    const params = { from: 'x', page: 1, page_size: 25 };
    await expect(getActivityLog(params)).resolves.toEqual(page);
    expect(ninePackApi.get).toHaveBeenCalledWith('/activity-log', { params });
  });

  it('getActivityLog throws VTAPI\'s reason when access is denied', async () => {
    ninePackApi.get.mockRejectedValue({ response: { status: 403, data: { reason: 'Access denied' } } });
    await expect(getActivityLog({})).rejects.toThrow('Access denied');
  });

  it('getActivityLog falls back to a readable message with no reason (offline)', async () => {
    ninePackApi.get.mockRejectedValue(new Error('Network Error'));
    await expect(getActivityLog({})).rejects.toThrow('Could not load the logs.');
  });

  it('getActivityLogFilters unwraps data and maps failures', async () => {
    const filters = { actors: [{ user_id: 7, name: 'Sam' }], event_types: [] };
    ninePackApi.get.mockResolvedValueOnce({ data: { data: filters } });
    await expect(getActivityLogFilters()).resolves.toEqual(filters);
    expect(ninePackApi.get).toHaveBeenCalledWith('/activity-log/filters');

    ninePackApi.get.mockRejectedValueOnce({ response: { status: 500, data: {} } });
    await expect(getActivityLogFilters()).rejects.toThrow('Could not load the log filters.');
  });
});
