jest.mock('../src/services/ActivityLogService', () => ({
  getActivityLog: jest.fn(() => Promise.resolve({ items: [], total: 0, page: 1, page_size: 25 })),
  getActivityLogFilters: jest.fn(() =>
    Promise.resolve({ actors: [{ user_id: 7, name: 'Sam' }], event_types: [{ event_key: 'wo.create', action: 'Created' }] }),
  ),
}));
jest.mock('react-native-modal-datetime-picker', () => () => null);
jest.mock('../src/utils/rolePermissions', () => ({
  useRolePermission: () => true,
  useRolePermissionsReady: () => true,
  getRolePermission: () => true,
}));

import React from 'react';
import { Modal } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import AllLogsScreen from '../src/screens/logs/AllLogsScreen';
import { all_logs_test_ids as ids } from '../src/utils/AutomationTestId';

// All Logs: each filter chip opens its picker, and picking an option closes it.

const byTestId = (root, testID) => root.find(node => node.props?.testID === testID && typeof node.type !== 'string');

const render = async () => {
  let tree;
  await act(async () => {
    tree = renderer.create(<AllLogsScreen navigation={{ goBack: jest.fn() }} />);
  });
  return tree;
};

// The picker is mounted only while open (an always-mounted Modal that flips
// `visible` never presented on Android).
const pickerVisible = tree => {
  const modals = tree.root.findAllByType(Modal);
  return modals.length === 1 && modals[0].props.visible === true;
};

describe('All Logs filter pickers', () => {
  it.each([
    ['range_chip', 'Time range'],
    ['user_chip', 'User'],
    ['action_chip', 'Type of change'],
  ])('%s opens the %s picker', async (chip, title) => {
    const tree = await render();
    await act(async () => byTestId(tree.root, ids.filter_button).props.onPress());
    expect(pickerVisible(tree)).toBe(false);

    await act(async () => byTestId(tree.root, ids[chip]).props.onPress());
    expect(pickerVisible(tree)).toBe(true);
    const modal = tree.root.findByType(Modal);
    expect(modal.findAll(node => node.props?.title === title).length).toBeGreaterThan(0);
  });

  it('picking an option closes the picker and applies it', async () => {
    const tree = await render();
    await act(async () => byTestId(tree.root, ids.filter_button).props.onPress());
    await act(async () => byTestId(tree.root, ids.range_chip).props.onPress());
    await act(async () => byTestId(tree.root, `${ids.picker_option}_7d`).props.onPress());
    expect(pickerVisible(tree)).toBe(false);
    expect(tree.root.findAll(node => node.props?.label === 'Last 7 days').length).toBeGreaterThan(0);
  });

  it('the backdrop closes the picker', async () => {
    const tree = await render();
    await act(async () => byTestId(tree.root, ids.filter_button).props.onPress());
    await act(async () => byTestId(tree.root, ids.user_chip).props.onPress());
    await act(async () => byTestId(tree.root, ids.picker_backdrop).props.onPress());
    expect(pickerVisible(tree)).toBe(false);
  });
});
