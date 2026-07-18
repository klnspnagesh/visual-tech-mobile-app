import React, { memo, useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

import Colors from '../../utils/Colors';
import { FontsFamily, FontsValues, increaseFontSize, increaseIconSize } from '../../utils/Values';
import TimeLogIcon from '../../assets/Images/TimeLog.svg';
import EditIcon from '../../assets/Images/EditPencil.svg';
import { useFontSize } from '../../components/FontSizeContext';

/* ──────────────────────────────────────────────────────────────
   Helper: format ISO / DDMMYYYYHHmm → "3:00 PM"
────────────────────────────────────────────────────────────── */
const formatTime = (isoString) => {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return null;
  let hours = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${ampm}`;
};

const formatDuration = (start, end) => {
  if (!start || !end) return null;
  const s = new Date(start);
  const e = new Date(end);
  if (isNaN(s) || isNaN(e) || e <= s) return null;
  const diff = e - s;
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

/* ──────────────────────────────────────────────────────────────
   TimeBtn — bordered pill button showing a single time value
────────────────────────────────────────────────────────────── */
const TimeBtn = memo(({ time, onPress }) => {
  const { fontSize } = useFontSize();
  const styles = getStyles(fontSize);
  return (
    <Pressable style={styles.timeBtn} onPress={onPress}>
      <Text style={styles.timeBtnText}>{time}</Text>
    </Pressable>
  );
});

/* ──────────────────────────────────────────────────────────────
   WorkflowEntry — collapsible row for entries that have a workflow
────────────────────────────────────────────────────────────── */
const WorkflowEntry = memo(({ entry, onEdit }) => {
  const { fontSize, iconSize } = useFontSize();
  const styles = getStyles(fontSize);
  const iconSizeValue = increaseIconSize(14, iconSize);

  const [expanded, setExpanded] = useState(false);
  const startStr = formatTime(entry.start_time);
  const endStr = formatTime(entry.end_time);
  const totalStr = formatDuration(entry.start_time, entry.end_time);

  return (
    <View style={styles.workflowEntryCard}>
      <Pressable style={styles.workflowEntryHeader} onPress={() => setExpanded(v => !v)}>
        <Icon
          name={expanded ? 'chevron-down' : 'chevron-forward'}
          size={iconSizeValue}
          color="#333"
        />
        <View style={{ flex: 1 }}>
          {/clock/i.test(entry.status || '') ? (
            <Text style={styles.workflowEntryName} numberOfLines={1}>Clock</Text>
          ) : (
            <>
              <Text style={[styles.workflowEntryName, { color: Colors.black, fontFamily: FontsFamily.SOFIAPROBOLD }]} numberOfLines={1}>
                {(entry.work_order_interface_number || entry.work_order_id)
                  ? `#${entry.work_order_interface_number || entry.work_order_id} - `
                  : ''}
                {entry.work_order_name || ''}
              </Text>
              {!!entry.workflow_name && (
                <Text style={[styles.workflowEntryName, { color: Colors.black, fontFamily: FontsFamily.SOFIAPROBOLD }]} numberOfLines={1}>
                  {entry.workflow_name}
                </Text>
              )}
            </>
          )}
        </View>
        {totalStr && (
          <Text style={styles.workflowEntryTotalLabel}>
            {'Total '}<Text style={styles.workflowEntryTotalValue}>{totalStr}</Text>
          </Text>
        )}
      </Pressable>

      {expanded && (
        <View style={styles.workflowEntryBody}>
          <View style={styles.entryTopRow}>
            <View style={styles.entryStatusWrap}>
              <View style={styles.statusRow}>
                <Text style={styles.entryStatusText}>
                  {entry.status}
                </Text>
              </View>
            </View>
            <View style={styles.timeBtnsRow}>
              {startStr && (
                <TimeBtn time={startStr} onPress={() => onEdit?.(entry, 'START')} />
              )}
              {endStr && (
                <TimeBtn time={endStr} onPress={() => onEdit?.(entry, 'END')} />
              )}
            </View>
          </View>
        </View>
      )}
    </View>
  );
});

