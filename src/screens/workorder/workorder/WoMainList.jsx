import React from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import Workorderstyles from './WorkorderStyles';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import WoAssignmentCard from './WoAssignmentCard';
import WoListSearchHeader from './WoListSearchHeader';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import {useFontSize} from '../../../components/FontSizeContext';

// The primary, zustand-driven work-order list. Kept free of anything related
// to the date-filter/download feature (that all lives in WoDateFilterSection)
// so this stays simple and cheap to re-render.

const WoMainList = ({
  navigation,
  openModal,
  isRefreshing,
  onRefresh,
  search,
  onSearchChange,
  onCalendarPress,
  onFilterPress,
}) => {
  const {fontSize} = useFontSize();
  const allWoAssignAndWoIds = useWorkOrderListStore((state) => state.allWoAssignAndWoIds);


  return (
    <View style={styles.container}>
      <FlatList
        data={allWoAssignAndWoIds}
        keyExtractor={(item) => item?.assignmentId?.toString()}
        initialNumToRender={5}
        refreshing={isRefreshing}
        onRefresh={onRefresh}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={styles.contanerContainer}
        ListHeaderComponent={
          <WoListSearchHeader
            search={search}
            onSearchChange={onSearchChange}
            onCalendarPress={onCalendarPress}
            onFilterPress={onFilterPress}
          />
        }
        renderItem={({item}) => (
          <WoAssignmentCard
            assignmentId={item?.assignmentId}
            navigation={navigation}
            openModal={openModal}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <CustomText
              txtStyle={Workorderstyles.noWoTxt(fontSize)}
              text={Strings.THEREARENOWOTODISPLAY}
            />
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
