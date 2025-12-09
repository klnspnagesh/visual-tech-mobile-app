
// --- local helpers ---
export function isNonEmptyArray(v) {
  return Array.isArray(v) && v.length > 0;
}

export function isNonEmptyObject(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0;
}

export function toFiniteNumber(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : (fallback !== undefined ? fallback : Number.POSITIVE_INFINITY);
}

export function buildLineNumberMap(combinedLineData) {
  const byId = new Map(); // key: string(work_order_workflow_id or uuid_id), value: numeric line_number
  if (!isNonEmptyArray(combinedLineData)) return byId;

  for (const c of combinedLineData) {
    if (!c) continue;
    const ln = toFiniteNumber(c.line_number, Number.POSITIVE_INFINITY);
    const key =
      c && c.work_order_workflow_id != null
        ? String(c.work_order_workflow_id)
        : (c && c.uuid_id != null ? String(c.uuid_id) : null);
    if (key) byId.set(key, ln);
  }
  return byId;
}


export function normalizeChoiceResult(choice) {
  if (!choice || choice === "null") return {
    work_order_workflow_ids: [],
    workflows_name: [],
    choice_result: undefined
  };

  if (typeof choice === "string") {
    try {
      return JSON.parse(choice);
    } catch {
      return {};
    }
  }

  return choice || {};
}
