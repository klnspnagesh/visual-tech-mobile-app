import {WorkOrderscriptList} from '../../sqlDatabase/WoListScript.json';
import db from '../../sqlDatabase/SqliteMainDb';
import insertcustomerlistFn from '../../sqlDatabase/LocalDbComponents/DbCustomer';
import inserttaglistFn from '../../sqlDatabase/LocalDbComponents/DbTags';
import insertattachmentlistFn from './DbAttachments';
import insertTechnicianDetailsFn from './DbTechnician';
import insertnotestoDb from './DbNotes';
import jointFunction from './CommonQuery';

const insertWorkorderlistFn = async () => {
  const workorder = WorkOrderscriptList;
  const workorderPromises = workorder.map(async (item, index) => {
    console.log(item, 'line68');
    return new Promise(async (resolve, reject) => {
      try {
        db.transaction(async tx => {
          tx.executeSql(
            'INSERT INTO work_order(wrk_ord_nbr, customer_nbr, customer_name, email_address, description, address, address2, city, state, zip, date_enter, telephone, wrk_status, local_id, server_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [
              item.id,
              item.Customer.id,
              item.Customer.name,
              item.Customer.email,
              item.description,
              item.Customer.address.street_1,
              item.Customer.address.street_2,
              item.Customer.address.city,
              item.Customer.address.state,
              item.Customer.address.zip,
              item.request_date,
              item.Customer.phone,
              item.status,
              0,
              0,
            ],
            async (tx, results) => {
              console.log('Work order inserted', item.id); // Log the inserted work order

              const custObj = await insertcustomerlistFn(item);
              console.log('Customer array', custObj); // Log the customer array
              // resolve(custObj);

              if (item.tags.length > 0) {
                const tagArray = await inserttaglistFn(item);
                console.log('tag array:', tagArray);
                // resolve(tagArray); // Resolve the promise with postArray}
              }

              if (item.attachments.length > 0) {
                const attachmentArray = await insertattachmentlistFn(item);
                console.log('attachment array:', attachmentArray);
                // resolve(attachmentArray);
              }

              const PassArray = await jointFunction();
              console.log(PassArray, 'rose');
              resolve(PassArray);
            },

            error => {
              console.log('Error inserting work_order', error);
              reject(error);
            },
          );
        });
      } catch (error) {
        console.log('Error in insertWorkorderlistFn', error);
        reject(error);
      }
      if (item.notes.length > 0) {
        const notesArr = await insertnotestoDb(item);
        console.log('onlynotes', notesArr);
      }
      // if (item.Technician.length >= 0) {
      const technicianObj = await insertTechnicianDetailsFn(item);
      console.log('onlytech', technicianObj);
      // }
    });
  });
  console.log(workorderPromises, 'testtt');
  return Promise.all(workorderPromises);
};

export default insertWorkorderlistFn;
