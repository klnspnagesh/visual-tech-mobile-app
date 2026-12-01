import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import moment from 'moment';
import Colors, {getContrastTextColor} from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import {theme} from '../../../../theme';
import {moderateScale, scale} from '../../../../utils/Responsive';
import {work_order_test_ids} from '../../../../utils/AutomationTestId';
import Workorderstyles from '../../../workorder/workorder/WorkorderStyles';
import {isOfflineTask} from '../../../../sqlDatabase/LocalDbComponents/DbTask';

export const getTaskKey = (task, index) => task?.task_id ?? task?.uuid_id ?? index;

// "Task #123". A task created offline has no server number until it syncs, so
// it shows its uuid ("Task #a1b2...") until then.
export const getTaskTitle = (task, index) =>
  isOfflineTask(task)
    ? `Task #${task?.uuid_id ?? ''}`
    : `Task #${task?.task_id ?? (index != null ? index + 1 : '')}`;

export const formatTaskAddress = task =>
  [task?.address, task?.city, task?.state, task?.zip]
    .map(part => (typeof part === 'string' ? part.trim() : part))
    .filter(Boolean)
    .join(', ');

// {date: '12/25/2026', time: '9:30 AM'}; time is '' when there is no valid one.
const getTaskScheduleParts = task => {
  if (!task?.scheduled) return {date: '', time: ''};
  const day = moment(task.scheduled);
  const time = moment(String(task?.scheduled_time ?? '').slice(0, 8), 'HH:mm:ss', true);
  return {
    date: day.isValid() ? day.format('MM/DD/YYYY') : String(task.scheduled),
    time: time.isValid() ? time.format('h:mm A') : '',
  };
};

// "12/25/2026 9:30 AM"; the date alone when there is no valid time.
export const formatTaskScheduled = task => {
  const {date, time} = getTaskScheduleParts(task);
  return time ? `${date} ${time}` : date;
};

// "9:30 AM on 12/25/2026", the order the work order card shows (WoCardSchedule).
const formatTaskCardSchedule = task => {
  const {date, time} = getTaskScheduleParts(task);
  return time ? `${time} on ${date}` : date;
};

// SQLite hands booleans back as 1 / 'true' as well as true.
const isSet = value => value === true || value === 1 || value === '1' || value === 'true';

// The task's status; when the server sends none (GetTechData often has ""),
// the furthest step its progress fields show, so the badge is never empty.
export const getTaskStatusLabel = task => {
  const status = typeof task?.status === 'string' ? task.status.trim() : '';
  if (status) return status;
  if (task?.done_at) return Strings.TASKSTATUSDONE;
  if (task?.started_at) return Strings.TASKSTATUSSTARTED;
  if (isSet(task?.arrived)) return Strings.TASKSTATUSARRIVED;
  if (task?.traveling_at) return Strings.TASKSTATUSTRAVELING;
  if (isSet(task?.received)) return Strings.TASKSTATUSRECEIVED;
  return Strings.TASKSTATUSOPEN;
};

// Work order list search for tasks (local, no API: tasks are already on the
// device): number, note, work order, task type, status and address.
export const taskMatchesSearch = (task, searchText) => {
  const text = searchText?.trim().toLowerCase();
  if (!text) return true;
  return [
    isOfflineTask(task) ? task?.uuid_id : task?.task_id,
    task?.note,
    task?.interface_number,
    task?.schedule_type_code,
    getTaskStatusLabel(task),
    formatTaskAddress(task),
  ].some(value => value?.toString().toLowerCase().includes(text));
};

// Same badge as the work order card (WoCardAddress): the status colour, or the
// default blue, with a text colour that stays readable on it. Used by the card
// and by WoTaskDetailsModal.
export const TaskStatusBadge = ({task, testID}) => {
  const statusBg = task?.status_color || Colors.STATUS_DEFAULT_COLOR;
  return (
    <View style={[styles.statusBadge, {backgroundColor: statusBg}]}>
      <Text
        testID={testID}
        accessibilityLabel={testID}
        style={[styles.statusBadgeText, {color: getContrastTextColor(statusBg)}]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}>
        {getTaskStatusLabel(task).toUpperCase()}
      </Text>
    </View>
  );
};

