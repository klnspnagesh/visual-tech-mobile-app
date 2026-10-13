import React, { useCallback, useEffect, useState } from 'react';
import Equipment from '../../equipment/Equipment';
import db from '../../../sqlDatabase/SqliteMainDb';
import { EventRegister } from 'react-native-event-listeners';
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';
import { getCustOriginalEquip } from '../../../services/AuthService';


const CustEquipments = ({route, navigation}) => {
  const [eqptData, seteqptData] = useState([]);
  // Lets Equipment keep its skeleton up until the first local query resolves,
  // instead of flashing the empty state while eqptData is still [].
  const [eqptLoaded, setEqptLoaded] = useState(false);
  const [isCustEquipRefreshing, setIsCustEquipRefreshing] = useState(false);

  const getCustomerEquipmentList = useCallback(async () => {
    return new Promise(resolve => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM equipment WHERE customer_id=?',
          [route.params.custItem],
          (_, results) => {
            let eqptAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              eqptAllData.push(results.rows.item(i));
            }
            seteqptData(eqptAllData);
            setEqptLoaded(true);
            resolve();
          },
          (_, error) => {
            setEqptLoaded(true);
            resolve();
          },
        );
      });
    });
  }, [route?.params?.custItem]);

  const refreshCustomerEquipments = useCallback(async () => {
    if (isCustEquipRefreshing) return;
    setIsCustEquipRefreshing(true);
    try {
      const customerData = [
        {
          Customer: {
            id: Number(route?.params?.custItem),
          },
        },
      ];
      const custEquipments = await getCustOriginalEquip(customerData);
      await insertOrReplaceBulkObjects(custEquipments);
      await getCustomerEquipmentList();
    } catch (error) {
      console.log('refreshCustomerEquipments error', error);
    } finally {
      setIsCustEquipRefreshing(false);
    }
  }, [isCustEquipRefreshing, route?.params?.custItem, getCustomerEquipmentList]);

  useEffect(() => {
    getCustomerEquipmentList();
  }, [getCustomerEquipmentList]);

  useEffect(() => {
    const listener = EventRegister.addEventListener(
      'REFRESH_CUSTOMER_EQUIPMENTS',
      () => {
        getCustomerEquipmentList();
      },
    );

    return () => {
      EventRegister.removeEventListener(listener);
    };
  }, [getCustomerEquipmentList]);

  return (
      <Equipment
        route={route}
        navigation={navigation}
        dynamicHeader={true}
        eqptData={eqptData}
        eqptLoaded={eqptLoaded}
        pageName={'Customer'}
        refreshCustomerEquipments={refreshCustomerEquipments}
        isCustEquipRefreshing={isCustEquipRefreshing}
      />
  );
};
export default CustEquipments;
