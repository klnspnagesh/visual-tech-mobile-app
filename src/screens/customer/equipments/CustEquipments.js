import React from 'react';
import {View, StyleSheet} from 'react-native';
import Equipment from '../../equipment/Equipment';
import Colors from '../../../utils/Colors';
import db from '../../../sqlDatabase/SqliteMainDb';

const CustEquipments = ({route, navigation, data}) => {
  const [eqptData, seteqptData] = React.useState([]);

  const getCustomerEquipmentList = React.useCallback(async () => {
    // interface_number

    db.transaction(tx => {
      // db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM equipment WHERE customer_id=?',
        [route.params.custItem],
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
      // tx.executeSql(
      //   'SELECT interface_number FROM customer WHERE customer_id=?',
      //   [route.params.custItem],
      //   (_, results) => {
      //     if (results.rows.length > 0) {
      //       const interfaceNumber = results.rows.item(0).interface_number;
      //       tx.executeSql(
      //         'SELECT * FROM equipment WHERE customer_id=?',
      //         [interfaceNumber],
      //         (_, results) => {
      //           // setLoading(false); // Set loading to false regardless of results
      //           if (results.rows.length > 0) {
      //             let eqptAllData = [];
      //             for (let i = 0; i < results.rows.length; i++) {
      //               eqptAllData.push(results.rows.item(i));
      //             }

      //             seteqptData(eqptAllData);
      //           } else {
      //           }
      //         },
      //         (_, error) => {},
      //       );
      //     } else {
      //       // Handle case where no interface number is found
      //     }
      //   },
      //   (_, error) => {
      //     console.error('Error executing SQL query:', error);
      //   },
      // );
      // });
    });
  }, [route?.params?.custItem]);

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
