import React, { memo } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import moment from "moment";
import Icon from "react-native-vector-icons/Ionicons";
import Colors from "../../utils/Colors";

import { labor_test_ids } from "../../utils/AutomationTestId";
import { TYPE_OPTIONS } from "./Modals/LaborTimeSheetTypesModal";
import { useFontSize } from "../../components/FontSizeContext";
import {theme} from '../../theme';
import { useWalkthroughTarget } from "../../components/organisms/walkthrough/walkthroughRegistry";

const LaborDropdownHeader = memo(
  // walkthroughTourId: the page tour that points at the filters and the clock
  // button; null registers nothing.
  ({ timeBtnRef, selectedFilterType, filterDate, onOpenTypesDropdown, onDatePress, onClearDate, hasChanges, onClockIn, clockText, isClockingIn, onAddLine, walkthroughTourId = null }) => {
    const { fontSize } = useFontSize();
    const viewTourRef = useWalkthroughTarget(walkthroughTourId, 'view');
    const clockTourRef = useWalkthroughTarget(walkthroughTourId, 'clock');
    const styles = getStyles(fontSize);
    const iconSizeValue = 20;
    const closeIconSize = 18;

    return (
      <View style={styles.filterRow}>
        <View ref={viewTourRef} collapsable={false} style={[styles.filterLeftGroup, { pointerEvents: hasChanges ? 'none' : 'auto' }]}>
          <Pressable
            ref={timeBtnRef}
            testID={labor_test_ids.labor_time_filter_time}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_time_filter_time}
            onPress={() => {
              timeBtnRef.current?.measureInWindow((x, y, width, height) => {
                onOpenTypesDropdown({ x, y, width, height });
              });
            }}
            style={[styles.filterBtn, styles.shrinkBtn]}
          >
            <Text style={styles.filterText} numberOfLines={1} ellipsizeMode="tail">
              {TYPE_OPTIONS.find((o) => o.key === selectedFilterType)?.label ?? "Work Order #"}
            </Text>
            <Icon name="chevron-down" size={iconSizeValue} color="#000" style={{ marginLeft: 4 }} />
          </Pressable>

          <Pressable
            testID={labor_test_ids.labor_time_filter_today}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_time_filter_today}
            onPress={onDatePress}
            style={[styles.filterBtn, styles.shrinkBtn, { marginLeft: 8 }]}
          >
            <Text style={styles.filterText} numberOfLines={1} ellipsizeMode="tail">
              {filterDate ? moment(filterDate).format("MM/DD/YYYY") : "Today"}
            </Text>
            {filterDate ? (
              <Pressable
                testID={labor_test_ids.labor_dropdown_clear_date}
                accessible={true}
                accessibilityLabel={labor_test_ids.labor_dropdown_clear_date}
                onPress={onClearDate}
                hitSlop={8}
                style={{ marginLeft: 4 }}>
                <Icon name="close-circle" size={closeIconSize} color="#999" />
              </Pressable>
            ) : (
              <Icon name="calendar-outline" size={iconSizeValue} color="#000" style={{ marginLeft: 4 }} />
            )}
          </Pressable>
        </View>

        <View style={styles.filterRightGroup}>
        {onAddLine && (
          <Pressable
            testID={labor_test_ids.labor_time_filter_add_line}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_time_filter_add_line}
            onPress={onAddLine}
            style={[styles.filterBtn, styles.addLineBtn]}
          >
            <Icon name="add" size={iconSizeValue} color={Colors.black} />
          </Pressable>
        )}

        <Pressable
          ref={clockTourRef}
          testID={labor_test_ids.labor_time_filter_clock_in}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_time_filter_clock_in}
          onPress={onClockIn}
          disabled={isClockingIn}
          style={[styles.filterBtn, styles.clockInBtn, isClockingIn && styles.filterBtnDisabled]}
        >
          <Text style={styles.filterText} numberOfLines={1}>{clockText}</Text>
          {isClockingIn ? (
            <ActivityIndicator size="small" color={Colors.blue7} style={{ marginLeft: 4 }} />
          ) : (
            <Icon name="time-outline" size={iconSizeValue} color="#000" style={{ marginLeft: 4 }} />
          )}
        </Pressable>
        </View>
      </View>
    );
  }
);

export default LaborDropdownHeader;

const getStyles = (fontSize = 0) => StyleSheet.create({
  // Clock In drops below the filters when a large text size leaves no room.
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 8,
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    marginVertical: 10,
  },

  filterLeftGroup: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    marginRight: 8,
  },

  shrinkBtn: {
    flexShrink: 1,
    minWidth: 72,
  },

  clockInBtn: {
    flexShrink: 0,
  },

  filterRightGroup: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 0,
  },

  // square-ish + button; minWidth matches its height so it doesn't look squashed
  addLineBtn: {
    flexShrink: 0,
    marginRight: 8,
    minWidth: 40,
    justifyContent: "center",
  },

  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    backgroundColor: "#fff",
  },

  filterBtnDisabled: {
    opacity: 0.6,
  },

  filterText: { fontSize: theme.fontSize.sm, fontWeight: "500", color: "#000" },
});
