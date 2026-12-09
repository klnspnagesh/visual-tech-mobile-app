import React, {useCallback, useMemo} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import Strings from '../../../utils/Strings';
import EmptyListView from '../../../components/molecules/EmptyListView';
import WoAssignmentCard from './WoAssignmentCard';
import {useFontSize} from '../../../components/FontSizeContext';
import EstimateCard from '../../estimate/list/EstimateCard';
import useEstimateListLoader from '../../estimate/list/useEstimateListLoader';
import {WORK_ORDER_TOUR_ID} from './WorkOrderWalkthrough';
import {useTaskListLoader} from '../../task/utils/taskLocalData';
import WoTaskItem from '../../task/components/list/WoTaskItem';
import useWoListItems from '../Store/useWoListItems';
import {ESTIMATE_ITEM, TASK_ITEM} from '../Store/woListItems';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import {useWoListOrderStore} from '../Store/WoListOrderStore';
import useEstimateStore from '../../estimate/store/useEstimateStore';
import useTaskStore from '../../../store/UseTaskStore';
import {arrangeListRows, hasListFilters, isDefaultListSort, listRowFields} from './workOrderUtils/woListSort';

const WoMainList = ({
  navigation,
  openModal,
  isRefreshing,
  onRefresh,
  search,
}) => {
  const {fontSize} = useFontSize();
  const reloadEstimates = useEstimateListLoader();
  const reloadTasks = useTaskListLoader();
  // The Filters sheet's sort (Sort by + direction) and filters (statuses, call types ticked).
  const listSort = useWoListOrderStore(state => state.listSort);
  const listFilters = useWorkOrderListStore(state => state.listFilters);
  // Their records, which the sort and filters read (a status change re-filters):
  // only listened to while a sort or filter is set, so the usual list doesn't
  // re-render on every work order update.
  const needsFields = !isDefaultListSort(listSort) || hasListFilters(listFilters);
  const workOrdersById = useWorkOrderListStore(state => (needsFields ? state.workOrdersById : null));
  const estimatesById = useEstimateStore(state => state.estimatesById);
  const tasksById = useTaskStore(state => state.tasksById);
  // Work orders, tasks and estimates by schedule: with the tech's saved order for
  // the usual sort (Date ascending); for any other sort, the original scheduled
  // order it starts from.
  const rows = useWoListItems(search, {withSavedOrder: isDefaultListSort(listSort)});
  const listData = useMemo(
    () =>
      arrangeListRows({
        scheduledRows: rows,
        listSort,
        listFilters,
        getFields: row => listRowFields(row, {workOrdersById, tasksById, estimatesById}),
      }),
    [rows, listSort, listFilters, workOrdersById, tasksById, estimatesById],
  );

  const handleRefresh = useCallback(() => {
    reloadEstimates();
    // The refresh writes GetWobydate's tables (task among them); read tasks after it.
    Promise.resolve(onRefresh?.()).finally(reloadTasks);
  }, [reloadEstimates, reloadTasks, onRefresh]);

  return (
    <View style={styles.container}>
      <FlatList
        data={listData}
        keyExtractor={item => item.key}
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
              walkthroughTourId={WORK_ORDER_TOUR_ID}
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