/* ──────────────────────────────────────────────────────────────
   TimeEntry — one timesheet row; delegates to WorkflowEntry when workflow present
────────────────────────────────────────────────────────────── */
const TimeEntry = memo(({ entry, onEdit }) => {
  const { fontSize } = useFontSize();
  const styles = getStyles(fontSize);

  if (entry.workflow_name) {
    return <WorkflowEntry entry={entry} onEdit={onEdit} />;
  }

  const startStr = formatTime(entry.start_time);
  const endStr = formatTime(entry.end_time);

  return (
    <View style={styles.entryBlock}>
      <View style={styles.entryTopRow}>
        <View style={styles.entryStatusWrap}>
          <View style={styles.statusRow}>
            <Text style={styles.entryStatusText}>
              {entry.status}
            </Text>
          </View>
        </View>

        <View style={styles.timeBtnsRow}>
          {startStr && (
            <TimeBtn time={startStr} onPress={() => onEdit?.(entry, 'START')} />
          )}
          {endStr && (
            <TimeBtn time={endStr} onPress={() => onEdit?.(entry, 'END')} />
          )}
        </View>
      </View>
    </View>
  );
});

/* ──────────────────────────────────────────────────────────────
   WorkOrderRow — grouped row per work order (job link + entries)
────────────────────────────────────────────────────────────── */
const WorkOrderRow = memo(({ group, onPressJob, onEdit }) => {
  const { fontSize } = useFontSize();
  const styles = getStyles(fontSize);

  return (
    <View style={styles.groupRow}>
      {/* Left — job number + location as blue tappable links */}
      <Pressable style={styles.jobColumn} onPress={() => onPressJob?.(group)}>
        {/clock/i.test(group.entries?.[0]?.status || '') ? (
          <Text style={styles.jobNumber}>Clock</Text>
        ) : (
          <Text style={styles.jobNumber}>
            #{group.work_order_interface_number || group.work_order_id}
            {!!group.work_order_name && `  ${group.work_order_name}`}
          </Text>
        )}
      </Pressable>

      {/* Right — stacked time entries */}
      <View style={styles.entriesColumn}>
        {group.entries.map((entry, idx) => (
          <React.Fragment key={entry.work_order_timesheet_id ?? idx}>
            {idx > 0 && <View style={styles.entrySeparator} />}
            <TimeEntry entry={entry} onEdit={onEdit} />
          </React.Fragment>
        ))}
      </View>
    </View>
  );
});

