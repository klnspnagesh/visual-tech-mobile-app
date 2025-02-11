import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import React, {useEffect} from 'react';
import Workorderstyles from './WorkorderStyles';
import WoList from './WoList';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import db from '../../../sqlDatabase/SqliteMainDb';

const WorkorderList = ({
  workorderList,
  params,
  navigation,
  loadMoreData,
  selectedStatus,
  isRefreshing,
  onRefresh,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const filteredWorkOrders =
    selectedStatus && selectedStatus?.length
      ? workorderList.filter(order => selectedStatus.includes(order.status))
      : workorderList;

  return (
    <View style={styles.container}>
      {filteredWorkOrders?.length > 0 ? (
        <FlatList
          data={filteredWorkOrders}
          keyExtractor={item => item?.id?.toString()}
          initialNumToRender={5}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.1}
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          renderItem={({item}) => {
            if (!item) {
              return null;
            }
            return (
              <WoList item={item} params={params} navigation={navigation} />
            );
          }}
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
        // <View style={Workorderstyles.noWoView}>
        //   <CustomText
        //     txtStyle={Workorderstyles.noWoTxt(fontSize)}
        //     text={Strings.THEREARENOWOTODISPLAY}
        //   />
        // </View>
      )}
    </View>
  );
};

export default WorkorderList;

const styles = StyleSheet.create({
  container: {flex: 1, marginTop: 7},
});
