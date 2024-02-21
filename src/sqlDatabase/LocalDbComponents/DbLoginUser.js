import db from '../SqliteMainDb';

const insertUser = (userData, onSuccess, onError) => {
  const {
    first_name,
    last_name,
    email_id,
    active,
    telephone,
    time_zone,
    created_by,
    modified_by,
    password,
    sponsor_id,
    user_name,
    role,
    create_work_order,
  } = userData;

  db.transaction(tx => {
    tx.executeSql(
      'INSERT INTO users (first_name, last_name, email_id, active, telephone, time_zone, created_by, modified_by, password, sponsor_id, user_name, role, create_work_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        first_name,
        last_name,
        email_id,
        active,
        telephone,
        time_zone,
        created_by,
        modified_by,
        password,
        sponsor_id,
        user_name,
        role,
        create_work_order,
      ],
      (_, {rowsAffected}) => {
        if (rowsAffected > 0) {
          onSuccess(); // Callback on successful insertion
        } else {
          onError('Failed to insert user'); // Callback on insertion failure
        }
      },
      error => {
        onError(error); // Callback on SQL error
      },
    );
  });
};
export default insertUser;
