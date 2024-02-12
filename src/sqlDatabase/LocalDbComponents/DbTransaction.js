import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
} from 'react-native';
import {WINDOWWIDTH, dropdownOptions} from '../../utils/constants';
import {Platform} from 'react-native';
import db from '../../sqlDatabase/SqliteMainDb';
import TransactionList from './TransactionList';
import THeader from './THeader';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import {WoDetailsStyles} from '../../screens/workorderdetails/WoDetailsStyles';
import {FlexProps, IconSizes} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import DynamicAccordion from './DynamicAccordion';
import {ReadFilesFromLocalStorage} from '../../services/LocalDeviceStorage';

const DbTransaction = ({navigation}) => {
  const [TransactionData, SetTransactionData] = React.useState([]);
  const [selectedOption, setSelectedOption] = React.useState(
    dropdownOptions[1],
  );
  const [allTablesData, setAllTablesData] = React.useState({});

  const getOfflineData = React.useCallback(() => {
    db.transaction(tx => {
      tx.executeSql('SELECT * from Transactions', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        SetTransactionData(temp);
      });
      tx.executeSql('SELECT * from work_order', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        setAllTablesData(array => ({...array, ...{Work_orders: temp}}));
      });
      tx.executeSql('SELECT * from tag', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        setAllTablesData(array => ({...array, ...{Tags: temp}}));
      });
      tx.executeSql('SELECT * from notes', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        setAllTablesData(array => ({...array, ...{Notes: temp}}));
      });
      tx.executeSql('SELECT * from attachment', [], async function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          const attachmentUrl = await ReadFilesFromLocalStorage(
            res.rows.item(i).path_url,
          );
          console.log(attachmentUrl, 'attachmentUrl');
          const attachment = {...res.rows.item(i), thumbnail: attachmentUrl};
          temp.push(attachment);
        }
        setAllTablesData(array => ({...array, ...{Attachments: temp}}));
      });
      tx.executeSql('SELECT * from customer', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        setAllTablesData(array => ({...array, ...{Customers: temp}}));
      });
      tx.executeSql('SELECT * from equipment', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        setAllTablesData(array => ({...array, ...{Equipments: temp}}));
      });
      tx.executeSql('SELECT * from technician', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        setAllTablesData(array => ({...array, ...{Technicians: temp}}));
      });
      tx.executeSql(
        'SELECT * from work_order_workflow',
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
      tx.executeSql('SELECT * from work_order_step', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        setAllTablesData(array => ({
          ...array,
          ...{work_order_step: temp},
        }));
      });
      tx.executeSql('SELECT * from work_Flows', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        setAllTablesData(array => ({
          ...array,
          ...{work_Flows: temp},
        }));
      });
      tx.executeSql(
        'SELECT * from workflow_step_choice',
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
      tx.executeSql('SELECT * from sponsor', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        setAllTablesData(array => ({
          ...array,
          ...{sponsor: temp},
        }));
      });
      tx.executeSql('SELECT * from workflow_step', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        setAllTablesData(array => ({
          ...array,
          ...{workflow_step: temp},
        }));
      });
      tx.executeSql('SELECT * from Contact', [], function (_tx, res) {
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          temp.push(res.rows.item(i));
        }
        setAllTablesData(array => ({
          ...array,
          ...{Contact: temp},
        }));
      });
    });
  }, []);

  React.useEffect(() => {
    getOfflineData();
  }, [getOfflineData]);

  const handleDropdownChange = async value => {
    setSelectedOption(value);
  };

  return (
    <View style={styles.container}>
      {console.log(allTablesData, 'alltabledata')}
      <THeader
        navigation={navigation}
        handleDropdownChange={handleDropdownChange}
        selectedOption={selectedOption}
      />
      {selectedOption.key === dropdownOptions[1].key ? (
        TransactionData.length > 0 ? (
          <FlatList
            data={TransactionData}
            keyExtractor={(item, index) => index.toString()}
            renderItem={({item}) => <TransactionList item={item} />}
          />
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
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 10,
    margin: 10,
    width: (WINDOWWIDTH * 90) / 100,
    height: 80,
    ...Platform.select({
      ios: {
        shadowColor: 'grey',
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
    backgroundColor: 'white',
  },
  header: {
    flexDirection: 'row',
    backgroundColor: 'lightgray',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'gray',
  },
  headerCell: {
    flex: 1,
    borderRightWidth: 1, // Add vertical border between columns
    borderColor: 'gray', // Border color
  },
  headerText: {
    fontFamily: 'Sofia Pro Bold',
    fontSize: 15,
  },
  row: {
    flexDirection: 'row',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'lightgray',
  },
  cell: {
    flex: 1,
  },
  value: {
    fontFamily: 'Sofia Pro',
    fontSize: 12,
    marginTop: 4,
  },
  syncButton: {
    alignSelf: 'flex-end',
    height: 20,
    width: 45,
    backgroundColor: 'grey',
    borderRadius: 5,
    justifyContent: 'center',
  },
  syncButtonText: {
    textAlign: 'center',
    color: 'white',
  },
  noData: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  collapseHeaderStyle: {
    // alignItems: 'center',
    justifyContent: 'center',
  },
});

export default DbTransaction;
