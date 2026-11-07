import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import moment from 'moment';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {work_order_test_ids} from '../../../utils/AutomationTestId';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import DragDotsIcon from '../../../assets/Images/DragDots.svg';

// One compact row in reorder mode: enough to tell the work orders apart, small
// enough that a day's list fits on screen while dragging. WoReorderList moves
// it; every row is the same height (the date line is always there), which is
// what lets the list place rows by index.
const WoReorderRow = ({assignmentId, scheduled, scheduledTime, isActive}) => {
  const item = useWorkOrderListStore(state => state.workOrdersById?.[assignmentId]);
  const number = item?.interfacenumber || item?.id;
  const when = [
    scheduled ? moment(scheduled).format('MM/DD') : '',
    scheduledTime ? moment(scheduledTime, 'HH:mm:ss').format('h:mm A') : '',
  ].filter(Boolean).join(' ');

  return (
    <View
      testID={work_order_test_ids.work_order_list_reorder_row(assignmentId)}
      accessible={true}
      accessibilityLabel={work_order_test_ids.work_order_list_reorder_row(assignmentId)}
      style={[styles.row, isActive && styles.rowActive]}>
      <View style={styles.textBlock}>
        {/* The name gives way when space runs out; the number always shows. */}
        <View style={styles.titleRow}>
          <Text style={[styles.title, styles.name]} numberOfLines={1}>{item?.name}</Text>
          {!!number && <Text style={[styles.title, styles.number]}>#{number}</Text>}
        </View>
        <Text style={styles.subtitle} numberOfLines={1}>{when || ' '}</Text>
      </View>
      <View
        testID={work_order_test_ids.work_order_list_reorder_handle(assignmentId)}
        accessible={true}
        accessibilityLabel={work_order_test_ids.work_order_list_reorder_handle(assignmentId)}
        style={styles.handle}>
        <DragDotsIcon width={theme.iconSize.base} height={theme.iconSize.base} />
      </View>
    </View>
  );
};

export default React.memo(WoReorderRow);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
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
