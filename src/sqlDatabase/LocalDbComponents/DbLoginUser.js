import db from '../SqliteMainDb';

const insertUser = (userData, onSuccess, onError) => {
  const userTeams = JSON.stringify(userData?.teams || [])
  db.transaction(tx => {
    tx.executeSql('DELETE FROM user WHERE user_id = ?', [userData?.user_id]);
    tx.executeSql(
      'INSERT INTO user(user_id,first_name, last_name, email, active, telephone, time_zone, created_by, modified_by, password, sponsor_id, user_name, role , technician_code,interface_number,teams) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? , ?,?)',
      [
        userData?.user_id,
        userData?.first_name,
        userData?.last_name,
        userData?.email,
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
        userData?.interface_number,
        userTeams
      ],
      (_, {rowsAffected}) => {
        if (rowsAffected > 0) {
          onSuccess?.(); // Callback on successful insertion
        } else {
        }
      },
      error => {
        onError?.(error); // Callback on SQL error
      },
    );
  });
};
export default insertUser;
