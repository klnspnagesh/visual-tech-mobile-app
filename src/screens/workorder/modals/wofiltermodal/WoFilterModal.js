import React, {useEffect, useRef, useState} from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {scale} from '../../../../utils/Responsive';
import Colors from '../../../../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { useRenamedText } from '../../../../Hooks/usePageNames';
import ModalHeader from '../../../../components/molecules/ModalHeader';
import WoDateCalendar, {initialPicks} from '../calendarmodal/WoDateCalendar';
import SortListIcon from '../../../../assets/Images/SortList.svg';
// The app's sort icon (sortUp.svg) drawn in currentColor, so it can be white on
// the chosen (blue) chip; turned over for descending, as the logs list does.
import SortDirectionIcon from '../../../../assets/Images/sortUpTint.svg';
import MultiSelectDropDown from '../../../../components/MultiSelectDropDown';
import {loadAllDropdownData} from '../../../equipment/components/EquipDropDownAPI';
import {STATUS_REFERENCE_TYPES, filterStatusesByReferenceType} from '../../../../utils/statusReferenceTypes';
import {buttonPaint, theme, useThemeColors} from '../../../../theme';
import DynamicButton from '../../../../components/DynamicButton';
import DynamicButtonGroup from '../../../../components/molecules/DynamicButtonGroup';
import Search from '../../search/Search';
import Strings from '../../../../utils/Strings';

const SORT_OPTIONS = ['Date', 'Work Order Number', 'Status', 'Call Type'];
// The sheet shows Date (the calendar), Status and Call Type (several can be
// picked in each), one below the other; the Sort by chip puts its own section
// first, the others after in this order.
const STATUS_SORT = 'Status';
const CALL_TYPE_SORT = 'Call Type';
const SECTIONS = {DATE: 'date', STATUS: 'status', CALL_TYPE: 'callType'};
const DEFAULT_ORDER = [SECTIONS.DATE, SECTIONS.STATUS, SECTIONS.CALL_TYPE];
const SECTION_FOR_SORT = {[STATUS_SORT]: SECTIONS.STATUS, [CALL_TYPE_SORT]: SECTIONS.CALL_TYPE, Date: SECTIONS.DATE};
/** The sections in show order for a Sort by chip: its own first. */
export const sectionOrder = sort => {
  const first = SECTION_FOR_SORT[sort];
  return first ? [first, ...DEFAULT_ORDER.filter(key => key !== first)] : DEFAULT_ORDER;
};
// Sort direction: the chosen chip shows an arrow (up ascending, down
// descending); tapping it again swaps them.
export const SORT_ORDERS = {ASC: 'asc', DESC: 'desc'};
const SORT_ORDER_LABELS = {[SORT_ORDERS.ASC]: 'Ascending', [SORT_ORDERS.DESC]: 'Descending'};
const STATUS_LABELS = {LABEL: 'Status', PLACEHOLDER: 'Select Status'};
const CALL_TYPE_LABELS = {LABEL: 'Call Type', PLACEHOLDER: 'Select Call Type'};
const REORDER_LABEL = 'Reorder';
const SORT_RESET_LABEL = 'Reset';
const SEARCH_LABEL = 'Search';
const OFFLINE_NOTE = 'Offline: only today’s work orders can be shown.';
// Room left above a dropdown scrolled up to the top of the sheet.
const SECTION_SCROLL_GAP = 8;

// The search glyph on the Search button, in the button's own text colour
// (DynamicButton draws Icon at width x height; this maps it to the glyph size).
const SearchButtonIcon = ({width, style}) => {
  const themeColors = useThemeColors();
  return <Icon name="search" size={width} color={buttonPaint(themeColors).text} style={style} />;
};

// The same days, in any order ('YYYY-MM-DD').
const sameDays = (a = [], b = []) => {
  const x = [...a].sort();
  const y = [...b].sort();
  return x.length === y.length && x.every((day, i) => day === y[i]);
};

