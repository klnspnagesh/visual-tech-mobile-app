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
          keyboardShouldPersistTaps="always"
           contentContainerStyle={{
            paddingBottom: '10%', // adds space for tab bar + some buffer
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
      )}
    </View>
  );
};

export default WorkorderList;

const styles = StyleSheet.create({
  container: {flex: 1,backgroundColor:'white'},
});
