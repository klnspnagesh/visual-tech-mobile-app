import {useState,useEffect} from 'react';
import db from '../sqlDatabase/SqliteMainDb';
import DeviceInfo from 'react-native-device-info';

export const Uuid = () => {
    const [uuid,setUUid] = useState('');



       useEffect(() => {
        fetchData();
      }, []);

      // useEffect(()=>{
      //   insertUUIDTransaction(uuid);
      // },[uuid]);

    // const  insertUUIDTransaction = (id,refType) => {
    //     return new Promise((resolve, reject) => {
    //       db.transaction(
    //         tx => {
    //           tx.executeSql(
    //             'INSERT INTO uuid_transaction (uuid, uuid_referenceType) VALUES (?, ?)',
    //             [id,refType],
    //             (_, results) => {
    //               console.log('Insert successful999s:', results);
    //               resolve(results);
    //             },
    //             (_, error) => {
    //               console.error('Insert error999:', error);
    //               reject(error);
    //             }
    //           );
    //         },
    //         error => {
    //           console.error('Transaction error:', error);
    //           reject(error);
    //         }
    //       );
    //     });
    //   };

      const fetchData = async () => {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const day = now.getDate();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();
        const res =  await   DeviceInfo.getUniqueId();
        //uuid formate res = device id , dd-mm-yy , hr-min-sec
        setUUid(`${res}${day}${month}${year}${hours}${minutes}${seconds}`);

      };
  return uuid;
};



