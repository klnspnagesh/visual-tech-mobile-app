import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  PixelRatio,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  // OLD: TextInput (hand-built search box)
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import ArrowIcon from '../../assets/Images/arrow.svg';
// OLD: header filter button removed; filters are always shown.
// import FilterIcon from '../../assets/Images/Filter.svg';
import ModalHeader from '../../components/molecules/ModalHeader';
import EmptyListView from '../../components/molecules/EmptyListView';
// OLD: import InputPlaceholder, {showsPlaceholderOverlay} from '../../components/atoms/InputPlaceholder';
import Search from '../workorder/search/Search';
import {theme, Surface, useThemeColors} from '../../theme';
import {applyLimit, ScaleLimit, HEADER_SCALE_LIMIT, useLimitedIconScale} from '../../theme/ScaleLimit';
import Colors from '../../utils/Colors';
import {all_logs_test_ids} from '../../utils/AutomationTestId';
import Strings from '../../utils/Strings';
import {useLoginDetailsStore} from '../../store/globalStore';
import {moderateScale, scale} from '../../utils/Responsive';
import {useRolePermission, useRolePermissionsReady} from '../../utils/rolePermissions';
import {getActivityLog, getActivityLogFilters} from '../../services/ActivityLogService';
import {isInvertedRange, rangeParams} from './activityLogRange';
import {ACTIVITY_LOG} from './activityLogStrings';
import {recordLogParams, rowMatchesRecord} from './recordLogParams';

// All Logs: mobile version of web's Settings > Logs. Every change people in
// this sponsor made, newest first - who changed what, on which record, and
// when. Read through VTAPI, which scopes it to the logged-in sponsor and
// enforces settings.logs.activityLog; the same key hides the drawer row and
// this screen's content. Web pages through a table; here the list loads the
// next page as it is scrolled.

export const ALL_LOGS_PERMISSION = 'settings.logs.activityLog.details';

const RANGE_OPTIONS = [
  {value: '24h', label: ACTIVITY_LOG.RANGE_24H},
  {value: '7d', label: ACTIVITY_LOG.RANGE_7D},
  {value: '30d', label: ACTIVITY_LOG.RANGE_30D},
  {value: 'custom', label: ACTIVITY_LOG.RANGE_CUSTOM},
];

const SEARCH_DEBOUNCE_MS = 300;
const PAGE_SIZE = 25;

// Designed width of the header's side slots (back arrow / filter icon), as on
// Survey Forms.
const HEADER_SIDE_WIDTH = 40;

const RECORD_ID_KEYS = {
  customer: 'customer_id',
  work_order: 'work_order_id',
  equipment: 'equipment_id',
  estimate: 'estimate_id',
  contact: 'contact_id',
};

// The record's name, else "<Type> #<id>". Rows written before record_type
// existed are customer rows.
const recordLabel = row => {
  if (row?.subject) return row.subject;
  const type = row?.record_type || (row?.customer_id ? 'customer' : '');
  const id = row?.[RECORD_ID_KEYS[type]];
  return id ? `${ACTIVITY_LOG.RECORD_FALLBACK[type]}${id}` : '';
};

const optionLabel = (options, value) =>
  options.find(o => o.value === value)?.label ?? options[0]?.label;

// A filter that differs from its default is drawn in the tenant's tertiary
// (the "active" colour); a default one sits on the body like any card.
const FilterChip = ({testID, title, label, active, onPress}) => {
  const themeColors = useThemeColors();
  const ink = active ? themeColors.tertiaryText : Colors.black3;
  const content = (
    <>
      {/* OLD: numberOfLines={1} only - a third of the row cut "Type of change" short. */}
      <Text
        style={[styles.chipTitle, {color: ink}]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}>
        {title}
      </Text>
      <Text
        style={[styles.chipValue, {color: ink}]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}>
        {label}
      </Text>
      <Icon name="chevron-down" size={theme.iconSize.xs} color={ink} style={styles.noShrink} />
    </>
  );
  return (
    <Pressable
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
      onPress={onPress}
      style={[
        styles.chip,
        active && {backgroundColor: themeColors.tertiary, borderColor: themeColors.tertiary},
      ]}>
      {active ? (
        <Surface color={themeColors.tertiary}>
          <View style={styles.chipInner}>{content}</View>
        </Surface>
      ) : (
        <View style={styles.chipInner}>{content}</View>
      )}
    </Pressable>
  );
};

