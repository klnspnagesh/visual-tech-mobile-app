import React, {useCallback, useRef, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import DraggableFlatList, {ScaleDecorator} from 'react-native-draggable-flatlist';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {work_order_test_ids} from '../../../utils/AutomationTestId';
import {useFontSize} from '../../../components/FontSizeContext';
import EmptyListView from '../../../components/molecules/EmptyListView';
import Workorderstyles from './WorkorderStyles';
import WoReorderHeader from './WoReorderHeader';
import WoReorderRow from './WoReorderRow';
import WoReorderFooter from './WoReorderFooter';
import useWoListItems, {getAllListKeys} from '../Store/useWoListItems';
import {useWoListOrderStore} from '../Store/WoListOrderStore';
import {mergeVisibleOrder} from '../Store/woListItems';

// Nothing moved, a drag, or Reset (back to the schedule order).
const UNCHANGED = 'unchanged';
const DRAGGED = 'dragged';
const RESET = 'reset';

/**
 * Reorder the Work Orders list: work orders, tasks and estimates, the same rows
 * the list shows (useWoListItems). The rows are copied once when the screen
 * opens, so a sync or a running timer doesn't move them mid-drag. Save writes
 * the order and goes back; the back arrow (or Android back) leaves without
 * saving.
 */
const WoListReorderScreen = ({navigation}) => {
  const {fontSize} = useFontSize();
  const listRows = useWoListItems();
  const scheduleRows = useWoListItems('', {withSavedOrder: false});
  const [rows, setRows] = useState(listRows);
  const change = useRef(UNCHANGED);

  const onDragEnd = useCallback(({data}) => {
    change.current = DRAGGED;
    setRows(data);
  }, []);

  const onReset = useCallback(() => {
    change.current = RESET;
    setRows(scheduleRows);
  }, [scheduleRows]);

  const onCancel = useCallback(() => navigation.goBack(), [navigation]);

  const onSave = useCallback(() => {
    const store = useWoListOrderStore.getState();
    if (change.current === RESET) {
      // Back in schedule order: nothing to keep, so new rows follow the schedule.
      store.resetOrder();
    } else if (change.current === DRAGGED) {
      store.saveOrder(mergeVisibleOrder(getAllListKeys(), rows.map(row => row.key)));
    }
    navigation.goBack();
  }, [navigation, rows]);

  const renderItem = useCallback(
    ({item, drag, isActive}) => (
      <ScaleDecorator>
        <WoReorderRow item={item} drag={drag} isActive={isActive} />
      </ScaleDecorator>
    ),
    [],
  );

  return (
    <View style={styles.container}>
      <WoReorderHeader
        title={Strings.WO_REORDER_TITLE}
        headerStyle={Workorderstyles.headerStyle}
        textColor={Colors.shadow}
        textSize={theme.fontSize.xl}
        onCancel={onCancel}
        onSave={onSave}
      />
      <Text style={styles.hint}>{Strings.WO_REORDER_HINT}</Text>
      {rows.length === 0 ? (
        <View style={styles.emptyContainer}>
          <EmptyListView message={Strings.THEREARENOWOTODISPLAY} fontSize={fontSize} />
        </View>
      ) : (
        <DraggableFlatList
          testID={work_order_test_ids.work_order_list_reorder_list}
          data={rows}
          keyExtractor={item => item.key}
          renderItem={renderItem}
          onDragEnd={onDragEnd}
          containerStyle={styles.list}
          contentContainerStyle={styles.content}
        />
      )}
      <WoReorderFooter onReset={onReset} />
    </View>
  );
};

export default WoListReorderScreen;

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: Colors.white},
  hint: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
  },
  list: {flex: 1},
  content: {paddingHorizontal: theme.spacing.sm, paddingBottom: theme.spacing.lg},
  emptyContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
});
