import React, {useCallback, useRef} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  RefreshControl,
} from 'react-native';
import moment from 'moment';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import {scale, isTablet} from '../../utils/Responsive';
import {TERMINAL_ASSIGNMENT_STATUSES, BACKEND_TO_UI, ICONS} from '../../utils/constants';
import EmptyListView from './EmptyListView';
import {renameText} from '../../Hooks/usePageNames';

const NAME_WIDTH = isTablet() ? 220 : scale(160);
const CUSTOMER_WIDTH = isTablet() ? 180 : scale(140);
const ADDRESS_WIDTH = isTablet() ? 240 : scale(200);
const NUMBER_WIDTH = isTablet() ? 130 : scale(100);
const STATUS_WIDTH = isTablet() ? 110 : scale(90);
const DATE_WIDTH = isTablet() ? 110 : scale(100);
const ACTIVE_TECH_WIDTH = isTablet() ? 180 : scale(140);
const INACTIVE_TECH_WIDTH = isTablet() ? 180 : scale(140);
const HEADER_HEIGHT = 40;
// Fixed-width table chrome: column titles shrink to stay on one line at a
// large text size instead of wrapping.
const HEADER_CELL_TEXT_PROPS = {
  numberOfLines: 1,
  adjustsFontSizeToFit: true,
  minimumFontScale: 0.5,
};
const ROW_HEIGHT = isTablet() ? 56 : 60;
const CELL_GAP = 12;
const TABLE_WIDTH =
  NAME_WIDTH +
  CUSTOMER_WIDTH +
  ADDRESS_WIDTH +
  NUMBER_WIDTH +
  STATUS_WIDTH +
  DATE_WIDTH +
  ACTIVE_TECH_WIDTH +
  INACTIVE_TECH_WIDTH +
  CELL_GAP * 3 +
  20;

const isInactiveAssignment = assignment => {
  const status = (assignment?.assign_status ?? assignment?.status ?? '').toUpperCase();
  return TERMINAL_ASSIGNMENT_STATUSES.includes(status);
};

const getAssignmentStatusIcon = assignment_status => {
  const uiLabel = BACKEND_TO_UI[assignment_status?.toUpperCase?.()];
  return uiLabel ? ICONS[uiLabel] : undefined;
};

const getTechnicianEntries = (assignments, inactive) =>
  (assignments || [])
    .filter(assignment => isInactiveAssignment(assignment) === inactive)
    .map(assignment => ({
      name: assignment?.technician_name || assignment?.technician_code,
      statusIconName: getAssignmentStatusIcon(assignment?.assign_status ?? assignment?.status),
    }))
    .filter(entry => Boolean(entry.name));

const formatAddress = item =>
  [item.address, item.city, item.state, item.country, item.zip_code]
    .filter(Boolean)
    .join(', ');

const defaultGetItemId = item => item?.interface_number;
const defaultGetRowKey = (item, index) => item?.interface_number ?? index;