/* ──────────────────────────────────────────────────────────────
   DailyTimeLog — main exported component

   Props:
     data       — flat array of timesheet entries (from DB / API)
     onClockIn  — called when "Clock In" button pressed
     onPressJob — called with the group object when a job link is tapped
     onEdit     — called with (entry, 'START' | 'END') when a time is tapped
────────────────────────────────────────────────────────────── */
export default function DailyTimeLog({
  data = [],
  onClockIn,
  onPressJob,
  onEdit,
  onPressArrow,
  showHeader = true,
}) {
  const { fontSize, iconSize } = useFontSize();
  const styles = getStyles(fontSize);
  const iconSizeValue = increaseIconSize(16, iconSize);

  /* Group flat entries by work_order_id, preserving insertion order */
  const grouped = useMemo(() => {
    const map = new Map();
    data.forEach((item) => {
      const key = item.work_order_id ?? item.work_order_interface_number;
      if (!map.has(key)) {
        map.set(key, {
          work_order_id: item.work_order_id,
          work_order_interface_number: item.work_order_interface_number,
          work_order_name: item.work_order_name,
          location_name: item.location_name,
          entries: [],
        });
      }
      map.get(key).entries.push(item);
    });
    return Array.from(map.values());
  }, [data]);

  const renderItem = useCallback(
    ({ item }) => (
      <WorkOrderRow group={item} onPressJob={onPressJob} onEdit={onEdit} />
    ),
    [onPressJob, onEdit],
  );

  const keyExtractor = useCallback(
    (item) => String(item.work_order_id ?? item.work_order_interface_number),
    [],
  );

  return (
    <View style={styles.card}>
      {showHeader && (
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TimeLogIcon width={22} height={22} />
            <Text style={styles.headerTitle}>Daily Time Log</Text>
          </View>

          <Pressable style={styles.clockInBtn} onPress={onClockIn}>
            <Text style={styles.clockInText}>Clock In</Text>
            <Icon name="time-outline" size={iconSizeValue} color={Colors.black} />
          </Pressable>
        </View>
      )}

      {/* ── Table ──────────────────────────────────────────── */}
      <View style={styles.tableContainer}>
        {/* Column label */}
        <Pressable style={styles.tableHeader} onPress={onPressArrow} disabled={!onPressArrow}>
          <Text style={styles.tableHeaderText}>Time</Text>
          <Icon name="arrow-forward" size={iconSizeValue} color={onPressArrow ? Colors.black : Colors.gray1} />
        </Pressable>

        <FlatList
          data={grouped}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={styles.rowSeparator} />}
          ListEmptyComponent={
            <View style={styles.emptyView}>
              <Text style={styles.emptyText}>No time log entries</Text>
            </View>
          }
          scrollEnabled={false}
          removeClippedSubviews={false}
        />
      </View>
    </View>
  );
}

/* ──────────────────────────────────────────────────────────────
   Styles
────────────────────────────────────────────────────────────── */
const JOB_COL_WIDTH = 64;

const getStyles = (fontSize = 0) => StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.gray5,
    overflow: 'hidden',
    shadowColor: Colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
    letterSpacing: 0.2,
  },
  clockInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.white,
  },
  clockInText: {
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
  },

  /* Table */
  tableContainer: {
    borderTopWidth: 1,
    borderTopColor: Colors.gray5,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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

  /* Work-order row */
  groupRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginHorizontal: 4,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
  },
  rowSeparator: {
    height: 4,
  },

  /* Job column (left) */
  jobColumn: {
    width: JOB_COL_WIDTH,
    paddingRight: 6,
    justifyContent: 'flex-start',
  },
  jobNumber: {
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.blue7,
    textDecorationLine: 'underline',
    marginBottom: 2,
  },
  locationName: {
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.blue7,
    textDecorationLine: 'underline',
    flexWrap: 'wrap',
  },
  workOrderName: {
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.blue7,
    flexWrap: 'wrap',
    marginTop: 2,
  },

  /* Entries column (right) */
  entriesColumn: {
    flex: 1,
  },
  entrySeparator: {
    height: 8,
  },

  /* Single time entry */
  entryBlock: {
    gap: 2,
  },
  entryTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  entryStatusWrap: {
    width: 115,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
    flexDirection: 'column',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#444',
    marginLeft: 4,
  },
  entryStatusText: {
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontWeight: '700',
    color: '#444',
    textAlign: 'center',
  },
  timeBtnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
  },
  timeBtn: {
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: Colors.white,
  },
  timeBtnText: {
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.black2,
    textAlign: 'center',
  },
  /* Workflow collapsible entry */
  workflowEntryCard: {
    paddingBottom: 4,
    backgroundColor: "#f5f5f5",
    borderRadius: 6,
    paddingHorizontal: 6,
  },
  workflowEntryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  workflowEntryId: {
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.blue7,
  },
  workflowEntryName: {
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.blue7,
    flex: 1,
  },
  workflowEntryTotalLabel: {
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.gray1,
  },
  workflowEntryTotalValue: {
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.gray1,
  },
  workflowEntryBody: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },

  /* Empty state */
  emptyView: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
    color: Colors.gray3,
  },
});
