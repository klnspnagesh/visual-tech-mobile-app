import db from '../SqliteMainDb';
import {getStepChoiceSummary} from '../../services/WorkFlowService';

const localdbStepChoice = async stepChoice => {
  let StepChoiceSummary = {};
  if (stepChoice === undefined) {
    StepChoiceSummary = await getStepChoiceSummary();
  } else {
    StepChoiceSummary = {
      data: {
        stepsChoiceSummary: stepChoice,
      },
    };
  }

  const insertStepChoice = (item) => {
    const formattedItem = {
      sponsor_id: item.sponsor_id ?? 0,
      workflow_id: item.workflow_id ?? 0,
      workflow_step_id: item.workflow_step_id ?? 0,
      workflow_step_choice_id: item.workflow_step_choice_id,
      response: item.response ?? '',
      contact_list: item.contact_list ?? '',
      response_workflow_id: JSON.stringify(item.response_workflow_id) ?? [],
      created_by: item.created_by ?? 0,
      modified_by: item.modified_by ?? 0,
      created_date: item.created_date ?? new Date().toISOString(),
      modified_date: item.modified_date ?? new Date().toISOString(),
    };

    return new Promise((resolve, reject) => {
      try {
        db.transaction((tx) => {
          tx.executeSql(
            'SELECT * FROM workflow_step_choice WHERE workflow_step_choice_id = ?',
            [formattedItem.workflow_step_choice_id],
            (txSelect, results) => {
              if (results.rows.length === 0) {
                txSelect.executeSql(
                  `INSERT INTO workflow_step_choice (
                    sponsor_id, workflow_id, workflow_step_id, workflow_step_choice_id,
                    response, contact_list, response_workflow_id,
                    created_by, modified_by, created_date, modified_date
                  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                  [
                    formattedItem.sponsor_id,
                    formattedItem.workflow_id,
                    formattedItem.workflow_step_id,
                    formattedItem.workflow_step_choice_id,
                    formattedItem.response,
                    formattedItem.contact_list,
                    formattedItem.response_workflow_id,
                    formattedItem.created_by,
                    formattedItem.modified_by,
                    formattedItem.created_date,
                    formattedItem.modified_date,
                  ],
                  (_tx, insertResults) => {
                    if (insertResults.rowsAffected > 0) {
                      console.log(
                        '✅ Inserted workflow_step_choice_id:',
                        formattedItem.workflow_step_choice_id
                      );
                    }
                    resolve(true);
                  },
                  (error) => {
                    reject(error);
                  }
                );
              } else {
                resolve(false);
              }
            },
            (error) => {
              reject(error);
            }
          );
        });
      } catch (error) {
        reject(error);
      }
    });
  };

  try {
    const items = StepChoiceSummary?.data?.stepsChoiceSummary || [];
    for (const item of items) {
      await insertStepChoice(item);
    }
  } catch (error) {
  }
};


export default localdbStepChoice;
