import React from 'react';
import {View, StyleSheet} from 'react-native';
import Equipment from '../../equipment/Equipment';
import Colors from '../../../utils/Colors';

const CustEquipments = ({route, navigation, data}) => {
  return (
    <View style={styles.header}>
      <Equipment
        route={route}
        navigation={navigation}
        dynamicHeader={true}
        eqptData={data?.Equipments}
      />
    </View>
  );
};
const styles = StyleSheet.create({
  header: {flex: 1, backgroundColor: Colors.white},
});
export default CustEquipments;
