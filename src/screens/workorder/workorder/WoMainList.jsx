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

const ESTIMATE_ITEM = 'estimate';

const WoMainList = ({
  navigation,
  openModal,
  isRefreshing,
  onRefresh,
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

  // Estimates first, then the work order assignments.
  const listData = useMemo(
    () => [
      ...estimateIds.map(estimateId => ({type: ESTIMATE_ITEM, estimateId})),
      ...orderedWorkOrders,
    ],
    [estimateIds, orderedWorkOrders],
  );

  const handleRefresh = useCallback(() => {
    reloadEstimates();
    onRefresh?.();
  }, [reloadEstimates, onRefresh]);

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
