import db from '../SqliteMainDb';
import { getStepsSummary } from '../../services/WorkFlowService';
import Strings from '../../utils/Strings';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { useLoginDetailsStore } from '../../store/globalStore';




export const localdbStepSummary = async (stepsSummary) => {
  let workOrderStepsSummary = {};

  if (!stepsSummary) {
    workOrderStepsSummary = await getStepsSummary();
  } else {
    workOrderStepsSummary = {
      data: { stepsSummary },
    };
  }

  const items = workOrderStepsSummary?.data?.stepsSummary || [];
  if (!items.length) {
    return;
  }



  // Columns in the table
  const columns = [
    'sponsor_id',
    'step_required',
    'workflow_id',
    'workflow_step_id',
    'step_name',
    'step_location',
    'step_type',
    'numeric_type',
    'numeric_unit',
    'equipment_required',
    'step_question',
    'step_instructions',
    'step_attachments',
    'share_customer',
    'share_knowledge_base',
    'image_required',
    'note_required',
    'transcript_allowed',
    'read_data_plate',
    'transcribe_video',
    'allow_live_recording',
    'category',
    'group_number',
    'group_sub_number',
    'integration_field',
    'notification_contacts',
    'template',
    'master_form_field',
    'master_form',
    'line_number',
    'series_number',
    'signature_attributes'
  ];

  // Safe formatting for all items
  const formattedItems = items.map(item => ({
    sponsor_id: item.sponsor_id ?? 0,
    step_required: item.step_required ?? false,
    workflow_id: item.workflow_id ?? 0,
    workflow_step_id: item.workflow_step_id ?? 0,
    step_name: item.step_name ?? '',
    step_location: item.step_location ?? '',
    step_type: item.step_type ?? 0,
    numeric_type: item.numeric_type ?? null,
    numeric_unit: item.numeric_unit ?? null,
    equipment_required: item.equipment_required ?? null,
    step_question: item.step_question ?? '',
    step_instructions: item.step_instructions ?? '',
    step_attachments: item.step_attachments ?? '',
    share_customer: item.share_customer ?? null,
    share_knowledge_base: item.share_knowledge_base ?? null,
    image_required: item.image_required ?? null,
    note_required: item.note_required ?? null,
    transcript_allowed: item.transcript_allowed ?? null,
    read_data_plate: item.read_data_plate ?? null,
    transcribe_video: item.transcribe_video ?? null,
    allow_live_recording: item.allow_live_recording ?? null,
    category: item.category ?? 0,
    group_number: item.group_number ?? null,
    group_sub_number: item.group_sub_number ?? null,
    integration_field: item.integration_field ?? '',
    notification_contacts: item.notification_contacts ?? '',
    template: item.template ?? '',
    master_form_field: item?.master_form_field || '',
    master_form: Array.isArray(item.master_form) ? JSON.stringify(item.master_form) : '',
    signature_attributes: item.signature_attributes ? JSON.stringify(item.signature_attributes) : JSON.stringify({}),
    line_number: item.line_number ?? null,
    series_number: item.series_number ?? null,
  }));

  // Split into smaller batches to avoid SQLite statement size limits
  const BATCH_SIZE = 200;
  for (let i = 0; i < formattedItems.length; i += BATCH_SIZE) {
    const batch = formattedItems.slice(i, i + BATCH_SIZE);
    const placeholders = batch.map(() => `(${columns.map(() => '?').join(', ')})`).join(', ');
    const params = batch.flatMap(item => columns.map(col => item[col]));

    db.transaction(
      tx => {
        tx.executeSql(
          `INSERT INTO workflow_step (${columns.join(', ')})
       VALUES ${placeholders}
       ON CONFLICT(workflow_step_id) DO UPDATE SET
         step_name = excluded.step_name,
         step_location = excluded.step_location,
         step_type = excluded.step_type,
         numeric_type = excluded.numeric_type,
         numeric_unit = excluded.numeric_unit,
         equipment_required = excluded.equipment_required,
         step_question = excluded.step_question,
         step_instructions = excluded.step_instructions,
         step_attachments = excluded.step_attachments,
         share_customer = excluded.share_customer,
         share_knowledge_base = excluded.share_knowledge_base,
         image_required = excluded.image_required,
         note_required = excluded.note_required,
         transcript_allowed = excluded.transcript_allowed,
         read_data_plate = excluded.read_data_plate,
         transcribe_video = excluded.transcribe_video,
         allow_live_recording = excluded.allow_live_recording,
         category = excluded.category,
         group_number = excluded.group_number,
         group_sub_number = excluded.group_sub_number,
         integration_field = excluded.integration_field,
         notification_contacts = excluded.notification_contacts,
         template = excluded.template,
         master_form_field = excluded.master_form_field,
         master_form = excluded.master_form,
         signature_attributes = excluded.signature_attributes,
         line_number = excluded.line_number,
         series_number = excluded.series_number`,
          params,
          (_tx, _results) => {
         
            // ❌ Remove this -> return false;
          },
          (_tx, error) => {
           
            return true; // ✅ Important: Tell SQLite that the error was handled
          }
        );
      },
      error => {
        console.error('❌ Transaction-level failure:', JSON.stringify(error, null, 2));
      },
      () => {
       
      }
    );

  }
};

