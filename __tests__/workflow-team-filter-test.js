/**
 * Team-restricted workflow list: with role key workflows.teamWorkflowsOnlyWork on (and
 * workflows.viewTeamWorkflowsOnly off), a user who belongs to teams sees only workflows
 * whose workflow_team_id_list shares one of their team ids; folders left empty are hidden.
 */
import {
  allowedWorkflowIdsFor,
  filterFolderItemsByAllowedIds,
  isViewOnlyWorkflow,
  isWorkflowInUserTeams,
  parseTeamIds,
  shouldFilterByTeam,
  shouldMarkViewOnly,
  viewOnlyWorkflowIdsFor,
  withoutViewOnlyWorkflows,
} from '../src/screens/workflow/workflowTeamFilter';

describe('parseTeamIds', () => {
  it('reads the user teams stored at login', () => {
    expect(parseTeamIds('[{"team_id":829,"name":"Rakesh"}]')).toEqual([829]);
  });

  it('reads a workflow team id list', () => {
    expect(parseTeamIds('[829,828]')).toEqual([829, 828]);
    expect(parseTeamIds(['829', 828])).toEqual([829, 828]);
  });

  it('treats missing or broken values as no teams', () => {
    expect(parseTeamIds(null)).toEqual([]);
    expect(parseTeamIds('')).toEqual([]);
    expect(parseTeamIds('not json')).toEqual([]);
    expect(parseTeamIds('{}')).toEqual([]);
  });
});

describe('shouldFilterByTeam', () => {
  const teams = [829];

  it('filters only when teamWorkflowsOnlyWork is on and viewTeamWorkflowsOnly is off', () => {
    expect(shouldFilterByTeam({teamWorkflowsOnlyWork: true, viewTeamWorkflowsOnly: false, userTeamIds: teams})).toBe(true);
    expect(shouldFilterByTeam({teamWorkflowsOnlyWork: true, viewTeamWorkflowsOnly: undefined, userTeamIds: teams})).toBe(true);
  });

  it('shows all when both keys are off', () => {
    expect(shouldFilterByTeam({teamWorkflowsOnlyWork: false, viewTeamWorkflowsOnly: false, userTeamIds: teams})).toBe(false);
  });

  it('shows all when viewTeamWorkflowsOnly is on, even with teamWorkflowsOnlyWork on', () => {
    expect(shouldFilterByTeam({teamWorkflowsOnlyWork: true, viewTeamWorkflowsOnly: true, userTeamIds: teams})).toBe(false);
  });

  it('shows all when the user has no teams', () => {
    expect(shouldFilterByTeam({teamWorkflowsOnlyWork: true, viewTeamWorkflowsOnly: false, userTeamIds: []})).toBe(false);
  });
});

describe('isWorkflowInUserTeams / allowedWorkflowIdsFor', () => {
  it('allows a workflow sharing one team and denies one with none or no list', () => {
    expect(isWorkflowInUserTeams([829, 828], [829])).toBe(true);
    expect(isWorkflowInUserTeams([700], [829])).toBe(false);
    expect(isWorkflowInUserTeams([], [829])).toBe(false);
  });

  it('collects the allowed workflow ids from work_Flows rows', () => {
    const rows = [
      {workflow_id: 1, workflow_team_id_list: '[829,828]'},
      {workflow_id: 2, workflow_team_id_list: '[700]'},
      {workflow_id: 3, workflow_team_id_list: '[]'},
      {workflow_id: 4, workflow_team_id_list: null},
    ];
    expect([...allowedWorkflowIdsFor(rows, [829])]).toEqual([1]);
  });
});

