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
        tx.executeSql(
          'SELECT * FROM workflow_step_choice where choice_id=?',
          [item.choice_id],
          (tx, results) => {
            console.log(results, 'stepchoiceline18');
            if (results.rows.length === 0) {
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
                (_tx, choiceresults) => {
                  console.log('choiceresults', choiceresults);
                  if (choiceresults.rowsAffected > 0) {
                    console.log('Data insertion into stepchoice succeeded');
                  }
                },
              );
            }
            // const count = results.rows.item(0).count; // Retrieve the count value
            // // console.log(count, 'line69getcount'); // Log the count
            // resolve(count);
          },
          error => {
            // console.log('Error counting rows', error);
            // reject(error);
          },
        );
      });
    } catch (error) {
      console.log(error, 'error at line305');
    }
  });
};
export default localdbStepChoice;
