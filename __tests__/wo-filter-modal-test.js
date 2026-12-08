/* eslint-env jest */
// The work order list's Filters sheet: Date (the calendar card), Status and
// Call Type (multi-selects of the company's own), one below the other - the
// chosen Sort by chip's section first. No Search box, Show all Filters switch,
// View Work Types icons, or Work Types dropdown; Search hands back the filters.
import React from 'react';
import {ScrollView} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import WoFilterModal from '../src/screens/workorder/modals/wofiltermodal/WoFilterModal';
import MultiSelectDropDown from '../src/components/MultiSelectDropDown';
import DynamicButton from '../src/components/DynamicButton';
import ModalHeader from '../src/components/molecules/ModalHeader';
import {loadAllDropdownData} from '../src/screens/equipment/components/EquipDropDownAPI';
import moment from 'moment';
import {work_order_test_ids as ids} from '../src/utils/AutomationTestId';

jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');
jest.mock('react-native-modal-datetime-picker', () => () => null);
// The month grid: its props (marked days, day taps) are what the tests read.
jest.mock('react-native-calendars', () => ({Calendar: () => null}));
// The Status multi-select: its props (options, picks) are what the tests read.
jest.mock('../src/components/MultiSelectDropDown', () => () => null);
// The company's statuses on the phone: two for work orders, one for estimates.
const DUMMY_STATUSES = [
  {status_id: 1, status: 'OPEN', reference_type: '[100]'},
  {status_id: 2, status: 'DONE', reference_type: '[100,200]'},
  {status_id: 3, status: 'QUOTED', reference_type: '[200]'},
];
// And its call types.
const DUMMY_CALL_TYPES = [
  {call_type_id: 11, call_type_code: 'PHONE', call_type_name: 'Phoned in'},
  {call_type_id: 12, call_type_code: 'WEB', call_type_name: 'Web request'},
];
jest.mock('../src/screens/equipment/components/EquipDropDownAPI', () => ({
  loadAllDropdownData: jest.fn(async () => ({allStatus: DUMMY_STATUSES, allCallTypes: DUMMY_CALL_TYPES})),
}));

const has = (tree, id) => tree.root.findAll(n => n.props?.testID === id).length > 0;

let tree;
const onApply = jest.fn();
const onClose = jest.fn();
const onApplyDates = jest.fn(async () => {});
const renderSheet = (props = {}) => {
  act(() => {
    tree = renderer.create(
      <WoFilterModal
        visible={true}
        onClose={onClose}
        onApply={onApply}
        onApplyDates={onApplyDates}
        {...props}
      />,
    );
  });
};
beforeEach(async () => {
  jest.clearAllMocks();
  renderSheet();
  // The statuses load in an effect.
  await act(async () => {});
});
afterEach(() => act(() => tree.unmount()));

it('has no Work Types dropdown (and not the old single Call Types field)', () => {
  expect(has(tree, ids.work_order_list_filter_work_types_dropdown)).toBe(false);
  const text = JSON.stringify(tree.toJSON());
  expect(text).not.toContain('"Work Types"');
  expect(text).not.toContain('"Call Types"');
});

it('has no Show all Filters switch or View Work Types icons (the old search box is now the list\'s search)', () => {
  expect(has(tree, ids.work_order_list_filter_show_all_toggle)).toBe(false);
  expect(has(tree, ids.work_order_list_filter_work_type_icon('task'))).toBe(false);
  const text = JSON.stringify(tree.toJSON());
  expect(text).not.toContain('Show all Filters');
  expect(text).not.toContain('View Work Types');
  expect(text).not.toContain('Input Value');
});

const chip = name =>
  tree.root.findAll(
    n => n.props?.testID === ids.work_order_list_filter_sort_option(name) && typeof n.props.onPress === 'function',
  )[0];
