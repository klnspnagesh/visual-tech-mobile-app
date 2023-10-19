import db from '../../sqlDatabase/SqliteMainDb';

const insertattachmentlistFn = async item => {
  const attachmentArray = [];

  await Promise.all(
    item.attachments.map(async it => {
      console.log(it, 'line258');
      try {
        await new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'INSERT INTO attachment(attach_id, filename, file_type, workorder_id, customer_id, company_id, technician_id,equipment_id,path_url,thumbnail,workorder_step_id,workorder_workflow_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
              [
                it.id,
                it.attachment_name,
                it.file_type,
                it.workorder_id,
                it.customer_id,
                it.company_id,
                it.technician_id,
                it.equipment_id,
                it.thumbnail,
                it.thumbnail_name,
                it.wostepid,
                it.woworkflowid,
              ],
              (tx, results) => {
                console.log(results, 'line278');
                tx.executeSql(
                  'SELECT attach_id,filename as attachment_name,file_type,workorder_id,customer_id,company_id,technician_id,equipment_id,path_url as thumbnail,thumbnail as thumbnail_name,workorder_step_id as wostepid,workorder_workflow_id as woworkflowid from attachment',
                  [],
                  function (_tx, res) {
                    console.log(res, 'line284');
                    for (let i = 0; i < res.rows.length; i++) {
                      console.log('insertattach' + i + ':', res.rows.item(i));
                      attachmentArray.push(res.rows.item(i));
                    }
                    resolve(); // Resolve this inner promise after inserting and selecting the attachment
                  },
                );
              },
              error => {
                console.log('Error inserting attachment', error);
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

  return attachmentArray; // Resolve the outer promise with the combined attachmentArray
};

export default insertattachmentlistFn;
