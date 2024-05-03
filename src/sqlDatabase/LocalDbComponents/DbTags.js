import db from '../SqliteMainDb';

export const inserttaglistFn = async item => {
  console.log('inserttaglistFn', item);
  const tagArray = [];
  await Promise.all(
    item.map(async it => {
      try {
        // "CREATE TABLE IF NOT EXISTS tag(sponsor_id INT,work_order_id INT,tag_data VARCHAR(250),created_by INT, modified_by INT,created_date TEXT,modified_date TEXT,color VARCHAR(20),tag_id INT PRIMARY KEY,reference_type INT,reference_id INT,edit_allowed INT,uuid_id VARCHAR(200));",
        await new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'INSERT INTO tag(work_order_id,tag_data,color,tag_id,created_by,modified_by,created_date,modified_date,sponsor_id,reference_type,reference_id,edit_allowed,uuid_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
              [
                it.work_order_id,
                it.tag_data,
                it.color,
                it.tag_id,
                it.created_by,
                it.modified_by,
                it.created_date,
                it.modified_date,
                it.sponsor_id,
                it.workorder_workflow_id ? 50 : 100, //refType should send
                it.workorder_workflow_id
                  ? it.workorder_workflow_id
                  : it.work_order_id,
                0,
                0,
              ],
              (txinsert, results) => {
                if (results && results.insertId) {
                  resolve(it);
                } else {
                  const error = new Error('Tag insertion failed');

                  reject(error);
                }
              },
              error => {
                reject(error);
              },
            );
          });
        });
      } catch (error) {}
    }),
  );

  return tagArray;
};
export const gettagDetails = async (work_order_id, work_order_workflow_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM tag WHERE work_order_id = ? AND reference_type=? AND reference_id=?',
        [work_order_id, 50, work_order_workflow_id],
        (_, results) => {
          let tagsArray = [];
          for (let i = 0; i < results.rows.length; i++) {
            tagsArray.push(results.rows.item(i));
          }
          resolve(tagsArray);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const getEquiptagDetails = async (work_order_id, equipment_id) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM tag WHERE work_order_id = ? AND equipment_id = ?',
        [work_order_id, equipment_id],
        (_, results) => {
          let tagsArray = [];
          for (let i = 0; i < results.rows.length; i++) {
            tagsArray.push(results.rows.item(i));
          }
          resolve(tagsArray);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const getCusttagDetails = async customer_id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT tag.* FROM tag INNER JOIN work_order ON tag.work_order_id = work_order.work_order_id WHERE work_order.customer_id = ?',
        [customer_id],
        (_, results) => {
          let tagsArray = [];
          for (let i = 0; i < results.rows.length; i++) {
            tagsArray.push(results.rows.item(i));
          }
          resolve(tagsArray);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
export default inserttaglistFn;
