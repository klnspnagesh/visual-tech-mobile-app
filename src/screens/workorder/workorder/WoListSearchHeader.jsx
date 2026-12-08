import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import Search from '../search/Search';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {SearchDimensions} from '../../../utils/Values';
import {scale} from '../../../utils/Responsive';
import {work_order_test_ids} from '../../../utils/AutomationTestId';
import CalendarIcon from '../../../assets/Images/calendarFilled.svg';
import FilterIcon from '../../../assets/Images/Filter.svg';
import CarIcon from '../../../assets/Images/Car.svg';
import SortIcon from '../../../assets/Images/SortList.svg';


const WoListSearchHeader = ({search, onSearchChange, onCalendarPress, onVehiclePress, showRouteButton, routeLoading, onFilterPress, onReorderPress, isOnline}) => (
  <View style={styles.listHeaderStyle}>
    <View style={styles.searchRow}>
      <Search
        onChangeText={onSearchChange}
        placeholder={Strings.SEARCH}
        value={search}
        borderWidth={1}
        borderColor={Colors.gray4}
        elevation={5}
        height={SearchDimensions.HEIGHT2}
        backgroundColor={Colors.white}
        inputStyle={styles.searchInputStyle}
        containerStyle={styles.searchFlex}
        borderBottomWidth={4}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
        automationTestId={work_order_test_ids.work_order_list_search_input}
      />
      {isOnline && (
        <Pressable
          testID={work_order_test_ids.work_order_list_calendar_button}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_list_calendar_button}
          style={styles.headerIconButton}
          hitSlop={8}
          onPress={onCalendarPress}>
          <CalendarIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </Pressable>
      )}
      {!!onReorderPress && (
        <Pressable
          testID={work_order_test_ids.work_order_list_reorder_button}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_list_reorder_button}
          style={styles.headerIconButton}
          hitSlop={8}
          onPress={onReorderPress}>
          <SortIcon width={26} height={26} />
        </Pressable>
      )}
      {/* <Pressable
        testID={work_order_test_ids.work_order_list_vehicle_button}
        accessible={true}
        accessibilityLabel={work_order_test_ids.work_order_list_vehicle_button}
        style={styles.headerIconButton}
        hitSlop={8}
        onPress={onVehiclePress}>
        <CarIcon width={theme.iconSize.base} height={theme.iconSize.base} />
      </Pressable> */}
      {/* Route to these work orders in Google Maps. The label stays the
          automation id (Appium's ~selector); the hint is what a screen reader says. */}
      {showRouteButton && (
        <Pressable
          testID={work_order_test_ids.wo_sidebar_show_map}
          accessible={true}
          accessibilityLabel={work_order_test_ids.wo_sidebar_show_map}
          accessibilityHint={Strings.WO_ROUTE_BUTTON_HINT}
          accessibilityState={{busy: routeLoading}}
          style={[styles.headerIconButton, routeLoading && styles.headerIconBusy]}
          hitSlop={8}
          onPress={onVehiclePress}>
          <CarIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </Pressable>
      )}
      <Pressable
        testID={work_order_test_ids.work_order_list_filter_button}
        accessible={true}
        accessibilityLabel={work_order_test_ids.work_order_list_filter_button}
        style={styles.headerIconButton}
        hitSlop={8}
        onPress={onFilterPress}>
        <FilterIcon width={theme.iconSize.base} height={theme.iconSize.base} color={Colors.black3} />
      </Pressable>
    </View>
  </View>
);

export default React.memo(WoListSearchHeader);

const styles = StyleSheet.create({
  // No fixed height or Android font padding, so the text centres in the box.
  searchInputStyle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  listHeaderStyle: {marginTop: 6, marginHorizontal: scale(6)},
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  searchFlex: {
    flex: 1,
    width: undefined,
    alignSelf: 'auto',
    marginRight: scale(6),
  },
  headerIconButton: {
    marginLeft: scale(2),
    paddingHorizontal: scale(4),
    alignItems: 'center',
    justifyContent: 'center',
  },
  // While the route loads; a second tap is ignored.
  headerIconBusy: {
    opacity: 0.4,
  },
});
