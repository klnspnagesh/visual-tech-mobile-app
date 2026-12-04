// Departure statuses are the local `status` rows with status_type = 'D'. No middleware call
// (the old GET /WorkOrder/GetDepartureStatus) is made, so the list also works offline.

const mockExecuteSql = jest.fn();
jest.mock('../src/sqlDatabase/SqliteMainDb', () => ({
  __esModule: true,
  default: { transaction: (fn) => fn({ executeSql: (...args) => mockExecuteSql(...args) }) },
}));
jest.mock('../src/store/globalStore', () => ({
  useLoginDetailsStore: { getState: () => ({ sponsor: 167 }) },
}));
jest.mock('../src/utils/Strings', () => ({ SPONSOR: 'sponsor' }));

import {
  DEPARTURE_STATUS_TYPE,
  departureStatusLookup,
  filterDepartureStatuses,
  isDepartureStatusInDb,
  isDepartureStatusRow,
} from '../src/utils/statusReferenceTypes';

// The rows as they sit in the local status table (see the Database Inspector).
const STATUS_ROWS = [
  { status_id: 1514, status: 'COMPL', status_type: 'D', complete_status: '1', sponsor_id: 167 },
  { status_id: 1582, status: 'OPENED', status_type: null, complete_status: '0', sponsor_id: 167 },
  { status_id: 1585, status: 'PSEARCH', status_type: 'D', complete_status: '0', sponsor_id: 167 },
  { status_id: 1592, status: 'MANAGER', status_type: ' d ', complete_status: '0', sponsor_id: 167 },
  { status_id: 1590, status: 'TRAVELING', status_type: 'T', complete_status: '0', sponsor_id: 167 },
  { status_id: 1602, status: 'HOLD', sponsor_id: 167 },
];

describe('Departure statuses from the local status table', () => {
  beforeEach(() => mockExecuteSql.mockReset());

  it("keeps only status_type = 'D' rows, in the order given", () => {
    expect(DEPARTURE_STATUS_TYPE).toBe('D');
    expect(filterDepartureStatuses(STATUS_ROWS).map((r) => r.status)).toEqual([
      'COMPL',
      'PSEARCH',
      'MANAGER',
    ]);
  });

  it('a NULL, missing or other status_type is not Departure', () => {
    expect(isDepartureStatusRow({ status_type: null })).toBe(false);
    expect(isDepartureStatusRow({})).toBe(false);
    expect(isDepartureStatusRow({ status_type: 'T' })).toBe(false);
    expect(isDepartureStatusRow(undefined)).toBe(false);
    expect(filterDepartureStatuses(undefined)).toEqual([]);
  });

  it("looks a status code up for the logged-in sponsor with status_type 'D'", () => {
    const { sql, params } = departureStatusLookup(' compl ');
    expect(sql).toMatch(/FROM status/);
    expect(sql).toMatch(/status_type/);
    expect(params).toEqual([167, 'COMPL', 'D']);
  });

  it('isDepartureStatusInDb is true only when the local table has the D row', async () => {
    mockExecuteSql.mockImplementationOnce((sql, params, ok) => ok(null, { rows: { length: 1 } }));
    await expect(isDepartureStatusInDb('COMPL')).resolves.toBe(true);

    mockExecuteSql.mockImplementationOnce((sql, params, ok) => ok(null, { rows: { length: 0 } }));
    await expect(isDepartureStatusInDb('OPENED')).resolves.toBe(false);
  });

  it('a blank status or a status table without status_type gives false, never an error', async () => {
    await expect(isDepartureStatusInDb('')).resolves.toBe(false);
    await expect(isDepartureStatusInDb(null)).resolves.toBe(false);
    expect(mockExecuteSql).not.toHaveBeenCalled();

    mockExecuteSql.mockImplementationOnce((sql, params, ok, fail) => fail(null, new Error('no such column: status_type')));
    await expect(isDepartureStatusInDb('COMPL')).resolves.toBe(false);
  });
});
