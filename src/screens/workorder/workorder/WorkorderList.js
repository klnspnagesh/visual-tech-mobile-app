import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import React, { useCallback, useState } from 'react';
import Workorderstyles from './WorkorderStyles';
import WoCard from './WoCard/WoCard';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import { LIBRARY, notesTagsTypes } from '../../../utils/constants';
import { shallow, useWorkOrderListStore } from '../Store/WorkOrderListStore';
import CustomerModal from '../modals/customermodal/CustomerModal';
import SharingOptionsModal from './modals/SharingOptionsModal';
import LunchWoCard from './LunchWoCard';


const WorkorderList = ({
  workOrderByIds,
  navigation,
  loadMoreData,
  isRefreshing,
  onRefresh,
}) => {
  // const workOrderByIds = useWorkOrderListStore(
  //   (state) => state.workOrderByIds
  // );
  const {fontSize} = useFontSize();




  const [selectedWO, setSelectedWO] = useState(null);
  const [modalType, setModalType] = useState(null);
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  


  const openModal = useCallback((type, workOrder) => {
    console.log(workOrder, type, 'workOrder in open modal');
  setSelectedWO(workOrder);
  setModalType(type);
}, []);

const closeModal = useCallback(() => {
  setSelectedWO(null);
  setModalType(null);
}, []);



  return (
<View style={styles.container}>
  <FlatList
    data={workOrderByIds}
    keyExtractor={(item) => item?.assignmentId.toString()}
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
    renderItem={({ item: { assignmentId } }) => {
      const isTaskLunch = useWorkOrderListStore.getState().workOrdersById[assignmentId]?.isTaskLunch;
      if (isTaskLunch) {
        return <LunchWoCard assignmentId={assignmentId} navigation={navigation} />;
      }
      return (
        <WoCard
          assignmentId={assignmentId}
          navigation={navigation}
          openModal={openModal}
          isTaskLunch={isTaskLunch}
        />
      );
    }}
    ListEmptyComponent={
      <CustomText
        txtStyle={Workorderstyles.noWoTxt(fontSize)}
        text={Strings.THEREARENOWOTODISPLAY}
      />
    }
  />

      {modalType === "CUSTOMER" && selectedWO && (
        <CustomerModal
          custModalVisible={true}
          customerItem={selectedWO}
          closeCustomerModal={closeModal}
        />
      )}

      {modalType === "SHARE" && selectedWO && (
        <SharingOptionsModal
          visible={true}
          close={closeModal}
          url={selectedWO}
        />
      )}
</View>
  );
};

export default WorkorderList;

const styles = StyleSheet.create({
  container: {flex: 1,backgroundColor:'white'},
});
