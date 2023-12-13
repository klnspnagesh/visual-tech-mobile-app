import db from '../../sqlDatabase/SqliteMainDb';
import layersFunction from '../Layers';

const jointFunction = async () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT work_order.*, customer.*, tag.*, attachment.* FROM work_order AS work_order INNER JOIN customer ON work_order.customer_nbr = customer.customer_id INNER JOIN tag ON work_order.wrk_ord_nbr = tag.work_order_id INNER JOIN attachment ON work_order.wrk_ord_nbr = attachment.workorder_id GROUP BY work_order.wrk_ord_nbr;',
        [],
        (tx, res) => {
          if (res.rows.length === 0) {
            resolve([]); // Resolve with an empty array if no results are found
          } else {
            const tempObjArray = [];
            for (let i = 0; i < res.rows.length; i++) {
              const rowItem = res.rows.item(i);
              const TempObj = layersFunction(rowItem);
              tempObjArray.push(TempObj);
            }
            resolve(tempObjArray); // Resolve with the result array
          }
        },
        (tx, error) => {
          reject(error); // Reject with the error
        },
      );
    });
  });
};

export default jointFunction;
