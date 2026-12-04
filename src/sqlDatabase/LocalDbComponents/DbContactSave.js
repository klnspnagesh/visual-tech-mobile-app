import db from '../SqliteMainDb';
import Strings from '../../utils/Strings';
import { useLoginDetailsStore } from '../../store/globalStore';
import { normalizeImageBase64 } from '../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';

export const DbContactSave = async (custContact, onlineContact_id, Type) => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  return new Promise((resolve, reject) => {
    try {
      db.transaction(
        tx => {
            tx.executeSql(
              'INSERT OR REPLACE INTO contact(sponsor_id, contact_id, name,created_date, modified_date, created_by, modified_by, telephone, email, note, telephone_2, active, picture, customer_id,first_name,last_name,uuid_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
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
                normalizeImageBase64(custContact?.picture),
                custContact?.customer_id || 0,
                custContact?.first_name || '',
                custContact?.last_name || '',
                custContact?.uuid || '',
              ],
              (_, results) => {
                resolve(results);
              },
              (_, error) => {
                reject(error);
              },
            );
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

export const DbContactUpdate = async (custContact, contact_id) => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  return new Promise((resolve, reject) => {
    try {
      db.transaction(
        tx => {
          tx.executeSql(
            'DELETE FROM contact WHERE contact_id = ? AND contact_id != ?',
            [String(custContact?.contact_id), String(contact_id)],
          );
          // A Create Contact step tied to this contact offline still holds its uuid.
          // Its failure must not roll back the contact update below.
          if (custContact?.contact_id != null) {
            tx.executeSql(
              'UPDATE work_order_workflow_step SET contact_id = ? WHERE contact_id = ?',
              [custContact.contact_id, contact_id],
              () => {},
              () => false,
            );
            // A work order saved offline lists this contact by its uuid in
            // contact_list; swap in the server id so getWorkOrderContacts still
            // finds it. Like the step update, a failure here stays local.
            if (String(custContact.contact_id) !== String(contact_id)) {
              tx.executeSql(
                'SELECT rowid AS row_id, contact_list FROM work_order WHERE contact_list LIKE ?',
                [`%${contact_id}%`],
                (_, { rows }) => {
                  rows.raw().forEach(row => {
                    let list;
                    try {
                      list = JSON.parse(row.contact_list);
                    } catch (e) {
                      return;
                    }
                    if (!Array.isArray(list)) return;
                    const swapped = list.map(id => (String(id) === String(contact_id) ? custContact.contact_id : id));
                    tx.executeSql(
                      'UPDATE work_order SET contact_list = ? WHERE rowid = ?',
                      [JSON.stringify(swapped), row.row_id],
                      () => {},
                      () => false,
                    );
                  });
                },
                () => false,
              );
            }
          }
          tx.executeSql(
            `UPDATE contact SET
              sponsor_id = ?,
              name = ?,
              created_date = ?,
              modified_date = ?,
              created_by = ?,
              modified_by = ?,
              telephone = ?,
              email = ?,
              note = ?,
              telephone_2 = ?,
              active = ?,
              picture = ?,
              customer_id = ?,
              first_name = ?,
              last_name = ?,
              contact_id = ?,
              uuid_id = ?
            WHERE contact_id = ?`,
            [
              custContact?.sponsor_id || sponsor_id,
              custContact?.name || '',
              custContact?.created_date || '',
              custContact?.modified_date || '',
              custContact?.created_by || 0,
              custContact?.modified_by || 0,
              custContact?.telephone || '',
              custContact?.email || '',
              custContact?.note || '',
              custContact?.telephone_2 || '',
              custContact?.active || '',
              normalizeImageBase64(custContact?.picture) || null,
              custContact?.customer_id || 0,
              custContact?.first_name || '',
              custContact?.last_name || '',
              custContact?.contact_id,
              custContact?.uuid_id || '',
              contact_id,
            ],
            (_, results) => {
              resolve(results);
            },
            (_, error) => {
              reject(error);
            },
          );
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

export const getContactByContactId = (contactId) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT uuid_id FROM contact WHERE contact_id = ?',
        [contactId],
        (_, { rows }) => {
          if (rows.length > 0) {
            resolve(rows?.item(0)?.uuid_id);
          } else {
            resolve('');
          }

        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
