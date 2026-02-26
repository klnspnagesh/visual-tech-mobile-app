import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import React from 'react';
import Workorderstyles from './WorkorderStyles';
import WoList from './WoList';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import LunchWoList from './LunchWoList';
import { notesTagsTypes } from '../../../utils/constants';
import { shallow, useWorkOrderListStore } from '../Store/WorkOrderListStore';


const WorkorderList = ({
  // workorderList,
  params,
  navigation,
  loadMoreData,
  selectedStatus,
  isRefreshing,
  onRefresh,
}) => {
  const workOrderByIds = useWorkOrderListStore(
    (state) => state.workOrderByIds
  );
  const {fontSize} = useFontSize();
console.log( 'workOrderListworkOrderList>>>>>>>',  'workOrderByIdsworkOrderByIds>>>>>>>', workOrderByIds)

  return (
<View style={styles.container}>
  <FlatList
    data={workOrderByIds}
    keyExtractor={(id) => id.toString()}
    initialNumToRender={5}
    onEndReached={loadMoreData}
    onEndReachedThreshold={0.1}
    refreshing={isRefreshing}
    onRefresh={onRefresh}
    keyboardShouldPersistTaps="always"
    contentContainerStyle={
      workOrderByIds?.length === 0
        ? Workorderstyles.noWoView
        : { paddingBottom: '10%' }
    }
    renderItem={({ item: assignmentId }) => (
      <WoList
        assignmentId={assignmentId}
        navigation={navigation}
      />
    )}
    ListEmptyComponent={
      <CustomText
        txtStyle={Workorderstyles.noWoTxt(fontSize)}
        text={Strings.THEREARENOWOTODISPLAY}
      />
    }
  />
</View>
  );
};

export default WorkorderList;

const styles = StyleSheet.create({
  container: {flex: 1,backgroundColor:'white'},
});
