import db from '../../sqlDatabase/SqliteMainDb';
import layersFunction from '../Layers';

const jointFunction = async () => {
  console.log('entered Line87');
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT work_order.*, customer.*, tag.*, attachment.* FROM work_order AS work_order INNER JOIN customer ON work_order.customer_nbr = customer.customer_id INNER JOIN tag ON work_order.wrk_ord_nbr = tag.work_order_id INNER JOIN attachment ON work_order.wrk_ord_nbr = attachment.workorder_id GROUP BY work_order.wrk_ord_nbr;',
        [],
        (tx, res) => {
          console.log(res, 'kkkk');
          if (res.rows.length === 0) {
            console.log('No results found in the query.');
            resolve([]); // Resolve with an empty array if no results are found
          } else {
            const tempObjArray = [];
            for (let i = 0; i < res.rows.length; i++) {
              const rowItem = res.rows.item(i);
              console.log(rowItem, 'line15');
              const TempObj = layersFunction(rowItem);
              console.log(TempObj, 'tempoooo');
              tempObjArray.push(TempObj);
              console.log(tempObjArray, 'lineobg');
            }
            console.log('Number of rows:', tempObjArray.length);
            resolve(tempObjArray); // Resolve with the result array
          }
        },
        (tx, error) => {
          console.error('Error executing SQL query:', error);
          reject(error); // Reject with the error
        },
      );
    });
  });
};

export default jointFunction;
