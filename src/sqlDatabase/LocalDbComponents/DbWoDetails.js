import {WoDetailsScriptList} from '../../sqlDatabase/WoDetailsScript.json';
import db from '../../sqlDatabase/SqliteMainDb';
import insertcustomerlistFn from '../../sqlDatabase/LocalDbComponents/DbCustomer';
import inserttaglistFn from '../../sqlDatabase/LocalDbComponents/DbTags';

const insertWorkorderDetails = async () => {
  console.log(WoDetailsScriptList, 'detailssss 7');
  const woDetails = WoDetailsScriptList;

  const woDetailsPromises = woDetails.map(async (item, index) => {
    console.log(item, 'line11');
    return new Promise((resolve, reject) => {
      try {
        db.transaction(async tx => {
          tx.executeSql(
            'INSERT INTO wo_details(id,wrk_ord_nbr,customer_nbr,customer_name,email_address,description,wrk_status,local_id,server_id) VALUES (?,?,?,?,?,?,?,?,?)',
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            async (tx, results) => {
              console.log('details18' + index + 1);
              // insertcustomerlistFn(item);
              // const postArray = await inserttaglistFn(item);

              // You can include any other logic you need here

              // console.log(postArray, 'postArray');
              // resolve(postArray); // Resolve the promise with postArray
            },
            error => {
              console.log('Error inserting deaitls', error);
              reject(error); // Reject the promise on error
            },
          );
        });
      } catch (error) {
        console.log(error);
        reject(error); // Reject the promise if an exception occurs
      }
    });
  });

  return Promise.all(woDetailsPromises); // Return a Promise that resolves with an array of results
};

export default insertWorkorderDetails;
