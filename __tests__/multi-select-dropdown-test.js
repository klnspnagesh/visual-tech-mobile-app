/* eslint-env jest */
// The shared multi-select dropdown (MultiSelectDropDown), as the Work Orders
// Filters sheet uses it (no Save / Cancel: each tick is kept at once).
import React, {useState} from 'react';
import {TextInput} from 'react-native';
import renderer, {act} from 'react-test-renderer';

jest.mock('../src/components/FontSizeContext', () => ({useFontSize: () => ({fontSize: 14})}));
jest.mock('../src/utils/OrientationChange', () => ({HandleModeChange: () => 'PORTRAIT'}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');
import MultiSelectDropDown from '../src/components/MultiSelectDropDown';
import {reusable_component_test_ids as ids} from '../src/utils/AutomationTestId';

// Dummy call types; one has no code.
const CALL_TYPES = [
  {call_type_id: 11, call_type_code: 'PHONE', call_type_name: 'Phoned in'},
  {call_type_id: 12, call_type_code: null, call_type_name: 'No code'},
];
const LABEL = 'Call Type';

const Host = () => {
  const [value, setValue] = useState([]);
  const [active, setActive] = useState(null);
  return (
    <MultiSelectDropDown
      isLabelRequired={true}
      data={CALL_TYPES}
      dropDownLabel={LABEL}
      dropdownIdLabel="call_type_id"
      dropdownNameLabel="call_type_code"
      dropDownDescription="call_type_name"
      value={value}
      placeholder="Select Call Type"
      activeDropdownId={active}
      setActiveDropdownId={setActive}
      onDropDownActive={() => {}}
      onItemSelect={items => setValue(items || [])}
      hideActions={true}
      pointerEvents={false}
      openAbove={false}
      isDisabled={false}
      preferancesVisibilty={true}
    />
  );
};

let tree;
beforeEach(() => {
  act(() => {
    tree = renderer.create(<Host />);
  });
});
afterEach(() => act(() => tree.unmount()));

const pressable = id => tree.root.findAll(n => n.props?.testID === id && typeof n.props.onPress === 'function')[0];
const picked = () => tree.root.findByType(MultiSelectDropDown).props.value.map(item => item.call_type_id);

it('a tick is kept at once (on, off, on), with no React warning', () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  act(() => pressable(ids.multi_select_dropdown_field(LABEL)).props.onPress());
  const item = () => pressable(ids.multi_select_dropdown_item(LABEL, 11));
  act(() => item().props.onPress());
  expect(picked()).toEqual([11]);
  act(() => item().props.onPress());
  expect(picked()).toEqual([]);
  act(() => item().props.onPress());
  expect(picked()).toEqual([11]);
  expect(spy).not.toHaveBeenCalled();
  spy.mockRestore();
});

it('failure: typing with an item that has no name does not crash; it just does not match', () => {
  const input = tree.root.findAllByType(TextInput)[0];
  expect(() => act(() => input.props.onChangeText('ph'))).not.toThrow();
  const list = tree.root.findAll(n => n.props?.data && n.props.renderItem)[0];
  expect(list.props.data.map(item => item.call_type_id)).toEqual([11]);
});

it('other screens: no list scrolling inside a sheet and no extra list style unless asked', () => {
  act(() => pressable(ids.multi_select_dropdown_field(LABEL)).props.onPress());
  const list = tree.root.findAll(n => n.props?.data && n.props.renderItem)[0];
  expect(list.props.nestedScrollEnabled).toBe(false);
});
