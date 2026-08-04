import React, { memo, useState, useCallback } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import Icon from "react-native-vector-icons/Ionicons";

import Colors from "../../utils/Colors";
import { FontsFamily, FontsValues, increaseFontSize, increaseIconSize } from "../../utils/Values";
import { useFontSize } from "../../components/FontSizeContext";
import { TimeEntryRow } from "../Labors/LaborTimeSheetShared";

const noopEdit = () => {};

/* ──────────────────────────────────────────────────────────────
   WORK ORDER VIEW — WO → Workflow (expandable) → Date → entries
────────────────────────────────────────────────────────────── */
export const WorkOrderTimeLogView = memo(({ sections = [], onPressWorkOrder, onPressArrow, title = "Work Order" }) => {
  const { fontSize, iconSize } = useFontSize();
  const styles = getStyles(fontSize);
  const iconSizeValue = increaseIconSize(14, iconSize);
  const headerIconSizeValue = increaseIconSize(16, iconSize);
  const [expanded, setExpanded] = useState(new Set());

  const toggle = useCallback((key) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  return (
    <View style={styles.card}>
      <View style={styles.tableContainer}>
        <Pressable style={styles.tableHeader} onPress={onPressArrow} disabled={!onPressArrow}>
          <Text style={styles.tableHeaderText}>{title}</Text>
          <Icon name="arrow-forward" size={headerIconSizeValue} color={onPressArrow ? Colors.black : Colors.gray1} />
        </Pressable>

        {!sections.length && (
          <View style={styles.emptyView}>
            <Text style={styles.emptyText}>No data found</Text>
          </View>
        )}

        {sections.map((wo, woIdx) => (
        <View key={wo.work_order_id ?? woIdx} style={styles.groupRow}>
          <Pressable onPress={() => onPressWorkOrder?.(wo)}>
            {/clock/i.test(wo.status || "") ? (
              <Text style={styles.jobNumber}>Clock In/Out</Text>
            ) : (
              <>
                <Text style={styles.jobNumber}>
                  #{wo.work_order_interface_number || wo.work_order_id}
                </Text>
                {!!wo.work_order_name && (
                  <Text style={styles.jobName}>{wo.work_order_name}</Text>
                )}
              </>
            )}
          </Pressable>

          {wo.workflows.map((wf, wfIdx) => {
            const wfKey = `${wo.work_order_id}-${wf.workflow_id}`;
            const isExpanded = expanded.has(wfKey);
            return (
              <View key={wfKey} style={[styles.wfContainer, wfIdx > 0 && styles.wfContainerBorder]}>
                <Pressable style={styles.wfRow} onPress={() => toggle(wfKey)}>
                  <Icon
                    name={isExpanded ? "chevron-down" : "chevron-forward"}
                    size={iconSizeValue}
                    color="#333"
                    style={{ marginRight: 4 }}
                  />
                  <Text style={styles.wfName} numberOfLines={1}>
                    {/clock/i.test(wf?.status || "")
                      ? "Clock In/Out"
                      : wf?.workflow_name || `#${wo.work_order_interface_number || wo.work_order_id}`}
                  </Text>
                  <Text style={styles.totalLabel}>
                    {"  Total"}
                  </Text>
                  <Text style={styles.totalValue}>{"  "}{wf.totalHrs}</Text>
                </Pressable>

                {isExpanded && wf.dates.map((dateGroup) => (
                  <View key={dateGroup.date} style={styles.dateGroup}>
                    {dateGroup.items.map((item, idx) => (
                      <TimeEntryRow key={item.workflow_activity_id ?? idx} item={item} onEdit={noopEdit} flagged={false} />
                    ))}
                  </View>
                ))}
              </View>
            );
          })}
        </View>
      ))}
      </View>
    </View>
  );
});

/* ──────────────────────────────────────────────────────────────
   ACTIVITY VIEW — Activity → WO (expandable) → Date → entries
────────────────────────────────────────────────────────────── */
export const ActivityTimeLogView = memo(({ sections = [], onPressWorkOrder, onPressArrow, title = "Activity" }) => {
  const { fontSize, iconSize } = useFontSize();
  const styles = getStyles(fontSize);
  const iconSizeValue = increaseIconSize(14, iconSize);
  const headerIconSizeValue = increaseIconSize(16, iconSize);
  const [expanded, setExpanded] = useState(new Set());

  const toggle = useCallback((key) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  return (
    <View style={styles.card}>
      <View style={styles.tableContainer}>
        <Pressable style={styles.tableHeader} onPress={onPressArrow} disabled={!onPressArrow}>
          <Text style={styles.tableHeaderText}>{title}</Text>
          <Icon name="arrow-forward" size={headerIconSizeValue} color={onPressArrow ? Colors.black : Colors.gray1} />
        </Pressable>

        {!sections.length && (
          <View style={styles.emptyView}>
            <Text style={styles.emptyText}>No data found</Text>
          </View>
        )}

        {sections.map((section, sIdx) => (
        <View key={section.activity ?? sIdx} style={styles.groupRow}>
          <Text style={styles.activityTitle}>
            {/clock/i.test(section.activity || "") ? "Clock In/Out" : section.activity}
          </Text>

          {section.workOrders.map((wo, woIdx) => {
            const woKey = `act-${section.activity}-${wo.work_order_id}`;
            const isExpanded = expanded.has(woKey);
            return (
              <View key={woKey} style={[styles.wfContainer, woIdx > 0 && styles.wfContainerBorder]}>
                <Pressable style={styles.wfRow} onPress={() => { toggle(woKey); }}>
                  <Icon
                    name={isExpanded ? "chevron-down" : "chevron-forward"}
                    size={iconSizeValue}
                    color="#333"
                    style={{ marginRight: 4 }}
                  />
                  <Pressable style={styles.wfNameWrap} onPress={() => onPressWorkOrder?.(wo)}>
                    <Text style={styles.wfName} numberOfLines={1}>
                      {/clock/i.test(wo?.status || "")
                        ? "Clock In/Out"
                        : [
                            `#${wo.work_order_interface_number || wo.work_order_id}`,
                            wo.work_order_name,
                            wo?.workflow_name || null,
                          ].filter(Boolean).join(" - ")}
                    </Text>
                  </Pressable>
                  {wo.woTotal && (
                    <Text style={styles.totalLabel}>
                      Total <Text style={styles.totalValue}>{wo.woTotal}</Text>
                    </Text>
                  )}
                </Pressable>

                {isExpanded && wo.dates.map((dateGroup) => (
                  <View key={dateGroup.date} style={styles.dateGroup}>
                    {dateGroup.items.map((item, idx) => (
                      <TimeEntryRow key={item.workflow_activity_id ?? idx} item={item} onEdit={noopEdit} flagged={false} />
                    ))}
                  </View>
                ))}
              </View>
            );
          })}
        </View>
      ))}
      </View>
    </View>
  );
});

const getStyles = (fontSize = 0) => StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.gray5,
    overflow: "hidden",
  },
  tableContainer: {
    borderTopWidth: 1,
    borderTopColor: Colors.gray5,
  },
  tableHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: Colors.gray6_5,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  tableHeaderText: {
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.gray1,
  },
  groupRow: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginHorizontal: 4,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
  },
  jobNumber: {
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.blue7,
    textDecorationLine: "underline",
    marginBottom: 4,
  },
  jobName: {
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.blue7,
    marginTop: 2,
    flexWrap: "wrap",
  },
  activityTitle: {
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.blue7,
    textDecorationLine: "underline",
    marginBottom: 4,
  },
  wfContainer: {
    paddingVertical: 4,
  },
  wfContainerBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.gray6_5,
    marginTop: 4,
  },
  wfRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
  },
  wfName: {
    flex: 1,
    minWidth: 0,
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.black,
  },
  wfNameWrap: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
  },
  totalLabel: {
    flexShrink: 0,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.gray1,
  },
  totalValue: {
    flexShrink: 0,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.gray1,
  },
  dateGroup: {
    paddingLeft: 18,
    paddingBottom: 4,
  },
  emptyView: {
    padding: 24,
    alignItems: "center",
  },
  emptyText: {
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
    color: Colors.gray3,
  },
});
