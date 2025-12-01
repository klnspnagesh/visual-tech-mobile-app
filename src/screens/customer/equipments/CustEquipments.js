import React, { useCallback, useEffect, useState } from 'react';
import Equipment from '../../equipment/Equipment';
import db from '../../../sqlDatabase/SqliteMainDb';


const CustEquipments = ({route, navigation}) => {
  const [eqptData, seteqptData] = useState([]);

  const getCustomerEquipmentList = useCallback(async () => {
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

  useEffect(() => {
    getCustomerEquipmentList();
  }, [getCustomerEquipmentList]);
  return (
      <Equipment
        route={route}
        navigation={navigation}
        dynamicHeader={true}
        eqptData={eqptData}
        pageName={'Customer'}
      />
  );
};
export default CustEquipments;