const WoTableView = ({
  data = [],
  fontSize,
  fetchingKeys,
  onPress,
  custName,
  refreshing,
  onRefresh,
  onEndReached,
  emptyText,
  getTestId,
  getItemId = defaultGetItemId,
  getRowKey = defaultGetRowKey,
}) => {
  const headerScrollRef = useRef(null);
  const contentScrollRef = useRef(null);

  const handleContentScroll = useCallback(event => {
    headerScrollRef.current?.scrollTo({
      x: event.nativeEvent.contentOffset.x,
      animated: false,
    });
  }, []);

  const handleVerticalScrollEnd = useCallback(
    event => {
      const {layoutMeasurement, contentOffset, contentSize} = event.nativeEvent;
      const isNearEnd =
        layoutMeasurement.height + contentOffset.y >= contentSize.height - 50;
      if (isNearEnd) onEndReached?.();
    },
    [onEndReached],
  );

  return (
    <View style={styles.container}>
      <View style={styles.stickyHeaderRow}>
        <ScrollView
          horizontal
          ref={headerScrollRef}
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}>
          <View style={[styles.headerRowInner, {width: TABLE_WIDTH, minHeight: HEADER_HEIGHT}]}>
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, styles.centerText, {width: NUMBER_WIDTH}]}>
              {renameText('Work Order')}
            </Text>
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, {width: NAME_WIDTH}]}>Name</Text>
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, styles.cellSpaced, {width: CUSTOMER_WIDTH}]}>
              {renameText('Customer')}
            </Text>
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, styles.cellSpaced, {width: ADDRESS_WIDTH}]}>
              Address
            </Text>
      
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, styles.centerText, {width: STATUS_WIDTH}]}>
              Status
            </Text>
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, styles.centerText, {width: DATE_WIDTH}]}>
              Date
            </Text>
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, styles.cellSpaced, {width: ACTIVE_TECH_WIDTH}]}>
              Active
            </Text>
            <Text {...HEADER_CELL_TEXT_PROPS} style={[styles.headerCell, {width: INACTIVE_TECH_WIDTH}]}>Inactive</Text>
          </View>
        </ScrollView>
      </View>

      <ScrollView
        style={styles.verticalScroll}
        showsVerticalScrollIndicator={false}
        onMomentumScrollEnd={handleVerticalScrollEnd}
        scrollEventThrottle={16}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} />
          ) : undefined
        }>
        {data.length === 0 ? (
          <EmptyListView message={emptyText} />
        ) : (
          <ScrollView
            horizontal
            ref={contentScrollRef}
            onScroll={handleContentScroll}
            scrollEventThrottle={16}
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled>
            <View style={{width: TABLE_WIDTH}}>
              {data.map((item, index) => {
                const isFetching = fetchingKeys?.has?.(getItemId(item));
                const isLast = index === data.length - 1;
                const testID = getTestId?.(item);
                const activeTechnicianEntries = getTechnicianEntries(item?.assignments, false);
                const inactiveTechnicianEntries = getTechnicianEntries(item?.assignments, true);
                return (
                  <Pressable
                    key={getRowKey(item, index)}
                    testID={testID}
                    accessible={true}
                    accessibilityLabel={testID}
                    disabled={isFetching}
                    onPress={() => onPress(item)}
                    style={[styles.row, isLast && styles.lastRow]}>
                       <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.5}
                      style={[styles.cell, styles.centerText, {width: NUMBER_WIDTH}]}>
                      #{item.interface_number || item.work_order_id}
                    </Text>
                    <Text style={[styles.cell, {width: NAME_WIDTH}]}>
                      {item.name}
                    </Text>
                    <Text style={[styles.cell, styles.cellSpaced, {width: CUSTOMER_WIDTH}]}>
                      {item.customer?.name || custName || '-'}
                    </Text>
                    <Text style={[styles.cell, styles.cellSpaced, {width: ADDRESS_WIDTH}]}>
                      {formatAddress(item) || '-'}
                    </Text>
                    <View style={[styles.statusCellWrap, {width: STATUS_WIDTH}]}>
                      {item.status ? (
                        <View style={styles.statusBadge}>
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.5}
                            style={styles.statusBadgeText(fontSize)}>
                            {item.status}
                          </Text>
                        </View>
                      ) : (
                        <Text style={styles.cell}>-</Text>
                      )}
                    </View>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.5}
                      style={[styles.cell, styles.centerText, {width: DATE_WIDTH}]}>
                      {item.work_order_date || item.created_date
                        ? moment(item.work_order_date || item.created_date).format('MM/DD/YY')
                        : '-'}
                    </Text>
                    <View
                      style={[
                        styles.techCellWrap,
                        styles.cellSpaced,
                        {width: ACTIVE_TECH_WIDTH},
                      ]}>
                      {activeTechnicianEntries.length > 0 ? (
                        activeTechnicianEntries.map(({name, statusIconName}, techIndex) => (
                          <View key={`${name}-${techIndex}`} style={styles.techChip}>
                            <Text style={styles.techChipText}>{name}</Text>
                            {statusIconName && (
                              <Icon
                                name={statusIconName}
                                size={theme.iconSize.px22}
                                color={Colors.gray2}
                                style={styles.techChipIcon}
                              />
                            )}
                          </View>
                        ))
                      ) : (
                        <Text style={styles.cell}>-</Text>
                      )}
                    </View>
                    <View style={[styles.techCellWrap, {width: INACTIVE_TECH_WIDTH}]}>
                      {inactiveTechnicianEntries.length > 0 ? (
                        inactiveTechnicianEntries.map(({name, statusIconName}, techIndex) => (
                          <View key={`${name}-${techIndex}`} style={styles.techChip}>
                            <Text style={styles.techChipText}>{name}</Text>
                            {statusIconName && (
                              <Icon
                                name={statusIconName}
                                size={theme.iconSize.px22}
                                color={Colors.gray2}
                                style={styles.techChipIcon}
                              />
                            )}
                          </View>
                        ))
                      ) : (
                        <Text style={styles.cell}>-</Text>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        )}
      </ScrollView>
    </View>
  );
};

export default React.memo(WoTableView);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    margin: scale(8),
    borderWidth: 1,
    borderRadius: 8,
    borderColor: '#ccc',
    overflow: 'hidden',
  },
  stickyHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    backgroundColor: '#f2f2f2',
  },
  headerRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  headerCell: {
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
  },
  centerText: {
    textAlign: 'center',
  },
  verticalScroll: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: ROW_HEIGHT,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  lastRow: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  cell: {
    fontSize: theme.fontSize.sm,
    color: '#333',
    paddingRight: 6,
  },
  cellSpaced: {
    marginRight: CELL_GAP,
  },
  statusCellWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    minHeight: 20,
    maxWidth: '100%',
    paddingHorizontal: scale(10),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 5,
    backgroundColor: Colors.blue7 || '#007AFF',
  },
  techCellWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  techChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray5 || '#ccc',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  techChipText: {
    fontSize: theme.fontSize.xs,
    color: '#333',
  },
  techChipIcon: {
    marginLeft: 4,
  },
  statusBadgeText: fontSize => ({
    color: '#fff',
    fontSize: theme.fontSize.xxs,
    fontFamily: theme.fontFamily.regular,
    fontWeight: 'bold',
  }),
});