// One row of the Tasks list: what web's task card shows (number, address,
// scheduled, status). Tapping it opens the task's full info (WoTaskDetailsModal).
const WoTaskCard = ({task, index, onPress}) => {
  const taskKey = getTaskKey(task, index);
  const address = formatTaskAddress(task);
  const scheduled = formatTaskCardSchedule(task);
  return (
    <Pressable
      testID={work_order_test_ids.work_order_task_card(taskKey)}
      // Not one accessibility element, so the number/status ids inside stay
      // visible to Appium on iOS (as EstimateCard).
      accessible={false}
      accessibilityLabel={work_order_test_ids.work_order_task_card(taskKey)}
      onPress={() => onPress?.(task)}
      style={({pressed}) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.row}>
        <Text
          testID={work_order_test_ids.work_order_task_number(taskKey)}
          style={styles.title}
          numberOfLines={1}
          ellipsizeMode="tail">
          {getTaskTitle(task, index)}
        </Text>
        {/* OLD: outlined green pill, only drawn when task.status was set:
        {task?.status ? (
          <View style={styles.statusPill}>
            <Text testID={work_order_test_ids.work_order_task_status(taskKey)} style={styles.statusText}
              numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
              {task.status}
            </Text>
          </View>
        ) : null} */}
        <TaskStatusBadge task={task} testID={work_order_test_ids.work_order_task_status(taskKey)} />
      </View>
      {/* Note, address and schedule use the work order card's text styles:
          customer name (customerText), address and schedule (reqDate). */}
      {task?.note ? (
        <Text style={Workorderstyles.customerText()} numberOfLines={2} ellipsizeMode="tail">
          {task.note}
        </Text>
      ) : null}
      {address ? (
        <Text style={Workorderstyles.reqDate()} numberOfLines={2}>
          {address}
        </Text>
      ) : null}
      {/* OLD: {scheduled ? <Text style={styles.detailText}>{`on ${scheduled}`}</Text> : null} */}
      {scheduled ? <Text style={Workorderstyles.reqDate()}>{scheduled}</Text> : null}
    </Pressable>
  );
};

export default React.memo(WoTaskCard);

// Frame matches WoCard / EstimateCard so tasks look like the other list cards.
const styles = StyleSheet.create({
  card: {
    borderWidth: 1.5,
    borderColor: Colors.TXTINPT,
    borderRadius: moderateScale(5),
    marginTop: scale(6),
    marginHorizontal: scale(6),
    paddingHorizontal: scale(theme.spacing.xs),
    paddingVertical: scale(theme.spacing.xs),
    gap: scale(theme.spacing.xxs),
    backgroundColor: Colors.white,
  },
  cardPressed: {
    opacity: 0.6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: scale(theme.spacing.sm),
  },
  title: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: theme.letterSpacing.tight,
    color: Colors.black2,
  },
  statusPill: {
    flexShrink: 0,
    maxWidth: '45%',
    borderWidth: 1,
    borderColor: Colors.green,
    borderRadius: moderateScale(theme.radius.pill),
    paddingHorizontal: scale(theme.spacing.md),
    paddingVertical: scale(theme.spacing.xxs),
  },
  statusText: {
    color: Colors.green,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
  },
  // Matches the work order card's status badge (WoCardAddress).
  statusBadge: {
    flexShrink: 0,
    maxWidth: '45%',
    minHeight: 20,
    paddingHorizontal: scale(10),
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadgeText: {
    fontSize: theme.fontSize.xxs,
    fontFamily: theme.fontFamily.regular,
    fontWeight: theme.fontWeight.bold,
    letterSpacing: theme.letterSpacing.widest,
  },
  detailText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray6,
  },
});
