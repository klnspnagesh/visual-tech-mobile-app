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

  StepChoiceSummary.data.stepsChoiceSummary.map(item => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM workflow_step_choice where workflow_step_choice_id=?',
          [item.workflow_step_choice_id],
          (txselect, results) => {
            if (results.rows.length === 0) {
              txselect.executeSql(
                'INSERT INTO workflow_step_choice(sponsor_id,workflow_id,workflow_step_id,workflow_step_choice_id,response,contact_list,response_workflow_id,created_by,modified_by,created_date,modified_date) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
                [
                  item.sponsor_id ? item.sponsor_id : 0,
                  item.workflow_id ? item.workflow_id : 0,
                  item.workflow_step_id ? item.workflow_step_id : 0,
                  item.workflow_step_choice_id,
                  item.response,
                  item.contact_list,
                  item.response_workflow_id,
                  item.created_by,
                  item.modified_by,
                  item.created_date,
                  item.modified_date,
                ],
                (_tx, choiceresults) => {
                  if (choiceresults.rowsAffected > 0) {
                  }
                },
              );
            }
          },
          error => {},
        );
      });
    } catch (error) {}
  });
};
export default localdbStepChoice;
