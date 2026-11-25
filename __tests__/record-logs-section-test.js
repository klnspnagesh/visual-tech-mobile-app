jest.mock('../src/services/ActivityLogService', () => ({
  getActivityLog: jest.fn(),
  getActivityLogFilters: jest.fn(() => Promise.resolve({ actors: [], event_types: [] })),
}));
jest.mock('react-native-modal-datetime-picker', () => () => null);
jest.mock('../src/utils/rolePermissions', () => ({
  useRolePermission: () => true,
  useRolePermissionsReady: () => true,
  getRolePermission: () => true,
}));
// The app renders details pages inside FontSizeProvider.
jest.mock('../src/components/FontSizeContext', () => ({
  useFontSize: () => ({ fontSize: 16, iconSize: 24 }),
}));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));
let mockConnected = true;
jest.mock('../src/components/atoms/useIsConnected', () => () => mockConnected);

import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { getActivityLog } from '../src/services/ActivityLogService';
import RecordLogsSection from '../src/screens/logs/RecordLogsSection';
import { record_logs_test_ids as ids } from '../src/utils/AutomationTestId';
import { ALL_LOGS } from '../src/utils/constants';

// Logs section on a details page: asks VTAPI for one record when open and
// online, waits quietly offline, follows the page's Expand / Collapse all.

const has = (tree, testID) => tree.root.findAll(n => n.props?.testID === testID).length > 0;

const render = async props => {
  let tree;
  await act(async () => {
    tree = renderer.create(<RecordLogsSection recordType="work_order" recordId="402038.0" {...props} />);
  });
  return tree;
};

beforeEach(() => {
  mockConnected = true;
  getActivityLog.mockReset();
  mockNavigate.mockReset();
  getActivityLog.mockResolvedValue({
    items: [
      { log_no: 1, record_type: 'work_order', work_order_id: 402038, action: 'Updated', author: 'Sam', date: '2026-11-25T10:00:00Z' },
      { log_no: 2, record_type: 'work_order', work_order_id: 999, action: 'Other WO', author: 'Sam', date: '2026-11-25T10:00:00Z' },
    ],
    total: 2,
  });
});

