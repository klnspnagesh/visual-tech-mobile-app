import SQLite from 'react-native-sqlite-storage';
import { getUserFromStorageAsync } from '../../../../../services/LocalStorage';
import Strings from '../../../../../utils/Strings';

// SQLite.DEBUG(true);

const openDatabase = () => {
  return SQLite.openDatabase({
    name: '9packapp.db',
    location: 'default',
  });
};

const db = openDatabase();


export const getWorkflowStepsForEquipment = async (equipmentId, workflowId, sono) => {
  const sponsorId = await getUserFromStorageAsync(Strings.SPONSOR);

  console.log(equipmentId, workflowId, sono, sponsorId, 'getWorkflowStepsForEquipment>>>');

  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        `
        SELECT 
          wos.work_order_workflow_step_id
        FROM work_order_workflow_step wos
        WHERE wos.work_order_id = ?
          AND wos.work_order_workflow_id = ?
          AND wos.sponsor_id = ?
          AND EXISTS (
              SELECT 1
              FROM work_order_workflow wow
              WHERE wow.work_order_id = ?
                AND wow.work_order_workflow_id = ?
                AND wow.equipment_id = ?
                AND wow.sponsor_id = ?
          )
          AND EXISTS (
              SELECT 1
              FROM json_each(wos.attribute)
              WHERE json_extract(value, '$.step_type') = 'Create Equipment'
          )
        `,
        [
          Number(sono),          // wos.work_order_id
          Number(workflowId),    // wos.work_order_workflow_id
          Number(sponsorId),     // wos.sponsor_id

          Number(sono),          // wow.work_order_id
          Number(workflowId),    // wow.work_order_workflow_id
          Number(equipmentId),   // wow.equipment_id
          Number(sponsorId),     // wow.sponsor_id
        ],

        (tx, results) => {
          const steps = [];
          for (let i = 0; i < results.rows.length; i++) {
            steps.push(results.rows.item(i));
          }
          resolve(steps);
        },

        (tx, error) => {
          console.log("SQL Error:", error);
          reject(error);
        }
      );
    });
  });
};

