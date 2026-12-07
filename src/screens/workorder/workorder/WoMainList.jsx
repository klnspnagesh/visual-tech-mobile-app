import React, {useCallback, useEffect, useMemo} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import Strings from '../../../utils/Strings';
import EmptyListView from '../../../components/molecules/EmptyListView';
import WoAssignmentCard from './WoAssignmentCard';
import WoReorderList from './WoReorderList';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import {applyWoListOrder, useWoListOrderStore} from '../Store/WoListOrderStore';
import {useFontSize} from '../../../components/FontSizeContext';
import {useRolePermissionUnlessDenied} from '../../../utils/rolePermissions';
import EstimateCard from '../../estimate/list/EstimateCard';
import useEstimateStore from '../../estimate/store/useEstimateStore';
import useEstimateListLoader from '../../estimate/list/useEstimateListLoader';
import useTaskStore from '../../../store/UseTaskStore';
import {useTaskListLoader} from '../../task/utils/taskLocalData';
import WoTaskItem from '../../task/components/list/WoTaskItem';
import {taskMatchesSearch} from '../../task/components/list/WoTaskCard';
import {normalizeTime} from './workOrderUtils/WorkOrderUtils';
import {useRolePermission} from '../../../utils/rolePermissions';

const ESTIMATE_ITEM = 'estimate';
const TASK_ITEM = 'task';

// Scheduled date + time as a number, read the way the work order list sorts
// (WorkOrderListStore.transformWorkOrders), so tasks and work orders share one
// timeline. Unscheduled / unreadable: Infinity, at the bottom.
const scheduleSortValue = (scheduled, scheduledTime) => {
  const day = String(scheduled ?? '').slice(0, 10);
  if (!day) return Infinity;
  const value = new Date(`${day}T${normalizeTime(scheduledTime)}`).getTime();
  return Number.isNaN(value) ? Infinity : value;
};

const WoMainList = ({
  navigation,
  openModal,
  isRefreshing,
  onRefresh,
  search,
}) => {
  const {fontSize} = useFontSize();
  const allWoAssignAndWoIds = useWorkOrderListStore((state) => state.allWoAssignAndWoIds);
  const estimateIds = useEstimateStore(state => state.estimateIds);
  const reloadEstimates = useEstimateListLoader();
  // On for every tech unless a role sets workOrders.list.reorder to false; then the list stays in schedule order, even if an order was saved earlier.
  const canReorder = useRolePermissionUnlessDenied('workOrders.list.reorder');
  const savedOrder = useWoListOrderStore(state => state.order);
  const order = canReorder ? savedOrder : null;
  const isReordering = useWoListOrderStore(state => state.isReordering) && canReorder;

  // The saved order belongs to whoever is signed in, so read it each time the list mounts.
  useEffect(() => {
    useWoListOrderStore.getState().loadOrder();
  }, []);

  // The tech's own order (if they set one) on top of the schedule order.
  const orderedWorkOrders = useMemo(
    () => applyWoListOrder(allWoAssignAndWoIds ?? [], order),
    [allWoAssignAndWoIds, order],
  );
  const taskIds = useTaskStore(state => state.taskIds);
  const tasksById = useTaskStore(state => state.tasksById);
  const reloadTasks = useTaskListLoader();
  // workOrders.task.view off: no tasks in the list.
  const canViewTasks = useRolePermission('workOrders.task.view');

  // OLD: estimates, then every task, then the work order assignments.
  // Estimates first; then work orders and tasks in one list by scheduled date
  // and time, earliest at the top, so the latest-scheduled (e.g. one just
  // created) is at the bottom. The search text filters tasks here (the work
  // orders arrive already filtered).
  const listData = useMemo(() => {
    const tasks = (canViewTasks ? taskIds : [])
      .filter(taskId => taskMatchesSearch(tasksById[taskId], search))
      .map(taskId => {
        const task = tasksById[taskId];
        return {
          type: TASK_ITEM,
          taskId,
          sortAt: scheduleSortValue(task?.scheduled, task?.scheduled_time),
          // An offline task's placeholder id is -(time created): newer than
          // every synced task, in the order they were created.
          createdOrder: Math.abs(Number(task?.task_id)) || 0,
        };
      })
      // Same time: the older (lower id) one first.
      .sort((a, b) => a.sortAt - b.sortAt || a.createdOrder - b.createdOrder);

    // Merge into the work orders, which keep their own order (by schedule, or
    // the tech's saved order); at the same time the work order stays ahead of the task.
    const workOrders = orderedWorkOrders;
    const merged = [];
    let t = 0;
    workOrders.forEach(wo => {
      const woAt = scheduleSortValue(wo?.scheduled, wo?.scheduled_time);
      while (t < tasks.length && tasks[t].sortAt < woAt) merged.push(tasks[t++]);
      merged.push(wo);
    });
    while (t < tasks.length) merged.push(tasks[t++]);

    return [
      ...estimateIds.map(estimateId => ({type: ESTIMATE_ITEM, estimateId})),
      ...merged,
    ];
  }, [estimateIds, taskIds, tasksById, search, orderedWorkOrders, canViewTasks]);

  const handleRefresh = useCallback(() => {
    reloadEstimates();
    // The refresh writes GetWobydate's tables (task among them); read tasks after it.
    Promise.resolve(onRefresh?.()).finally(reloadTasks);
  }, [reloadEstimates, reloadTasks, onRefresh]);

  if (isReordering) {
    return <WoReorderList initialRows={orderedWorkOrders} fontSize={fontSize} />;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={listData}
        keyExtractor={(item) =>
          item?.type === ESTIMATE_ITEM
            ? `estimate-${item.estimateId}`
            : item?.type === TASK_ITEM
              ? `task-${item.taskId}`
              : item?.assignmentId?.toString()
        }
        initialNumToRender={5}
        refreshing={isRefreshing}
        onRefresh={handleRefresh}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={styles.contanerContainer}
        renderItem={({item}) =>
          item?.type === ESTIMATE_ITEM ? (
            <EstimateCard estimateId={item.estimateId} navigation={navigation} openModal={openModal} />
          ) : item?.type === TASK_ITEM ? (
            <WoTaskItem taskId={item.taskId} />
          ) : (
            <WoAssignmentCard
              assignmentId={item?.assignmentId}
              navigation={navigation}
              openModal={openModal}
            />
          )
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <EmptyListView message={Strings.THEREARENOWOTODISPLAY} fontSize={fontSize} />
          </View>
        }
      />
    </View>
  );
};

export default WoMainList;

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: 'white'},
  emptyContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  contanerContainer: {flexGrow: 1},
});
