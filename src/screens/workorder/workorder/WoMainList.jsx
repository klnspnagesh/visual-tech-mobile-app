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
import {WORK_ORDER_TOUR_ID} from './WorkOrderWalkthrough';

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

  // Estimates first, then the work order assignments.
  const listData = useMemo(
    () => [
      ...estimateIds.map(estimateId => ({type: ESTIMATE_ITEM, estimateId})),
      ...(allWoAssignAndWoIds ?? []),
    ],
    [estimateIds, allWoAssignAndWoIds],
  );

  const handleRefresh = useCallback(() => {
    reloadEstimates();
    onRefresh?.();
  }, [reloadEstimates, onRefresh]);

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
