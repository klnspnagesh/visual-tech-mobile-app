// Changes the AI assistant may propose. None runs without the technician
// tapping Approve on its card, and each goes through the same save path as the
// screen that normally makes it, so it is queued and synced like any other
// edit (online or not). Never raw SQL: a direct write to SQLite is not synced,
// and the next download would overwrite it.
//
// An action: { kind: 'action', title, allowed(), description, parameters,
//   describe(args, context) -> { title, lines }, run(args, context) -> result }

import db from '../../../sqlDatabase/SqliteMainDb';
import { getRolePermission } from '../../../utils/rolePermissions';
import { addWorkFlowNotesAsync } from '../../../services/NotesService';
import { generateUuidGlobal } from '../../../services/Uuid';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { useWorkOrderListStore } from '../../../screens/workorder/Store/WorkOrderListStore';
import { notesTagsTypes } from '../../../utils/constants';
import Strings from '../../../utils/Strings';

export const AI_ACTION_PERMISSION = name => `ai.assistant.actions.${name}.allow`;

const MAX_NOTE_LENGTH = 4000;

const workOrderRow = workOrderId =>
  new Promise(resolve => {
    db.readTransaction(tx => {
      tx.executeSql(
        'SELECT work_order_id, name, customer_id FROM work_order WHERE CAST(work_order_id AS INTEGER) = CAST(? AS INTEGER) LIMIT 1',
        [workOrderId],
        (_tx, res) => resolve(res.rows.length ? res.rows.item(0) : null),
        () => {
          resolve(null);
          return false;
        },
      );
    });
  });

const wholeId = id => String(Math.trunc(Number(id)));

const noteArgs = async (args, context) => {
  const workOrderId = args?.work_order_id ?? context?.workOrderId;
  if (!workOrderId) throw new Error('No work order is given and the conversation is not about one.');
  const content = String(args?.content ?? '').trim();
  if (!content) throw new Error('The note is empty.');
  if (content.length > MAX_NOTE_LENGTH) throw new Error('The note is too long.');
  const workOrder = await workOrderRow(workOrderId);
  if (!workOrder) throw new Error(`Work order ${workOrderId} is not on this device.`);
  return { workOrder, content };
};

export const ACTIONS = {
  add_work_order_note: {
    kind: 'action',
    title: 'Add a note to the work order',
    allowed: () =>
      getRolePermission(AI_ACTION_PERMISSION('add_work_order_note')) &&
      getRolePermission('workOrders.details.notes.create'),
    description:
      "Adds a plain note to a work order (defaults to the conversation's work order). The technician sees the " +
      'note and approves or rejects it before it is saved.',
    parameters: {
      type: 'object',
      properties: {
        work_order_id: { type: ['integer', 'string'] },
        content: { type: 'string', maxLength: MAX_NOTE_LENGTH },
      },
      required: ['content'],
    },
    describe: async (args, context) => {
      const { workOrder, content } = await noteArgs(args, context);
      return {
        title: `Add a note to work order ${wholeId(workOrder.work_order_id)}`,
        lines: [content],
      };
    },
    // The same call as the notes screen, for a new plain (untyped) note: a
    // typed note would also stamp itself into the work order's columns.
    run: async (args, context) => {
      const { workOrder, content } = await noteArgs(args, context);
      const workOrderId = wholeId(workOrder.work_order_id);
      const loginDetails = useLoginDetailsStore.getState();
      const response = await addWorkFlowNotesAsync(
        undefined, // permanent_uuid_id (new note)
        0, // id (new note)
        workOrderId, // wo
        workOrderId, // sono
        notesTagsTypes.work_order, // type
        { content, title: '', type: '', technician: loginDetails?.[Strings.EMPID] }, // inpObj
        notesTagsTypes.work_order, // refType
        workOrder.customer_id, // customerId
        undefined, // identifier
        await generateUuidGlobal(), // uuid (transaction)
        undefined, // isConnected (checked inside)
        0, // noteId_url (new note)
        undefined, // item
        workOrderId, // refId
        loginDetails?.userDetails, // user_details (offline note)
      );
      // On a failure that was queued for later it returns nothing; the note is
      // still saved locally and syncs then.
      const saved = response?.data?.notesResponse;
      if (saved?.note_id != null) {
        useWorkOrderListStore.getState().upsertNotesById([saved], workOrderId);
      }
      return { work_order_id: Number(workOrderId), note_id: saved?.note_id ?? null, queued: !saved };
    },
  },
};
