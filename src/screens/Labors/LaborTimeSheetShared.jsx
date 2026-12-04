import React, { memo } from "react";
import { View, Text, Pressable } from "react-native";
import moment from "moment";

import EditIcon from "../../assets/Images/EditPencil.svg";
import { getStyles } from "./LaborTimeSheetStyles";
import { useFontSize } from "../../components/FontSizeContext";
import {theme} from '../../theme';
import { labor_test_ids } from "../../utils/AutomationTestId";

// Times sit in fixed-width (90) cells; at a large text size they shrink to fit
// rather than wrap "10:30 AM" onto two lines.
const FIT_CELL = {numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.5};

/* ── pure utility ── */
export const formatTo12Hour = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  let hours = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${ampm}`;
};

export const calcDuration = (start, end) => {
  if (!start || !end) return null;
  const s = moment(start);
  const e = moment(end);
  if (!s.isValid() || !e.isValid()) return null;
  let diffSeconds = e.diff(s, "seconds");
  if (diffSeconds < 0) diffSeconds += 24 * 60 * 60;
  if (diffSeconds < 0) return null;
  const h = Math.floor(diffSeconds / 3600);
  const m = Math.floor((diffSeconds % 3600) / 60);
  const sec = diffSeconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};

/* =======================================================
    TIME ENTRY ROW — one status line inside an expanded workflow
    (shared by LaborTypeWO and LaborTypeActivity)
======================================================= */
export const TimeEntryRow = memo(({ item, rowId, onEdit, canEdit = true, flaggedStart, flaggedEnd }) => {
  const { fontSize, iconSize } = useFontSize();
  const entryId = rowId ?? item?.workflow_activity_id;
  const styles = getStyles(fontSize, iconSize);

  const status = item?.status || "";
  const isWorkflowEntry = !item?.status && item?.work_order_workflow_id;
  const workflowStatus = isWorkflowEntry
    ? (item?.start_time && item?.end_time
      ? "Done"
      : item?.start_time
        ? "Started"
        : "")
    : "";
    const rawDisplayStatus = item?.status || workflowStatus;
    const displayStatus = /^(clock (in|out)|done)$/i.test(rawDisplayStatus)
      ? rawDisplayStatus.toUpperCase()
      : rawDisplayStatus;
  const startTime = item.start_time ? formatTo12Hour(item.start_time) : null;
  const endTime = item.end_time ? formatTo12Hour(item.end_time) : null;

  const canEditStart = canEdit && (status === "Started" || status === "Completed");
  const canEditEnd = canEdit && status === "Completed";

  return (
    <View style={styles.timeEntryRow}>
      {/* Status */}
      <View style={{ flex: 1.2, flexDirection: "row", alignItems: "center" }}>
        <Text style={{ fontSize: theme.fontSize.px13, color: "#333", fontWeight: "700" }} {...FIT_CELL}>{displayStatus}</Text>
      </View>

      {/* Start */}
      <View style={styles.entryTimeCol}>
        {startTime ? (
          <Pressable
            testID={labor_test_ids.labor_time_entry_start(entryId)}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_time_entry_start(entryId)}
            onPress={() => onEdit(item, "START")} style={[styles.entryTimeBtn, flaggedStart && styles.entryTimeBtnFlagged]} disabled={!canEditStart}>
            {canEditStart && <EditIcon width={theme.iconSize.px10} height={theme.iconSize.px10} style={{ marginRight: 3 }} />}
            <Text style={styles.entryTime} {...FIT_CELL}>{startTime}</Text>
          </Pressable>
        ) : (
          <Text style={styles.entryTimeDash} {...FIT_CELL}>---</Text>
        )}
      </View>

      {/* End */}
      <View style={[styles.entryTimeCol, { marginLeft: 6 }]}>
        {endTime ? (
          <Pressable
            testID={labor_test_ids.labor_time_entry_end(entryId)}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_time_entry_end(entryId)}
            onPress={() => onEdit(item, "END")} style={[styles.entryTimeBtn, flaggedEnd && styles.entryTimeBtnFlagged]} disabled={!canEditEnd}>
            {canEditEnd && <EditIcon width={theme.iconSize.px10} height={theme.iconSize.px10} style={{ marginRight: 3 }} />}
            <Text style={styles.entryTime} {...FIT_CELL}>{endTime}</Text>
          </Pressable>
        ) : (
          <Text style={styles.entryTimeDash} {...FIT_CELL}>---</Text>
        )}
      </View>
    </View>
  );
});
