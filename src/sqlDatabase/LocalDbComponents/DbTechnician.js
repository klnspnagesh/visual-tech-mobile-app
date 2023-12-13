import db from '../SqliteMainDb';

const insertTechnicianDetailsFn = async item => {
  console.log(item, 'techpage');
  try {
    const insertedTechData = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'INSERT INTO technician(wrk_ord_nbr, owner, customer_name, email_address, phone, description) VALUES (?, ?, ?, ?, ?, ?)',
          [
            item.id,
            item?.Technician?.id,
            item?.Technician?.name,
            item?.Technician?.email,
            item?.Technician?.phone,
            item?.Technician?.description,
          ],
          (tx, results) => {
            tx.executeSql(
              'SELECT wrk_ord_nbr, owner, customer_name, email_address, phone, description from technician',
              [],
              function (_tx, res) {
                if (res.rows.length > 0) {
                  const techData = res.rows.item(0); // Get the first row as an object
                  console.log(techData, 'techData');
                  resolve(techData); // Resolve with the inserted technician data object
                } else {
                  resolve({}); // Resolve with an empty object if no data was found
                }
              },
            );
          },
          error => {
            console.log('Error inserting technician', error);
            reject(error);
          },
        );
      });
    });

    // Process 'insertedTechData' here if needed
    console.log(insertedTechData, 'line 888');
    return insertedTechData;
  } catch (error) {
    // Handle errors here if necessary
    return Promise.reject(error);
  }
};

export default insertTechnicianDetailsFn;