const select = label => tree.root.findAllByType(MultiSelectDropDown).find(n => n.props.dropDownLabel === label);
const statusSelect = () => select('Status');
const callTypeSelect = () => select('Call Type');
// The sections, top to bottom.
const SECTION_IDS = {
  [ids.work_order_list_filter_calendar]: 'date',
  [ids.work_order_list_filter_status_dropdown]: 'status',
  [ids.work_order_list_filter_call_types_dropdown]: 'callType',
};
const shownOrder = () =>
  tree.root
    .findAll(n => SECTION_IDS[n.props?.testID])
    .map(n => SECTION_IDS[n.props.testID])
    .filter((key, i, all) => all.indexOf(key) === i);
// Search saves the calendar's days first (async), so its press is awaited.
const pressSearch = () =>
  act(async () =>
    tree.root
      .findAll(n => n.props?.testID === ids.work_order_list_filter_apply && typeof n.props.onPress === 'function')[0]
      .props.onPress(),
  );

describe('Date, Status and Call Type, one below the other; the chosen chip first', () => {
  it('at the start (Date): Date, Status, Call Type', () => {
    expect(shownOrder()).toEqual(['date', 'status', 'callType']);
  });

  it('Status: Status, then Date, then Call Type', () => {
    act(() => chip('Status').props.onPress());
    expect(shownOrder()).toEqual(['status', 'date', 'callType']);
  });

  it('Call Type: Call Type, then Date, then Status', () => {
    act(() => chip('Call Type').props.onPress());
    expect(shownOrder()).toEqual(['callType', 'date', 'status']);
  });

  it('Work Order Number: the usual order (Date, Status, Call Type)', () => {
    act(() => chip('Work Order Number').props.onPress());
    expect(shownOrder()).toEqual(['date', 'status', 'callType']);
  });

  it('back to Date: Date first again', () => {
    act(() => chip('Call Type').props.onPress());
    act(() => chip('Date').props.onPress());
    expect(shownOrder()).toEqual(['date', 'status', 'callType']);
  });

  it('tapping the Call Type chip scrolls back to the top, where Call Type now is', () => {
    act(() => tree.unmount());
    renderSheet();
    const scroll = tree.root.findByType(ScrollView).instance;
    scroll.scrollTo = jest.fn();
    act(() => chip('Call Type').props.onPress());
    expect(scroll.scrollTo).toHaveBeenCalledWith({y: 0, animated: true});
  });
});

