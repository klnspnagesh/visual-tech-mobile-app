import db from '../../sqlDatabase/SqliteMainDb';
import {WorkFlowScriptList} from '../WorkFlowScript';
import {getSpecificWorkFlowsAsync} from '../../services/WorkFlowService';

const insertWorkFlowlistFn = async () => {
  // const workflow = WorkFlowScriptList;
  const workflowres = await getSpecificWorkFlowsAsync();

  console.log(workflowres, 'test8');

  const workflowPromises = workflowres.data.workflow.map(
    async (item, index) => {
      console.log(item, 'line14');
      return new Promise(async (resolve, reject) => {
        try {
          db.transaction(async tx => {
            tx.executeSql(
              'INSERT INTO work_Flows(workflow_id,sponsor_id,workflow_name,local_id,server_id) VALUES (?,?,?,?,?)',
              [item.workflow_id, item.sponsor_id, item.workflow_name, 0, 0],
              async (tx, results) => {
                console.log('Workflowinserted', results); // Log the inserted work order
                //   const PassArray = await jointFunction();
                console.log(results, 'testresults');
                resolve(results);
              },
            );
          });
        } catch (error) {
          console.log('Error in insertWorkflowlistFn', error);
          reject(error);
        }
      });
    },
  );
  console.log(workflowPromises, 'WORKFLOWPROMISES');
  return Promise.all(workflowPromises);
};

export default insertWorkFlowlistFn;