export const getWorkflowStepsWithAttachments = () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT DISTINCT workflow_step_id FROM work_order_workflow_step WHERE workflow_step_id IS NOT NULL AND workflow_step_id != 0',
        [],
        (_, results) => {
          const steps = [];
          for (let i = 0; i < results.rows.length; i++) {
            steps.push(results.rows.item(i));
          }
          resolve(steps);
        },
        (_, error) => { reject(error); return true; }
      );
    });
  });
};

const verifyData = workflowStepId => {
  db.transaction(tx => {
    tx.executeSql(
      'SELECT * FROM workflow_step WHERE workflow_step_id=?',
      [workflowStepId],
      (_tx, results) => {
        if (results.rows.length > 0) {
          const step = results.rows.item(0);
          const field = step.master_form_field;

          if (typeof field === 'string' && field.trim().length > 0) {
            try {
              const parsed = JSON.parse(field);
            } catch (err) {
            }
          } else {
          }
        } else {
        }
      },
      (_tx, error) => {},
    );
  });
};

export const getWoWorkFlowsCount = async () => {
  try {
    return await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT COUNT(*) AS count FROM work_order_workflow',
          [],
          (tx, results) => {
            const count = results.rows.item(0).count; // Retrieve the count value
            resolve(count);
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) { }
};

// Resolve the step ids an AI troubleshooting response names into the step rows
// this device actually holds, keeping the order the AI asked for.
//
// The server picks from the full sponsor library, but a device only has what it
// last synced, so some ids can be missing here. Those are reported rather than
// silently dropped: a workflow that quietly loses the step telling the tech to
// isolate power is worse than one that says a step could not be loaded.
export const getStepsByIds = async stepIds => {
  const ids = [...new Set((stepIds || []).map(Number).filter(Number.isFinite))];
  if (ids.length === 0) return { steps: [], missingIds: [] };

  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const placeholders = ids.map(() => '?').join(', ');

  const rows = await new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM workflow_step
          WHERE workflow_step_id IN (${placeholders})
            AND sponsor_id = ?`,
        [...ids, MathTruncHandler(loggedInSponsor)],
        (_tx, results) => {
          const found = [];
          for (let i = 0; i < results.rows.length; i++) {
            found.push(results.rows.item(i));
          }
          resolve(found);
        },
        (_tx, error) => {
          console.error('[AI] getStepsByIds query failed:', error);
          resolve([]);
        },
      );
    });
  });

  const byId = new Map(rows.map(row => [Number(row.workflow_step_id), row]));
  return {
    steps: ids.map(id => byId.get(id)).filter(Boolean),
    missingIds: ids.filter(id => !byId.has(id)),
  };
};
