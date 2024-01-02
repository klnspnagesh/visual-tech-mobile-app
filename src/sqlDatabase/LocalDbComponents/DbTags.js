import db from '../SqliteMainDb';

const inserttaglistFn = async item => {
  const tagArray = [];
  await Promise.all(
    item.tags.map(async it => {
      try {
        await new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'INSERT INTO tag(tag_id,tag_data,color,work_order_id) VALUES (?,?,?,?)',
              [it.id, it.name, it.color, item.id],
              (tx, results) => {
                tx.executeSql(
                  'SELECT tag_id,tag_data as name,color,work_order_id  from tag WHERE work_order_id = ?',
                  [item.id],
                  function (_tx, res) {
                    for (let i = 0; i < res.rows.length; i++) {
                      tagArray.push(res.rows.item(i));
                    }
                    resolve(); // Resolve this inner promise after inserting and selecting the tag
                  },
                );
              },
              error => {
                reject(error);
              },
            );
          });
        });
      } catch (error) {
      }
    }),
  );

  return tagArray; // Resolve the outer promise with the combined tagArray
};

export default inserttaglistFn;
