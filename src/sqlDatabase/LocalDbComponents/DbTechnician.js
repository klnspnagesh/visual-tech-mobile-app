import db from '../SqliteMainDb';
 
const insertTechnician = (technicianData, onSuccess, onError) => {
  const {
    id,
    name,
    email,
    phone,
    password,
    company_id,
    avatar,
    status,
    created_by,
    modified_by,
    created_date,
    modified_date,
    description,
  } = technicianData;
 
  db.transaction(tx => {
    tx.executeSql(
      'INSERT INTO technician (id, name, email, phone, password, company_id, avatar, status, created_by, modified_by, created_date, modified_date, description,division_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)',
      [
        id,
        name,
        email,
        phone,
        password,
        company_id,
        avatar,
        status,
        created_by,
        modified_by,
        created_date,
        modified_date,
        description,
        division_id,
      ],
      (_, {rowsAffected}) => {
        if (rowsAffected > 0) {
          onSuccess(); // Callback on successful insertion
        } else {
          onError('Failed to insert technician'); // Callback on insertion failure
        }
      },
      error => {
        onError(error); // Callback on SQL error
      },
    );
  });
};
 
export default insertTechnician;