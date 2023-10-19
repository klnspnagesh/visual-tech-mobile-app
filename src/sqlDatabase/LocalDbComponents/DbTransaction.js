import React from 'react';
import {View, Text, StyleSheet, FlatList, TouchableOpacity} from 'react-native';
import {WINDOWWIDTH} from '../../utils/constants';
import {Platform} from 'react-native';
import db from '../../sqlDatabase/SqliteMainDb';

const DbTransaction = () => {
  const [TransactionData, SetTransactionData] = React.useState([]);

  const getOfflineData = React.useCallback(() => {
    db.transaction(tx => {
      tx.executeSql('SELECT * from Transactions', [], function (_tx, res) {
        console.log(res, 'line14');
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
    <View style={{flex: 1, backgroundColor: 'white'}}>
      <View>
        <FlatList
          data={TransactionData}
          keyExtractor={(item, index) => index.toString()}
          renderItem={({item}) => (
            <View style={{justifyContent: 'center', alignItems: 'center'}}>
              <View style={styles.card}>
                {/* Your card content goes here */}
                <View style={{flexDirection: 'row'}}>
                  <Text style={{fontFamily: 'Sofia Pro Bold', fontSize: 15}}>
                    Table Name :{' '}
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'Sofia Pro',
                      fontSize: 12,
                      marginTop: 4,
                    }}>
                    {item.table_name}
                  </Text>
                </View>

                <View style={{flexDirection: 'row'}}>
                  <Text style={{fontFamily: 'Sofia Pro Bold', fontSize: 15}}>
                    Transaction Id :{' '}
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'Sofia Pro',
                      fontSize: 12,
                      marginTop: 4,
                    }}>
                    {item.transaction_id}
                  </Text>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                  }}>
                  <View style={{flexDirection: 'row'}}>
                    <Text style={{fontFamily: 'Sofia Pro Bold', fontSize: 15}}>
                      Server Sync :{' '}
                    </Text>
                    <Text
                      style={{
                        fontFamily: 'Sofia Pro',
                        fontSize: 12,
                        marginTop: 4,
                      }}>
                      {item.server_sync}
                    </Text>
                  </View>

                  <View>
                    <View
                      style={{
                        alignSelf: 'flex-end',
                        height: 20,
                        width: 45,
                        backgroundColor: 'grey',
                        borderRadius: 5,
                      }}>
                      <Text style={{textAlign: 'center', color: 'white'}}>
                        sync
                      </Text>
                    </View>
                  </View>
                </View>

                {/* <TouchableOpacity>
                  <View
                    style={{
                      alignSelf: 'flex-end',
                      height: 20,
                      width: 45,
                      backgroundColor: 'grey',
                      borderRadius: 5,
                    }}>
                    <Text style={{textAlign: 'center', color: 'white'}}>
                      sync
                    </Text>
                  </View>
                </TouchableOpacity> */}
              </View>
            </View>
          )}
        />
      </View>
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
});

export default DbTransaction;
