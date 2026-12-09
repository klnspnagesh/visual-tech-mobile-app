import React from 'react';
import {ActivityIndicator, Pressable, StyleSheet, View} from 'react-native';
import Search from '../search/Search';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {SearchDimensions} from '../../../utils/Values';
import {scale} from '../../../utils/Responsive';
import {work_order_test_ids} from '../../../utils/AutomationTestId';
import CarIcon from '../../../assets/Images/Car.svg';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {WORK_ORDER_TOUR_ID} from './WorkOrderWalkthrough';


// The list's search box with the Filters button inside it, and the car (route)
// button. filterActive: statuses / call types are filtering the list (the filter
// icon shows it). The calendar and Reorder List are in the Filters sheet.
const WoListSearchHeader = ({search, onSearchChange, onVehiclePress, showRouteButton, routeLoading, onFilterPress, filterActive = false}) => {
  const searchTourRef = useWalkthroughTarget(WORK_ORDER_TOUR_ID, 'search');
  return (
  <View style={styles.listHeaderStyle}>
    <View ref={searchTourRef} collapsable={false} style={styles.searchRow}>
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
        // Filter inside the search box, on its right (same Appium id as before).
        onFilterPress={onFilterPress}
        isFilterActive={filterActive}
        filterTestId={work_order_test_ids.work_order_list_filter_button}
      />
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
          style={styles.headerIconButton}
          hitSlop={8}
          onPress={onVehiclePress}>
          {/* While the route loads: a spinner in the car's place, so it's clear
              something is happening (a second tap is ignored). */}
          {routeLoading ? (
            <View style={styles.routeSpinner}>
              <ActivityIndicator
                testID={work_order_test_ids.wo_route_loading}
                size="small"
                color={Colors.black3}
              />
            </View>
          ) : (
            <CarIcon width={theme.iconSize.base} height={theme.iconSize.base} />
          )}
        </Pressable>
      )}
    </View>
  </View>
  );
};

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
  // The spinner takes the car icon's space, so the header doesn't shift.
  routeSpinner: {
    width: theme.iconSize.base,
    height: theme.iconSize.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
