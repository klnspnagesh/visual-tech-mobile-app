import React from 'react';
import {View, Text, StyleSheet, FlatList, ScrollView} from 'react-native';
import {
  TransactionTable_Values,
  WINDOWWIDTH,
  dropdownOptions,
} from '../../utils/constants';
import {Platform} from 'react-native';
import db from '../../sqlDatabase/SqliteMainDb';
import TransactionList from './TransactionList';
import THeader from './THeader';
import DynamicAccordion from './DynamicAccordion';
import {ReadFilesFromLocalStorage} from '../../services/LocalDeviceStorage';
import Colors from '../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
} from '../../utils/Values';

const DbTransaction = ({navigation}) => {
  const [TransactionData, SetTransactionData] = React.useState([]);
  const [selectedOption, setSelectedOption] = React.useState(
    dropdownOptions[1],
  );
  const [allTablesData, setAllTablesData] = React.useState({});
  const getOfflineData = React.useCallback(() => {
    db.transaction(tx => {
      tx.executeSql(
        TransactionTable_Values.SELECT_Transactions,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          console.log(temp, 'line93849384');
          SetTransactionData(temp);
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Work_order,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({...array, ...{Work_orders: temp}}));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Tag,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({...array, ...{Tags: temp}}));
        },
      );

      tx.executeSql(
        TransactionTable_Values.SELECT_Assignment,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          console.log(temp, 'line82372873');
          setAllTablesData(array => ({...array, ...{Assignment: temp}}));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Notes,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({...array, ...{Notes: temp}}));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Attachment,
        [],
        async function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            const attachmentUrl = await ReadFilesFromLocalStorage(
              res.rows.item(i).path_url,
            );
            const attachment = {...res.rows.item(i), thumbnail: attachmentUrl};
            temp.push(attachment);
          }
          setAllTablesData(array => ({...array, ...{Attachments: temp}}));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Customer,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({...array, ...{Customers: temp}}));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Equipment,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({...array, ...{Equipments: temp}}));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Technician,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({...array, ...{Technicians: temp}}));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Work_order_workflow,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({
            ...array,
            ...{Workorder_workflow: temp},
          }));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Work_order_step,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({
            ...array,
            ...{work_order_step: temp},
          }));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Work_Flows,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({
            ...array,
            ...{work_Flows: temp},
          }));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Workflow_step_choice,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({
            ...array,
            ...{workflow_step_choice: temp},
          }));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Sponsor,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({
            ...array,
            ...{sponsor: temp},
          }));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Workflow_step,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({
            ...array,
            ...{workflow_step: temp},
          }));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Contact,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({
            ...array,
            ...{Contact: temp},
          }));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_Work_order_equipment,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({
            ...array,
            ...{Work_order_equipment: temp},
          }));
        },
      );
      tx.executeSql(
        TransactionTable_Values.SELECT_UUID,
        [],
        function (_tx, res) {
          let temp = [];
          for (let i = 0; i < res.rows.length; ++i) {
            temp.push(res.rows.item(i));
          }
          setAllTablesData(array => ({
            ...array,
            ...{UUID: temp},
          }));
        },
      );
    });
  }, [SetTransactionData]);

  const handleDropdownChange = async value => {
    setSelectedOption(value);
  };

  React.useEffect(() => {
    getOfflineData();
  }, [getOfflineData]);

  return (
    <View style={styles.container}>
      <THeader
        navigation={navigation}
        handleDropdownChange={handleDropdownChange}
        selectedOption={selectedOption}
      />
      {selectedOption.key === dropdownOptions[1].key ? (
        TransactionData.length > 0 ? (
          <ScrollView horizontal={true}>
            <View style={styles.container}>
              <View style={[styles.row, styles.header]}>
                <Text style={[styles.cell, styles.headerCell]}>
                  Transaction Id
                </Text>
                <Text style={[styles.cell, styles.headerCell]}>Table_name</Text>
                <Text style={[styles.cell, styles.headerCell]}>Index Id</Text>
                <Text style={[styles.cell, styles.headerCell]}>
                  Transaction Type
                </Text>
                <Text style={[styles.cell, styles.headerCell]}>Server Id </Text>
                <Text style={[styles.cell, styles.headerCell]}>
                  Transaction Data
                </Text>
                {/* <Text style={[styles.cell, styles.headerCell]}>Header 7</Text> */}
              </View>

              <FlatList
                data={TransactionData}
                keyExtractor={(item, index) => index.toString()}
                renderItem={({item}) => <TransactionList item={item} />}
              />
            </View>
          </ScrollView>
        ) : (
          <View style={styles.noData}>
            <Text>No Data</Text>
          </View>
        )
      ) : (
        <DynamicAccordion allTablesData={allTablesData} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: 10,
    padding: 10,
    margin: 10,
    width: (WINDOWWIDTH * 90) / 100,
    height: 80,
    ...Platform.select({
      ios: {
        shadowColor: Colors.gray1,
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: FlexProps.DIRECTIONROW,
    backgroundColor: Colors.gray_2,
    padding: 10,
    // borderBottomWidth: 1,
    borderBottomColor: Colors.gray1,
  },
  headerCell: {
    flex: 1,
    // borderRightWidth: 1, // Add vertical border between columns
    borderColor: Colors.gray1, // Border color
  },
  headerText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALLSEMI,
  },
  row: {
    flexDirection: FlexProps.DIRECTIONROW,
    padding: 10,
    // borderBottomWidth: 1,
    borderBottomColor: Colors.gray_2,
  },
  cell: {
    flex: 1,
  },
  value: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SEMISMALL,
    marginTop: 4,
  },
  syncButton: {
    alignSelf: alignProps.FLEXEND,
    height: 20,
    width: 45,
    backgroundColor: Colors.gray1,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  syncButtonText: {
    textAlign: JustifyContentProps.CONTENTCENTER,
    color: Colors.white,
  },
  noData: {
    alignItems: JustifyContentProps.CONTENTCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  collapseHeaderStyle: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: '#fff',
  },
  row: {
    flexDirection: 'row',
    // borderBottomWidth: 1,
    // borderColor: '#000',
  },
  cell: {
    flex: 1,
    textAlign: 'center',
    width: 120,
    borderWidth: 1,
    // borderColor: '#000',
  },
  header: {
    backgroundColor: '#f0f0f0',
    // borderTopWidth: 1,
  },
  headerCell: {
    // fontWeight: 'bold',
  },
});

export default DbTransaction;
