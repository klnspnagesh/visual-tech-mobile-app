import SQLite from 'react-native-sqlite-storage';
import { getUserFromStorageAsync } from '../../../../../services/LocalStorage';
import Strings from '../../../../../utils/Strings';
import { MathTruncStringHandler } from '../../../../../components/MathTruncHandler';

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
          MathTruncStringHandler(sono),          // wos.work_order_id
          MathTruncStringHandler(workflowId),    // wos.work_order_workflow_id
          Number(sponsorId),     // wos.sponsor_id

          MathTruncStringHandler(sono),          // wow.work_order_id
          MathTruncStringHandler(workflowId),    // wow.work_order_workflow_id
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



export const getChildrenStepCompletionList = async (childrenIds = []) => {

  if (!childrenIds.length) return [];

  const placeholders = childrenIds.map(() => "?").join(",");

  const query = `
    SELECT 
      work_order_workflow_step_id,
      step_complete,
      attribute
    FROM work_order_workflow_step
    WHERE work_order_workflow_step_id IN (${placeholders});
  `;

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        query,
        childrenIds,
        (_, result) => {
          const rows = result.rows;
          const count = rows.length;

          const list = [];

          for (let i = 0; i < count; i++) {
            const row = rows.item(i);
            // default value from DB
            let completed = row.step_complete === 1 || row.step_complete === true;

            // JSON attribute override
            if (row.attribute) {
              try {
                const attr = JSON.parse(row.attribute);
                if (attr.step_complete !== undefined) {
                  completed =
                    attr.step_complete === 1 || attr.step_complete === true;
                }
              } catch (e) {
                console.log("Invalid JSON:", e);
              }
            }

            list.push({
              id: row.work_order_workflow_step_id,
              step_complete: completed ? 1 : 0,
            });
          }

          resolve(list);
        },
        (_, error) => {
          reject(error);
        }
      );
    });
  });
};

