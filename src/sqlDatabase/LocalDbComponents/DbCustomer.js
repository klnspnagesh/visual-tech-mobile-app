import db from '../../sqlDatabase/SqliteMainDb';

const insertcustomerlistFn = async item => {
  console.log(item, 'custtomerinsertion');
  db.transaction(tx => {
    tx.executeSql(
      'INSERT INTO customer(customer_id,name,email,telephone,telephone_2,latitude,longitude,address,address2,city) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [
        item.customer_id,
        item.name,
        item.email,
        item.telephone,
        item.telephone_2,
        '',
        '',
        item.address,
        item.address,
        item.city,
      ],
      (txinsert, results) => {
        console.log(results, 'line21');
      },
      error => {
        console.log(error, 'lineerror');
      },
    );
  });
};

export default insertcustomerlistFn;
