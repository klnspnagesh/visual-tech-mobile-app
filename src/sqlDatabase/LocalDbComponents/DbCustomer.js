import db from '../../sqlDatabase/SqliteMainDb';

const insertcustomerlistFn = async item => {

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'INSERT INTO customer(customer_id,name,email,telephone,telephone_2,latitude,longitude,address,address2,city) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [
          item.Customer.id,
          item.Customer.name,
          item.Customer.email,
          item.Customer.phone,
          item.Customer.phone,
          '',
          '',
          item.Customer.address.street_1,
          item.Customer.address.street_2,
          item.Customer.address.city,
        ],
        (tx, results) => {
          tx.executeSql(
            'SELECT * from customer',
            [],
            (tx, res) => {
              const customers = {};
              for (let i = 0; i < res.rows.length; i++) {
                const customer = res.rows.item(i);
                customers[customer.customer_id] = customer;
              }
              resolve(customers); // Resolve with the customer data as an object
            },
            error => {
              reject(error);
            },
          );
        },
        error => {
          reject(error);
        },
      );
    });
  });
};

export default insertcustomerlistFn;
