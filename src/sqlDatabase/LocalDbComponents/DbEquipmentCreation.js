import db from '../SqliteMainDb';

export const insertEquipment = async (
  item,
  technician,
  workorder,
  workOrderWorkflowid,
) => {
  // await Promise.all(
  // item.map(async it => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'INSERT INTO equipment(active,customer_id,equipment_id,equipment_type,install_date,location,manufacturer_id,model_number,note,sequence_id,serial_number,unit_reference,warranty_date,work_order_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
          [
            item.active,
            item.customer_id,
            item.equipment_id,
            item.equipment_type,
            item.installed_date,
            item.location,
            item.manufacturer_id,
            item.model_number,
            item.note,
            item.sequence_id,
            item.serial_number,
            item.unit_reference,
            item.warranty_date,
            workorder,
          ],
          (txinsert, results) => {
            if (results && results.insertId) {
              tx.executeSql('select * from equipment', [], (_tx, tes) => {
                const dataObj = {
                  data: tes.rows.item(tes.rows.length - 1),
                  success: true,
                };

                resolve(dataObj);
              });
              // Resolve with the inserted item
            } else {
              const error = new Error('eqpt insertion failed');
              reject(error); // Reject with an error if insertion failed
            }
          },
          error => {
            reject(error); // Reject with any SQL execution error
          },
        );
      });
    });
  } catch (error) {
    // Handle any unexpected errors during insertion

    throw error; // Rethrow the error to propagate it upwards
  }

  // }),
  // );
};
