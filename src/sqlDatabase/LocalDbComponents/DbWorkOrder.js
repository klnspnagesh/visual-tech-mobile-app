import db from '../SqliteMainDb';
import inserttaglistFn from '../LocalDbComponents/DbTags';
import {insertnotestoDb} from '../LocalDbComponents/DbNotes';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import moment from 'moment';
import {FilterOfflineDate} from '../../utils/constants';
import insertcustomerlistFn from './DbCustomer';

const insertWorkorderlistFn = async route => {
  console.log(route, 'line11');
  const woitem = route.workorders;
  console.log(woitem, 'line13');
  const user = await getUserFromStorageAsync(Strings.EMPID);
  const date = moment(new Date()).format(FilterOfflineDate);

  //Need this code

  // const syncingworkorders = await getSpecificWorkOrdersAsync(user, date);
  // await syncingworkorders.data.workorders.map(async (item, index) => {
  // return new Promise(async (resolve, reject) => {
  try {
    db.transaction(async tx => {
      tx.executeSql(
        'INSERT INTO work_order(work_order_id,sponsor_id,name,status,note,user_id,technician_id,call_type_id,customer_id, work_order_date,telephone,interface_number,contact_id,extra_field_1,extra_field_2,extra_field_3,extra_field_4,extra_field_5,extra_field_6,extra_field_7,extra_field_8,extra_field_9,extra_field_10,extra_field_11,extra_field_12,extra_field_13,extra_field_14,extra_field_15,extra_field_16,extra_field_17,extra_field_18,extra_field_19,extra_field_20,extra_field_21,extra_field_22,extra_field_23,extra_field_24,extra_field_25,extra_field_26,extra_field_27,extra_field_28,extra_field_29,extra_field_30) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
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
          woitem.extra_field_1,
          woitem.extra_field_2,
          woitem.extra_field_3,
          woitem.extra_field_4,
          woitem.extra_field_5,
          woitem.extra_field_6,
          woitem.extra_field_7,
          woitem.extra_field_8,
          woitem.extra_field_9,
          woitem.extra_field_10,
          woitem.extra_field_11,
          woitem.extra_field_12,
          woitem.extra_field_13,
          woitem.extra_field_14,
          woitem.extra_field_15,
          woitem.extra_field_16,
          woitem.extra_field_17,
          woitem.extra_field_18,
          woitem.extra_field_19,
          woitem.extra_field_20,
          woitem.extra_field_21,
          woitem.extra_field_22,
          woitem.extra_field_23,
          woitem.extra_field_24,
          woitem.extra_field_25,
          woitem.extra_field_26,
          woitem.extra_field_27,
          woitem.extra_field_28,
          woitem.extra_field_29,
          woitem.extra_field_30,
        ],

        async (tx, results) => {
          console.log(route.customers, 'line41customers');
          await insertcustomerlistFn(route?.customers);
          await insertnotestoDb(route?.notes);
          await inserttaglistFn(route?.tags);
        },

        error => {},
      );
    });
  } catch (error) {}
};

export default insertWorkorderlistFn;