describe('RecordLogsSection', () => {
  it('open and online: asks for this record only and drops another record\'s row', async () => {
    const tree = await render({ collapsed: false, onToggleCollapsed: jest.fn() });
    expect(getActivityLog).toHaveBeenCalledTimes(1);
    expect(getActivityLog.mock.calls[0][0]).toMatchObject({ record_type: 'work_order', record_id: '402038', page: 1 });
    expect(has(tree, `${ids.list}_work_order`)).toBe(true);
    const rows = tree.root.findAll(n => n.props?.row);
    expect(rows.map(r => r.props.row.log_no)).toEqual([1]);
  });

  it('maxItems: asks for and shows only the newest N, with no Load more', async () => {
    getActivityLog.mockResolvedValue({
      items: Array.from({ length: 7 }, (_, i) => ({
        log_no: i + 1, record_type: 'work_order', work_order_id: 402038, action: 'Updated', author: 'Sam', date: '2026-11-25T10:00:00Z',
      })),
      total: 12,
    });
    const tree = await render({ maxItems: 5, collapsed: false, onToggleCollapsed: jest.fn() });
    expect(getActivityLog.mock.calls[0][0]).toMatchObject({ page: 1, page_size: 5 });
    const rows = tree.root.findAll(n => n.props?.row);
    expect(rows.map(r => r.props.row.log_no)).toEqual([1, 2, 3, 4, 5]);
    expect(has(tree, `${ids.load_more}_work_order`)).toBe(false);
  });

  it('maxItems: shows the latest N, newest on top, whatever order VTAPI sends', async () => {
    const at = day => `2026-11-${String(day).padStart(2, '0')}T10:00:00Z`;
    getActivityLog.mockResolvedValue({
      items: [3, 9, 1, 7, 5, 8].map(day => ({
        log_no: day, record_type: 'work_order', work_order_id: 402038, action: 'Updated', author: 'Sam', date: at(day),
      })),
      total: 6,
    });
    const tree = await render({ maxItems: 5, collapsed: false, onToggleCollapsed: jest.fn() });
    const rows = tree.root.findAll(n => n.props?.row);
    expect(rows.map(r => r.props.row.log_no)).toEqual([9, 8, 7, 5, 3]);
  });

  it('maxItems: more logs than shown puts an arrow in the header that opens All Logs', async () => {
    getActivityLog.mockResolvedValue({
      items: Array.from({ length: 5 }, (_, i) => ({
        log_no: i + 1, record_type: 'work_order', work_order_id: 402038, action: 'Updated', author: 'Sam', date: '2026-11-25T10:00:00Z',
      })),
      total: 6,
    });
    const tree = await render({ maxItems: 5, collapsed: false, onToggleCollapsed: jest.fn() });
    const arrow = tree.root.find(n => n.props?.testID === `${ids.view_all}_work_order` && typeof n.props.onPress === 'function');
    await act(async () => arrow.props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith(ALL_LOGS);
  });

  it('maxItems: 5 or fewer logs, no arrow', async () => {
    getActivityLog.mockResolvedValue({
      items: Array.from({ length: 5 }, (_, i) => ({
        log_no: i + 1, record_type: 'work_order', work_order_id: 402038, action: 'Updated', author: 'Sam', date: '2026-11-25T10:00:00Z',
      })),
      total: 5,
    });
    const tree = await render({ maxItems: 5, collapsed: false, onToggleCollapsed: jest.fn() });
    expect(has(tree, `${ids.view_all}_work_order`)).toBe(false);
  });

  it('without maxItems: no arrow, even with more logs', async () => {
    getActivityLog.mockResolvedValue({
      items: [{ log_no: 1, record_type: 'work_order', work_order_id: 402038, action: 'Updated', author: 'Sam', date: '2026-11-25T10:00:00Z' }],
      total: 12,
    });
    const tree = await render({ collapsed: false, onToggleCollapsed: jest.fn() });
    expect(has(tree, `${ids.view_all}_work_order`)).toBe(false);
  });

  it('without maxItems: pages by 10 with Load more', async () => {
    getActivityLog.mockResolvedValue({
      items: [{ log_no: 1, record_type: 'work_order', work_order_id: 402038, action: 'Updated', author: 'Sam', date: '2026-11-25T10:00:00Z' }],
      total: 12,
    });
    const tree = await render({ collapsed: false, onToggleCollapsed: jest.fn() });
    expect(getActivityLog.mock.calls[0][0]).toMatchObject({ page_size: 10 });
    expect(has(tree, `${ids.load_more}_work_order`)).toBe(true);
  });

  it('collapsed: no request', async () => {
    await render({ collapsed: true, onToggleCollapsed: jest.fn() });
    expect(getActivityLog).not.toHaveBeenCalled();
  });

  it('offline: no request and the offline message, then loads once online', async () => {
    mockConnected = false;
    const tree = await render({ collapsed: false, onToggleCollapsed: jest.fn() });
    expect(getActivityLog).not.toHaveBeenCalled();
    expect(has(tree, `${ids.offline}_work_order`)).toBe(true);

    mockConnected = true;
    await act(async () => {
      tree.update(<RecordLogsSection recordType="work_order" recordId="402038.0" collapsed={false} onToggleCollapsed={jest.fn()} />);
    });
    expect(getActivityLog).toHaveBeenCalledTimes(1);
    expect(has(tree, `${ids.offline}_work_order`)).toBe(false);
  });

  it('opening from the page\'s Expand all loads it', async () => {
    const tree = await render({ collapsed: true, onToggleCollapsed: jest.fn() });
    await act(async () => {
      tree.update(<RecordLogsSection recordType="work_order" recordId="402038.0" collapsed={false} onToggleCollapsed={jest.fn()} />);
    });
    expect(getActivityLog).toHaveBeenCalledTimes(1);
  });

  it('a tap on the header asks the page to toggle it', async () => {
    const onToggleCollapsed = jest.fn();
    const tree = await render({ collapsed: true, onToggleCollapsed });
    const toggle = tree.root.find(n => n.props?.testID === `${ids.toggle}_work_order` && typeof n.props.onPress === 'function');
    await act(async () => toggle.props.onPress());
    expect(onToggleCollapsed).toHaveBeenCalledTimes(1);
  });

  it('a failed load shows VTAPI\'s reason instead of crashing', async () => {
    getActivityLog.mockRejectedValue(new Error('Access denied'));
    const tree = await render({ collapsed: false, onToggleCollapsed: jest.fn() });
    const error = tree.root.find(n => n.props?.testID === `${ids.error_text}_work_order`);
    expect(error.props.children).toBe('Access denied');
  });

  it('renders nothing for an unknown record type or a missing id', async () => {
    const unknown = await render({ recordType: 'invoice', collapsed: false });
    expect(unknown.toJSON()).toBeNull();
    const noId = await render({ recordId: undefined, collapsed: false });
    expect(noId.toJSON()).toBeNull();
    expect(getActivityLog).not.toHaveBeenCalled();
  });

  it('customer layout: this customer\'s latest 5, and the arrow to All Logs when there are more', async () => {
    getActivityLog.mockResolvedValue({
      items: [
        ...Array.from({ length: 6 }, (_, i) => ({
          log_no: i + 1, record_type: 'customer', customer_id: 7001, action: 'Updated', author: 'Sam', date: `2026-11-2${i}T10:00:00Z`,
        })),
      ],
      total: 9,
    });
    const tree = await render({
      recordType: 'customer', recordId: '7001.0', variant: 'customer', maxItems: 5, collapsed: false, onToggleCollapsed: jest.fn(),
    });
    expect(getActivityLog.mock.calls[0][0]).toMatchObject({ record_type: 'customer', record_id: '7001', page_size: 5 });
    const rows = tree.root.findAll(n => n.props?.row);
    expect(rows.map(r => r.props.row.log_no)).toEqual([6, 5, 4, 3, 2]);
    expect(has(tree, `${ids.load_more}_customer`)).toBe(false);
    const arrow = tree.root.find(n => n.props?.testID === `${ids.view_all}_customer` && typeof n.props.onPress === 'function');
    await act(async () => arrow.props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith(ALL_LOGS);
  });

  it('customer with one log among other customers\' rows: shows it, no arrow', async () => {
    // VTAPI's customer filter also sends other customers' rows, and its total counts them.
    getActivityLog.mockResolvedValue({
      items: [
        { log_no: 1, record_type: 'customer', customer_id: 7001, action: 'Updated', author: 'Sam', date: '2026-11-25T10:00:00Z' },
        ...[8801, 8802, 8803, 8804].map(id => ({
          log_no: id, record_type: 'customer', customer_id: id, action: 'Other customer', author: 'Sam', date: '2026-11-26T10:00:00Z',
        })),
      ],
      total: 40,
    });
    const tree = await render({
      recordType: 'customer', recordId: 7001, variant: 'customer', maxItems: 5, collapsed: false, onToggleCollapsed: jest.fn(),
    });
    expect(tree.root.findAll(n => n.props?.row).map(r => r.props.row.log_no)).toEqual([1]);
    expect(has(tree, `${ids.view_all}_customer`)).toBe(false);
  });

  it('equipment layout: latest 5, no Load more, and the arrow to All Logs when there are more', async () => {
    getActivityLog.mockResolvedValue({
      items: Array.from({ length: 5 }, (_, i) => ({
        log_no: i + 1, record_type: 'equipment', equipment_id: 90521, action: 'Updated', author: 'Sam', date: `2026-11-2${i}T10:00:00Z`,
      })),
      total: 8,
    });
    const tree = await render({
      recordType: 'equipment', recordId: 90521, variant: 'equipment', maxItems: 5, collapsed: false, onToggleCollapsed: jest.fn(),
    });
    expect(getActivityLog.mock.calls[0][0]).toMatchObject({ record_type: 'equipment', record_id: '90521', page_size: 5 });
    expect(tree.root.findAll(n => n.props?.row).map(r => r.props.row.log_no)).toEqual([5, 4, 3, 2, 1]);
    expect(has(tree, `${ids.load_more}_equipment`)).toBe(false);
    const arrow = tree.root.find(n => n.props?.testID === `${ids.view_all}_equipment` && typeof n.props.onPress === 'function');
    await act(async () => arrow.props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith(ALL_LOGS);
  });

  it('equipment layout renders and asks for the equipment', async () => {
    await render({ recordType: 'equipment', recordId: 90521, variant: 'equipment', collapsed: false });
    expect(getActivityLog.mock.calls[0][0]).toMatchObject({ record_type: 'equipment', record_id: '90521' });
  });
});
