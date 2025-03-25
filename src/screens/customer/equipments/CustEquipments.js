import React from 'react';
import {View, StyleSheet} from 'react-native';
import Equipment from '../../equipment/Equipment';
import Colors from '../../../utils/Colors';
import db from '../../../sqlDatabase/SqliteMainDb';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { fetchEquipmentbyequipId, fetchEquipmentDetails } from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';

const CustEquipments = ({route, navigation, data}) => {
  const [eqptData, seteqptData] = React.useState([]);
    const {getFlagForSocketRender, resetFlagForSocketRender} = useWebSocket();

  const getCustomerEquipmentList = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM equipment WHERE customer_id=?',
        [route.params.custItem],
        (_, results) => {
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
  }, [route?.params?.custItem]);

  // React.useEffect(() => {
  //   const { fetchFlag, workOrderData } = getFlagForSocketRender();
  //   setSocketUpdate(fetchFlag, workOrderData)
  // }, [ getFlagForSocketRender]);

  //     const setSocketUpdate = React.useCallback(async ( fetchFlag, workOrderData) => {
  //       console.log('called>>>>>>>', workOrderData);
      
  //       if (Array.isArray(workOrderData) && workOrderData.length > 0) {
  //         const [firstEntry] = workOrderData;
      
  //         if (
  //           firstEntry?.operation === 'INSERT' &&
  //           firstEntry?.tableName === 'work_order_equipment'
  //         ) {
  //           console.log( firstEntry?.objects[0]?.equipment_id, ' firstEntry?.objects[1]?.equipment_id>>>>')
  //              const equipmentList = await fetchEquipmentbyequipId(firstEntry?.objects[0]?.equipment_id);
  //              console.log(equipmentList,'equipmentList>>>>')
  //           seteqptData(previous => [
  //             ...previous, // Keep all the existing objects
  //             equipmentList, // Add the new object
  //           ]);
  //         }  
  //       } 
  //     }, [eqptData]);

  React.useEffect(() => {
    const { fetchFlag, workOrderData } = getFlagForSocketRender();
    getCustomerEquipmentList();
  }, [getCustomerEquipmentList, getFlagForSocketRender]);
  return (
    <View style={styles.header}>
      <Equipment
        route={route}
        navigation={navigation}
        dynamicHeader={true}
        eqptData={eqptData}
        pageName={'Customer'}
      />
    </View>
  );
};
const styles = StyleSheet.create({
  header: {flex: 1, backgroundColor: Colors.white},
});
export default CustEquipments;
