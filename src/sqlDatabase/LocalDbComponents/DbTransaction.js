import React from 'react';
import {View, Text, StyleSheet, FlatList, TouchableOpacity} from 'react-native';
import {WINDOWWIDTH} from '../../utils/constants';
import {Platform} from 'react-native';
import db from '../../sqlDatabase/SqliteMainDb';
import {SafeAreaView} from 'react-native-safe-area-context';

const DbTransaction = () => {
  const [TransactionData, SetTransactionData] = React.useState([]);

  const getOfflineData = React.useCallback(() => {
    db.transaction(tx => {
      tx.executeSql('SELECT * from Transactions', [], function (_tx, res) {
        console.log(res, 'line14transaction');
        let temp = [];
        for (let i = 0; i < res.rows.length; ++i) {
          console.log(res.rows.item(i), 'processed data');
          temp.push(res.rows.item(i));
        }
        console.log(temp, 'temppp');
        SetTransactionData(temp);
      });
    });
  }, [SetTransactionData]);

  React.useEffect(() => {
    getOfflineData();
  }, [getOfflineData]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerCell}>
          <Text style={styles.headerText}>Table Name</Text>
        </View>
        <View style={styles.headerCell}>
          <Text style={styles.headerText}>Transaction Id</Text>
        </View>
        <View style={styles.headerCell}>
          <Text style={styles.headerText}>Server Sync</Text>
        </View>
      </View>
      {TransactionData.length > 0 ? (
        <FlatList
          data={TransactionData}
          keyExtractor={(item, index) => index.toString()}
          renderItem={({item}) => (
            <View style={styles.row}>
              <View style={styles.cell}>
                <Text style={styles.value}>{item.table_name}</Text>
              </View>
              <View style={styles.cell}>
                <Text style={styles.value}>{item.transaction_id}</Text>
              </View>
              {/* <View style={styles.cell}>
                <Text style={styles.value}>{item.server_sync}</Text>
                <TouchableOpacity style={styles.syncButton}>
                  <Text style={styles.syncButtonText}>sync</Text>
                </TouchableOpacity>
              </View> */}
            </View>
          )}
        />
      ) : (
        <View style={styles.noData}>
          <Text>No Data</Text>
        </View>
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
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default DbTransaction;
