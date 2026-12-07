import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {Collapse, CollapseHeader, CollapseBody} from 'accordion-collapse-react-native';
import {useNavigation} from '@react-navigation/native';
// OLD: import Icon from 'react-native-vector-icons/Ionicons'; (header list icon and chevron)
import Icon from 'react-native-vector-icons/Ionicons';
// OLD: import LogsIcon from '../../assets/Images/logs.svg';
import LogsIcon from './LogsIcon';
import AddIconSvg from '../../assets/Images/AddIcon.svg';
import EmptyListView from '../../components/molecules/EmptyListView';
import useIsConnected from '../../components/atoms/useIsConnected';
import {useFontSize} from '../../components/FontSizeContext';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {record_logs_test_ids} from '../../utils/AutomationTestId';
import {ALL_LOGS} from '../../utils/constants';
import {moderateScale, scale} from '../../utils/Responsive';
import {scaleIconBox} from '../../utils/Values';
import {useRolePermission, useRolePermissionsReady} from '../../utils/rolePermissions';
import {getActivityLog} from '../../services/ActivityLogService';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import {ALL_LOGS_PERMISSION, LogRow} from './AllLogsScreen';
import {recordLogParams, rowMatchesRecord} from './recordLogParams';
import {RECORD_LOGS} from './activityLogStrings';

// Logs section for a record's details page: the changes made to this one work
// order / equipment / customer / ..., newest first, as web's details-page Logs.
// Drop it into any details page with the record's type and id:
//
//   <RecordLogsSection recordType="work_order" recordId={sono} />
//   <RecordLogsSection recordType="equipment" recordId={equipmentId} />
//
// recordType is one of the keys of RECORD_ID_KEYS (recordLogParams.js).
// Asks VTAPI only once open. A page whose sections open and close together
// (Expand / Collapse all) passes `collapsed` and `onToggleCollapsed` from its
// store; without them the section starts collapsed and keeps its own state.
// Rows are read-only, so the section stays usable on a completed (read-only)
// record.
//
// variant: which page's section headers to line up with. 'workOrder' (default)
// is the work order details page (Contacts / Equipment / Notes); 'equipment'
// is the equipment Details tab (Linked Equipments / Reports & History /
// Warranty), whose headers are laid out differently; 'customer' is the
// customer Info tab (Info / Contacts / Notes).
//
// maxItems: show only the newest N changes, with no Load more (the work order
// details page, the customer Info tab and the equipment Details tab show 5); when the record has more, a right arrow at the
// header's top right opens All Logs. Unset, the section pages by pageSize with
// Load more.

const DEFAULT_PAGE_SIZE = 10;
// The section icons' size on the details page (Contacts / Equipment / Notes).
const HEADER_ICON_SIZE = theme.iconSize.base;

