import {FlatList, StyleSheet, View} from 'react-native';
import React from 'react';
import Workorderstyles from './WorkorderStyles';
import WoList from './WoList';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';

const WorkorderList = ({workorderList, params, navigation}) => {
  console.log(workorderList, 'nagesh');
  return (
    <View style={styles.container}>
      {workorderList.length > 0 ? (
        <FlatList
          data={workorderList}
          keyExtractor={item => item?.id?.toString()}
          initialNumToRender={workorderList.length}
          renderItem={({item}) => {
            if (!item) {
              return null; // Skip rendering null items
            }
            return (
              <WoList item={item} params={params} navigation={navigation} />
            );
          }}
        />
      ) : (
        <View style={Workorderstyles.noWoView}>
          <CustomText
            txtStyle={Workorderstyles.noWoTxt}
            text={Strings.THEREARENOWOTODISPLAY}
          />
        </View>
      )}
    </View>
  );
};

export default WorkorderList;

const styles = StyleSheet.create({
  container: {flex: 1, marginBottom: 10},
});
