import db from '../SqliteMainDb';

const insertTechnicianDetailsFn = async item => {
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
          (txinsert, results) => {
            txinsert.executeSql(
              'SELECT wrk_ord_nbr, owner, customer_name, email_address, phone, description from technician',
              [],
              function (_tx, res) {
                if (res.rows.length > 0) {
                  const techData = res.rows.item(0); // Get the first row as an object
                  resolve(techData); // Resolve with the inserted technician data object
                } else {
                  resolve({}); // Resolve with an empty object if no data was found
                }
              },
            );
          },
          error => {
            reject(error);
          },
        );
      });
    });

    // Process 'insertedTechData' here if needed
    return insertedTechData;
  } catch (error) {
    // Handle errors here if necessary
    return Promise.reject(error);
  }
};

export default insertTechnicianDetailsFn;
