import React, { memo, useCallback } from "react";
import { View, Text, Pressable, RefreshControl } from "react-native";
import { FlashList } from "@shopify/flash-list";
import Icon from "react-native-vector-icons/Ionicons";

import Colors from "../../utils/Colors";
import { getStyles } from "./LaborTimeSheetStyles";
import { TimeEntryRow } from "./LaborTimeSheetShared";
import { useFontSize } from "../../components/FontSizeContext";
import { increaseIconSize } from "../../utils/Values";
import { labor_test_ids } from "../../utils/AutomationTestId";

/* =======================================================
    LABOR TYPE WO — hierarchical WO → Workflow → Date → entries view
    (virtualized at the WO row level via FlashList)
======================================================= */
function LaborTypeWO({
  timeLogSections,
  expandedWorkflows,
  toggleWorkflow,
  onEdit,
  flaggedIds,
  refreshing,
  onRefresh,
  scrollEnabled = true,
  showHeader = true,
}) {
  const { fontSize, iconSize } = useFontSize();
  const styles = getStyles(fontSize, iconSize);
  const iconSizeValue = increaseIconSize(14, iconSize);
  const renderItem = useCallback(
    ({ item: wo, index: woIdx }) => (
      <View
        style={[
          styles.timeLogRow,
          woIdx < timeLogSections.length - 1 && styles.timeLogRowBorder,
        ]}
      >
        {/* Left: WO # and name */}
        <View style={styles.timeLogWOCol}>
          {/clock/i.test(wo.status || '') ? (
            <Text style={styles.woLinkText}>Clock In/Out</Text>
          ) : (
            <>
              <Text style={styles.woLinkText}>
                #{wo.work_order_interface_number || wo.work_order_id}
              </Text>
              {wo.work_order_name ? (
                <Text style={styles.woNameText}>{wo.work_order_name}</Text>
              ) : null}
            </>
          )}
        </View>

        {/* Right: Workflows */}
        <View style={styles.timeLogActCol}>
          {wo.workflows.map((wf, wfIdx) => {
            const wfKey = `${wo.work_order_id}-${wf.workflow_id}`;
            const isExpanded = expandedWorkflows.has(wfKey);
            return (
              <View key={wf.workflow_id} style={[styles.wfContainer, wfIdx > 0 && styles.wfContainerBorder]}>
                {/* Workflow toggle row */}
                <Pressable
                  testID={labor_test_ids.labor_wo_workflow_toggle(wfKey)}
                  accessible={true}
                  accessibilityLabel={labor_test_ids.labor_wo_workflow_toggle(wfKey)}
                  style={styles.wfRow}
                  onPress={() => toggleWorkflow(wfKey)}
                >
                  <Icon
                    name={isExpanded ? "chevron-down" : "chevron-forward"}
                    size={iconSizeValue}
                    color="#333"
                    style={{ marginRight: 4 }}
                  />
                  <Text style={styles.wfName}>
                    {/clock/i.test(wf?.status || '')
                      ? "Clock In/Out"
                      : wf?.workflow_name ||
                        `#${wo.work_order_interface_number || wo.work_order_id}`}
                  </Text>
                  <Text style={styles.totalHrsLabel}>  Total</Text>
                  <Text style={styles.totalHrsValue}>  {wf.totalHrs}</Text>
                </Pressable>

                {/* Expanded: date groups */}
                {isExpanded &&
                  wf.dates.map((dateGroup) => (
                    <View key={dateGroup.date} style={styles.dateGroup}>
                      <Text style={styles.dateGroupText}>{dateGroup.date}</Text>
                      {dateGroup.items.map((item, idx) => (
                        <TimeEntryRow
                          key={item.workflow_activity_id ?? idx}
                          rowId={item.workflow_activity_id ?? idx}
                          item={item}
                          onEdit={onEdit}
                          flagged={flaggedIds.has(item?.workflow_activity_id)}
                        />
                      ))}
                    </View>
                  ))}
              </View>
            );
          })}
        </View>
      </View>
    ),
    [timeLogSections.length, expandedWorkflows, toggleWorkflow, onEdit, flaggedIds]
  );

  return (
    <FlashList
      data={timeLogSections}
      keyExtractor={(wo) => `wo-${wo.work_order_id}`}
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
              <Text style={styles.headerText}>WO #</Text>
            </View>
            <View style={styles.timeLogActCol}>
              <Text style={styles.headerText}>Activities</Text>
            </View>
          </View>
        ) : null
      }
      ListEmptyComponent={
        <View style={styles.emptyView}>
          <Text style={styles.emptyText}>No data found</Text>
        </View>
      }
    />
  );
}

export default memo(LaborTypeWO);