describe('filterFolderItemsByAllowedIds', () => {
  const items = [
    {id: 'f1', type: 'folder', parentId: null},
    {id: 'f1a', type: 'subfolder', parentId: 'f1'},
    {id: 1, type: 'workflow', parentId: 'f1a'},
    {id: 2, type: 'workflow', parentId: 'f1'},
    {id: 'f2', type: 'folder', parentId: null},
    {id: 3, type: 'workflow', parentId: 'f2'},
    {id: 4, type: 'workflow', parentId: null},
  ];

  it('leaves the list unchanged when not filtering', () => {
    expect(filterFolderItemsByAllowedIds(items, null)).toBe(items);
  });

  it('keeps allowed workflows and every folder above them, hiding empty folders', () => {
    const ids = filterFolderItemsByAllowedIds(items, new Set([1, 4])).map(item => item.id);
    expect(ids).toEqual(['f1', 'f1a', 1, 4]);
  });

  it('matches string workflow ids', () => {
    const ids = filterFolderItemsByAllowedIds([{id: '3', type: 'workflow', parentId: null}], new Set([3])).map(i => i.id);
    expect(ids).toEqual(['3']);
  });

  it('shows nothing when no workflow is allowed', () => {
    expect(filterFolderItemsByAllowedIds(items, new Set())).toEqual([]);
  });
});

/**
 * View-only workflows on a work order: outside the user's teams, they can't be worked and
 * are left out of the incomplete / required workflow checks.
 */
describe('view-only workflows', () => {
  const teams = [829];

  it('applies when either team key is on and the user has teams', () => {
    expect(shouldMarkViewOnly({teamWorkflowsOnlyWork: false, viewTeamWorkflowsOnly: true, userTeamIds: teams})).toBe(true);
    expect(shouldMarkViewOnly({teamWorkflowsOnlyWork: true, viewTeamWorkflowsOnly: false, userTeamIds: teams})).toBe(true);
    expect(shouldMarkViewOnly({teamWorkflowsOnlyWork: true, viewTeamWorkflowsOnly: true, userTeamIds: teams})).toBe(true);
  });

  it('never applies when both keys are off or the user has no teams', () => {
    expect(shouldMarkViewOnly({teamWorkflowsOnlyWork: false, viewTeamWorkflowsOnly: false, userTeamIds: teams})).toBe(false);
    expect(shouldMarkViewOnly({teamWorkflowsOnlyWork: false, viewTeamWorkflowsOnly: true, userTeamIds: []})).toBe(false);
  });

  it('marks workflows sharing no team (empty list included), not team ones', () => {
    const rows = [
      {workflow_id: 1, workflow_team_id_list: '[829,828]'},
      {workflow_id: 2, workflow_team_id_list: '[700]'},
      {workflow_id: 3, workflow_team_id_list: '[]'},
    ];
    expect([...viewOnlyWorkflowIdsFor(rows, teams)]).toEqual([2, 3]);
  });

  it('keeps a workflow with no team data (NULL list) workable', () => {
    const rows = [
      {workflow_id: 5, workflow_team_id_list: null},
      {workflow_id: 6},
      {workflow_id: 7, workflow_team_id_list: '[]'},
    ];
    expect([...viewOnlyWorkflowIdsFor(rows, teams)]).toEqual([7]);
  });

  it('checks a work order workflow by its workflow_id', () => {
    const ids = new Set([2]);
    expect(isViewOnlyWorkflow({workflow_id: '2'}, ids)).toBe(true);
    expect(isViewOnlyWorkflow({workflow_id: 1}, ids)).toBe(false);
    expect(isViewOnlyWorkflow({workflow_id: 2}, null)).toBe(false);
  });

  it('drops view-only workflows from the checks and leaves the list untouched otherwise', () => {
    const wfs = [{workflow_id: 1}, {workflow_id: 2}, {workflow_id: 99}];
    expect(withoutViewOnlyWorkflows(wfs, new Set([2]))).toEqual([{workflow_id: 1}, {workflow_id: 99}]);
    expect(withoutViewOnlyWorkflows(wfs, null)).toBe(wfs);
    expect(withoutViewOnlyWorkflows(wfs, new Set())).toBe(wfs);
    expect(withoutViewOnlyWorkflows(undefined, new Set([2]))).toBeUndefined();
  });
});
