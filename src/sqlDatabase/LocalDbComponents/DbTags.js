import db from '../SqliteMainDb';

const inserttaglistFn = async item => {
  const tagArray = [];
  await Promise.all(
    item.tags.map(async it => {
      console.log(it, item, 'totalitem');
      try {
        await new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'INSERT INTO tag(tag_id,tag_data,color,work_order_id) VALUES (?,?,?,?)',
              [it.id, it.name, it.color, item.id],
              (tx, results) => {
                console.log(results, it, item, 'line230');
                tx.executeSql(
                  'SELECT tag_id,tag_data as name,color,work_order_id  from tag WHERE work_order_id = ?',
                  [item.id],
                  function (_tx, res) {
                    console.log(res, 'line235');
                    for (let i = 0; i < res.rows.length; i++) {
                      console.log('line237' + i + ':', res.rows.item(i));
                      tagArray.push(res.rows.item(i));
                    }
                    resolve(); // Resolve this inner promise after inserting and selecting the tag
                  },
                );
              },
              error => {
                console.log('Error inserting tag', error);
                reject(error);
              },
            );
          });
        });
      } catch (error) {
        console.log(error);
      }
    }),
  );

  return tagArray; // Resolve the outer promise with the combined tagArray
};

export default inserttaglistFn;
