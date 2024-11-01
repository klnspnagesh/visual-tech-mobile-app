import db from '../SqliteMainDb';
import {Alert} from 'react-native';

const insertUser = (userData, onSuccess, onError) => {
  console.log(userData,"datauser999t")
  db.transaction(tx => {
    tx.executeSql(
      'INSERT INTO user(user_id,first_name, last_name, email_id, active, telephone, time_zone, created_by, modified_by, password, sponsor_id, user_name, role , technician_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ?)',
      [
        userData?.user_id,
        userData?.first_name,
        userData?.last_name,
        userData?.email_id,
        userData?.active,
        userData?.telephone,
        userData?.time_zone,
        userData?.created_by,
        userData?.modified_by,
        userData?.password,
        userData?.sponsor_id,
        userData?.user_name,
        userData?.role,
        userData?.technician_code,
      ],
      (_, {rowsAffected}) => {
        if (rowsAffected > 0) {
          // Alert.alert('success');
          onSuccess(); // Callback on successful insertion
        } else {
          // Alert.alert('Failed');
          // onError('Failed to insert user'); // Callback on insertion failure
        }
      },
      error => {
        onError(error); // Callback on SQL error
      },
    );
  });
};
export default insertUser;