describe('ascending / descending beside the chosen chip', () => {
  // The app's sort icon on the chosen chip: as drawn for ascending, turned over for descending.
  const arrows = () =>
    tree.root.findAll(n => n.props?.testID === ids.work_order_list_filter_sort_direction && n.props.width != null);
  const arrow = () => {
    const icon = arrows()[0];
    if (!icon) return undefined;
    return icon.props.style?.transform ? 'arrow-down' : 'arrow-up';
  };

  it('only the chosen chip has the arrow; it starts ascending (up)', () => {
    expect(arrows()).toHaveLength(1);
    expect(arrow()).toBe('arrow-up');
    expect(chip('Date').props.accessibilityHint).toBe('Ascending');
  });

  it('tapping the chosen chip again swaps it: descending (down), then back up', () => {
    act(() => chip('Date').props.onPress());
    expect(arrow()).toBe('arrow-down');
    expect(chip('Date').props.accessibilityHint).toBe('Descending');
    // Still Date first: only the direction changed.
    expect(shownOrder()[0]).toBe('date');
    act(() => chip('Date').props.onPress());
    expect(arrow()).toBe('arrow-up');
  });

  it('another chip: chosen, ascending, and the arrow moves to it', () => {
    act(() => chip('Date').props.onPress());
    act(() => chip('Status').props.onPress());
    expect(arrows()).toHaveLength(1);
    expect(arrow()).toBe('arrow-up');
    expect(chip('Status').props.accessibilityHint).toBe('Ascending');
    expect(chip('Date').props.accessibilityHint).toBeUndefined();
  });

  it('chip taps change only the sheet: nothing is applied until Search', async () => {
    act(() => chip('Work Order Number').props.onPress());
    expect(arrow()).toBe('arrow-up');
    act(() => chip('Work Order Number').props.onPress());
    expect(arrow()).toBe('arrow-down');
    expect(onApply).not.toHaveBeenCalled();
    expect(onApplyDates).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    await pressSearch();
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({sort: 'Work Order Number', sortOrder: 'desc'}));
  });

  it('reopened on Work Order Number ascending, one tap makes it descending', () => {
    act(() => tree.unmount());
    renderSheet({initialFilters: {sort: 'Work Order Number', sortOrder: 'asc'}});
    act(() => chip('Work Order Number').props.onPress());
    expect(arrow()).toBe('arrow-down');
  });

  it('Reset: back to Date ascending in the sheet only; Search applies it', async () => {
    act(() => chip('Work Order Number').props.onPress());
    act(() => chip('Work Order Number').props.onPress());
    expect(arrow()).toBe('arrow-down');
    act(() => pressable(ids.work_order_list_filter_reset).props.onPress());
    expect(chip('Date').props.accessibilityState).toEqual({selected: true});
    expect(arrow()).toBe('arrow-up');
    expect(onApply).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    await pressSearch();
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({sort: 'Date', sortOrder: 'asc'}));
  });

  it('closed without Search: nothing applied', () => {
    act(() => chip('Status').props.onPress());
    act(() => tree.root.findByType(ModalHeader).props.onClose());
    expect(onClose).toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();
    expect(onApplyDates).not.toHaveBeenCalled();
  });

  it('one Reset: also no dates picked and no statuses ticked; Search applies that', async () => {
    act(() => tree.unmount());
    renderSheet({calendarDates: ['2026-12-10']});
    act(() => chip('Status').props.onPress());
    act(() => statusSelect().props.onItemSelect([DUMMY_STATUSES[0]]));
    act(() => callTypeSelect().props.onItemSelect([DUMMY_CALL_TYPES[0]]));
    act(() => pressable(ids.work_order_list_filter_reset).props.onPress());
    expect(statusSelect().props.value).toEqual([]);
    expect(callTypeSelect().props.value).toEqual([]);
    const calendar = tree.root.findAll(n => n.props?.testID === ids.work_order_list_filter_calendar)[0];
    // Today highlighted again (as the calendar opens).
    expect(Object.keys(calendar.props.markedDates)).toEqual([moment().format('YYYY-MM-DD')]);
    await pressSearch();
    expect(onApplyDates).toHaveBeenCalledWith([]);
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({sort: 'Date', sortOrder: 'asc', status: []}));
  });

  it('there is only one Reset (the calendar has none of its own)', () => {
    const resets = tree.root.findAll(
      n =>
        [ids.work_order_list_filter_reset, ids.work_order_list_filter_date_reset].includes(n.props?.testID) &&
        typeof n.props.onPress === 'function',
    );
    expect(resets).toHaveLength(1);
    expect(resets[0].props.testID).toBe(ids.work_order_list_filter_reset);
  });

  it('Search hands back the direction, and the sheet opens with it', async () => {
    act(() => chip('Date').props.onPress());
    await pressSearch();
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({sort: 'Date', sortOrder: 'desc'}));
    act(() => tree.unmount());
    renderSheet({initialFilters: {sort: 'Status', sortOrder: 'desc'}});
    await act(async () => {});
    expect(arrow()).toBe('arrow-down');
    expect(chip('Status').props.accessibilityHint).toBe('Descending');
  });
});

