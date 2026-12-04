import {compareRemoteRowsBySchedule} from '../src/screens/workorder/workorder/workOrderUtils/RemoteWorkOrderPreview';

// The sort only needs moment; the module's service/DB imports are stubbed so it loads in Jest.
jest.mock('@react-native-community/netinfo', () => ({__esModule: true, default: {fetch: jest.fn()}}));
jest.mock('../src/screens/workorder/Store/WorkOrderListStore', () => ({useWorkOrderListStore: {getState: jest.fn()}}));
jest.mock('../src/services/AuthService', () => ({workorderListAsync: jest.fn()}));
jest.mock('../src/services/WorkOrderService', () => ({
  downloadMissingWorkflows: jest.fn(),
  getLocalAssignmentDetails: jest.fn(),
  ProcessTechEnrichedDataApi: jest.fn(),
  processWoAttachmentApi: jest.fn(),
}));
jest.mock('../src/sqlDatabase/DownloadWoData', () => ({__esModule: true, default: jest.fn(), WritePriority: {}}));
jest.mock('../src/sqlDatabase/LocalDbComponents/DbWorkOrderoffline', () => ({fetchDetails: jest.fn(), getStatusData: jest.fn()}));
jest.mock('../src/components/MathTruncHandler', () => ({MathTruncStringHandler: v => v, numericIdOrRaw: v => v}));
jest.mock('../src/Hooks/usePageNames', () => ({renameText: t => t}));
jest.mock('../src/services/AttachmentServices', () => ({syncWoAttachmentsFromServer: jest.fn()}));

const row = (id, sdate, stime, woDate) => ({
  wo: {interface_number: id, work_order_date: woDate},
  assignment: sdate === undefined && stime === undefined ? null : {assignment_id: id, sdate, stime},
});
const order = rows => [...rows].sort(compareRemoteRowsBySchedule).map(r => r.wo.interface_number);

describe('compareRemoteRowsBySchedule', () => {
  it('orders by schedule date first, then by start time', () => {
    const rows = [
      row('C', '2026-12-05T00:00:00', 8),
      row('A', '2026-12-04T00:00:00', 14),
      row('B', '2026-12-04T00:00:00', 9),
    ];
    expect(order(rows)).toEqual(['B', 'A', 'C']);
  });

  it('compares hours numerically, not as text (9 before 10)', () => {
    expect(order([row('ten', '2026-12-04', 10), row('nine', '2026-12-04', 9)])).toEqual(['nine', 'ten']);
  });

  it('breaks a same-hour tie with the raw fractional stime', () => {
    expect(order([row('late', '2026-12-04', 9.75), row('early', '2026-12-04', 9.25)])).toEqual(['early', 'late']);
  });

  it('accepts an HH:mm:ss stime string', () => {
    expect(order([row('pm', '2026-12-04', '15:00:00'), row('am', '2026-12-04', '07:30:00')])).toEqual(['am', 'pm']);
  });

  it('falls back to the work order date when there is no assignment', () => {
    const rows = [row('later', undefined, undefined, '2026-12-06'), row('sooner', '2026-12-05', 8)];
    expect(order(rows)).toEqual(['sooner', 'later']);
  });

  it('does not throw on rows with no date or time', () => {
    expect(() => order([row('x', undefined, undefined), row('y', '2026-12-04', null)])).not.toThrow();
  });
});
