import {FlatList, StyleSheet, View} from 'react-native';
import React, { useEffect } from 'react';
import Workorderstyles from './WorkorderStyles';
import WoList from './WoList';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import db from '../../../sqlDatabase/SqliteMainDb';

const WorkorderList = ({
  workorderList,
  params,
  navigation,
  loadMoreData,
  selectedStatus,
  isRefreshing,
  onRefresh,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const filteredWorkOrders =
    selectedStatus && selectedStatus?.length
      ? workorderList.filter(order => selectedStatus.includes(order.status))
      : workorderList;

      useEffect(()=>{
        const customerContactDetail = contactId => {
       console.log(contactId,'eve999t','47');
       return new Promise((resolve, reject) => {
         db.transaction(tx => {
           tx.executeSql(
             'SELECT sponsor_id ,uuid_uuid , created_date , modified_date, created_by , modified_by ,  reference_id , reference_type,interface_number,interface_sub_number,transaction_id,uuid_id FROM  uuid'
             ,
             [],
             (_, { rows }) => {
               const data = rows.raw();
               console.log(data,'eveid999t1');
               resolve(data);
             },
             (_, error) => {
               reject(error);
               return true;
             }
           );
         });
       });
     };
         customerContactDetail();
       },[]);
     
       useEffect(()=>{
         const customerContactDetail = contactId => {
        console.log(contactId,'eve999t','47');
        return new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT transaction_data FROM  Transactions'
              ,
              [],
              (_, { rows }) => {
                const data = rows.raw();
                console.log(data,'eveid999t2');
                resolve(data);
              },
              (_, error) => {
                reject(error);
                return true;
              }
            );
          });
        });
      };
          customerContactDetail();
        },[]);
     
        useEffect(()=>{
         const customerContactDetail = contactId => {
        console.log(contactId,'eve999t','47');
        return new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM equipment'
              ,
              [],
              (_, { rows }) => {
                const data = rows.raw();
                console.log(data,'eveid999t3');
                resolve(data);
              },
              (_, error) => {
                reject(error);
                return true;
              }
            );
          });
        });
      };
          customerContactDetail();
        },[]);
     
        useEffect(()=>{
         const customerContactDetail = contactId => {
        console.log(contactId,'eve999t','47');
        return new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              // 'SELECT sponsor_id ,uuid_uuid , created_date , modified_date, created_by , modified_by ,  reference_id , reference_type,interface_number,interface_sub_number,transaction_id,uuid_id FROM  uuid'
              'SELECT * FROM  work_order_equipment'
              ,
              [],
              (_, { rows }) => {
                const data = rows.raw();
                console.log(data,'eveid999t4');
                resolve(data);
              },
              (_, error) => {
                reject(error);
                return true;
              }
            );
          });
        });
      };
          customerContactDetail();
        },[]);
     
        useEffect(()=>{
         const customerContactDetail = contactId => {
        console.log(contactId,'eve999t','47');
        return new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              // 'SELECT sponsor_id ,uuid_uuid , created_date , modified_date, created_by , modified_by ,  reference_id , reference_type,interface_number,interface_sub_number,transaction_id,uuid_id FROM  uuid'
              'SELECT * FROM  work_order_workflow'
              ,
              [],
              (_, { rows }) => {
                const data = rows.raw();
                console.log(data,'eveid999t5');
                resolve(data);
              },
              (_, error) => {
                reject(error);
                return true;
              }
            );
          });
        });
      };
          customerContactDetail();
        },[]);



  return (
    <View style={styles.container}>
      {filteredWorkOrders?.length > 0 ? (
        <FlatList
          data={filteredWorkOrders}
          keyExtractor={item => item?.id?.toString()}
          initialNumToRender={5}
          onEndReached={loadMoreData}
          onEndReachedThreshold={0.1}
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          renderItem={({item}) => {
            if (!item) {
              return null;
            }
            return (
              <WoList item={item} params={params} navigation={navigation} />
            );
          }}
        />
      ) : (
        <View style={Workorderstyles.noWoView}>
          <CustomText
            txtStyle={Workorderstyles.noWoTxt(fontSize)}
            text={Strings.THEREARENOWOTODISPLAY}
          />
        </View>
      )}
    </View>
  );
};

export default WorkorderList;

const styles = StyleSheet.create({
  container: {flex: 1, marginBottom: 10},
});
