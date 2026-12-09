const T = {
  WELCOME_TITLE: 'Add Workflow',
  WELCOME_BODY:
    'Pick workflows from your company’s templates and put them on this job. Tap Next to move through this tutorial, or the X to close it.',
  SEARCH_TITLE: 'Find workflows',
  SEARCH_BODY:
    'Tap the search box to open the workflow folders, or type to search. Tap + on a workflow to pick it; tap + again to add it more than once.',
  ADD_TITLE: 'Add and save',
  ADD_BODY:
    'While the folders are open, tap + to add the workflows you picked to the list below. Then tap Save to put them on the work order.',
  SELECTED_TITLE: 'Selected workflows',
  SELECTED_BODY: 'The workflows already on the work order, plus the ones you’ve just added.',
  ROW_TITLE: 'A selected workflow',
  ROW_BODY:
    'Press and hold to drag it into a new order. Tap the bin to remove it, and use the icons on the right to attach equipment or add a note.',
  BACK_TITLE: 'Back',
  BACK_BODY:
    'Tap the arrow to leave. If you’ve picked workflows in the folders but not added them yet, you’re asked whether to discard them.',
};

export const ADD_WORKFLOW_TOUR_ID = 'mobile_add_workflow';

// Each step with `target` is found through useWalkthroughTarget(ADD_WORKFLOW_TOUR_ID, id)
// in AddWorkFlowPage. The row step matches the first selected workflow. Steps
// whose target isn't rendered (no templates, nothing selected yet, the
// folders open over the list) are skipped.
export const ADD_WORKFLOW_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'add', target: true, title: T.ADD_TITLE, body: T.ADD_BODY},
  {id: 'selected', target: true, title: T.SELECTED_TITLE, body: T.SELECTED_BODY},
  {id: 'row', target: true, title: T.ROW_TITLE, body: T.ROW_BODY},
  {id: 'back', target: true, title: T.BACK_TITLE, body: T.BACK_BODY},
];
