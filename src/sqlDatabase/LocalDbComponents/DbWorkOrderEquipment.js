import db from '../SqliteMainDb';

export const insertwoequipmentlistFn = async (item, wono) => {
  console.log(item, 'line4eqpt');
  const woEquipmentArray = [];
  await Promise.all(
    item.map(async it => {
      try {
        await new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'INSERT INTO equipment(work_order_id,active,created_by,modified_by,created_date,customer_id,equipment_id,equipment_type,location,manufacturer_id,model_number,note,sequence_id,serial_number,extra_field_1,extra_field_2,extra_field_3,extra_field_4,extra_field_5,extra_field_6,extra_field_7,extra_field_8,extra_field_9,extra_field_10,extra_field_11,extra_field_12,extra_field_13,extra_field_14,extra_field_15,extra_field_16,extra_field_17,extra_field_18,extra_field_19,extra_field_20,extra_field_21,extra_field_22,extra_field_23,extra_field_24,extra_field_25,extra_field_26,extra_field_27,extra_field_28,extra_field_29,extra_field_30,sponsor_id,install_date,warranty_date,unit_reference) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
              [
                wono,
                it.active,
                it.created_by,
                it.modified_by,
                it.created_date,
                it.customer_id,
                it.equipment_id,
                it.equipment_type,
                it.location,
                it.manufacturer_id,
                it.model_number,
                it.note,
                it.sequence_id,
                it.serial_number,
                it.extra_field_1,
                it.extra_field_2,
                it.extra_field_3,
                it.extra_field_4,
                it.extra_field_5,
                it.extra_field_6,
                it.extra_field_7,
                it.extra_field_8,
                it.extra_field_9,
                it.extra_field_10,
                it.extra_field_11,
                it.extra_field_12,
                it.extra_field_13,
                it.extra_field_14,
                it.extra_field_15,
                it.extra_field_16,
                it.extra_field_17,
                it.extra_field_18,
                it.extra_field_19,
                it.extra_field_20,
                it.extra_field_21,
                it.extra_field_22,
                it.extra_field_23,
                it.extra_field_24,
                it.extra_field_25,
                it.extra_field_26,
                it.extra_field_27,
                it.extra_field_28,
                it.extra_field_29,
                it.extra_field_30,
                it.sponsor_id,
                it.install_date,
                it.warranty_date,
                it.unit_reference,
              ],
              (txinsert, results) => {
                console.log(results, 'line52');
                if (results && results.insertId) {
                  resolve(it);
                } else {
                  const error = new Error('eqpt insertion failed');

                  reject(error);
                }
              },
              error => {
                console.log(error, 'errooroadjfhjsdh');
                reject(error);
              },
            );
          });
        });
      } catch (error) {
        console.log(error, 'lineerrorr');
      }
    }),
  );
  console.log(woEquipmentArray, 'line85');
  return woEquipmentArray;
};

export default insertwoequipmentlistFn;
