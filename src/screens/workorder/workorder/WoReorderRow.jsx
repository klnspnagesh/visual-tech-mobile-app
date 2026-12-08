import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import moment from 'moment';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {work_order_test_ids} from '../../../utils/AutomationTestId';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import useEstimateStore from '../../estimate/store/useEstimateStore';
import useTaskStore from '../../../store/UseTaskStore';
import {formatTaskScheduled, getTaskTitle} from '../../task/components/list/WoTaskCard';
import {MathTruncStringHandler} from '../../../components/MathTruncHandler';
import {renameText} from '../../../Hooks/usePageNames';
import {ESTIMATE_ITEM, TASK_ITEM} from '../Store/woListItems';
import DragDotsIcon from '../../../assets/Images/DragDots.svg';

// What one row shows: a name (gives way when space runs out), a number (always
// shows), the type, and when it is scheduled.
const useRowText = item => {
  const wo = useWorkOrderListStore(state =>
    item.type === TASK_ITEM || item.type === ESTIMATE_ITEM ? null : state.workOrdersById?.[item.assignmentId],
  );
  const task = useTaskStore(state => (item.type === TASK_ITEM ? state.tasksById?.[item.taskId] : null));
  const estimate = useEstimateStore(state =>
    item.type === ESTIMATE_ITEM ? state.estimatesById?.[item.estimateId] : null,
  );

  if (item.type === TASK_ITEM) {
    return {name: getTaskTitle(task), number: '', type: renameText('Task'), when: formatTaskScheduled(task)};
  }
  if (item.type === ESTIMATE_ITEM) {
    const date = estimate?.estimate_date ? moment(estimate.estimate_date) : null;
    return {
      name: estimate?.name || renameText('Estimate'),
      number: MathTruncStringHandler(estimate?.interface_number || estimate?.estimate_id || ''),
      type: renameText('Estimate'),
      when: date?.isValid() ? date.local().format('MM/DD/YYYY h:mm A') : '',
    };
  }
  const time = item.scheduled_time ? moment(String(item.scheduled_time).slice(0, 8), 'HH:mm:ss', true) : null;
  return {
    name: wo?.name,
    number: wo?.interfacenumber || wo?.id,
    type: renameText('Work Order'),
    when: [
      item.scheduled ? moment(item.scheduled).format('MM/DD/YYYY') : '',
      time?.isValid() ? time.format('h:mm A') : '',
    ].filter(Boolean).join(' '),
  };
};

// Automation id: a work order keeps its assignment id alone (as before);
// tasks and estimates carry their type, so ids never clash.
const rowTestKey = item =>
  item.type === TASK_ITEM
    ? `task_${item.taskId}`
    : item.type === ESTIMATE_ITEM
      ? `estimate_${item.estimateId}`
      : String(item.assignmentId);

// One compact row on the reorder screen (WoListReorderScreen): enough to tell
// the rows apart, small enough that a day's list fits on screen while
// dragging. A long press anywhere on the row picks it up.
const WoReorderRow = ({item, drag, isActive}) => {
  const {name, number, type, when} = useRowText(item);
  const testKey = rowTestKey(item);

  return (
    <Pressable
      testID={work_order_test_ids.work_order_list_reorder_row(testKey)}
      accessible={true}
      accessibilityLabel={work_order_test_ids.work_order_list_reorder_row(testKey)}
      onLongPress={drag}
      delayLongPress={150}
      disabled={isActive}
      style={[styles.row, isActive && styles.rowActive]}>
      <View style={styles.textBlock}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, styles.name]} numberOfLines={1}>{name}</Text>
          {!!number && <Text style={[styles.title, styles.number]}>#{number}</Text>}
        </View>
        <Text style={styles.subtitle} numberOfLines={1}>
          {[type, when].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <View
        testID={work_order_test_ids.work_order_list_reorder_handle(testKey)}
        accessible={true}
        accessibilityLabel={work_order_test_ids.work_order_list_reorder_handle(testKey)}
        style={styles.handle}>
        <DragDotsIcon width={theme.iconSize.base} height={theme.iconSize.base} />
      </View>
    </Pressable>
  );
};

export default React.memo(WoReorderRow);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
    paddingLeft: theme.spacing.md,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: theme.radius.base,
    backgroundColor: Colors.white,
  },
  rowActive: {borderColor: Colors.blue7, elevation: 6},
  textBlock: {flex: 1},
  titleRow: {flexDirection: 'row', alignItems: 'center'},
  name: {flexShrink: 1},
  number: {flexShrink: 0, marginLeft: theme.spacing.xs},
  title: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: Colors.black2,
  },
  subtitle: {
    marginTop: theme.spacing.xxs,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
  },
  handle: {paddingHorizontal: theme.spacing.md, alignSelf: 'stretch', justifyContent: 'center'},
});
