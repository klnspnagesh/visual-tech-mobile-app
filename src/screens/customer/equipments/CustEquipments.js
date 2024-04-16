import React from 'react';
import {View, StyleSheet} from 'react-native';
import Equipment from '../../equipment/Equipment';
import Colors from '../../../utils/Colors';
import db from '../../../sqlDatabase/SqliteMainDb';

const CustEquipments = ({route, navigation, data}) => {
  const [eqptData, seteqptData] = React.useState([]);

  const getCustomerEquipmentList = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM equipment WHERE customer_id=?',
        [route.params.custItem.Customer.id],
        (_, results) => {
          // setLoading(false); // Set loading to false regardless of results
          if (results.rows.length > 0) {
            let eqptAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              eqptAllData.push(results.rows.item(i));
            }

            seteqptData(eqptAllData);
          } else {
          }
        },
        (_, error) => {},
      );
    });
  }, [route?.params?.custItem?.Customer?.id]);

  React.useEffect(() => {
    getCustomerEquipmentList();
    // getCustomerNotes()
  }, [getCustomerEquipmentList]);
  return (
    <View style={styles.header}>
      <Equipment
        route={route}
        navigation={navigation}
        dynamicHeader={true}
        eqptData={eqptData}
      />
    </View>
  );
};
const styles = StyleSheet.create({
  header: {flex: 1, backgroundColor: Colors.white},
});
export default CustEquipments;
