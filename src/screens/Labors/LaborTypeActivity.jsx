import React, { memo, useCallback } from "react";
import { View, Text, Pressable } from "react-native";
import { FlashList } from "@shopify/flash-list";
import Icon from "react-native-vector-icons/Ionicons";

import { getStyles } from "./LaborTimeSheetStyles";
import { TimeEntryRow } from "./LaborTimeSheetShared";
import { useFontSize } from "../../components/FontSizeContext";
import { increaseIconSize } from "../../utils/Values";

/* =======================================================
    LABOR TYPE ACTIVITY — Activity → WO → Date → entries view
    (virtualized at the activity section level via FlashList)
======================================================= */
function LaborTypeActivity({
  activitySections,
  expandedWorkflows,
  toggleWorkflow,
  onEdit,
  flaggedIds,
}) {
  const { fontSize, iconSize } = useFontSize();
  const styles = getStyles(fontSize, iconSize);
  const iconSizeValue = increaseIconSize(14, iconSize);
  const renderItem = useCallback(
    ({ item: section, index: sIdx }) => (
      <View
        style={[
          styles.timeLogRow,
          sIdx < activitySections.length - 1 && styles.timeLogRowBorder,
        ]}
      >
        {/* Left: Activity name */}
        <View style={styles.timeLogWOCol}>
          <Text style={styles.woLinkText}>{section.activity}</Text>
        </View>

        {/* Right: Work orders */}
        <View style={styles.timeLogActCol}>
          {section.workOrders.map((wo, woIdx) => {
            const woKey = `act-${section.activity}-${wo.work_order_id}`;
            const isExpanded = expandedWorkflows.has(woKey);
            return (
              <View key={wo.work_order_id} style={[styles.wfContainer, woIdx > 0 && styles.wfContainerBorder]}>
                <Pressable style={styles.wfRow} onPress={() => toggleWorkflow(woKey)}>
                  <Icon
                    name={isExpanded ? "chevron-down" : "chevron-forward"}
                    size={iconSizeValue}
                    color="#333"
                    style={{ marginRight: 4 }}
                  />
                    <Text style={styles.wfName}>
                    {
                      !wo?.status && wo?.work_order_workflow_id 
                      ? `#${wo?.work_order_workflow_id} -- ${wo?.workflow_name}` 
                      : `#${wo.work_order_interface_number || wo.work_order_id} -- ${wo.work_order_name}`
                    }
                  </Text>
                </Pressable>

                {isExpanded && wo.dates.map((dateGroup) => (
                  <View key={dateGroup.date} style={styles.dateGroup}>
                    <Text style={styles.dateGroupText}>{dateGroup.date}</Text>
                    {dateGroup.items.map((item, idx) => (
                      <TimeEntryRow
                        key={item.workflow_activity_id ?? idx}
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
    [activitySections.length, expandedWorkflows, toggleWorkflow, onEdit, flaggedIds]
  );

  return (
    <FlashList
      data={activitySections}
      keyExtractor={(section) => `act-${section.activity}`}
      renderItem={renderItem}
      estimatedItemSize={90}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 80 }}
      ListHeaderComponent={
        <View style={styles.timeLogHeader}>
          <View style={styles.timeLogWOCol}>
            <Text style={styles.headerText}>Activities</Text>
          </View>
          <View style={styles.timeLogActCol}>
            <Text style={styles.headerText}>Work Details</Text>
          </View>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyView}>
          <Text style={styles.emptyText}>No data found</Text>
        </View>
      }
    />
  );
}

export default memo(LaborTypeActivity);