// calendarDates: the days the list is filtered by; onApplyDates(dates): the
// list's date filter. initialFilters: what Search handed back last time
// ({sort, sortOrder, statuses, callTypes}), so the sheet opens as it was left.
// Nothing applies before Search.
const WoFilterModal = ({
  visible,
  onClose,
  onApply,
  calendarDates = [],
  onApplyDates,
  isOnline = true,
  initialFilters = null,
  // Opens the Reorder List page (drag the cards into an order); not given when
  // the role may not reorder, or for other days' results (no button then).
  onReorderPress,
  // The Work Orders list's search: its text now, and running it (searchFilterFunction).
  searchText = '',
  onSearchText,
}) => {
  const {width, height} = useWindowDimensions();
  // Sort chips show the sponsor's page names; the selected value and testIDs
  // keep the built-in text.
  const rt = useRenamedText();
  const themeColors = useThemeColors();
  const isLandscape = width > height;

  // The sheet's scroll, and where each dropdown section sits in it (onLayout):
  // a dropdown that opens scrolls up near the top, so its list is in view.
  const scrollRef = useRef(null);
  const sectionY = useRef({});
  const scrollSectionUp = key => {
    const y = sectionY.current[key];
    if (y != null) scrollRef.current?.scrollTo({y: Math.max(0, y - SECTION_SCROLL_GAP), animated: true});
  };
  // A sort no longer offered falls back to Date.
  const [selectedSort, setSelectedSort] = useState(
    SORT_OPTIONS.includes(initialFilters?.sort) ? initialFilters.sort : 'Date',
  );
  const [sortOrder, setSortOrder] = useState(initialFilters?.sortOrder || SORT_ORDERS.ASC);
  // The chosen chip again: swap ascending / descending. Another chip: choose
  // it, ascending.
  const onSortPress = item => {
    const order =
      item === selectedSort && sortOrder === SORT_ORDERS.ASC ? SORT_ORDERS.DESC : SORT_ORDERS.ASC;
    setSelectedSort(item);
    setSortOrder(order);
    // A chip with its own section (Status, Call Type) puts it first: back to the top to show it.
    if (SECTION_FOR_SORT[item] && item !== 'Date') scrollRef.current?.scrollTo({y: 0, animated: true});
  };
  // Status and Call Type (several each): the company's work order statuses and
  // call types, from the phone (as Create Work Order's lists).
  const [statusOptions, setStatusOptions] = useState([]);
  const [selectedStatuses, setSelectedStatuses] = useState(initialFilters?.statuses || []);
  const [callTypeOptions, setCallTypeOptions] = useState([]);
  const [selectedCallTypes, setSelectedCallTypes] = useState(initialFilters?.callTypes || []);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await loadAllDropdownData();
        if (alive) {
          setStatusOptions(filterStatusesByReferenceType(data?.allStatus || [], STATUS_REFERENCE_TYPES.WORK_ORDER));
          setCallTypeOptions(data?.allCallTypes || []);
        }
      } catch (error) {
        console.error('Filter statuses load error:', error);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  const order = sectionOrder(selectedSort);
  // The days picked in the calendar: as it opens, the list's days, or today
  // when it uses none.
  const [pickedDates, setPickedDates] = useState(() => initialPicks(calendarDates));
  const [applying, setApplying] = useState(false);
  // The list's search, in the sheet: starts on the list's text; Search runs it.
  const [search, setSearch] = useState(searchText || '');

  // The sheet's one Reset (beside Reorder): the usual sort (Date ascending),
  // today's date, no statuses / call types, an empty search - in the sheet only;
  // Search applies it, as for any change.
  const [calendarResetSignal, setCalendarResetSignal] = useState(0);
  // Reset was tapped: the calendar shows today again, which then means "no date filter".
  const [datesReset, setDatesReset] = useState(false);
  const onResetAll = () => {
    setSelectedSort('Date');
    setSortOrder(SORT_ORDERS.ASC);
    setCalendarResetSignal(n => n + 1);
    setDatesReset(true);
    setSelectedStatuses([]);
    setSelectedCallTypes([]);
    setSearch('');
  };

  // Search: the calendar's days (only when they changed, so an untouched
  // calendar doesn't ask the server again; a failure keeps the sheet open) and
  // the list's search; then the rest of the filters, and the sheet closes.
  // A second tap while the first Search is still running does nothing.
  const applyingRef = useRef(false);
  const handleApply = async () => {
    if (applyingRef.current) return;
    // Today, picked only because the calendar opens (or was Reset) on it, isn't a
    // date filter: after a Reset it clears the list's date filter; left as the
    // calendar opened, the list stays as it is.
    const todayOnly = sameDays(pickedDates, initialPicks([]));
    const dates = datesReset && todayOnly ? [] : [...pickedDates].sort();
    const unchanged = dates.length
      ? sameDays(dates, initialPicks(calendarDates))
      : !calendarDates?.length;
    // The list's search, when its text changed. Search and the date filter share
    // the list's results, so the one run last is what the list shows: a cleared
    // search runs first (back to the list, then the dates apply again); a new
    // search runs after the dates.
    const searchChanged = !!onSearchText && search.trim() !== String(searchText || '').trim();
    const searchCleared = searchChanged && !search.trim();
    const runSearch = async () => {
      try {
        await onSearchText(search);
      } catch (error) {
        console.error('Filter search apply error:', error);
      }
    };
    applyingRef.current = true;
    setApplying(true);
    try {
      if (searchCleared) await runSearch();
      if (onApplyDates && (!unchanged || (searchCleared && dates.length))) {
        try {
          await onApplyDates(dates);
        } catch (error) {
          console.error('Filter dates apply error:', error);
          return;
        }
      }
      if (searchChanged && !searchCleared) await runSearch();
    } finally {
      applyingRef.current = false;
      setApplying(false);
    }
    onApply?.({
      sort: selectedSort,
      sortOrder,
      search,
      // The statuses and call types picked (their codes, and the rows).
      status: selectedStatuses.map(item => item?.status),
      statuses: selectedStatuses,
      callTypes: selectedCallTypes,
      callTypeCodes: selectedCallTypes.map(item => item?.call_type_code),
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[
            styles.sheetContainer,
            {
              maxHeight: isLandscape ? '95%' : '88%',
              width: '100%',
            },
          ]}>
          {/* HEADER: the bar is the sheet's top edge (same corners as the
              sheet), with the header's own (circled) close icon, as the app's
              other sheets; the drag handle is drawn on it below. */}
          <ModalHeader
            title="Filters"
            onClose={onClose}
            closeTestID={work_order_test_ids.work_order_list_filter_close}
            inset={{top: scale(8), horizontal: scale(10)}}
            radius={16}
            style={styles.modalHeaderBar}
          />
          <View
            pointerEvents="none"
            style={[styles.dragHandle, {backgroundColor: themeColors.headerText}]}
          />

          <ScrollView
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{paddingBottom: scale(20)}}>
            {/* Sort by, with Reorder | Reset at the other end */}
            <View style={styles.sortTitleRow}>
              <Text style={styles.sectionTitle}>Sort by</Text>
              {/* Reorder | Reset, side by side (Reorder only when allowed). */}
              <View style={styles.sortActions}>
                {!!onReorderPress && (
                  <>
                    <Pressable
                      testID={work_order_test_ids.work_order_list_reorder_button}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.work_order_list_reorder_button}
                      accessibilityRole="button"
                      hitSlop={8}
                      style={styles.sortAction}
                      onPress={() => {
                        onClose?.();
                        onReorderPress();
                      }}>
                      <SortListIcon width={scale(20)} height={scale(20)} />
                      <Text style={styles.reorderText}>{REORDER_LABEL}</Text>
                    </Pressable>
                    <Text style={styles.sortActionsDivider}>|</Text>
                  </>
                )}
                {/* The sheet's one Reset: sort, dates, statuses, call types and search. */}
                <Pressable
                  testID={work_order_test_ids.work_order_list_filter_reset}
                  accessible={true}
                  accessibilityLabel={work_order_test_ids.work_order_list_filter_reset}
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={onResetAll}
                  style={styles.sortAction}>
                  <Icon name="refresh" size={scale(16)} color={Colors.black3} />
                  <Text style={styles.reorderText}>{SORT_RESET_LABEL}</Text>
                </Pressable>
              </View>
            </View>
            <View style={styles.chipRow}>
              {SORT_OPTIONS.map(item => {
                const chosen = selectedSort === item;
                return (
                  <Pressable
                    key={item}
                    testID={work_order_test_ids.work_order_list_filter_sort_option(item)}
                    accessible={true}
                    accessibilityLabel={work_order_test_ids.work_order_list_filter_sort_option(item)}
                    accessibilityState={{selected: chosen}}
                    accessibilityHint={chosen ? SORT_ORDER_LABELS[sortOrder] : undefined}
                    onPress={() => onSortPress(item)}
                    style={[styles.chip, styles.chipWithArrow, chosen && styles.chipActive]}>
                    {/* One line: shrinks a little rather than wrap the row. */}
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit={true}
                      minimumFontScale={0.75}
                      style={[styles.chipText, chosen && styles.chipTextActive]}>
                      {rt(item)}
                    </Text>
                    {/* The chosen chip's direction; tap the chip again to swap it. */}
                    {chosen && (
                      <SortDirectionIcon
                        testID={work_order_test_ids.work_order_list_filter_sort_direction}
                        width={scale(16)}
                        height={scale(16)}
                        color={Colors.white}
                        style={sortOrder === SORT_ORDERS.DESC ? styles.sortIconFlipped : undefined}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>

            {/* The Work Orders list's search, above the calendar and Status;
                drawn as the list's own search box (WoListSearchHeader). */}
            <Search
              value={search}
              onChangeText={setSearch}
              placeholder={Strings.SEARCH}
              borderWidth={1}
              borderColor={Colors.gray4}
              borderBottomWidth={4}
              borderBottomColor={Colors.shadowColor}
              backgroundColor={Colors.white}
              inputStyle={styles.sheetSearchInput}
              containerStyle={styles.sheetSearch}
              isIconVisible={true}
              automationTestId={work_order_test_ids.work_order_list_filter_search_input}
            />
            {/* Date, Status and Call Type, one below the other; the chosen
                Sort by chip's section first. */}
            {order.map(key => {
              if (key === SECTIONS.DATE) {
                return (
                  <View key={key} style={styles.dateSection}>
                    <WoDateCalendar
                      initialDates={calendarDates}
                      onChange={setPickedDates}
                      resetSignal={calendarResetSignal}
                    />
                    {!isOnline && <Text style={styles.calendarNote}>{OFFLINE_NOTE}</Text>}
                  </View>
                );
              }
              const isStatus = key === SECTIONS.STATUS;
              return (
                <View
                  key={key}
                  testID={
                    isStatus
                      ? work_order_test_ids.work_order_list_filter_status_dropdown
                      : work_order_test_ids.work_order_list_filter_call_types_dropdown
                  }
                  onLayout={e => {
                    sectionY.current[key] = e.nativeEvent.layout.y;
                  }}
                  style={styles.dropdownSection}>
                  <MultiSelectDropDown
                    isLabelRequired={true}
                    data={isStatus ? statusOptions : callTypeOptions}
                    dropDownLabel={isStatus ? STATUS_LABELS.LABEL : CALL_TYPE_LABELS.LABEL}
                    dropdownIdLabel={isStatus ? 'status_id' : 'call_type_id'}
                    dropdownNameLabel={isStatus ? 'status' : 'call_type_code'}
                    dropDownDescription={isStatus ? undefined : 'call_type_name'}
                    value={isStatus ? selectedStatuses : selectedCallTypes}
                    placeholder={isStatus ? STATUS_LABELS.PLACEHOLDER : CALL_TYPE_LABELS.PLACEHOLDER}
                    activeDropdownId={activeDropdownId}
                    setActiveDropdownId={setActiveDropdownId}
                    // Opened: scroll this section up near the top of the sheet.
                    onDropDownActive={label => {
                      if (label) scrollSectionUp(key);
                    }}
                    onItemSelect={items => (isStatus ? setSelectedStatuses : setSelectedCallTypes)(items || [])}
                    // No Save / Cancel in the list: each tick is kept at once
                    // and the picked ones show in the field.
                    hideActions={true}
                    // The sheet scrolls too: the list scrolls within its own height,
                    // so the last items aren't cut off.
                    nestedScroll={true}
                    // A small gap between the field and its open list.
                    listStyle={styles.openList}
                    pointerEvents={false}
                    openAbove={false}
                    isDisabled={false}
                    preferancesVisibilty={true}
                  />
                </View>
              );
            })}
          </ScrollView>

          {/* Search: the app's button (full width in its group); applies the
              calendar's days and the search, then the other filters. */}
          <DynamicButtonGroup style={styles.applyRow}>
            <DynamicButton
              testID={work_order_test_ids.work_order_list_filter_apply}
              title={SEARCH_LABEL}
              Icon={SearchButtonIcon}
              onPress={handleApply}
              loading={applying}
            />
          </DynamicButtonGroup>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

export default React.memo(WoFilterModal);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalHeaderBar: {
    marginBottom: scale(4),
    // Room above the title for the drag handle.
    paddingTop: scale(14),
  },
  // Sits on the header bar, in its text colour (set inline).
  dragHandle: {
    position: 'absolute',
    top: scale(6),
    left: '50%',
    marginLeft: -20,
    width: 40,
    height: 4,
    borderRadius: 2,
    opacity: 0.6,
  },
  sheetContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: scale(10),
    paddingTop: scale(8),
  },
  // "Sort by" with Reorder | Reset at the other end.
  sortTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // The list's search box in the sheet: full width, a gap above the calendar.
  sheetSearch: {
    width: '100%',
    marginTop: scale(12),
    marginBottom: scale(2),
  },
  // As the list's search box (WoListSearchHeader.searchInputStyle).
  sheetSearchInput: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  // Reorder | Reset, at the end of the "Sort by" heading (level with its text).
  sortActions: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: scale(8),
    marginTop: scale(4),
    marginBottom: scale(8),
  },
  sortAction: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: scale(4),
  },
  sortActionsDivider: {
    fontSize: scale(14),
    color: Colors.gray4,
  },
  reorderText: {
    fontSize: scale(12),
    color: Colors.black3,
    textDecorationLine: 'underline',
  },
  // "Sort by": close under the header.
  sectionTitle: {
    marginTop: scale(4),
    marginBottom: scale(8),
    fontSize: scale(14),
    fontWeight: '600',
    color: Colors.black3,
  },
  // All the Sort by chips on one row (no wrapping to a second line).
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: scale(6),
  },
  // Descending: the sort icon turned over.
  sortIconFlipped: {
    transform: [{rotate: '180deg'}],
  },
  chip: {
    paddingVertical: scale(6),
    paddingHorizontal: scale(9),
    // Gives up width (the label shrinks) when the row is tight.
    flexShrink: 1,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.gray4,
  },
  chipActive: {
    backgroundColor: Colors.blue7,
    borderColor: Colors.blue7,
  },
  // The label with the chosen chip's direction arrow beside it.
  chipWithArrow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: scale(4),
  },
  chipText: {
    fontSize: scale(12),
    color: Colors.black3,
  },
  chipTextActive: {
    color: Colors.white,
  },
  // Gaps between the sheet's sections (search, calendar, Status, Call Type),
  // about the same whatever the chip order: the calendar card's own spacing.md
  // above it; the dropdown's label and its 4 on top of dropdownSection.
  dateSection: {
    marginTop: 0,
  },
  dropdownSection: {
    marginTop: theme.spacing.sm,
  },
  // The open Status / Call Type list: just a gap below the field.
  openList: {
    marginTop: theme.spacing.xs,
  },
  calendarNote: {
    color: Colors.searchColor,
    fontSize: scale(11),
    marginTop: scale(4),
  },
  // The Search button's row (DynamicButtonGroup: the button takes all of it).
  applyRow: {
    marginTop: scale(12),
    marginBottom: scale(8),
  },
});
