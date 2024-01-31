import db from '../SqliteMainDb';

export const insertwoequipmentlistFn = async item => {
  console.log(item, 'line4eqpt');
  const woEquipmentArray = [];
  await Promise.all(
    item.map(async it => {
      try {
        await new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'INSERT INTO tag(id,work_order_id,workflow_id,tag_data,color,equipment_id,tag_id,workorder_workflow_id,workorder_step_id,created_by,modified_by,created_date,modified_date,sponsor_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
              [
                it.tag_id,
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

  return woEquipmentArray;
};

export default insertwoequipmentlistFn;
