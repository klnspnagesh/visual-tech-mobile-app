import React, { memo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import moment from "moment";
import Icon from "react-native-vector-icons/Ionicons";

import { labor_test_ids } from "../../utils/AutomationTestId";
import { TYPE_OPTIONS } from "./Modals/LaborTimeSheetTypesModal";

const LaborDropdownHeader = memo(
  ({ timeBtnRef, selectedFilterType, filterDate, onOpenTypesDropdown, onDatePress, onClearDate, hasChanges, canClockIn, onClockIn }) => (
    <View style={styles.filterRow}>
      <View style={[styles.filterLeftGroup, {pointerEvents: hasChanges ? 'none' : 'auto'}]}>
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
          style={styles.filterBtn}
        >
          <Text style={styles.filterText}>
            {TYPE_OPTIONS.find((o) => o.key === selectedFilterType)?.label ?? "Work Order #"}
          </Text>
          <Icon name="chevron-down" size={20} color="#000" style={{ marginLeft: 4 }} />
        </Pressable>

        <Pressable
          testID={labor_test_ids.labor_time_filter_today}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_time_filter_today}
          onPress={onDatePress}
          style={[styles.filterBtn, { marginLeft: 8 }]}
        >
          <Text style={styles.filterText}>
            {filterDate ? moment(filterDate).format("MM/DD/YYYY") : "Today"}
          </Text>
          {filterDate ? (
            <Pressable onPress={onClearDate} hitSlop={8} style={{ marginLeft: 4 }}>
              <Icon name="close-circle" size={18} color="#999" />
            </Pressable>
          ) : (
            <Icon name="calendar-outline" size={20} color="#000" style={{ marginLeft: 4 }} />
          )}
        </Pressable>
      </View>

       {/* {canClockIn && ( */}
        <Pressable
          testID={labor_test_ids.labor_time_filter_clock_in}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_time_filter_clock_in}
          // onPress={onClockIn}
          style={styles.filterBtn}
        >
          <Text style={styles.filterText}>Clock In</Text>
          <Icon name="time-outline" size={20} color="#000" style={{ marginLeft: 4 }} />
        </Pressable>
      {/* )} */}
    </View>
  )
);

export default LaborDropdownHeader;

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    marginVertical: 10,
  },

  filterLeftGroup: {
    flexDirection: "row",
    alignItems: "center",
  },

  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    backgroundColor: "#fff",
  },

  filterText: { fontSize: 14, fontWeight: "500", color: "#000" },
});
