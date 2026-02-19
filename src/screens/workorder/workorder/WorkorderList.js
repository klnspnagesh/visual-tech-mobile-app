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

const WorkorderList = ({
  workorderList,
  params,
  navigation,
  loadMoreData,
  selectedStatus,
  isRefreshing,
  onRefresh,
}) => {
  const {fontSize} = useFontSize();


  const filteredWorkOrders =
    selectedStatus?.length
      ? workorderList.filter(order => selectedStatus?.includes(order.status))
      : workorderList;


  return (
    <View style={styles.container}>
      {filteredWorkOrders?.length > 0 ? (
        <FlatList
          data={filteredWorkOrders}
          keyExtractor={item =>  item?.assignment_id?.toString() || item?.assignmentId?.toString()}
          initialNumToRender={5}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.1}
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          renderItem={({item}) => {
            if (!item) {
              return null;
            }
            if (
              !item?.id &&
              Boolean(
                item?.isTaskLunch ??
                item?.Technician?.reference_type === notesTagsTypes.unapplied_time
              )
            ) {
              return (
                <LunchWoList item={item} params={params} navigation={navigation} />
              );
            }
            return (
              <WoList item={item} params={params} navigation={navigation} />
            );
          }}
          keyboardShouldPersistTaps="always"
          contentContainerStyle={{paddingBottom: '10%'}}
        />
      ) : (
        <ScrollView
          contentContainerStyle={Workorderstyles.noWoView}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
          }>
          <CustomText
            txtStyle={Workorderstyles.noWoTxt(fontSize)}
            text={Strings.THEREARENOWOTODISPLAY}
          />
        </ScrollView>
      )}
    </View>
  );
};

export default WorkorderList;

const styles = StyleSheet.create({
  container: {flex: 1,backgroundColor:'white'},
});