describe("the list's search, above the calendar", () => {
  const searchBox = () =>
    tree.root.findAll(n => n.props?.testID === ids.work_order_list_filter_search_input && n.props.onChangeText)[0];

  it('is there, after the chips and above the calendar (and above Status)', () => {
    const order = () =>
      tree.root
        .findAll(n =>
          [
            ids.work_order_list_filter_sort_option('Date'),
            ids.work_order_list_filter_search_input,
            ids.work_order_list_filter_calendar,
            ids.work_order_list_filter_status_dropdown,
          ].includes(n.props?.testID),
        )
        .map(n => n.props.testID)
        .filter((id, i, all) => all.indexOf(id) === i);
    expect(order()).toEqual([
      ids.work_order_list_filter_sort_option('Date'),
      ids.work_order_list_filter_search_input,
      ids.work_order_list_filter_calendar,
      ids.work_order_list_filter_status_dropdown,
    ]);
    // With Status first, the search is still on top.
    act(() => chip('Status').props.onPress());
    expect(order()[1]).toBe(ids.work_order_list_filter_search_input);
  });

  it("starts with the list's search text", () => {
    act(() => tree.unmount());
    renderSheet({searchText: '402191'});
    expect(searchBox().props.value).toBe('402191');
  });

  it("Search runs the list's search with the new text, then closes", async () => {
    const onSearchText = jest.fn(async () => {});
    act(() => tree.unmount());
    renderSheet({onSearchText});
    act(() => searchBox().props.onChangeText('DIAMONDS'));
    await pressSearch();
    expect(onSearchText).toHaveBeenCalledWith('DIAMONDS');
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({search: 'DIAMONDS'}));
    expect(onClose).toHaveBeenCalled();
  });

  it('unchanged text: no search again', async () => {
    const onSearchText = jest.fn();
    act(() => tree.unmount());
    renderSheet({onSearchText, searchText: '402191'});
    await pressSearch();
    expect(onSearchText).not.toHaveBeenCalled();
  });

  it("Reset clears it; Search then clears the list's search", async () => {
    const onSearchText = jest.fn(async () => {});
    act(() => tree.unmount());
    renderSheet({onSearchText, searchText: '402191'});
    act(() => pressable(ids.work_order_list_filter_reset).props.onPress());
    expect(searchBox().props.value).toBe('');
    await pressSearch();
    expect(onSearchText).toHaveBeenCalledWith('');
  });

  it('search cleared with a date filter on: the search clears first, then the dates apply again (the list stays on them)', async () => {
    const calls = [];
    const onSearchText = jest.fn(async text => calls.push(`search:${text}`));
    const applyDates = jest.fn(async dates => calls.push(`dates:${dates.join(',')}`));
    act(() => tree.unmount());
    renderSheet({onSearchText, onApplyDates: applyDates, searchText: 'DIAMONDS', calendarDates: ['2026-12-10']});
    act(() => searchBox().props.onChangeText(''));
    await pressSearch();
    expect(calls).toEqual(['search:', 'dates:2026-12-10']);
    expect(onClose).toHaveBeenCalled();
  });

  it('new days and a new search: the dates first, then the search', async () => {
    const calls = [];
    const onSearchText = jest.fn(async text => calls.push(`search:${text}`));
    const applyDates = jest.fn(async dates => calls.push(`dates:${dates.join(',')}`));
    act(() => tree.unmount());
    renderSheet({onSearchText, onApplyDates: applyDates, calendarDates: ['2026-12-10']});
    act(() => tree.root.findAll(n => n.props?.testID === ids.work_order_list_filter_calendar)[0].props.onDayPress({dateString: '2026-12-11'}));
    act(() => searchBox().props.onChangeText('402191'));
    await pressSearch();
    expect(calls).toEqual(['dates:2026-12-10,2026-12-11', 'search:402191']);
  });

  it('failure: the search throws - the filters still apply and the sheet closes', async () => {
    const onSearchText = jest.fn(async () => {
      throw new Error('offline');
    });
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    act(() => tree.unmount());
    renderSheet({onSearchText});
    act(() => searchBox().props.onChangeText('DIAMONDS'));
    await pressSearch();
    expect(onApply).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    spy.mockRestore();
  });
});

it('failure: Search tapped twice quickly runs once', async () => {
  let finish;
  const applyDates = jest.fn(() => new Promise(resolve => (finish = resolve)));
  act(() => tree.unmount());
  renderSheet({onApplyDates: applyDates, calendarDates: ['2026-12-10']});
  act(() => tree.root.findAll(n => n.props?.testID === ids.work_order_list_filter_calendar)[0].props.onDayPress({dateString: '2026-12-11'}));
  const button = tree.root.findAll(n => n.props?.testID === ids.work_order_list_filter_apply && n.props.onPress)[0];
  let first;
  let second;
  await act(async () => {
    first = button.props.onPress();
    second = button.props.onPress();
  });
  await act(async () => {
    finish();
    await first;
    await second;
  });
  expect(applyDates).toHaveBeenCalledTimes(1);
  expect(onApply).toHaveBeenCalledTimes(1);
});

