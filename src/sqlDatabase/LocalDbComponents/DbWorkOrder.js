import {WorkOrderscriptList} from '../WoListScript.json';
import db from '../SqliteMainDb';
import insertcustomerlistFn from '../LocalDbComponents/DbCustomer';
import inserttaglistFn from '../../LocalDbComponents/DbTags';
import insertattachmentlistFn from './DbAttachments';
import insertTechnicianDetailsFn from './DbTechnician';
import insertnotestoDb from './DbNotes';
import jointFunction from './CommonQuery';

const insertWorkorderlistFn = async () => {
  const workorder = WorkOrderscriptList;
  const workorderPromises = workorder.map(async (item, index) => {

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
              const custObj = await insertcustomerlistFn(item);

              if (item.tags.length > 0) {
                const tagArray = await inserttaglistFn(item);
                // resolve(tagArray); // Resolve the promise with postArray}
              }

              if (item.attachments.length > 0) {
                const attachmentArray = await insertattachmentlistFn(item);

              }

              const PassArray = await jointFunction();
              resolve(PassArray);
            },

            error => {
              reject(error);
            },
          );
        });
      } catch (error) {
        reject(error);
      }
      if (item.notes.length > 0) {
        const notesArr = await insertnotestoDb(item);

      }
      const technicianObj = await insertTechnicianDetailsFn(item);
    });
  });
  return Promise.all(workorderPromises);
};

export default insertWorkorderlistFn;
