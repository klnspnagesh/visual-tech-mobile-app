import {Alert} from 'react-native';
import db from '../SqliteMainDb';
import NetInfo from '@react-native-community/netinfo';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import Strings from '../../utils/Strings';
import {getUserFromStorageAsync} from '../../services/LocalStorage';

export const DbContactSave = async (custContact, onlineContact_id, Type) => {
  console.log(Type, 'line09asd0909', custContact);
  const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
  return new Promise((resolve, reject) => {
    try {
      db.transaction(
        tx => {
          if (Type !== 'Add') {
            tx.executeSql(
              'UPDATE contact SET sponsor_id=?, name=?, address=?, address_2=?, city=?, state=?, zip_code=?, modified_date=?, modified_by=?, telephone=?, email=?, note=?, email_unsubscribe=?, telephone_2=?, active=?, picture=?, customer_id=?, country=?,first_name=?,last_name=? WHERE contact_id=?',
              [
                sponsor_id,
                custContact?.name || '',
                custContact?.address || '',
                custContact?.address_2 || '',
                custContact?.city || '',
                custContact?.state || '',
                custContact?.zip_code || '',
                custContact?.modified_date || '',
                custContact?.modified_by || 0,
                custContact?.telephone || '',
                custContact?.email || '',
                custContact?.note || '',
                custContact?.email_unsubscribe || true,
                custContact?.telephone_2,
                custContact?.active || '',
                custContact?.picture || '',
                custContact?.customer_id || 0,
                custContact?.country || '',
                custContact?.first_name || '',
                custContact?.last_name || '',
                custContact?.contact_id || 0,
              ],
              (_, results) => {
                console.log(results, 'linekshd');
                resolve(results);
              },
              (_, error) => {
                reject(error);
              },
            );
          } else {
            tx.executeSql(
              'INSERT INTO contact(sponsor_id, contact_id, name, address, address_2, city, state, zip_code, created_date, modified_date, created_by, modified_by, telephone, email, note, email_unsubscribe, telephone_2, active, picture, customer_id, country,first_name,last_name) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
              [
                custContact?.sponsor_id || sponsor_id,
                onlineContact_id,
                custContact?.name || '',
                custContact?.address || '',
                custContact?.address_2 || '',
                custContact?.city || '',
                custContact?.state || '',
                custContact?.zip_code || '',
                custContact?.created_date || '',
                custContact?.modified_date || '',
                custContact?.created_by || 0,
                custContact?.modified_by || 0,
                custContact?.telephone || '',
                custContact?.email || '',
                custContact?.note || '',
                custContact?.email_unsubscribe || true,
                custContact?.telephone_2,
                custContact?.active || '',
                custContact?.picture || '',
                custContact?.customer_id || 0,
                custContact?.country || 0,
                custContact?.first_name || '',
                custContact?.last_name || '',
              ],
              (_, results) => {
                console.log(results, 'linekhagsd');
                resolve(results);
              },
              (_, error) => {
                reject(error);
              },
            );
          }
        },
        error => {
          console.error('Transaction error:', error);
          reject(error);
        },
      );
    } catch (err) {
      console.error('Unexpected error:', err);
      reject(err);
    }
  });
};
