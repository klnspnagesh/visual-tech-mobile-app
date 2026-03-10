import db from '../../sqlDatabase/SqliteMainDb';

const insertcustomerlistFn = async item => {
  db.transaction(tx => {
    tx.executeSql(
      'INSERT INTO customer(customer_id,name,email,telephone,telephone_2,latitude,longitude,address,address2,city) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [
        item.customer_id,
        item.name,
        item.email || '',
        item.telephone,
        item.telephone_2,
        item.latitude,
        item.longitude,
        item.address,
        item.address_2,
        item.city,
      ],
      (txinsert, results) => {},
      error => {},
    );
  });
};

export const getCustDeatils = async customer_id => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer WHERE customer_id=?',
        [customer_id],
        (_, results) => {
          resolve(results.rows.item(0));
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const updateCustomerInLocal = async (item, additionalFields) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE customer SET name = ?, email = ?, telephone = ?, telephone_2 = ?, city = ?, address = ?, extra_field_1 = ?, extra_field_2 = ?, extra_field_3 = ?, extra_field_4 = ?, extra_field_5 = ?, extra_field_6 = ?, extra_field_7 = ?, extra_field_8 = ?, extra_field_9 = ?, extra_field_10 = ?, extra_field_11 = ?, extra_field_12 = ?, extra_field_13 = ?, extra_field_14 = ?, extra_field_15 = ?, extra_field_16 = ?, extra_field_17 = ?, extra_field_18 = ?, extra_field_19 = ?, extra_field_20 = ?, extra_field_21 = ?, extra_field_22 = ?, extra_field_23 = ?, extra_field_24 = ?, extra_field_25 = ?, extra_field_26 = ?, extra_field_27 = ?, extra_field_28 = ?, extra_field_29 = ?, extra_field_30 = ?, customer_date = ?, address_2 = ?, country = ?, interface_number = ?, latitude = ?, longitude = ?, technician_id = ?, sponsor_id = ?, state = ? WHERE customer_id = ?',
          [
            item?.name || '',
            item?.email || '',
            item?.telephone || '',
            item?.telephone_2 || '',
            item?.city || '',
            item?.address || '',
            additionalFields[0]?.value || '',
            additionalFields[1]?.value || '',
            additionalFields[2]?.value || '',
            additionalFields[3]?.value || '',
            additionalFields[4]?.value || '',
            additionalFields[5]?.value || '',
            additionalFields[6]?.value || '',
            additionalFields[7]?.value || '',
            additionalFields[8]?.value || '',
            additionalFields[9]?.value || '',
            additionalFields[10]?.value || '',
            additionalFields[11]?.value || '',
            additionalFields[12]?.value || '',
            additionalFields[13]?.value || '',
            additionalFields[14]?.value || '',
            additionalFields[15]?.value || '',
            additionalFields[16]?.value || '',
            additionalFields[17]?.value || '',
            additionalFields[18]?.value || '',
            additionalFields[19]?.value || '',
            additionalFields[20]?.value || '',
            additionalFields[21]?.value || '',
            additionalFields[22]?.value || '',
            additionalFields[23]?.value || '',
            additionalFields[24]?.value || '',
            additionalFields[25]?.value || '',
            additionalFields[26]?.value || '',
            additionalFields[27]?.value || '',
            additionalFields[28]?.value || '',
            additionalFields[29]?.value || '',
            item?.customer_date || '',
            item?.address_2 || '',
            item?.country || '',
            item?.interface_number || '',
            item?.latitude || '',
            item?.longitude || '',
            item?.technician_id || '',
            item?.sponsor_id || '',
            item?.state || '',
            item?.customer_id || '',
            // Provide default value for customer_id
          ],
          (_, result) => {
            if (result.rowsAffected > 0) {
              resolve(true); // Resolve the Promise with true if rows are affected
            } else {
              resolve(false); // Resolve with false if no rows are affected
            }
          },
          (_, error) => {
            reject(false); // Reject the Promise with false
          },
        );
      },
      error => {
        reject(false); // Reject the Promise with false
      },
    );
  });
};

export const getCustomerIdByWOId = async (WoId) => {
    return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT customer_id FROM work_order WHERE work_order_id=?',
        [WoId],
        (_, results) => {
          console.log(results.rows.item(0),'asjfkjdsfkjsdlkfjd')
          resolve(results.rows.item(0).customer_id);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
export default insertcustomerlistFn;