const RecordLogsSection = ({
  recordType,
  recordId,
  title = RECORD_LOGS.TITLE,
  permissionKey = ALL_LOGS_PERMISSION,
  pageSize: pageSizeProp = DEFAULT_PAGE_SIZE,
  maxItems,
  collapsed,
  onToggleCollapsed,
  variant = 'workOrder',
}) => {
  const isEquipmentLayout = variant === 'equipment';
  const isCustomerLayout = variant === 'customer';
  const isCapped = Number.isInteger(maxItems) && maxItems > 0;
  // Capped: one request for just the newest maxItems rows.
  const pageSize = isCapped ? maxItems : pageSizeProp;
  const {fontSize} = useFontSize();
  const navigation = useNavigation();
  const permissionsReady = useRolePermissionsReady();
  const canView = useRolePermission(permissionKey);
  // The log lives only on VTAPI: offline (and before NetInfo first answers)
  // the section waits instead of failing, and loads once the device is online.
  const isConnected = useIsConnected();

  // OLD: const [expanded, setExpanded] = useState(false);
  const [ownExpanded, setOwnExpanded] = useState(false);
  const isControlled = typeof collapsed === 'boolean';
  const expanded = isControlled ? !collapsed : ownExpanded;
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  // Whether every row VTAPI sent was this record's. When some were another
  // record's (dropped below), VTAPI's total counted them too, so it can't say
  // whether this record has more than the section shows.
  const [allRowsMatched, setAllRowsMatched] = useState(true);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Only the newest request may write state; a new record makes older ones stale.
  const requestRef = useRef(0);
  const loadedForRef = useRef(null);

  const params = recordLogParams(recordType, recordId);
  const recordKey = params ? `${recordType}:${recordId}` : null;

  const load = useCallback(
    async pageNo => {
      if (!params) return;
      const requestId = ++requestRef.current;
      setLoading(true);
      setError('');
      try {
        const data = await getActivityLog({...params, page: pageNo, page_size: pageSize});
        if (requestId !== requestRef.current) return;
        const received = data?.items || [];
        const next = received.filter(row => rowMatchesRecord(row, recordType, recordId));
        // DEBUG (remove before PR): how each row ties to this record.
        if (__DEV__) {
          console.log(
            `[RecordLogs] ${recordType} ${recordId} page ${pageNo} - request:`,
            JSON.stringify({...params, page: pageNo, page_size: pageSize}),
            `| VTAPI total: ${data?.total} | received: ${received.length} | kept: ${next.length}`,
          );
          received.forEach(row =>
            console.log(
              `[RecordLogs]   #${row?.log_no} ${row?.action} | record_type=${row?.record_type} record_id=${row?.record_id}` +
                ` work_order_id=${row?.work_order_id} customer_id=${row?.customer_id} equipment_id=${row?.equipment_id}` +
                ` | kept=${rowMatchesRecord(row, recordType, recordId)}`,
            ),
          );
        }
        setItems(prev => (pageNo === 1 ? next : [...prev, ...next]));
        setTotal(data?.total || 0);
        setAllRowsMatched(next.length === received.length);
        setPage(pageNo);
      } catch (err) {
        if (requestId !== requestRef.current) return;
        if (pageNo === 1) setItems([]);
        setError(err.message);
      } finally {
        if (requestId === requestRef.current) setLoading(false);
      }
    },
    // params is rebuilt every render from recordType/recordId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recordType, recordId, pageSize],
  );

  // OLD: loaded from the toggle only, so Expand all never filled the list.
  // const handleToggle = isExpanded => {
  //   setExpanded(isExpanded);
  //   if (isExpanded && (loadedForRef.current !== recordKey || (error && items.length === 0))) {
  //     loadedForRef.current = recordKey;
  //     load(1);
  //   }
  // };
  const handleToggle = isExpanded => {
    if (isControlled) {
      onToggleCollapsed?.();
    } else {
      setOwnExpanded(isExpanded);
    }
  };

  // OLD: const visible = !!params && permissionsReady && canView; - offline the
  // section stayed, reading "Logs are available when you are online".
  // Offline the whole section is hidden (as the All Logs entries are); it comes
  // back with what it had loaded once the device is online.
  const visible = !!params && permissionsReady && canView && isConnected;

  // Whenever the section opens (its own tap or the page's Expand all): first
  // open, or a different record, loads page 1. Reopening keeps the list, but
  // retries one that failed (e.g. offline).
  useEffect(() => {
    // OLD: if (!visible || !expanded) return; - asked VTAPI offline too, so every
    // work order / equipment opened offline showed a red error under Logs.
    if (!visible || !expanded || !isConnected) return;
    if (loadedForRef.current !== recordKey || (error && items.length === 0)) {
      loadedForRef.current = recordKey;
      load(1);
    }
    // Runs on open / record change / coming online only; error and items are
    // read, not watched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, expanded, recordKey, isConnected]);

  if (!visible) return null;

  const suffix = `_${recordType}`;
  // OLD: const hasMore = !error && page > 0 && page * pageSize < total;
  const hasMore = !isCapped && !error && page > 0 && page * pageSize < total;
  // Capped: the latest maxItems only, newest on top.
  const shownItems = isCapped
    ? [...items].sort((a, b) => (Date.parse(b?.date) || 0) - (Date.parse(a?.date) || 0)).slice(0, maxItems)
    : items;
  // Capped and the record has more than shown: the header's arrow to All Logs.
  // OLD: const showAllLogsArrow = isCapped && !error && total > maxItems;
  // - VTAPI's total for a customer also counts other customers' rows (dropped
  // above), so a customer with one log showed the arrow.
  // OLD: const showAllLogsArrow = isCapped && !error && allRowsMatched && total > maxItems;
  // Offline the arrow is hidden: All Logs is read from VTAPI only.
  const showAllLogsArrow = isCapped && isConnected && !error && allRowsMatched && total > maxItems;

  // In the header's right slot, the same box as the other sections' "+" button.
  const renderAllLogsArrow = style => (
    <Pressable
      testID={`${record_logs_test_ids.view_all}${suffix}`}
      accessible={true}
      accessibilityLabel={`${record_logs_test_ids.view_all}${suffix}`}
      accessibilityRole="button"
      hitSlop={styles.hitSlop}
      // OLD: onPress={() => navigation.navigate(ALL_LOGS)} - opened on my last
      // 24 hours, which often didn't hold this record's changes.
      onPress={() => navigation.navigate(ALL_LOGS, {recordType, recordId})}
      style={style}>
      <Icon name="arrow-forward" size={HEADER_ICON_SIZE} color={Colors.shadow} />
    </Pressable>
  );

  const renderBody = () => {
    // OLD: offline message - the section is hidden offline now (see visible).
    // if (!isConnected && items.length === 0) {
    //   return (
    //     <EmptyListView
    //       message={RECORD_LOGS.OFFLINE}
    //       testID={`${record_logs_test_ids.offline}${suffix}`}
    //       style={styles.empty}
    //     />
    //   );
    // }
    if (loading && items.length === 0) {
      return <ActivityIndicator style={styles.spinner} color={Colors.gray3} />;
    }
    if (error && items.length === 0) {
      return (
        <Text testID={`${record_logs_test_ids.error_text}${suffix}`} style={styles.error}>
          {error}
        </Text>
      );
    }
    if (items.length === 0) {
      return (
        <EmptyListView
          message={RECORD_LOGS.EMPTY}
          testID={`${record_logs_test_ids.empty}${suffix}`}
          style={styles.empty}
        />
      );
    }
    return (
      <View testID={`${record_logs_test_ids.list}${suffix}`}>
        {shownItems.map((row, index) => (
          <LogRow key={String(row?.log_no ?? index)} row={row} />
        ))}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {hasMore && (
          <Pressable
            testID={`${record_logs_test_ids.load_more}${suffix}`}
            accessible={true}
            accessibilityLabel={`${record_logs_test_ids.load_more}${suffix}`}
            accessibilityRole="button"
            disabled={loading}
            onPress={() => load(page + 1)}
            style={styles.loadMore}>
            {loading ? (
              <ActivityIndicator color={Colors.gray3} />
            ) : (
              <Text style={styles.loadMoreText}>{RECORD_LOGS.LOAD_MORE}</Text>
            )}
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <Collapse
      style={isEquipmentLayout ? styles.equipmentSection : undefined}
      isExpanded={expanded}
      onToggle={handleToggle}
      touchableOpacityProps={{
        testID: `${record_logs_test_ids.toggle}${suffix}`,
        // Not accessible while it wraps the All Logs arrow: an accessible
        // container hides the button inside from iOS VoiceOver and Appium.
        accessible: !showAllLogsArrow,
        accessibilityLabel: `${record_logs_test_ids.toggle}${suffix}`,
        accessibilityState: {expanded},
      }}>
      <CollapseHeader>
        {isCustomerLayout ? (
          // Same layout as the Notes header (CustInfo), so the icon / title
          // columns and the gaps match the sections above.
          <View style={styles.customerHeaderRow}>
            <View style={styles.customerHeaderLeft}>
              <LogsIcon width={HEADER_ICON_SIZE} height={HEADER_ICON_SIZE} color={Colors.shadow} />
              <Text style={styles.customerTitle}>{title}</Text>
            </View>
            {showAllLogsArrow ? (
              renderAllLogsArrow(undefined)
            ) : (
              <View style={{width: scaleIconBox(HEADER_ICON_SIZE), height: scaleIconBox(HEADER_ICON_SIZE)}} />
            )}
          </View>
        ) : isEquipmentLayout ? (
          // Same layout as the Warranty header (EquipmentWarrantyClaims), so the
          // gaps and the icon / title columns match the sections above.
          <View style={styles.equipmentHeaderRow}>
            <View style={styles.equipmentHeaderLeft}>
              <LogsIcon width={HEADER_ICON_SIZE} height={HEADER_ICON_SIZE} color={Colors.shadow} />
              <Text style={styles.equipmentTitle}>{title}</Text>
            </View>
            {/* OLD: <View style={[styles.equipmentHeaderSpacer, {width: scaleIconBox(HEADER_ICON_SIZE)}]} /> */}
            {showAllLogsArrow ? (
              renderAllLogsArrow(styles.equipmentHeaderSpacer)
            ) : (
              <View style={[styles.equipmentHeaderSpacer, {width: scaleIconBox(HEADER_ICON_SIZE)}]} />
            )}
          </View>
        ) : (
        <View style={WoDetailsStyles.collapseHeaderView}>
          <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
            <View style={WoDetailsStyles.iconTxtView}>
              {/* OLD: smaller, and indented like Communication's icon.
              <View style={[WoDetailsStyles.newVectorEqptIcon(), styles.headerIcon]}>
                <Icon name="list-outline" size={theme.iconSize.sm} color={Colors.shadow} />
                <LogsIcon width={theme.iconSize.sm} height={theme.iconSize.sm} color={Colors.shadow} />
              </View> */}
              {/* Same box and size as the Contacts / Equipment / Notes icons. */}
              <View style={WoDetailsStyles.mainSub}>
                <LogsIcon width={HEADER_ICON_SIZE} height={HEADER_ICON_SIZE} color={Colors.shadow} />
              </View>
              <View style={styles.titleWrap}>
                <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>{title}</Text>
              </View>
            </View>
            {/* Holds the row at the height of the other sections' "+" button, so
                the gaps between the details-page sections stay equal. With more
                logs than shown, the arrow to All Logs takes that place. */}
            {showAllLogsArrow ? (
              renderAllLogsArrow(WoDetailsStyles.touchWrapper)
            ) : (
            <View
              style={[WoDetailsStyles.touchWrapper, styles.rowSpacer]}
              pointerEvents="none"
              accessible={false}
              importantForAccessibility="no-hide-descendants">
              <AddIconSvg width={HEADER_ICON_SIZE} height={HEADER_ICON_SIZE} />
            </View>
            )}
            {/* OLD: the other sections have no chevron; the title row toggles.
            <Icon
              name={expanded ? 'chevron-up' : 'chevron-down'}
              size={theme.iconSize.sm}
              color={Colors.shadow}
              style={styles.chevron}
            /> */}
          </View>
        </View>
        )}
      </CollapseHeader>
      <CollapseBody>
        {/* OLD: <View style={isEquipmentLayout ? styles.equipmentBody : styles.body}>{renderBody()}</View> */}
        <View style={isEquipmentLayout || isCustomerLayout ? styles.equipmentBody : styles.body}>{renderBody()}</View>
      </CollapseBody>
    </Collapse>
  );
};

export default React.memo(RecordLogsSection);

const styles = StyleSheet.create({
  headerIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flexShrink: 1,
  },
  chevron: {
    marginRight: scale(10),
  },
  rowSpacer: {
    opacity: 0,
  },
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
  body: {
    paddingHorizontal: moderateScale(12),
    paddingBottom: moderateScale(8),
  },
  // variant 'equipment': the Warranty section's box, header and body spacing.
  // OLD: marginTop: 8 - the Warranty box no longer adds its own gap either.
  equipmentSection: {},
  equipmentHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  equipmentHeaderLeft: {
    flexDirection: 'row',
    // OLD: marginTop: 8
    marginTop: 4,
    flexShrink: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginLeft: 2,
  },
  equipmentTitle: {
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
    flexShrink: 1,
  },
  equipmentHeaderSpacer: {
    marginRight: 10,
    // OLD: marginTop: 10
    marginTop: 6,
  },
  equipmentBody: {
    paddingHorizontal: 5,
    paddingBottom: moderateScale(8),
  },
  // variant 'customer': the customer Info tab's Notes header.
  customerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: scale(2),
  },
  customerHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  customerTitle: {
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.lg,
    color: Colors.shadow,
    paddingHorizontal: scale(2),
    flexShrink: 1,
  },
  spinner: {
    paddingVertical: moderateScale(16),
  },
  empty: {
    paddingVertical: moderateScale(16),
  },
  error: {
    paddingVertical: moderateScale(8),
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.errorText,
  },
  loadMore: {
    marginTop: moderateScale(8),
    minHeight: moderateScale(40),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: theme.radius.base,
    backgroundColor: Colors.white,
  },
  loadMoreText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
});
