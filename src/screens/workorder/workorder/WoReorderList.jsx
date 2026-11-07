import React, {useCallback, useEffect, useState} from 'react';
import {BackHandler, StyleSheet, View} from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {Gesture, GestureDetector, ScrollView} from 'react-native-gesture-handler';
import Strings from '../../../utils/Strings';
import {theme} from '../../../theme';
import EmptyListView from '../../../components/molecules/EmptyListView';
import WoReorderRow from './WoReorderRow';
import WoReorderFooter from './WoReorderFooter';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import {useWoListOrderStore} from '../Store/WoListOrderStore';

// Hold this long before a row lifts, so a swipe still scrolls the list.
const HOLD_MS = 150;
const GAP = theme.spacing.sm;
const MOVE = {duration: 180};

const rowKey = row => String(row?.assignmentId);
const toPositions = rows => Object.fromEntries(rows.map((row, index) => [rowKey(row), index]));

// One row, placed at index × slot height. While held it follows the finger and
// the rows it passes slide into its old slot; on release it settles into its
// slot and the list reads the new order from `positions`.
const DraggableSlot = ({row, positions, slot, count, onDragState, onDrop}) => {
  const id = rowKey(row);
  const top = useSharedValue((positions.value[id] ?? 0) * slot);
  const startTop = useSharedValue(0);
  const dragging = useSharedValue(false);
  const [isActive, setIsActive] = useState(false);

  // Another row moved this one (or Reset did): slide to the new slot.
  useAnimatedReaction(
    () => positions.value[id],
    (index, previous) => {
      if (index !== previous && index !== undefined && !dragging.value) {
        top.value = withTiming(index * slot, MOVE);
      }
    },
  );

  const pan = Gesture.Pan()
    .activateAfterLongPress(HOLD_MS)
    .onStart(() => {
      dragging.value = true;
      startTop.value = top.value;
      runOnJS(setIsActive)(true);
      runOnJS(onDragState)(true);
    })
    .onUpdate(event => {
      const maxTop = (count - 1) * slot;
      top.value = Math.min(Math.max(startTop.value + event.translationY, 0), maxTop);
      const from = positions.value[id];
      const to = Math.round(top.value / slot);
      if (to === from) return;
      // Rows between the old and new slot shift one place toward the old one.
      const next = {};
      for (const key in positions.value) {
        const index = positions.value[key];
        if (key === id) next[key] = to;
        else if (from < to && index > from && index <= to) next[key] = index - 1;
        else if (from > to && index >= to && index < from) next[key] = index + 1;
        else next[key] = index;
      }
      positions.value = next;
    })
    .onFinalize(() => {
      if (!dragging.value) return;
      dragging.value = false;
      top.value = withTiming(positions.value[id] * slot, MOVE);
      runOnJS(setIsActive)(false);
      runOnJS(onDragState)(false);
      runOnJS(onDrop)(positions.value);
    });

  const style = useAnimatedStyle(() => ({
    top: top.value,
    zIndex: dragging.value ? 10 : 0,
    elevation: dragging.value ? 6 : 0,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.slot, {height: slot}, style]}>
        <WoReorderRow
          assignmentId={row.assignmentId}
          scheduled={row.scheduled}
          scheduledTime={row.scheduled_time}
          isActive={isActive}
        />
      </Animated.View>
    </GestureDetector>
  );
};

// Reorder mode. The rows are copied once when it opens and only change on a
// drop or Reset; the work order store keeps updating (sync, running timers) and
// none of that reaches the rows being moved. Each drop or Reset is kept as the
// draft; the header's Save writes it, its back arrow (or Android back) drops it.
const WoReorderList = ({initialRows, fontSize}) => {
  const [rows, setRows] = useState(initialRows);
  const [rowHeight, setRowHeight] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const positions = useSharedValue(toPositions(initialRows));
  const slot = rowHeight + GAP;

  // Reset (or a drop) gives new rows; the slots follow.
  useEffect(() => {
    positions.value = toPositions(rows);
  }, [rows, positions]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      useWoListOrderStore.getState().stopReordering();
      return true;
    });
    return () => subscription.remove();
  }, []);

  const handleDrop = useCallback(nextPositions => {
    setRows(current => {
      const next = [...current].sort((a, b) => nextPositions[rowKey(a)] - nextPositions[rowKey(b)]);
      useWoListOrderStore.getState().setDraft(next.map(rowKey));
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    const scheduleRows = useWorkOrderListStore.getState().allWoAssignAndWoIds ?? [];
    setRows(scheduleRows);
    useWoListOrderStore.getState().setDraft(scheduleRows.map(rowKey), true);
  }, []);

  return (
    <View style={styles.container}>
      {rows.length === 0 ? (
        <View style={styles.emptyContainer}>
          <EmptyListView message={Strings.THEREARENOWOTODISPLAY} fontSize={fontSize} />
        </View>
      ) : (
        <ScrollView scrollEnabled={!isDragging} contentContainerStyle={styles.content}>
          {/* Every row is the same height; one hidden copy measures it. */}
          <View
            style={styles.measure}
            pointerEvents="none"
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden={true}
            onLayout={e => setRowHeight(e.nativeEvent.layout.height)}>
            <WoReorderRow
              assignmentId={rows[0].assignmentId}
              scheduled={rows[0].scheduled}
              scheduledTime={rows[0].scheduled_time}
            />
          </View>
          {rowHeight > 0 && (
            <View style={{height: rows.length * slot}}>
              {rows.map(row => (
                <DraggableSlot
                  key={rowKey(row)}
                  row={row}
                  positions={positions}
                  slot={slot}
                  count={rows.length}
                  onDragState={setIsDragging}
                  onDrop={handleDrop}
                />
              ))}
            </View>
          )}
        </ScrollView>
      )}
      <WoReorderFooter onReset={handleReset} />
    </View>
  );
};

export default WoReorderList;

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: 'white'},
  emptyContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  content: {paddingHorizontal: theme.spacing.sm, paddingTop: GAP, paddingBottom: 24},
  measure: {position: 'absolute', left: theme.spacing.sm, right: theme.spacing.sm, opacity: 0},
  slot: {position: 'absolute', left: 0, right: 0, paddingBottom: GAP},
});
