import db from '../SqliteMainDb';
import insertOrReplaceBulkObjects, {
  insertOrReplaceCrticalData,
  WritePriority,
} from '../DownloadWoData';
import {useLoginDetailsStore} from '../../store/globalStore';
import Strings from '../../utils/Strings';
import {getEstimateTechDataAsync} from '../../services/EstimateService';
import {toLocalEstimateTables} from '../../screens/workflow/WorkflowParent';
import {idVariants} from '../../components/MathTruncHandler';

// `estimate` and its child tables are created by the login schema (fetchMobileSchemaAsync).
// The child tables (estimate_workflow, estimate_workflow_step, estimate_equipment) use the
// work order column names so the shared Workflows screen can run on them (WorkflowParent.js).

const sponsorId = () => useLoginDetailsStore.getState()?.[Strings.SPONSOR] || 0;

// The API sends `location` as a Postgres point "(lng,lat)"; the table has
// latitude / longitude columns and no `location` column.
const toEstimateRow = ({location, ...estimate}) => {
  const match = /^\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/.exec(String(location ?? ''));
  return match
    ? {...estimate, longitude: estimate.longitude ?? match[1], latitude: estimate.latitude ?? match[2]}
    : estimate;
};

/** Insert or replace estimates from the API (create response / GetEstimates). */
export const upsertEstimates = estimates =>
  insertOrReplaceCrticalData('estimate', estimates.map(toEstimateRow));

export const upsertEstimate = estimate => upsertEstimates([estimate]);

const select = (sql, params) =>
  new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        sql,
        params,
        (_tx, result) => {
          const rows = [];
          for (let i = 0; i < result.rows.length; i++) {
            rows.push(result.rows.item(i));
          }
          resolve(rows);
        },
        (_tx, error) => {
          reject(error);
          return false;
        },
      );
    });
  });

/** The signed-in sponsor's estimates, newest first. */
export const fetchEstimates = () =>
  select('SELECT * FROM estimate WHERE sponsor_id = ? ORDER BY estimate_date DESC', [
    sponsorId(),
  ]);

export const fetchEstimateById = async estimateId =>
  // iOS stores the id as '41.0', Android as '41': match either spelling.
  (await select('SELECT * FROM estimate WHERE estimate_id IN (?, ?) LIMIT 1', idVariants(estimateId)))[0] ??
  null;

/**
 * GET /GetEstimates/TechData -> estimate, estimate_workflow, estimate_workflow_step,
 * estimate_equipment, tag, note, customer, contact and proposal tables, written
 * the same way as the work order GetTechData download.
 * estimateId: refresh one estimate; omit for the login download of all of them.
 * Resolves the tables written (device column names), or null when the download failed.
 */
export const localdbEstimates = async ({estimateId, tables} = {}) => {
  const tableData = await getEstimateTechDataAsync({estimateId, tables});
  if (tableData.length === 0) {
    return null;
  }
  const rows = toLocalEstimateTables(tableData).map(table =>
    table.tableName === 'estimate'
      ? {...table, objects: (table.objects ?? []).map(toEstimateRow)}
      : table,
  );
  await insertOrReplaceBulkObjects(rows, {priority: WritePriority.HIGH});
  return rows;
};
