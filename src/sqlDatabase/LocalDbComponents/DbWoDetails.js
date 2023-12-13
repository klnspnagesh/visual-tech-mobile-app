import {WoDetailsScriptList} from '../../sqlDatabase/WoDetailsScript.json';
import db from '../../sqlDatabase/SqliteMainDb';
import insertcustomerlistFn from '../../sqlDatabase/LocalDbComponents/DbCustomer';
import inserttaglistFn from '../../sqlDatabase/LocalDbComponents/DbTags';

const insertWorkorderDetails = async () => {
  const woDetails = WoDetailsScriptList;

  const woDetailsPromises = woDetails.map(async (item, index) => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(async tx => {
          tx.executeSql(
            'INSERT INTO wo_details(id,wrk_ord_nbr,customer_nbr,customer_name,email_address,description,wrk_status,local_id,server_id) VALUES (?,?,?,?,?,?,?,?,?)',
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            async (tx, results) => {
            },
            error => {
              reject(error); // Reject the promise on error
            },
          );
        });
      } catch (error) {
        reject(error); // Reject the promise if an exception occurs
      }
    });
  });

  return Promise.all(woDetailsPromises); // Return a Promise that resolves with an array of results
};

export default insertWorkorderDetails;
