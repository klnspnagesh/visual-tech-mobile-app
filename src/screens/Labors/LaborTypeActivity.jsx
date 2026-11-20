import React, { memo, useCallback } from "react";
import { View, Text, Pressable, RefreshControl } from "react-native";
import { FlashList } from "@shopify/flash-list";
import Icon from "react-native-vector-icons/Ionicons";
import moment from "moment";

import Colors from "../../utils/Colors";
import { getStyles } from "./LaborTimeSheetStyles";
import { TimeEntryRow } from "./LaborTimeSheetShared";
import EmptyListView from "../../components/molecules/EmptyListView";
import Strings from "../../utils/Strings";
import { useFontSize } from "../../components/FontSizeContext";
import { labor_test_ids } from "../../utils/AutomationTestId";

const calcTotalTime = (items) => {
  let totalSeconds = 0;
  items.forEach((it) => {
    if (!it.start_time || !it.end_time) return;
    const s = moment(it.start_time);
    const e = moment(it.end_time);
    if (!s.isValid() || !e.isValid()) return;
    let diff = e.diff(s, "seconds");
    if (diff < 0) diff += 24 * 60 * 60;
    if (diff > 0) totalSeconds += diff;
  });
  if (!totalSeconds) return null;
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

/* =======================================================
    LABOR TYPE ACTIVITY — Activity → WO → Date → entries view
    (virtualized at the activity section level via FlashList)
======================================================= */
function LaborTypeActivity({
  activitySections,
  expandedWorkflows,
  toggleWorkflow,
  onEdit,
  canEdit = true,
  flaggedIds,
  refreshing,
  onRefresh,
  scrollEnabled = true,
  showHeader = true,
}) {
  const { fontSize, iconSize } = useFontSize();
  const styles = getStyles(fontSize, iconSize);
  const iconSizeValue = 14;
  const renderItem = useCallback(
    ({ item: section, index: sIdx }) => {
      return (
      <View
        style={[
          styles.timeLogRow,
          sIdx < activitySections.length - 1 && styles.timeLogRowBorder,
        ]}
      >
        {/* Left: Activity name */}
        <View style={styles.timeLogWOCol}>
          <Text style={styles.woLinkText}>
            {/clock/i.test(section.activity || '')
              ? ""
              : /unknown/i.test(section.activity || '')
              ? " "
              : section.activity_code || section.activity || ''}
          </Text>
        </View>

        {/* Right: Work orders */}
        <View style={styles.timeLogActCol}>
          {section.workOrders.map((wo, woIdx) => {
            const woKey = `act-${section.activity}-${wo.work_order_id}`;
            const isExpanded = expandedWorkflows.has(woKey);
            const woItems = wo.dates.flatMap((d) => d.items);
            const woTotal = calcTotalTime(woItems);
            return (
              <View key={wo.work_order_id} style={[styles.wfContainer, woIdx > 0 && styles.wfContainerBorder]}>
                <Pressable
                  testID={labor_test_ids.labor_activity_wo_toggle(woKey)}
                  accessible={true}
                  accessibilityLabel={labor_test_ids.labor_activity_wo_toggle(woKey)}
                  style={[styles.wfRow, { flexDirection: "column", alignItems: "stretch" }]}
                  onPress={() => toggleWorkflow(woKey)}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Icon
                      name={isExpanded ? "chevron-down" : "chevron-forward"}
                      size={iconSizeValue}
                      color="#333"
                      style={{ marginRight: 4 }}
                    />
                    <Text style={styles.wfName}>
                      {/clock/i.test(wo?.status || '')
                        ? "#"
                        : [
                            `#${wo.work_order_interface_number || wo.work_order_id}`,
                            wo.work_order_name,
                            wo?.workflow_name || null,
                          ].filter((v) => v && !/unknown/i.test(v)).join(" - ")}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, justifyContent: "space-between", alignItems: "center", marginTop: 2, paddingLeft: 18 }}>
                    <Text style={styles.totalHrsLabel}>
                      {wo.dates[0]?.date ?? ""}
                    </Text>
                    {woTotal && (
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <Text style={styles.totalHrsLabel}>Total  </Text>
                        <Text style={styles.totalHrsValue}>{woTotal}</Text>
                      </View>
                    )}
                  </View>
                </Pressable>

                {isExpanded && wo.dates.map((dateGroup) => (
                  <View key={dateGroup.date} style={styles.dateGroup}>
                    {dateGroup.items.map((item, idx) => (
                      <TimeEntryRow
                        key={item.workflow_activity_id ?? idx}
                        rowId={item.workflow_activity_id ?? idx}
                        item={item}
                        onEdit={onEdit}
                        canEdit={canEdit}
                        flaggedStart={flaggedIds.has(`${item?.workflow_activity_id}:start`)}
                        flaggedEnd={flaggedIds.has(`${item?.workflow_activity_id}:end`)}
                      />
                    ))}
                  </View>
                ))}
              </View>
            );
          })}
        </View>
      </View>
      );
    },
    [activitySections.length, expandedWorkflows, toggleWorkflow, onEdit, canEdit, flaggedIds]
  );

  return (
    <FlashList
      data={activitySections}
      keyExtractor={(section) => `act-${section.activity}`}
      renderItem={renderItem}
      estimatedItemSize={90}
      refreshControl={
        scrollEnabled
          ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.blue7]} tintColor={Colors.blue7} />
          : undefined
      }
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: scrollEnabled ? 80 : 0 }}
      scrollEnabled={scrollEnabled}
      ListHeaderComponent={
        showHeader ? (
          <View style={styles.timeLogHeader}>
            <View style={styles.timeLogWOCol}>
              <Text style={styles.headerText}>Activities</Text>
            </View>
            <View style={styles.timeLogActCol}>
              <Text style={styles.headerText}>Work Details</Text>
            </View>
          </View>
        ) : null
      }
      ListEmptyComponent={<EmptyListView message={Strings.NO_DATA_FOUND} />}
    />
  );
}

export default memo(LaborTypeActivity);
