import {useEffect, useMemo} from 'react';
import {useWorkOrderListStore} from './WorkOrderListStore';
import {useWoListOrderStore} from './WoListOrderStore';
import useEstimateStore from '../../estimate/store/useEstimateStore';
import useTaskStore from '../../../store/UseTaskStore';
import {taskMatchesSearch} from '../../task/components/list/WoTaskCard';
import {useRolePermission, useRolePermissionUnlessDenied} from '../../../utils/rolePermissions';
import {applyListOrder, buildScheduleList} from './woListItems';

const toTaskRows = (taskIds, tasksById) => taskIds.map(taskId => ({...tasksById[taskId], taskId}));
const toEstimateRows = (estimateIds, estimatesById) =>
  estimateIds.map(estimateId => ({...estimatesById[estimateId], estimateId}));

/**
 * The Work Orders list rows: work orders, tasks and estimates by schedule, then
 * the tech's saved order on top (unless a role sets workOrders.list.reorder to
 * false). The search text filters tasks here; the work orders arrive already
 * filtered (WoDateFilterSection.searchFilterFunction).
 *
 * withSavedOrder false: the schedule order alone (the reorder screen's Reset).
 */
const useWoListItems = (search = '', {withSavedOrder = true} = {}) => {
  const workOrders = useWorkOrderListStore(state => state.allWoAssignAndWoIds);
  const estimateIds = useEstimateStore(state => state.estimateIds);
  const estimatesById = useEstimateStore(state => state.estimatesById);
  const taskIds = useTaskStore(state => state.taskIds);
  const tasksById = useTaskStore(state => state.tasksById);
  // workOrders.task.view off: no tasks in the list.
  const canViewTasks = useRolePermission('workOrders.task.view');
  const canReorder = useRolePermissionUnlessDenied('workOrders.list.reorder');
  const savedOrder = useWoListOrderStore(state => state.order);

  // The saved order belongs to whoever is signed in, so read it each time the list mounts.
  useEffect(() => {
    useWoListOrderStore.getState().loadOrder();
  }, []);

  return useMemo(() => {
    const visibleTaskIds = (canViewTasks ? taskIds : []).filter(taskId =>
      taskMatchesSearch(tasksById[taskId], search),
    );
    const list = buildScheduleList({
      workOrders: workOrders ?? [],
      tasks: toTaskRows(visibleTaskIds, tasksById),
      estimates: toEstimateRows(estimateIds, estimatesById),
    });
    return canReorder && withSavedOrder ? applyListOrder(list, savedOrder) : list;
  }, [workOrders, estimateIds, estimatesById, taskIds, tasksById, canViewTasks, search, canReorder, withSavedOrder, savedOrder]);
};

export default useWoListItems;

/**
 * Every row on the device (all downloaded work orders, every task, every
 * estimate) in the current order: what a save merges the dragged rows into,
 * so rows the list isn't showing right now keep their place.
 */
export const getAllListKeys = () => {
  const {allWoAssignAndWoIdsMaster} = useWorkOrderListStore.getState();
  const {estimateIds, estimatesById} = useEstimateStore.getState();
  const {taskIds, tasksById} = useTaskStore.getState();
  const {order} = useWoListOrderStore.getState();
  const workOrders = [...(allWoAssignAndWoIdsMaster ?? [])].sort(
    (a, b) => `${a?.scheduled}T${a?.scheduled_time}`.localeCompare(`${b?.scheduled}T${b?.scheduled_time}`),
  );
  const list = buildScheduleList({
    workOrders,
    tasks: toTaskRows(taskIds ?? [], tasksById ?? {}),
    estimates: toEstimateRows(estimateIds ?? [], estimatesById ?? {}),
  });
  return applyListOrder(list, order).map(row => row.key);
};
