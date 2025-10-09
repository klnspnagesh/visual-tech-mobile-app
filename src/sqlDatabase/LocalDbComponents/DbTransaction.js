import React, {useState, useEffect, useCallback} from 'react';
import {View, Text, StyleSheet, FlatList, ActivityIndicator} from 'react-native';
import {TransactionTable_Values, dropdownOptions} from '../../utils/constants';
import db from '../../sqlDatabase/SqliteMainDb';
import TransactionList from './TransactionList';
import THeader from './THeader';
import DynamicAccordion from './DynamicAccordion';
import {ReadFilesFromLocalStorage} from '../../services/LocalDeviceStorage';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {SafeAreaView} from 'react-native-safe-area-context';

const DbTransaction = ({navigation}) => {
  const [transactionData, setTransactionData] = useState([]);
  const [selectedOption, setSelectedOption] = useState(dropdownOptions[1]);
  const [allTablesData, setAllTablesData] = useState({});
    const [loading, setLoading] = useState(true);

  const fetchTableData = useCallback((query, key, processRow) => {
    return new Promise(resolve => {
      db.transaction(tx => {
        tx.executeSql(query, [], async (_tx, res) => {
          const items = [];
          for (let i = 0; i < res.rows.length; ++i) {
            const item = res.rows.item(i);
            items.push(processRow ? await processRow(item) : item);
          }
          setAllTablesData(prev => ({...prev, [key]: items}));
          resolve();
        });
      });
    });
  }, []);

  const getOfflineData = useCallback(async () => {
      setLoading(true); 
    const queries = [
      ['SELECT_Transactions', 'Transactions'],
      ['SELECT_Work_order', 'Work_orders'],
      ['SELECT_Tag', 'Tags'],
      ['SELECT_Assignment', 'Assignment'],
      ['SELECT_Notes', 'Notes'],
      ['SELECT_Customer', 'Customers'],
      ['SELECT_Equipment', 'Equipments'],
      ['SELECT_Technician', 'Technicians'],
      ['SELECT_Work_order_workflow', 'Workorder_workflow'],
      ['SELECT_Work_order_step', 'work_order_step'],
      ['SELECT_Work_Flows', 'work_Flows'],
      ['SELECT_Workflow_step_choice', 'workflow_step_choice'],
      ['SELECT_Sponsor', 'sponsor'],
      ['SELECT_Workflow_step', 'workflow_step'],
      ['SELECT_Contact', 'Contact'],
      ['SELECT_Work_order_equipment', 'Work_order_equipment'],
      ['SELECT_UUID', 'UUID'],
      ['SELECT_MASTER_FORM', 'master_form'],
      ['SELECT_WORK_ORDER_TYPE', 'work_order_type'],
      ['SELECT_STATUS', 'status'],
      ['SELECT_CALLTYPE', 'calltype'],
      ['SELECT_MANUFACTURER', 'manufacturer'],
      ['SELECT_EQUIPMENT_TYPE', 'equipment_type'],
      ['SELECT_DIVISION', 'division'],
      ['SELECT_MASTERFORM', 'master_form'],
    ];

    await Promise.all(
      queries.map(([queryKey, stateKey]) =>
        fetchTableData(TransactionTable_Values[queryKey], stateKey),
      ),
    );

    // Handle attachments separately because of thumbnail generation
    await fetchTableData(
      TransactionTable_Values.SELECT_Attachment,
      'Attachments',
      async item => ({
        ...item,
        thumbnail: await ReadFilesFromLocalStorage(item.path_url),
      }),
    );

    // Fetch transaction data separately for display
    fetchTableData(
      TransactionTable_Values.SELECT_Transactions,
      'Transactions',
    ).then(() => {
      db.transaction(tx => {
        tx.executeSql(
          TransactionTable_Values.SELECT_Transactions,
          [],
          (_tx, res) => {
            const temp = [];
            for (let i = 0; i < res.rows.length; ++i) {
              temp.push(res.rows.item(i));
            }
            temp.sort((a, b) => Number(b.transaction_id) - Number(a.transaction_id));
            setTransactionData(temp);
              setLoading(false);
          },
        );
      });
    });
  }, [fetchTableData]);

  useEffect(() => {
    getOfflineData();
    getUserFromStorageAsync(Strings.SPONSOR).catch(console.error);
  }, [getOfflineData]);

  return (
     <SafeAreaView style={styles.container}>
      <THeader
        navigation={navigation}
        handleDropdownChange={setSelectedOption}
        selectedOption={selectedOption}
      />

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={Colors.blue7} />
          <Text style={styles.loadingText}>Loading transactions...</Text>
        </View>
      ) : selectedOption.key === dropdownOptions[1].key ? (
        transactionData?.length > 0 ? (
          <FlatList
            contentContainerStyle={styles.listContent}
            data={transactionData}
            keyExtractor={(_, index) => index.toString()}
            renderItem={({item}) => <TransactionList item={item} />}
          />
        ) : (
          <View style={styles.noData}>
            <Text>No Data</Text>
          </View>
        )
      ) : (
        <DynamicAccordion
          allTablesData={allTablesData}
          navigation={navigation}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  listContent: {
    padding: 10,
  },
  noData: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
   loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: Colors.grayDark,
  },
});

export default DbTransaction;
