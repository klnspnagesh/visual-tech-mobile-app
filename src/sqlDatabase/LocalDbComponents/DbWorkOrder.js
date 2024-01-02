import db from '../SqliteMainDb';
import inserttaglistFn from '../LocalDbComponents/DbTags';
import {insertnotestoDb} from '../LocalDbComponents/DbNotes';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import moment from 'moment';
import {FilterOfflineDate} from '../../utils/constants';

const insertWorkorderlistFn = async route => {
  const woitem = route.workorders[0];
  const user = await getUserFromStorageAsync(Strings.EMPID);
  const date = moment(new Date()).format(FilterOfflineDate);

  // const syncingworkorders = await getSpecificWorkOrdersAsync(user, date);
  // console.log(syncingworkorders, 'line19op');
  // await syncingworkorders.data.workorders.map(async (item, index) => {
  //   console.log(item, 'line14');
  // return new Promise(async (resolve, reject) => {
  try {
    db.transaction(async tx => {
      tx.executeSql(
        'INSERT INTO work_order(work_order_id,sponsor_id,name,status,note,user_id,technician_id,call_type_id,customer_id, work_order_date,telephone,interface_number,contact_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
        [
          woitem.interface_number,
          woitem.sponsor_id === null ? 0 : woitem.sponsor_id,
          woitem.name,
          woitem.status,
          woitem.note,
          woitem.user_id === null ? 0 : woitem.user_id,
          woitem.technician_id === null ? 0 : woitem.technician_id,
          woitem.call_type_id === null ? 0 : woitem.call_type_id,
          woitem.customer_id === null ? 0 : woitem.customer_id,
          woitem.work_order_date,
          woitem.telephone,
          woitem.interface_number,
          woitem.contact_id === null ? 0 : woitem.contact_id,
        ],

        async (tx, results) => {
          console.log(route, 'line40data');
          await insertnotestoDb(route?.notes);
          await inserttaglistFn(route?.tags);
        },

        error => {},
      );
    });
  } catch (error) {}
};

export default insertWorkorderlistFn;