// One-of-many list for a filter, opened from its chip.
const OptionPicker = ({picker, onSelect, onClose}) => {
  const themeColors = useThemeColors();
  return (
    <Modal visible={!!picker} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.pickerRoot}>
        <Pressable
          testID={all_logs_test_ids.picker_backdrop}
          accessible={true}
          accessibilityLabel={all_logs_test_ids.picker_backdrop}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={styles.pickerCard}>
          <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
            <ModalHeader title={picker?.title} radius={theme.radius.lg} onClose={onClose} />
          </ScaleLimit>
          <ScrollView>
            {(picker?.options || []).map(option => {
              const selected = option.value === picker?.value;
              const id = `${all_logs_test_ids.picker_option}_${option.value || 'all'}`;
              const label = (
                <Text
                  style={[
                    styles.optionText,
                    selected && {color: themeColors.tertiaryText, fontFamily: theme.fontFamily.bold},
                  ]}>
                  {option.label}
                </Text>
              );
              return (
                <Pressable
                  key={id}
                  testID={id}
                  accessible={true}
                  accessibilityLabel={id}
                  onPress={() => onSelect(option.value)}
                  style={[styles.optionRow, selected && {backgroundColor: themeColors.tertiary}]}>
                  {selected ? <Surface color={themeColors.tertiary}>{label}</Surface> : label}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// Exported for the Logs section on details pages (RecordLogsSection).
export const LogRow = React.memo(({row}) => {
  const [expanded, setExpanded] = useState(false);
  const record = recordLabel(row);
  return (
    <Pressable
      testID={all_logs_test_ids.row}
      accessible={true}
      accessibilityLabel={all_logs_test_ids.row}
      onPress={() => setExpanded(v => !v)}
      style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={styles.action} numberOfLines={2}>
          {row.action}
        </Text>
        <Text style={styles.date}>{moment(row.date).format('DD MMM YYYY hh:mm:ss A')}</Text>
      </View>
      <View style={styles.metaRow}>
        <Icon name="person-outline" size={theme.iconSize.xs} color={Colors.gray2} style={styles.noShrink} />
        <Text style={styles.meta} numberOfLines={1} ellipsizeMode="tail">
          {row.author}
        </Text>
      </View>
      {record ? (
        <View style={styles.metaRow}>
          <Icon name="document-text-outline" size={theme.iconSize.xs} color={Colors.gray2} style={styles.noShrink} />
          <Text style={styles.meta} numberOfLines={1} ellipsizeMode="tail">
            {`${ACTIVITY_LOG.RECORD}: ${record}`}
          </Text>
        </View>
      ) : null}
      {row.details ? (
        <Text style={styles.details} numberOfLines={expanded ? undefined : 3} ellipsizeMode="tail">
          {row.details}
        </Text>
      ) : null}
    </Pressable>
  );
});

// route.params {recordType, recordId}: opened from a details page's Logs arrow,
// so the list shows that one record's changes - by anyone, from the start of
// the log (Custom range with no dates) - instead of my last 24 hours.
const AllLogsScreen = ({navigation, route}) => {
  const themeColors = useThemeColors();
  const permissionsReady = useRolePermissionsReady();
  const canView = useRolePermission(ALL_LOGS_PERMISSION);

  const recordType = route?.params?.recordType;
  const recordId = route?.params?.recordId;
  // {record_type, record_id, ...} for VTAPI, or null for the whole log.
  const record = useMemo(() => recordLogParams(recordType, recordId), [recordType, recordId]);

  // OLD: const [preset, setPreset] = useState('24h');
  const [preset, setPreset] = useState(() => (record ? 'custom' : '24h'));
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  // The User filter opens on the logged-in user every time. Ids are kept as
  // strings so the stored login id and the actors' ids compare equal.
  const loginUserId = useLoginDetailsStore(state => state?.[Strings.USER_ID]);
  const loginTechId = useLoginDetailsStore(state => state?.[Strings.TECH_ID]);
  const loginUserName = useLoginDetailsStore(state => state?.[Strings.TECH_NAME]);
  const loginUserIdStr = loginUserId ? String(loginUserId) : '';
  // OLD: set to the logged-in user by an effect once the filters loaded, so the
  // first request went out as "All users" and a second followed for me.
  // const [userId, setUserId] = useState('');
  // const userPickedRef = useRef(false);
  // The User filter's pick; null until one is made, so the default applies.
  const [pickedUserId, setPickedUserId] = useState(null);
  const [eventKey, setEventKey] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const [filters, setFilters] = useState({actors: [], event_types: []});
  // The list waits for the filters, so its first request already uses the
  // logged-in user's id as the log knows it.
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  // Narrowed to a record: whether every row VTAPI sent so far was that
  // record's. When some were dropped, VTAPI's total counted them too.
  const [allRowsMatched, setAllRowsMatched] = useState(true);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [picker, setPicker] = useState(null); // {key, title, options, value}
  const [datePicker, setDatePicker] = useState(null); // 'from' | 'to'
  // OLD: the range / user / change-type filters sat behind the header's filter icon.
  // const [showFilters, setShowFilters] = useState(false);
  // Filters are always shown under the intro; the header has no filter button.
  const showFilters = true;
  // OLD: const filtersActive = preset !== '24h' || !!userId || !!eventKey;
  // (now declared below myUserId)

  // The header bar follows the icon setting only up to HEADER_SCALE_LIMIT, so
  // its side slots grow with the (limited) icons and never squeeze them.
  const barIconScale = applyLimit(useLimitedIconScale(), HEADER_SCALE_LIMIT);
  const sideWidth = Math.max(
    HEADER_SIDE_WIDTH,
    PixelRatio.roundToNearestPixel(HEADER_SIDE_WIDTH * barIconScale),
  );
  // Only the newest request may write state; a filter change makes older ones stale.
  const requestRef = useRef(0);

  const inverted = preset === 'custom' && isInvertedRange({customFrom, customTo});

  useEffect(() => {
    if (!canView) return undefined;
    let cancelled = false;
    getActivityLogFilters()
      .then(data => {
        if (!cancelled && data) setFilters(data);
      })
      // The list request reports the same failure; the filters just stay empty.
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setFiltersLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [canView]);

  // The logged-in user as the log lists them: by login user id, else tech id,
  // else name - the log's actor id is not guaranteed to be the login user_id.
  const myUserId = useMemo(() => {
    const actors = filters.actors || [];
    const ids = [loginUserIdStr, loginTechId ? String(loginTechId) : ''].filter(Boolean);
    const name = (loginUserName || '').trim().toLowerCase();
    const me =
      actors.find(a => ids.includes(String(a.user_id))) ||
      (name ? actors.find(a => (a.name || '').trim().toLowerCase() === name) : undefined);
    return me ? String(me.user_id) : loginUserIdStr;
  }, [filters.actors, loginUserIdStr, loginTechId, loginUserName]);

  // OLD: applied the default a render late, after the list had already asked.
  // useEffect(() => {
  //   if (filtersLoaded && !userPickedRef.current) setUserId(myUserId);
  // }, [filtersLoaded, myUserId]);
  // Until a pick: everyone on a record's log, else the logged-in user. The list
  // waits for filtersLoaded, so its first request already has this.
  const userId = pickedUserId ?? (record ? '' : myUserId);

  // The User filter's default is the logged-in user, so only another pick counts as active.
  // OLD: both only fed the header filter button's dot, which is gone.
  // const userFilterActive = filtersLoaded && userId !== myUserId;
  // const filtersActive = preset !== '24h' || userFilterActive || !!eventKey;

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(
    async pageNo => {
      const requestId = ++requestRef.current;
      setError('');
      try {
        const data = await getActivityLog({
          ...rangeParams(preset, {customFrom, customTo}),
          record_type: record?.record_type,
          record_id: record?.record_id,
          user_id: userId || undefined,
          event_key: eventKey || undefined,
          search: search || undefined,
          page: pageNo,
          page_size: PAGE_SIZE,
        });
        if (requestId !== requestRef.current) return;
        // OLD: const next = data?.items || [];
        const received = data?.items || [];
        // As on the details page: never show another record's row.
        const next = record
          ? received.filter(row => rowMatchesRecord(row, recordType, recordId))
          : received;
        const matched = next.length === received.length;
        setItems(prev => (pageNo === 1 ? next : [...prev, ...next]));
        setTotal(data?.total || 0);
        setAllRowsMatched(prev => (pageNo === 1 ? matched : prev && matched));
        setPage(pageNo);
      } catch (err) {
        if (requestId !== requestRef.current) return;
        if (pageNo === 1) {
          setItems([]);
          setTotal(0);
        }
        setError(err.message);
      } finally {
        if (requestId === requestRef.current) {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    // record follows recordType / recordId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [preset, customFrom, customTo, userId, eventKey, search, recordType, recordId],
  );

  // Any filter change starts over at page 1.
  useEffect(() => {
    // OLD: if (!canView) return;
    if (!canView || !filtersLoaded) return;
    if (inverted) {
      requestRef.current += 1;
      setItems([]);
      setTotal(0);
      setLoading(false);
      // The request these were waiting on is now stale, and its finally won't
      // clear them.
      setLoadingMore(false);
      setRefreshing(false);
      return;
    }
    setLoading(true);
    load(1);
  }, [load, inverted, canView, filtersLoaded]);

  const handleRefresh = () => {
    if (inverted) return;
    setRefreshing(true);
    load(1);
  };

  const handleEndReached = () => {
    // OLD: ... || items.length >= total - rows dropped as another record's
    // never count towards the total, so a record's list kept asking.
    if (loading || loadingMore || refreshing || error || page * PAGE_SIZE >= total) return;
    setLoadingMore(true);
    load(page + 1);
  };

  // OLD: actors mapped as-is ({value: a.user_id, label: a.name}).
  // The logged-in user is always listed (first after "All users"), even before
  // the filters load or when they have no changes in the log yet.
  const userOptions = useMemo(() => {
    const actors = (filters.actors || []).map(a => ({value: String(a.user_id), label: a.name}));
    if (myUserId && !actors.some(a => a.value === myUserId)) {
      actors.unshift({value: myUserId, label: loginUserName || myUserId});
    }
    return [{value: '', label: ACTIVITY_LOG.ALL_USERS}, ...actors];
  }, [filters.actors, myUserId, loginUserName]);
  const actionOptions = useMemo(
    () => [
      {value: '', label: ACTIVITY_LOG.ALL_ACTIONS},
      ...(filters.event_types || []).map(t => ({value: t.event_key, label: t.action})),
    ],
    [filters.event_types],
  );

  const handlePickerSelect = value => {
    if (picker?.key === 'range') setPreset(value || '24h');
    // OLD: userPickedRef.current = true; setUserId(value || '');
    if (picker?.key === 'user') setPickedUserId(value || '');
    if (picker?.key === 'action') setEventKey(value || '');
    setPicker(null);
  };

  const handleDateConfirm = date => {
    const value = moment(date).format('YYYY-MM-DD');
    if (datePicker === 'from') setCustomFrom(value);
    if (datePicker === 'to') setCustomTo(value);
    setDatePicker(null);
  };

  const dateValue = value => (value ? moment(value, 'YYYY-MM-DD').format('MM/DD/YYYY') : ACTIVITY_LOG.PICK_DATE);
  const pickerDate = datePicker === 'from' ? customFrom : customTo;

  // OLD: placeholder overlay for the hand-built search box; Search does this itself.
  // const searchOverlay = showsPlaceholderOverlay({
  //   placeholder: ACTIVITY_LOG.SEARCH_PLACEHOLDER,
  //   isEmpty: searchInput === '',
  //   multiline: false,
  // });

  // An element, not a component: the search input keeps focus across renders.
  const listHeader = (
    <View style={styles.filters}>
      <Text style={styles.intro}>{ACTIVITY_LOG.INTRO}</Text>
      {record ? (
        <Text testID={all_logs_test_ids.record_text} style={styles.recordText} numberOfLines={1}>
          {`${ACTIVITY_LOG.RECORD}: ${ACTIVITY_LOG.RECORD_FALLBACK[record.record_type]}${record.record_id}`}
        </Text>
      ) : null}
      {showFilters && (
        <View style={styles.chipRow}>
          <FilterChip
            testID={all_logs_test_ids.range_chip}
            title={ACTIVITY_LOG.RANGE}
            label={optionLabel(RANGE_OPTIONS, preset)}
            // A time range always narrows the list (24 hours included), so it is always coloured.
            // OLD: active={preset !== '24h'}
            active={true}
            onPress={() =>
              setPicker({key: 'range', title: ACTIVITY_LOG.RANGE, options: RANGE_OPTIONS, value: preset})
            }
          />
          <FilterChip
            testID={all_logs_test_ids.user_chip}
            title={ACTIVITY_LOG.USER}
            label={optionLabel(userOptions, userId)}
            // A chosen user (the logged-in one by default) is coloured; "All users" is not.
            // OLD: active={userFilterActive}
            active={!!userId}
            onPress={() =>
              setPicker({key: 'user', title: ACTIVITY_LOG.USER, options: userOptions, value: userId})
            }
          />
          <FilterChip
            testID={all_logs_test_ids.action_chip}
            title={ACTIVITY_LOG.ACTION}
            label={optionLabel(actionOptions, eventKey)}
            // Always coloured, "All changes" included, to match the other filters.
            // OLD: active={!!eventKey}
            active={true}
            onPress={() =>
              setPicker({key: 'action', title: ACTIVITY_LOG.ACTION, options: actionOptions, value: eventKey})
            }
          />
        </View>
      )}

      {showFilters && preset === 'custom' && (
        <View style={styles.chipRow}>
          <FilterChip
            testID={all_logs_test_ids.from_date}
            title={ACTIVITY_LOG.FROM}
            label={dateValue(customFrom)}
            active={!!customFrom}
            onPress={() => setDatePicker('from')}
          />
          <FilterChip
            testID={all_logs_test_ids.to_date}
            title={ACTIVITY_LOG.TO}
            label={dateValue(customTo)}
            active={!!customTo}
            onPress={() => setDatePicker('to')}
          />
        </View>
      )}

      {/* Replaced by the app's shared Search bar below (as on the work order list).
      <View style={styles.searchBox}>
        <Icon name="search" size={theme.iconSize.xs} color={Colors.gray3} style={styles.noShrink} />
        <View style={styles.searchField}>
          <TextInput
            testID={all_logs_test_ids.search_input}
            accessible={true}
            accessibilityLabel={all_logs_test_ids.search_input}
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder={searchOverlay ? undefined : ACTIVITY_LOG.SEARCH_PLACEHOLDER}
            placeholderTextColor={Colors.gray3}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {searchOverlay && (
            <InputPlaceholder
              text={ACTIVITY_LOG.SEARCH_PLACEHOLDER}
              style={styles.searchInput}
              color={Colors.gray3}
            />
          )}
        </View>
      </View>
      */}
      <Search
        onChangeText={setSearchInput}
        placeholder={ACTIVITY_LOG.SEARCH_PLACEHOLDER}
        value={searchInput}
        borderWidth={1}
        borderColor={Colors.gray4}
        elevation={5}
        backgroundColor={Colors.white}
        inputStyle={styles.searchInput}
        containerStyle={styles.searchBar}
        borderBottomWidth={4}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
        automationTestId={all_logs_test_ids.search_input}
      />

      {inverted || error ? (
        <Text testID={all_logs_test_ids.error_text} style={styles.error}>
          {inverted ? ACTIVITY_LOG.INVERTED : error}
        </Text>
      ) : null}

      {/* OLD: {!loading && total > 0 ? ( - with rows dropped, VTAPI's total isn't this record's. */}
      {!loading && total > 0 && allRowsMatched ? (
        <Text testID={all_logs_test_ids.total_text} style={styles.total}>
          {ACTIVITY_LOG.SHOWING(items.length, total)}
        </Text>
      ) : null}
    </View>
  );

  const renderBody = () => {
    if (!permissionsReady) {
      return <ActivityIndicator style={styles.spinner} color={Colors.blue7} />;
    }
    if (!canView) {
      return <EmptyListView message={ACTIVITY_LOG.NO_ACCESS} testID={all_logs_test_ids.empty} style={styles.empty} />;
    }
    // The filters and search bar stay above the list, so they don't scroll away
    // with the rows.
    return (
      <>
      <View style={styles.stickyHeader}>{listHeader}</View>
      <FlatList
        testID={all_logs_test_ids.list}
        data={items}
        keyExtractor={(row, index) => String(row?.log_no ?? index)}
        renderItem={({item}) => <LogRow row={item} />}
        // OLD: ListHeaderComponent={listHeader} - the search bar scrolled off with the rows.
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={styles.spinner} color={Colors.blue7} />
          ) : (
            <EmptyListView message={ACTIVITY_LOG.EMPTY} testID={all_logs_test_ids.empty} style={styles.empty} />
          )
        }
        ListFooterComponent={
          loadingMore ? <ActivityIndicator style={styles.spinner} color={Colors.blue7} /> : null
        }
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
      />
      </>
    );
  };

  return (
    // SafeAreaView is not a body-colour wrapper: painted here, or a dark body
    // shows a white screen.
    <SafeAreaView style={[styles.screen, {backgroundColor: themeColors.body}]} edges={['bottom']}>
      {/* Replaced by the app's standard screen header below.
      <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
        <ModalHeader
          title={ACTIVITY_LOG.TITLE}
          titleTestID={all_logs_test_ids.header_title}
          left={
            <Pressable
              testID={all_logs_test_ids.back_button}
              accessible={true}
              accessibilityLabel={all_logs_test_ids.back_button}
              hitSlop={styles.hitSlop}
              onPress={() => navigation.goBack()}>
              <Icon name="arrow-back" size={theme.iconSize.base} color={Colors.modalHeaderText} />
            </Pressable>
          }
        />
      </ScaleLimit>
      */}
      <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
        <View style={styles.header}>
          <View style={[styles.headerSide, {width: sideWidth}]}>
            <Pressable
              testID={all_logs_test_ids.back_button}
              accessible={true}
              accessibilityLabel={all_logs_test_ids.back_button}
              accessibilityRole="button"
              hitSlop={styles.hitSlop}
              onPress={() => navigation.goBack()}
              style={[styles.headerButton, {width: sideWidth}]}>
              <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
            </Pressable>
          </View>
          <View style={styles.headerTitleWrap}>
            <Text
              testID={all_logs_test_ids.header_title}
              style={styles.headerTitle}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}>
              {ACTIVITY_LOG.TITLE}
            </Text>
          </View>
          {/* Empty right slot, the same width as the back button's, keeps the title centred. */}
          <View style={[styles.headerSide, {width: sideWidth}]}>
            {/* OLD: filter button that showed / hid the filters - they are always shown now.
            {permissionsReady && canView ? (
              <Pressable
                testID={all_logs_test_ids.filter_button}
                accessible={true}
                accessibilityLabel={all_logs_test_ids.filter_button}
                accessibilityRole="button"
                accessibilityState={{expanded: showFilters}}
                hitSlop={styles.hitSlop}
                onPress={() => setShowFilters(v => !v)}
                style={[styles.headerButton, {width: sideWidth}]}>
                <FilterIcon width={theme.iconSize.base} height={theme.iconSize.base} color={Colors.black3} />
                {filtersActive && <View style={styles.filterDot} />}
              </Pressable>
            ) : null} */}
          </View>
        </View>
      </ScaleLimit>
      <View style={styles.headerLine} />

      {renderBody()}

      {/* OLD: always mounted, toggling visible - on Android the Modal never
          presented. Mounted only while open, as the app's other modals are.
      <OptionPicker picker={picker} onSelect={handlePickerSelect} onClose={() => setPicker(null)} /> */}
      {!!picker && (
        <OptionPicker picker={picker} onSelect={handlePickerSelect} onClose={() => setPicker(null)} />
      )}
      <DateTimePickerModal
        isVisible={!!datePicker}
        mode="date"
        date={pickerDate ? moment(pickerDate, 'YYYY-MM-DD').toDate() : new Date()}
        maximumDate={new Date()}
        onConfirm={handleDateConfirm}
        onCancel={() => setDatePicker(null)}
      />
    </SafeAreaView>
  );
};

export default AllLogsScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    backgroundColor: Colors.white,
  },
  headerSide: {
    width: HEADER_SIDE_WIDTH,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    width: HEADER_SIDE_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: theme.fontSize.base,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  },
  headerLine: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
  },
  filterDot: {
    position: 'absolute',
    top: 0,
    right: scale(6),
    width: scale(8),
    height: scale(8),
    borderRadius: scale(4),
    backgroundColor: Colors.blue7,
  },
  // Same side padding as the list below it.
  stickyHeader: {
    paddingHorizontal: moderateScale(12),
  },
  list: {
    paddingHorizontal: moderateScale(12),
    paddingBottom: moderateScale(16),
    flexGrow: 1,
  },
  filters: {
    paddingTop: moderateScale(10),
    gap: moderateScale(8),
  },
  intro: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
  },
  recordText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  // OLD: flexWrap: 'wrap' with chip minWidth '30%' - each chip sized to its text,
  // so Time range / User / Type of change stacked one per line.
  // Side by side, equal widths, one line.
  chipRow: {
    flexDirection: 'row',
    gap: moderateScale(8),
  },
  chip: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: moderateScale(48),
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: theme.radius.base,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  chipInner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    // OLD: paddingHorizontal: scale(8) - less, now that each chip is a third of the row.
    paddingHorizontal: scale(6),
    paddingVertical: scale(6),
    columnGap: moderateScale(4),
  },
  chipTitle: {
    width: '100%',
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
  },
  chipValue: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: moderateScale(44),
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: theme.radius.base,
    backgroundColor: Colors.white,
    paddingHorizontal: scale(8),
    gap: moderateScale(6),
  },
  searchField: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  // OLD: input style for the hand-built search box.
  // searchInput: {
  //   fontFamily: theme.fontFamily.regular,
  //   fontSize: theme.fontSize.sm,
  //   color: Colors.black3,
  //   paddingVertical: scale(6),
  // },
  // As the work order list's search bar: no fixed height or Android font
  // padding, so the text centres in the box.
  searchInput: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  // Full width of the list, not Search's default width.
  searchBar: {
    width: undefined,
    alignSelf: 'stretch',
  },
  error: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.errorText,
  },
  total: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
  },
  card: {
    marginTop: moderateScale(8),
    padding: scale(10),
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: theme.radius.base,
    backgroundColor: Colors.white,
    gap: moderateScale(4),
  },
  cardTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: moderateScale(8),
  },
  action: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  date: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: moderateScale(6),
  },
  meta: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
  },
  details: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black2,
  },
  empty: {
    paddingVertical: moderateScale(32),
  },
  spinner: {
    paddingVertical: moderateScale(24),
  },
  noShrink: {
    flexShrink: 0,
  },
  pickerRoot: {
    flex: 1,
    justifyContent: 'center',
    padding: moderateScale(24),
    backgroundColor: Colors.modalbgColor,
  },
  pickerCard: {
    maxHeight: '70%',
    borderRadius: theme.radius.lg,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  optionRow: {
    minHeight: moderateScale(44),
    justifyContent: 'center',
    paddingHorizontal: scale(14),
    paddingVertical: scale(10),
    borderTopWidth: 1,
    borderTopColor: Colors.gray5,
    backgroundColor: Colors.white,
  },
  optionText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  hitSlop: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },
});
