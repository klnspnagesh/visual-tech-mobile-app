import db from '../../sqlDatabase/SqliteMainDb';

const insertcustomerlistFn = async item => {
  console.log(item, 'line 138');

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
          console.log(results, 'line 161');
          tx.executeSql(
            'SELECT * from customer',
            [],
            (tx, res) => {
              console.log(res, 'line 165');
              const customers = {};
              for (let i = 0; i < res.rows.length; i++) {
                const customer = res.rows.item(i);
                customers[customer.customer_id] = customer;
              }
              resolve(customers); // Resolve with the customer data as an object
            },
            error => {
              console.log('Error selecting customer', error);
              reject(error);
            },
          );
        },
        error => {
          console.log('Error inserting customer', error);
          reject(error);
        },
      );
    });
  });
};

export default insertcustomerlistFn;
