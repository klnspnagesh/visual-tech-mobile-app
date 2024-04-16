import db from '../SqliteMainDb';

export const inserttaglistFn = async item => {
  const tagArray = [];
  await Promise.all(
    item.map(async it => {
      try {
        await new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'INSERT INTO tag(work_order_id,workflow_id,tag_data,color,equipment_id,tag_id,workorder_workflow_id,workorder_step_id,created_by,modified_by,created_date,modified_date,sponsor_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
              [
                it.work_order_id,
                it.workflow_id,
                it.tag_data,
                it.color,
                it.equipment_id,
                it.tag_id,
                it.workorder_workflow_id,
                it.workorder_step_id,
                it.created_by,
                it.modified_by,
                it.created_date,
                it.modified_date,
                it.sponsor_id,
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
        'SELECT * FROM tag WHERE work_order_id = ? AND workorder_workflow_id = ?',
        [work_order_id, work_order_workflow_id],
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
