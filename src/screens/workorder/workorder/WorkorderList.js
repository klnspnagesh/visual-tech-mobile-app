import {FlatList, StyleSheet, View} from 'react-native';
import React from 'react';
import Workorderstyles from './WorkorderStyles';
import WoList from './WoList';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';

const WorkorderList = ({workorderList, params, navigation}) => {
  return (
    <View style={styles.container}>
      {workorderList.length > 0 ? (
        <FlatList
          data={workorderList}
          keyExtractor={item => item.id}
          initialNumToRender={workorderList.length}
          renderItem={({item}) => (
            <WoList item={item} params={params} navigation={navigation} />
          )}
        />
      ) : (
        <View style={Workorderstyles.noWoView}>
          <CustomText
            txtStyle={Workorderstyles.noWoTxt}
            text={Strings.thereAreNoWorkOrderstoDisplay}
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
