import React, {useCallback, useMemo} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import Strings from '../../../utils/Strings';
import EmptyListView from '../../../components/molecules/EmptyListView';
import WoAssignmentCard from './WoAssignmentCard';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import {useFontSize} from '../../../components/FontSizeContext';
import EstimateCard from '../../estimate/list/EstimateCard';
import useEstimateStore from '../../estimate/store/useEstimateStore';
import useEstimateListLoader from '../../estimate/list/useEstimateListLoader';
import useTaskStore from '../../../store/UseTaskStore';
import {useTaskListLoader} from '../../task/utils/taskLocalData';
import WoTaskItem from '../../task/components/list/WoTaskItem';
import {taskMatchesSearch} from '../../task/components/list/WoTaskCard';

const ESTIMATE_ITEM = 'estimate';
const TASK_ITEM = 'task';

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
  const taskIds = useTaskStore(state => state.taskIds);
  const tasksById = useTaskStore(state => state.tasksById);
  const reloadTasks = useTaskListLoader();

  // Estimates first, then tasks, then the work order assignments. The search
  // text filters tasks here (the work orders arrive already filtered).
  const listData = useMemo(
    () => [
      ...estimateIds.map(estimateId => ({type: ESTIMATE_ITEM, estimateId})),
      ...taskIds
        .filter(taskId => taskMatchesSearch(tasksById[taskId], search))
        .map(taskId => ({type: TASK_ITEM, taskId})),
      ...(allWoAssignAndWoIds ?? []),
    ],
    [estimateIds, taskIds, tasksById, search, allWoAssignAndWoIds],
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
