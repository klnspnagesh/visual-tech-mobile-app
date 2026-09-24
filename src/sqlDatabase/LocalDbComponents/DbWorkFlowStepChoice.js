import db from '../SqliteMainDb';
import { getStepChoiceSummary } from '../../services/WorkFlowService';

export const localdbStepChoice = async (stepChoice) => {
  let StepChoiceSummary = {};

  if (!stepChoice) {
    StepChoiceSummary = await getStepChoiceSummary();
  } else {
    StepChoiceSummary = {
      data: {
        stepsChoiceSummary: stepChoice,
      },
    };
  }

  const items = StepChoiceSummary?.data?.stepsChoiceSummary || [];
  if (!items.length) {
    return;
  }

  // Columns in the table
  const columns = [
    'sponsor_id',
    'workflow_id',
    'workflow_step_id',
    'workflow_step_choice_id',
    'response',
    'contact_list',
    'response_workflow_id',
    'created_by',
    'modified_by',
    'created_date',
    'modified_date',
    'image_required',
    'note_required',
    'master_form_field'
  ];

  // Format items safely
  const formattedItems = items.map(item => ({
    sponsor_id: item.sponsor_id ?? 0,
    workflow_id: item.workflow_id ?? 0,
    workflow_step_id: item.workflow_step_id ?? 0,
    workflow_step_choice_id: item.workflow_step_choice_id ?? 0,
    response: item.response ?? '',
    contact_list: item.contact_list ?? '',
    response_workflow_id: JSON.stringify(item?.reference_object ?? item.response_workflow_id ?? []),
    created_by: item.created_by ?? 0,
    modified_by: item.modified_by ?? 0,
    created_date: item.created_date ?? new Date().toISOString(),
    modified_date: item.modified_date ?? new Date().toISOString(),
    image_required: item.image_required ?? null,
    note_required: item.note_required ?? null,
    master_form_field: item.master_form_field ?? '',
  }));

  // Split into smaller batches to avoid SQLite limits
  const BATCH_SIZE = 200;
  for (let i = 0; i < formattedItems.length; i += BATCH_SIZE) {
    const batch = formattedItems.slice(i, i + BATCH_SIZE);
    const placeholders = batch.map(() => `(${columns.map(() => '?').join(', ')})`).join(', ');
    const params = batch.flatMap(item => columns.map(col => item[col]));

    db.transaction(
      tx => {
        tx.executeSql(
          `INSERT INTO workflow_step_choice (${columns.join(', ')})
           VALUES ${placeholders}
           ON CONFLICT(workflow_step_choice_id) DO UPDATE SET
             response = excluded.response,
             contact_list = excluded.contact_list,
             response_workflow_id = excluded.response_workflow_id,
             modified_by = excluded.modified_by,
             modified_date = excluded.modified_date,
             image_required = excluded.image_required,
             note_required = excluded.note_required,
             master_form_field = excluded.master_form_field`,
          params,
          (_tx, _results) => {},
          (_tx, error) => console.error('❌ Batch insert failed', error)
        );
      }
    );
  }
};

export default localdbStepChoice;