it("the calendar opens on the month of the list's first filtered day", () => {
  act(() => tree.unmount());
  renderSheet({calendarDates: ['2027-02-03', '2027-02-04']});
  const calendar = tree.root.findAll(n => n.props?.testID === ids.work_order_list_filter_calendar)[0];
  expect(calendar.props.initialDate).toBe('2027-02-03');
});

it("closes with the header's own close icon, as the app's other sheets", () => {
  const header = tree.root.findByType(ModalHeader);
  expect(header.props.closeIcon).toBeUndefined();
  expect(header.props.closeTestID).toBe(ids.work_order_list_filter_close);
  act(() => header.props.onClose());
  expect(onClose).toHaveBeenCalled();
});

describe('Reorder List, beside Sort by (was a sort icon by the search box)', () => {
  it('not offered when reordering is not allowed (no onReorderPress)', () => {
    expect(has(tree, ids.work_order_list_reorder_button)).toBe(false);
  });

  it('Reorder | Reset side by side on the Sort by heading; without Reorder, Reset alone (no divider)', () => {
    // Without Reorder: Reset, no divider.
    expect(has(tree, ids.work_order_list_filter_reset)).toBe(true);
    expect(JSON.stringify(tree.toJSON())).not.toContain('"|"');
    act(() => tree.unmount());
    renderSheet({onReorderPress: jest.fn()});
    const json = JSON.stringify(tree.toJSON());
    // In order: Reorder, the divider, Reset.
    const reorderAt = json.indexOf(`"testID":"${ids.work_order_list_reorder_button}"`);
    const dividerAt = json.indexOf('"|"');
    const resetAt = json.indexOf(`"testID":"${ids.work_order_list_filter_reset}"`);
    expect(reorderAt).toBeGreaterThan(-1);
    expect(dividerAt).toBeGreaterThan(reorderAt);
    expect(resetAt).toBeGreaterThan(dividerAt);
    // Both before the chips (on the heading row).
    expect(resetAt).toBeLessThan(json.indexOf(`"testID":"${ids.work_order_list_filter_sort_option('Date')}"`));
  });

  it('opens the Reorder List page, closing the sheet', () => {
    const onReorderPress = jest.fn();
    act(() => tree.unmount());
    renderSheet({onReorderPress});
    expect(has(tree, ids.work_order_list_reorder_button)).toBe(true);
    expect(JSON.stringify(tree.toJSON())).toContain('Reorder');
    act(() => pressable(ids.work_order_list_reorder_button).props.onPress());
    expect(onClose).toHaveBeenCalled();
    expect(onReorderPress).toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();
  });
});

describe('the Call Type dropdown', () => {
  it("offers the company's call types; several can be picked, and Search hands them back", async () => {
    expect(callTypeSelect().props.data.map(item => item.call_type_code)).toEqual(['PHONE', 'WEB']);
    expect(callTypeSelect().props).toMatchObject({
      dropdownIdLabel: 'call_type_id',
      dropdownNameLabel: 'call_type_code',
      dropDownDescription: 'call_type_name',
    });
    act(() => callTypeSelect().props.onItemSelect(DUMMY_CALL_TYPES));
    expect(callTypeSelect().props.value).toHaveLength(2);
    await pressSearch();
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({callTypes: DUMMY_CALL_TYPES, callTypeCodes: ['PHONE', 'WEB']}),
    );
  });

  it('opens as it was left last time', async () => {
    act(() => tree.unmount());
    renderSheet({initialFilters: {sort: 'Call Type', callTypes: [DUMMY_CALL_TYPES[1]]}});
    await act(async () => {});
    expect(shownOrder()[0]).toBe('callType');
    expect(callTypeSelect().props.value).toEqual([DUMMY_CALL_TYPES[1]]);
  });
});

