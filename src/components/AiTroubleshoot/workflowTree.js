// The conversation's workflow (getConversationWorkflow) as the technician
// meets it: the top-level steps in order, and under each answer that opens
// follow-up steps, those steps. Shared by AiWorkflowViewModal and
// AiWorkflowEditor.

const byLine = (a, b) =>
  (Number(a?.line_number) || 0) - (Number(b?.line_number) || 0) ||
  (Number(a?.workflow_step_id) || 0) - (Number(b?.workflow_step_id) || 0);

// parent step id -> answer -> [child steps]; and the steps nothing opens.
export const buildTree = steps => {
  const list = Array.isArray(steps) ? [...steps].sort(byLine) : [];
  const ids = new Set(list.map(s => Number(s?.workflow_step_id)));
  const children = new Map();
  const top = [];
  for (const step of list) {
    const parentId = Number(step?.opened_by?.workflow_step_id);
    if (step?.opened_by && ids.has(parentId) && parentId !== Number(step?.workflow_step_id)) {
      const answer = String(step.opened_by.answer ?? '');
      if (!children.has(parentId)) children.set(parentId, new Map());
      const byAnswer = children.get(parentId);
      if (!byAnswer.has(answer)) byAnswer.set(answer, []);
      byAnswer.get(answer).push(step);
    } else {
      top.push(step);
    }
  }
  return { top, children };
};
