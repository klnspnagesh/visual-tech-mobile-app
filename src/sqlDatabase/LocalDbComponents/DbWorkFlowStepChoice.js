import db from '../SqliteMainDb';
import {getStepChoiceSummary} from '../../services/WorkFlowService';

const localdbStepChoice = async () => {
  console.log('stepchoice');
  const StepChoiceSummary = await getStepChoiceSummary();
  console.log(StepChoiceSummary, 'stepchoiceapi');
  StepChoiceSummary.data.stepsChoiceSummary.map(item => {
    console.log(item, 'stepitem');
    try {
      db.transaction(tx => {
        try {
          db.transaction(tx => {
            tx.executeSql(
              'INSERT INTO workflow_step_choice(sponsor_id,workflow_id,step_id,choice_id,response,contact_list,response_workflow_id,created_by,modified_by,created_date,modified_date) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
              [
                item.sponsor_id ? item.sponsor_id : 0,
                item.workflow_id ? item.workflow_id : 0,
                item.step_id ? item.step_id : 0,
                item.choice_id,
                item.response,
                item.contact_list,
                item.response_workflow_id,
                item.created_by,
                item.modified_by,
                item.created_date,
                item.modified_date,
              ],
              (tx, choiceresults) => {
                console.log('choiceresults', choiceresults);
                if (choiceresults.rowsAffected > 0) {
                  console.log('Data insertion into stepchoice succeeded');
                }
              },
            );
          });
        } catch (error) {
          console.log(error, 'error at line305');
        }
      });
    } catch (error) {
      console.log(error, 'error at line305');
    }
  });
};
export default localdbStepChoice;
