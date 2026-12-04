/**
 * Team-restricted workflow list (role keys workflows.teamWorkflowsOnlyWork /
 * workflows.viewTeamWorkflowsOnly). Pure helpers only, so they can be unit tested;
 * the SQLite and role-permission reads live in getAllowedWorkflowIds (DbWorkFlows.js).
 */

const toIdNumber = value => {
  const id = Number(value?.team_id ?? value);
  return Number.isFinite(id) && id > 0 ? id : null;
};

/**
 * Team ids from a stored value: a JSON string or an array of either ids
 * ([829, 828], workflow_team_id_list) or team objects ([{team_id: 829, name}], user.teams).
 */
export const parseTeamIds = value => {
  let list = value;
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list.map(toIdNumber).filter(id => id != null);
};

/**
 * Whether the list is narrowed to the user's teams: only when teamWorkflowsOnlyWork is on,
 * viewTeamWorkflowsOnly is off, and the user belongs to at least one team.
 */
export const shouldFilterByTeam = ({teamWorkflowsOnlyWork, viewTeamWorkflowsOnly, userTeamIds}) =>
  teamWorkflowsOnlyWork === true &&
  viewTeamWorkflowsOnly !== true &&
  Array.isArray(userTeamIds) &&
  userTeamIds.length > 0;

/** A workflow is allowed when it shares at least one team with the user (no teams = not allowed). */
export const isWorkflowInUserTeams = (workflowTeamIds, userTeamIds) => {
  const userTeams = new Set(userTeamIds);
  return workflowTeamIds.some(id => userTeams.has(id));
};

/** Ids of the workflows (rows with workflow_id and workflow_team_id_list) the user may see. */
export const allowedWorkflowIdsFor = (workflowRows, userTeamIds) =>
  new Set(
    (workflowRows ?? [])
      .filter(row => isWorkflowInUserTeams(parseTeamIds(row?.workflow_team_id_list), userTeamIds))
      .map(row => Number(row?.workflow_id)),
  );

/**
 * Whether workflows outside the user's teams are view-only on a work order: when either team key
 * is on and the user belongs to at least one team (no teams = everything stays workable).
 */
export const shouldMarkViewOnly = ({teamWorkflowsOnlyWork, viewTeamWorkflowsOnly, userTeamIds}) =>
  (teamWorkflowsOnlyWork === true || viewTeamWorkflowsOnly === true) &&
  Array.isArray(userTeamIds) &&
  userTeamIds.length > 0;

/**
 * Ids of the workflows (work_Flows rows) that share none of the user's teams, an empty list
 * included. A workflow with no team data — missing from work_Flows, or saved with a NULL list
 * (an AI workflow added from the picker) — is not listed (stays workable).
 */
export const viewOnlyWorkflowIdsFor = (workflowRows, userTeamIds) =>
  new Set(
    (workflowRows ?? [])
      .filter(row => row?.workflow_team_id_list != null)
      .filter(row => !isWorkflowInUserTeams(parseTeamIds(row?.workflow_team_id_list), userTeamIds))
      .map(row => Number(row?.workflow_id)),
  );

/** True when this work order workflow (anything with a workflow_id) is view-only. */
export const isViewOnlyWorkflow = (workflow, viewOnlyIds) =>
  !!viewOnlyIds && viewOnlyIds.size > 0 && viewOnlyIds.has(Number(workflow?.workflow_id));

/** The list without its view-only workflows; unchanged when nothing is view-only. */
export const withoutViewOnlyWorkflows = (workflows, viewOnlyIds) =>
  Array.isArray(workflows) && viewOnlyIds?.size > 0
    ? workflows.filter(wf => !isViewOnlyWorkflow(wf, viewOnlyIds))
    : workflows;

const isFolder = item => item?.type === 'folder' || item?.type === 'subfolder';

/**
 * Narrows the workflow folder tree (flat items with id / parentId / type) to the allowed
 * workflows. A folder or subfolder stays only while some allowed workflow sits under it.
 * allowedIds null means no filtering.
 */
export const filterFolderItemsByAllowedIds = (items, allowedIds) => {
  if (!Array.isArray(items) || !allowedIds) return items;

  const parentOf = new Map(items.map(item => [item?.id, item?.parentId]));
  const keptWorkflows = items.filter(item => !isFolder(item) && allowedIds.has(Number(item?.id)));

  const keptFolderIds = new Set();
  for (const workflow of keptWorkflows) {
    const seen = new Set();
    let pid = workflow?.parentId;
    while (pid != null && !seen.has(pid)) {
      seen.add(pid);
      keptFolderIds.add(pid);
      pid = parentOf.get(pid);
    }
  }

  const keptWorkflowSet = new Set(keptWorkflows);
  return items.filter(item =>
    isFolder(item) ? keptFolderIds.has(item?.id) : keptWorkflowSet.has(item),
  );
};
