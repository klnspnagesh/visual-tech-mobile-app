import React, { memo, useCallback } from "react";
import { View, Text, Pressable, RefreshControl } from "react-native";
import { FlashList } from "@shopify/flash-list";

import { labor_test_ids } from "../../utils/AutomationTestId";
import Colors from "../../utils/Colors";
import EmptyListView from "../../components/molecules/EmptyListView";
import Strings from "../../utils/Strings";
import { getStyles } from "./LaborTimeSheetStyles";
import { formatTo12Hour, calcDuration } from "./LaborTimeSheetShared";
import { useFontSize } from "../../components/FontSizeContext";

// Table cells hold short fixed-format values (times, durations, a status) in
// fixed-width columns. At a large text size they shrink to fit their column
// rather than truncate - "3:30 ..." hides the one thing the cell is for.
const FIT_CELL = {numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.5};

/* =======================================================
    ROW COMPONENT — flat list row
======================================================= */
const Row = memo(
  ({ item, rowId, onEdit, canEdit = true, orientation, inCard, hideActivity, flaggedStart, flaggedEnd, isLocked, isTotalTimeEditable }) => {
    const { fontSize, iconSize } = useFontSize();
    const styles = getStyles(fontSize, iconSize);
    const duration = calcDuration(item?.start_time, item?.end_time);
    const displayDuration = duration ? duration.slice(0, 5) : duration;
    const canEditTotal = canEdit && !isLocked && !!item?.start_time;
    const isClockEntry = /clock/i.test(item?.status || '');
    const isWorkflowEntry = !item?.status && item?.work_order_workflow_id;
    const workflowStatus = isWorkflowEntry
      ? (item?.start_time && item?.end_time
          ? "Done"
          : item?.start_time
          ? "Started"
          : "")
      : "";
    const displayStatus = (item?.status || "-").toUpperCase()
    // || workflowStatus;

    return (
    <View style={styles.row}>
      {/* Line 1: WO number - name (full width, single line) */}
      {!inCard && !isClockEntry && (
        <Text style={styles.woText} numberOfLines={1} ellipsizeMode="tail">
          {[
            (item?.work_order_interface_number || item?.work_order_id)
              ? `#${item?.work_order_interface_number || item?.work_order_id}`
              : null,
            item?.work_order_name,
            item.workflow_name ?? null,
          ].filter(Boolean).join(" - ")}
        </Text>
      )}

      {/* Line 2: status | start | end | total */}
      <View style={styles.rowLine2}>
        {!hideActivity && (
          <View style={styles.colActivity(orientation)}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={styles.activityText} {...FIT_CELL}>{displayStatus}</Text>
            </View>
          </View>
        )}

        <Pressable
          testID={labor_test_ids.labor_time_sheet_start_time(rowId)}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_time_sheet_start_time(rowId)}
          onPress={() => onEdit(item, "START")}
          disabled={!canEdit || !item?.start_time}
          style={[styles.timeCol, flaggedStart && styles.timeColFlagged]}
        >
          {item?.start_time ? (
            <Text style={styles.timeText} {...FIT_CELL}>{formatTo12Hour(item.start_time)}</Text>
          ) : (
            <Text style={styles.timeText} {...FIT_CELL}>---</Text>
          )}
        </Pressable>

        <Pressable
          testID={labor_test_ids.labor_time_sheet_end_time(rowId)}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_time_sheet_end_time(rowId)}
          onPress={() => onEdit(item, "END")}
          disabled={!canEdit || !item?.end_time}
          style={[styles.timeCol, { marginLeft: 6 }, flaggedEnd && styles.timeColFlagged]}
        >
          {item?.end_time ? (
            <Text style={styles.timeText} {...FIT_CELL}>{formatTo12Hour(item.end_time)}</Text>
          ) : (
            <Text style={styles.timeText} {...FIT_CELL}>---</Text>
          )}
        </Pressable>

        <Pressable
          testID={labor_test_ids.labor_type_time_edit(rowId)}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_type_time_edit(rowId)}
          style={[styles.totalCol, canEditTotal && styles.totalColEditable, {pointerEvents: (duration && !isTotalTimeEditable) ? 'auto' : 'none'}]}
          onPress={() => canEditTotal && onEdit(item, "TOTAL")}
          disabled={!canEditTotal}
        >
          <Text style={styles.totalColText} {...FIT_CELL}>
            {displayDuration ?? "---"}
          </Text>
        </Pressable>
      </View>
    </View>
    );
  },
  (prev, next) =>
    prev.item === next.item &&
    prev.rowId === next.rowId &&
    prev.canEdit === next.canEdit &&
    prev.orientation === next.orientation &&
    prev.inCard === next.inCard &&
    prev.hideActivity === next.hideActivity &&
    prev.flaggedStart === next.flaggedStart &&
    prev.flaggedEnd === next.flaggedEnd &&
    prev.isLocked === next.isLocked &&
    prev.isTotalTimeEditable === next.isTotalTimeEditable
);

/* =======================================================
    LABOR TYPE TIME — flat FlashList view
======================================================= */
function LaborTypeTime({
  sortedData,
  onEdit,
  canEdit = true,
  orientation,
  flaggedIds,
  isLocked,
  isTotalTimeEditable,
  refreshing,
  onRefresh,
  scrollEnabled = true,
  showHeader = true,
  showCard = true,
}) {
  const { fontSize, iconSize } = useFontSize();
  const styles = getStyles(fontSize, iconSize);
  const renderItem = useCallback(
    ({ item, index }) => (
      <Row
        item={item}
        rowId={item?.workflow_activity_id ?? item?.work_order_timesheet_id ?? index}
        onEdit={onEdit}
        canEdit={canEdit}
        orientation={orientation}
        flaggedStart={flaggedIds.has(`${item?.workflow_activity_id}:start`)}
        flaggedEnd={flaggedIds.has(`${item?.workflow_activity_id}:end`)}
        isLocked={isLocked}
        isTotalTimeEditable={isTotalTimeEditable}
      />
    ),
    [onEdit, canEdit, orientation, flaggedIds, isLocked, isTotalTimeEditable]
  );

  return (
    <>
      {showHeader && sortedData.length > 0 && (
        <View style={styles.headerRow}>
          <View style={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
            <Text style={styles.headerText}>Wo # / Name / Status  </Text>
          </View>
          {/* <Text style={[styles.headerText, { flex: 2 }]}>Status</Text> */}
          <View style={{ width: 86, alignItems: "center" }}>
            <Text style={styles.headerText} {...FIT_CELL}>Start</Text>
          </View>
          <View style={{ width: 86, marginLeft: 6, alignItems: "center" }}>
            <Text style={styles.headerText} {...FIT_CELL}>End</Text>
          </View>
          <View style={{ width: 90, marginLeft: 10, alignItems: "center" }}>
            <Text style={styles.headerText} {...FIT_CELL}>Total</Text>
          </View>
        </View>
      )}
      <View style={[showCard && styles.card, scrollEnabled && { flex: 1 }]}>
        <FlashList
          data={sortedData}
          keyExtractor={(item, index) =>
            `${item?.work_order_timesheet_id ?? index}-${index}`
          }
          renderItem={renderItem}
          estimatedItemSize={40}
          refreshControl={
            scrollEnabled
              ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.blue7]} tintColor={Colors.blue7} />
              : undefined
          }
          ListEmptyComponent={<EmptyListView message={Strings.NO_DATA_FOUND} />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: scrollEnabled ? 80 : 0 }}
          scrollEnabled={scrollEnabled}
        />
      </View>
    </>
  );
}

export default memo(LaborTypeTime);