describe('the Status dropdown', () => {
  beforeEach(() => act(() => chip('Status').props.onPress()));

  it('offers the company work order statuses (not estimate-only ones)', () => {
    expect(loadAllDropdownData).toHaveBeenCalled();
    expect(statusSelect().props.data.map(item => item.status)).toEqual(['OPEN', 'DONE']);
    expect(statusSelect().props).toMatchObject({dropdownIdLabel: 'status_id', dropdownNameLabel: 'status'});
  });

  it('Status and Call Type lists have no Save / Cancel: a tick is kept at once', () => {
    expect(statusSelect().props.hideActions).toBe(true);
    expect(callTypeSelect().props.hideActions).toBe(true);
  });

  it('Status and Call Type lists scroll within the sheet, so no item is cut off', () => {
    expect(statusSelect().props.nestedScroll).toBe(true);
    expect(callTypeSelect().props.nestedScroll).toBe(true);
  });

  it('opening the Status list scrolls it up near the top of the sheet', () => {
    act(() => tree.unmount());
    renderSheet();
    const scroll = tree.root.findByType(ScrollView).instance;
    scroll.scrollTo = jest.fn();
    // Date first: Status sits lower in the sheet.
    const section = tree.root.findAll(
      n => n.props?.testID === ids.work_order_list_filter_status_dropdown && typeof n.props.onLayout === 'function',
    )[0];
    act(() => section.props.onLayout({nativeEvent: {layout: {y: 620, height: 80}}}));
    act(() => statusSelect().props.onDropDownActive('Status'));
    expect(scroll.scrollTo).toHaveBeenCalledWith({y: 612, animated: true});
    // Closing it doesn't scroll.
    scroll.scrollTo.mockClear();
    act(() => statusSelect().props.onDropDownActive(null));
    expect(scroll.scrollTo).not.toHaveBeenCalled();
  });

  it('tapping the Status chip scrolls back to the top, where Status now is', () => {
    act(() => tree.unmount());
    renderSheet();
    const scroll = tree.root.findByType(ScrollView).instance;
    scroll.scrollTo = jest.fn();
    act(() => chip('Status').props.onPress());
    expect(scroll.scrollTo).toHaveBeenCalledWith({y: 0, animated: true});
    expect(shownOrder()[0]).toBe('status');
  });

  it('keeps several picks, and Search hands them back', async () => {
    act(() => statusSelect().props.onItemSelect([DUMMY_STATUSES[0], DUMMY_STATUSES[1]]));
    expect(statusSelect().props.value).toHaveLength(2);
    await pressSearch();
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        sort: 'Status',
        status: ['OPEN', 'DONE'],
        statuses: [DUMMY_STATUSES[0], DUMMY_STATUSES[1]],
      }),
    );
  });

  it('picks stay when another chip is chosen (the Status section is still there)', async () => {
    act(() => statusSelect().props.onItemSelect([DUMMY_STATUSES[0]]));
    act(() => chip('Date').props.onPress());
    await pressSearch();
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({sort: 'Date', status: ['OPEN']}));
  });

  it('opens as it was left last time (chip and statuses)', async () => {
    act(() => tree.unmount());
    renderSheet({initialFilters: {sort: 'Status', statuses: [DUMMY_STATUSES[1]]}});
    await act(async () => {});
    expect(statusSelect().props.value).toEqual([DUMMY_STATUSES[1]]);
  });

  it('failure: statuses that fail to load leave an empty list, and the sheet still works', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    loadAllDropdownData.mockRejectedValueOnce(new Error('db locked'));
    act(() => tree.unmount());
    renderSheet({initialFilters: {sort: 'Status'}});
    await act(async () => {});
    expect(statusSelect().props.data).toEqual([]);
    expect(callTypeSelect().props.data).toEqual([]);
    expect(has(tree, ids.work_order_list_filter_calendar)).toBe(true);
    console.error.mockRestore();
  });
});

it('Search hands back the filters (no search text, status or call type), then closes', async () => {
  await pressSearch();
  expect(onApply).toHaveBeenCalledWith({
    sort: 'Date',
    sortOrder: 'asc',
    search: '',
    status: [],
    statuses: [],
    callTypes: [],
    callTypeCodes: [],
  });
  expect(onClose).toHaveBeenCalled();
});

const pressable = id => tree.root.findAll(n => n.props?.testID === id && typeof n.props.onPress === 'function')[0];

