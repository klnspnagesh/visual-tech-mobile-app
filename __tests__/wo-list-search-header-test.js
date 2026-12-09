/* eslint-env jest */
// The work order list's search header: the filter button sits inside the
// search box (on its right) and keeps its Appium id.
import React from 'react';
import renderer, {act} from 'react-test-renderer';
import WoListSearchHeader from '../src/screens/workorder/workorder/WoListSearchHeader';
import Search from '../src/screens/workorder/search/Search';
import {reusable_component_test_ids, work_order_test_ids as ids} from '../src/utils/AutomationTestId';

const render = onFilterPress => {
  let tree;
  act(() => {
    tree = renderer.create(
      <WoListSearchHeader
        search=""
        onSearchChange={() => {}}
        onVehiclePress={() => {}}
        showRouteButton={true}
        routeLoading={false}
        onFilterPress={onFilterPress}
      />,
    );
  });
  return tree;
};

it('puts the filter button inside the search box, with its own Appium id', () => {
  const onFilterPress = jest.fn();
  const tree = render(onFilterPress);
  const search = tree.root.findByType(Search);
  const inside = search.findAll(n => n.props?.testID === ids.work_order_list_filter_button && n.props.onPress);
  expect(inside).toHaveLength(1);
  // Only the one filter button on the header.
  expect(
    tree.root.findAll(n => n.props?.testID === ids.work_order_list_filter_button && n.props.onPress),
  ).toHaveLength(1);
  act(() => inside[0].props.onPress());
  expect(onFilterPress).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});

it('has no calendar button beside the search box (it is in the Filters sheet)', () => {
  const tree = render(() => {});
  expect(tree.root.findAll(n => n.props?.testID === ids.work_order_list_calendar_button)).toHaveLength(0);
  act(() => tree.unmount());
});

it('the filter icon shows when statuses / call types are filtering the list', () => {
  let tree;
  act(() => {
    tree = renderer.create(
      <WoListSearchHeader search="" onSearchChange={() => {}} onFilterPress={() => {}} filterActive={true} />,
    );
  });
  expect(tree.root.findByType(Search).props.isFilterActive).toBe(true);
  act(() => tree.unmount());
  act(() => {
    tree = renderer.create(<WoListSearchHeader search="" onSearchChange={() => {}} onFilterPress={() => {}} />);
  });
  expect(tree.root.findByType(Search).props.isFilterActive).toBe(false);
  act(() => tree.unmount());
});

it('has no Reorder List button beside the search box (it is in the Filters sheet)', () => {
  let tree;
  act(() => {
    tree = renderer.create(
      <WoListSearchHeader search="" onSearchChange={() => {}} onFilterPress={() => {}} onReorderPress={() => {}} />,
    );
  });
  expect(tree.root.findAll(n => n.props?.testID === ids.work_order_list_reorder_button)).toHaveLength(0);
  act(() => tree.unmount());
});

it('other search boxes keep the shared filter id', () => {
  let tree;
  act(() => {
    tree = renderer.create(<Search onFilterPress={() => {}} />);
  });
  expect(
    tree.root.findAll(n => n.props?.testID === reusable_component_test_ids.search_filter_button).length,
  ).toBeGreaterThan(0);
  act(() => tree.unmount());
});
