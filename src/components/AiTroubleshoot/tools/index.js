// The tools the AI assistant may call on this device. Each is offered to the
// AI only when this user holds its permissions (availableToolSpecs), and is
// checked again when called, since the conversation can outlive a permission
// change. The server is expected to apply the same keys.
//
//   kind 'read'   - runs as soon as the AI asks; reads the local database.
//   kind 'action' - changes a record; shown to the technician as a card and
//                   run only when they approve it (useAiToolLoop).
//
// The spec sent to the server: { name, kind, description, parameters } with
// `parameters` a JSON schema. docs/ai-device-tools.md describes the protocol.

import { queryLocalData, describeLocalSchema } from './localData';
import { canQueryLocalData } from './localDataPolicy';
import { ACTIONS } from './actions';

const READ_TOOLS = {
  describe_local_schema: {
    kind: 'read',
    allowed: canQueryLocalData,
    description:
      "Lists the tables and columns in the technician's local database that this user may read. " +
      'Call it before writing a query. Pass `tables` to get only some of them.',
    parameters: {
      type: 'object',
      properties: {
        tables: { type: 'array', items: { type: 'string' }, description: 'Table names; omit for all.' },
      },
    },
    run: args => describeLocalSchema(args),
  },
  query_local_data: {
    kind: 'read',
    allowed: canQueryLocalData,
    description:
      "Runs one read-only SQLite SELECT (or WITH ... SELECT) on the technician's local database and returns " +
      'the rows. Use ? placeholders with `params` for values. Results are capped at `limit` rows (max 100) and ' +
      'long values are shortened. Tables and columns this user may not see are refused, so name the columns ' +
      'you need (describe_local_schema lists the ones allowed) rather than SELECT *. Ids may be stored as ' +
      'REAL text such as "401714.0": compare with CAST(col AS INTEGER).',
    parameters: {
      type: 'object',
      properties: {
        sql: { type: 'string' },
        params: { type: 'array', items: {} },
        limit: { type: 'integer', minimum: 1, maximum: 100 },
      },
      required: ['sql'],
    },
    run: args => queryLocalData(args),
  },
  get_work_order_equipment: {
    kind: 'read',
    allowed: canQueryLocalData,
    description:
      'The equipment attached to a work order on this device. Defaults to the work order the conversation is ' +
      'about. Use it to confirm which equipment exists before proposing a workflow for it.',
    parameters: {
      type: 'object',
      properties: { work_order_id: { type: ['integer', 'string'] } },
    },
    run: async (args, context) => {
      const workOrderId = args?.work_order_id ?? context?.workOrderId;
      if (!workOrderId) throw new Error('No work order is given and the conversation is not about one.');
      // The equipment columns this user may see, through the same guard as
      // any query, so equipment and field permissions apply.
      const { tables } = await describeLocalSchema({ tables: ['equipment'] });
      const columns = (tables[0]?.columns || []).map(c => c.split(' ')[0]);
      if (!columns.length) throw new Error('This user may not view equipment.');
      return queryLocalData({
        sql:
          `SELECT ${columns.map(c => `e."${c.replace(/"/g, '""')}"`).join(', ')} ` +
          'FROM work_order_equipment we JOIN equipment e ON e.equipment_id = we.equipment_id ' +
          'WHERE CAST(we.work_order_id AS INTEGER) = CAST(? AS INTEGER)',
        params: [workOrderId],
        limit: 50,
      });
    },
  },
};

const TOOLS = { ...READ_TOOLS, ...ACTIONS };

export const findTool = name => TOOLS[name] || null;

export const availableToolSpecs = () =>
  Object.entries(TOOLS)
    .filter(([, tool]) => tool.allowed())
    .map(([name, tool]) => ({
      name,
      kind: tool.kind,
      description: tool.description,
      parameters: tool.parameters,
    }));

const errorResult = (call, error) => ({
  tool_call_id: call?.id,
  name: call?.name,
  ok: false,
  error,
});

// A read tool's answer for the AI. Never throws: a failure is an answer too,
// and the AI can correct its query.
export const runReadTool = async (call, context) => {
  const tool = findTool(call?.name);
  if (!tool) return errorResult(call, `There is no tool called "${call?.name}" on this device.`);
  if (tool.kind !== 'read') return errorResult(call, 'This tool needs the technician to approve it.');
  if (!tool.allowed()) return errorResult(call, 'This user may not use this tool.');
  try {
    const result = await tool.run(call.arguments || {}, context);
    return { tool_call_id: call.id, name: call.name, ok: true, result };
  } catch (e) {
    return errorResult(call, e?.message || String(e));
  }
};

// What the approval card shows: { title, lines: [string], error? }. An action
// this user may not take, or with bad arguments, is shown already refused.
export const describeAction = async (call, context) => {
  const tool = findTool(call?.name);
  if (!tool?.allowed()) {
    return { title: tool?.title || call?.name, lines: [], blocked: 'You do not have permission for this change.' };
  }
  try {
    return await tool.describe(call.arguments || {}, context);
  } catch (e) {
    return { title: tool.title, lines: [], blocked: e?.message || String(e) };
  }
};

export const runAction = async (call, context) => {
  const tool = findTool(call?.name);
  if (!tool || tool.kind !== 'action') return errorResult(call, `There is no action called "${call?.name}".`);
  if (!tool.allowed()) return errorResult(call, 'This user may not make this change.');
  try {
    const result = await tool.run(call.arguments || {}, context);
    return { tool_call_id: call.id, name: call.name, ok: true, result };
  } catch (e) {
    return errorResult(call, e?.message || String(e));
  }
};
