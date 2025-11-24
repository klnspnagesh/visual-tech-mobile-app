import db from '../SqliteMainDb';
import Strings from '../../utils/Strings';
import {getUserFromStorageAsync} from '../../services/LocalStorage';

export const DbContactSave = async (custContact, onlineContact_id, Type) => {
  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
  return new Promise((resolve, reject) => {
    try {
      db.transaction(
        tx => {
          if (Type !== 'Add') {
            tx.executeSql(
              'UPDATE contact SET sponsor_id=?, name=?,modified_date=?, modified_by=?, telephone=?, email=?, note=?, telephone_2=?, active=?, picture=?, customer_id=?,first_name=?,last_name=? WHERE contact_id=?',
              [
                sponsor_id,
                custContact?.name || '',
                custContact?.modified_date || '',
                custContact?.modified_by || 0,
                custContact?.telephone || '',
                custContact?.email || '',
                custContact?.note || '',
                custContact?.telephone_2,
                custContact?.active || '',
                custContact?.picture || '',
                custContact?.customer_id || 0,
                custContact?.first_name || '',
                custContact?.last_name || '',
                custContact?.contact_id || 0,
              ],
              (_, results) => {
                resolve(results);
              },
              (_, error) => {
                reject(error);
              },
            );
          } else {
            tx.executeSql(
              'INSERT INTO contact(sponsor_id, contact_id, name,created_date, modified_date, created_by, modified_by, telephone, email, note, telephone_2, active, picture, customer_id,first_name,last_name) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
              [
                custContact?.sponsor_id || sponsor_id,
                onlineContact_id,
                custContact?.name || '',
                custContact?.created_date || '',
                custContact?.modified_date || '',
                custContact?.created_by || 0,
                custContact?.modified_by || 0,
                custContact?.telephone || '',
                custContact?.email || '',
                custContact?.note || '',
                custContact?.telephone_2,
                custContact?.active || '',
                custContact?.picture || '',
                custContact?.customer_id || 0,
                custContact?.first_name || '',
                custContact?.last_name || '',
              ],
              (_, results) => {
                resolve(results);
              },
              (_, error) => {
                reject(error);
              },
            );
          }
        },
        error => {
          reject(error);
        },
      );
    } catch (err) {
      reject(err);
    }
  });
};

export const updateWorkOrderContactId = (workOrderId, contactId) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE work_order SET contact_id = ? WHERE work_order_id = ?',
          [contactId, workOrderId],
          (_, result) => {
            if (result?.rowsAffected > 0) {
              tx.executeSql(
                'SELECT * FROM contact WHERE contact_id = ?',
                [contactId],
                (_, contactResult) => {
                  // return the selected contact info
                  const data =
                    contactResult.rows.length > 0
                      ? contactResult.rows.item(0)
                      : null;
                  resolve({ success: true, data });
                },
              );
            } else {
              resolve({ success: false, message: 'No rows updated' });
            }
          },
          (_, error) => {
            reject(error);
            return false;
          },
        );
      },
      error => {
        reject(error);
      },
    );
  });
};

export const updateCustomerContactId = (custId, contactId) => {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'UPDATE customer SET contact_id = ? WHERE customer_id = ?',
          [contactId, custId],
          (_, result) => {
            if (result?.rowsAffected > 0) {
              tx.executeSql(
                'SELECT * FROM contact WHERE contact_id = ?',
                [contactId],
                (_, contactResult) => {
                  // return the selected contact info
                  const data =
                    contactResult.rows.length > 0
                      ? contactResult.rows.item(0)
                      : null;
                  resolve({ success: true, data });
                },
              );
            } else {
              resolve({ success: false, message: 'No rows updated' });
            }
          },
          (_, error) => {
            reject(error);
            return false;
          },
        );
      },
      error => {
        reject(error);
      },
    );
  });
};
