import Environment from "../config/Environment";
import { getToken } from "../store/globalStore";
import { ACCEPT, APIMETHODS, CONTENT_TYPE } from "../utils/constants";
import db from '../sqlDatabase/SqliteMainDb';

export const getWorkFlowFoldersAsync = async () => {
  try {
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${getToken()}`,
    };
      const url =`https://vt-middleware-dev.whiteocean-bada6c42.eastus.azurecontainerapps.io/api/Maintenance/WorkflowFolderGet?view=mobile`
      // Environment.middleWareUrl +
      // `/Maintenance/WorkflowFolderGet`;

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (response.ok) {
      const resJson = await response.json();

      const data = resJson?.data;
      console.log(data,'yhrgbfugbefjehnfjebf')

      return Array.isArray(data) ? data : [];
    } else {
      const text = await response.text();
      console.warn('[WorkflowFolderGet] failed', response.status, text?.slice(0, 200));
      return [];
    }
  } catch (error) {
    console.warn('[WorkflowFolderGet] error:', error?.message);
    return [];
  }
};

export const getWorkflowStepCountsAsync = (workflowIds) => {
  if (!workflowIds?.length) return Promise.resolve({});
  return new Promise((resolve) => {
    const placeholders = workflowIds.map(() => '?').join(',');
    db.transaction(tx => {
      tx.executeSql(
        `SELECT workflow_id, COUNT(*) as count FROM workflow_step WHERE workflow_id IN (${placeholders}) GROUP BY workflow_id`,
        workflowIds,
        (_, result) => {
          const counts = {};
          for (let i = 0; i < result.rows.length; i++) {
            const row = result.rows.item(i);
            counts[row.workflow_id] = row.count;
          }
          resolve(counts);
        },
        () => resolve({}),
      );
    });
  });
};