// Nothing picked: Reset (the calendar goes back to today), then today dropped.
const clearPicks = () => {
  act(() => pressable(ids.work_order_list_filter_reset).props.onPress());
  act(() =>
    tree.root
      .findAll(n => n.props?.testID === ids.work_order_list_filter_calendar)[0]
      .props.onDayPress({dateString: moment().format('YYYY-MM-DD')}),
  );
};

describe('the calendar, right in the sheet below Status', () => {
  const calendar = () => tree.root.findAll(n => n.props?.testID === ids.work_order_list_filter_calendar)[0];
  const marked = () => Object.keys(calendar().props.markedDates).sort();
  const text = () => JSON.stringify(tree.toJSON());
  const search = () => pressable(ids.work_order_list_filter_apply);

  it('is shown in the sheet, below Status, in place of the old Dates field and date bar', () => {
    act(() => chip('Status').props.onPress());
    expect(calendar()).toBeTruthy();
    expect(has(tree, ids.work_order_list_calendar_button)).toBe(false);
    const order = tree.root
      .findAll(n =>
        [ids.work_order_list_filter_status_dropdown, ids.work_order_list_filter_calendar].includes(n.props?.testID),
      )
      .map(n => n.props.testID);
    expect(order.indexOf(ids.work_order_list_filter_status_dropdown)).toBeLessThan(
      order.indexOf(ids.work_order_list_filter_calendar),
    );
  });

  it('is shown offline too, with a note that only today can be shown', () => {
    act(() => tree.unmount());
    renderSheet({isOnline: false});
    expect(calendar()).toBeTruthy();
    expect(text()).toContain('Offline: only today');
  });

  it('starts on the days the list uses, shown in the bar; none: today picked (nothing picked: the placeholders)', () => {
    const today = moment();
    expect(marked()).toEqual([today.format('YYYY-MM-DD')]);
    expect(text()).toContain(today.format('MMM DD, YYYY'));
    clearPicks();
    expect(marked()).toEqual([]);
    expect(text()).toContain('Start Date');
    expect(text()).toContain('End Date');
    act(() => tree.unmount());
    renderSheet({calendarDates: ['2026-12-10', '2026-12-08']});
    expect(marked()).toEqual(['2026-12-08', '2026-12-10']);
    // Not one run of days: listed.
    expect(text()).toContain('2 days: Dec 08, 10');
  });

  it('is a card: the bar and the month - no Reset, Cancel or Save of its own', () => {
    expect(has(tree, ids.work_order_list_filter_date_reset)).toBe(false);
    expect(calendar().props.hideExtraDays).toBe(true);
    expect(has(tree, ids.work_order_list_calendar_apply)).toBe(false);
    expect(text()).not.toContain('"Cancel"');
    expect(text()).not.toContain('"Save"');
  });

  it('Search is the app button, and filters the list by the picked days (a range counts each day), then closes', async () => {
    act(() => tree.unmount());
    renderSheet({calendarDates: ['2026-12-08']});
    expect(tree.root.findAllByType(DynamicButton).some(b => b.props.testID === ids.work_order_list_filter_apply)).toBe(
      true,
    );
    // Drop the 8th, then pick the 14th to the 16th (press and hold the 14th, tap the 16th).
    act(() => calendar().props.onDayPress({dateString: '2026-12-08'}));
    act(() => calendar().props.onDayLongPress({dateString: '2026-12-14'}));
    act(() => calendar().props.onDayPress({dateString: '2026-12-16'}));
    expect(text()).toContain('Dec 14, 2026');
    expect(text()).toContain('Dec 16, 2026');
    await act(async () => search().props.onPress());
    expect(onApplyDates).toHaveBeenCalledWith(['2026-12-14', '2026-12-15', '2026-12-16']);
    expect(onApply).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('separate days: tap the 7th, 14th, 21st and 28th - the bar lists them, Search filters by those four', async () => {
    // From nothing picked (the calendar opens on today).
    clearPicks();
    ['07', '14', '21', '28'].forEach(d => act(() => calendar().props.onDayPress({dateString: `2026-12-${d}`})));
    expect(marked()).toEqual(['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
    // Each a single day of its own, not one band.
    Object.values(calendar().props.markedDates).forEach(mark =>
      expect(mark).toMatchObject({startingDay: true, endingDay: true}),
    );
    expect(text()).toContain('4 days: Dec 07, 14, 21, 28');
    await act(async () => search().props.onPress());
    expect(onApplyDates).toHaveBeenCalledWith(['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
  });

  it('tapping a picked day drops just that day (also out of a range)', () => {
    // From nothing picked (the calendar opens on today).
    clearPicks();
    act(() => calendar().props.onDayLongPress({dateString: '2026-12-01'}));
    act(() => calendar().props.onDayPress({dateString: '2026-12-03'}));
    expect(marked()).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
    expect(text()).toContain('Dec 01, 2026');
    expect(text()).toContain('Dec 03, 2026');
    act(() => calendar().props.onDayPress({dateString: '2026-12-02'}));
    expect(marked()).toEqual(['2026-12-01', '2026-12-03']);
    expect(text()).toContain('2 days: Dec 01, 03');
  });

  it('a range can run backwards, and pressing and holding the same day again cancels it', () => {
    // From nothing picked (the calendar opens on today).
    clearPicks();
    act(() => calendar().props.onDayLongPress({dateString: '2026-12-10'}));
    act(() => calendar().props.onDayLongPress({dateString: '2026-12-10'}));
    act(() => calendar().props.onDayPress({dateString: '2026-12-12'}));
    // Cancelled: the tap picked only the 12th.
    expect(marked()).toEqual(['2026-12-12']);
    act(() => calendar().props.onDayLongPress({dateString: '2026-12-20'}));
    act(() => calendar().props.onDayPress({dateString: '2026-12-18'}));
    expect(marked()).toEqual(['2026-12-12', '2026-12-18', '2026-12-19', '2026-12-20']);
  });

  it('has no how-to line under the month', () => {
    expect(text()).not.toContain('Press and hold a day, then tap another');
  });

  it('Reset: today highlighted again; Search then clears the date filter (not "today only")', async () => {
    act(() => tree.unmount());
    renderSheet({calendarDates: ['2026-12-10']});
    act(() => pressable(ids.work_order_list_filter_reset).props.onPress());
    expect(marked()).toEqual([moment().format('YYYY-MM-DD')]);
    expect(text()).toContain(moment().format('MMM DD, YYYY'));
    await act(async () => search().props.onPress());
    expect(onApplyDates).toHaveBeenCalledWith([]);
  });

  it('no date filter: today, picked only because the calendar opens on it, is not applied by Search', async () => {
    await act(async () => search().props.onPress());
    expect(onApplyDates).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('Reset then other days picked: Search applies those days', async () => {
    act(() => tree.unmount());
    renderSheet({calendarDates: ['2026-12-10']});
    act(() => pressable(ids.work_order_list_filter_reset).props.onPress());
    act(() => calendar().props.onDayPress({dateString: '2027-01-05'}));
    await act(async () => search().props.onPress());
    expect(onApplyDates).toHaveBeenCalledWith([moment().format('YYYY-MM-DD'), '2027-01-05'].sort());
  });

  it('no date filter, Reset, Search: nothing to change', async () => {
    act(() => pressable(ids.work_order_list_filter_reset).props.onPress());
    await act(async () => search().props.onPress());
    expect(onApplyDates).not.toHaveBeenCalled();
  });

  it('Search with the calendar untouched does not filter by date again', async () => {
    act(() => tree.unmount());
    renderSheet({calendarDates: ['2026-12-10']});
    await act(async () => search().props.onPress());
    expect(onApplyDates).not.toHaveBeenCalled();
    expect(onApply).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('failure: if the date filter fails, the sheet stays open and Search can be tried again', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    onApplyDates.mockRejectedValueOnce(new Error('offline'));
    act(() => calendar().props.onDayPress({dateString: '2026-12-14'}));
    // Doesn't throw out of the button (no unhandled error).
    await act(async () => search().props.onPress());
    expect(onApply).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    console.error.mockRestore();
    await act(async () => search().props.onPress());
    expect(onApplyDates).toHaveBeenCalledTimes(2);
    expect(onClose).toHaveBeenCalled();
  });
});
