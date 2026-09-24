import React from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import Workorderstyles from './WorkorderStyles';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import WoAssignmentCard from './WoAssignmentCard';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import {useFontSize} from '../../../components/FontSizeContext';



const WoMainList = ({
  navigation,
  openModal,
  isRefreshing,
  onRefresh,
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
