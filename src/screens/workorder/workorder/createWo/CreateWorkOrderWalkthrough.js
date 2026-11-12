// Page tour for the Create Work Order screen (CreateWorkOrderScreen): start a
// blank work order or pick one to duplicate. The blank form itself has its own
// tour (CreateWorkOrderFormWalkthrough).
const T = {
  WELCOME_TITLE: 'Create a work order',
  WELCOME_BODY:
    'Start a new work order from scratch, or copy one you already have. Tap Next to move through this tutorial, or the X to close it.',
  SYNC_TITLE: 'You’re offline',
  SYNC_BODY:
    'Changes are kept on this device until you’re back online. Tap this icon to open the transaction logs.',
  CREATE_NEW_TITLE: 'New work order',
  CREATE_NEW_BODY: 'Tap Create New Work Order to open a blank work order form.',
  SEARCH_TITLE: 'Search',
  SEARCH_BODY:
    'Type to filter the list below by customer, work order name, number or description.',
  DUPLICATE_TITLE: 'Duplicate a work order',
  DUPLICATE_BODY:
    'Tap a work order to copy it. Choose which workflows, technicians and equipment to bring along, then confirm to edit the copy.',
};

export const CREATE_WORK_ORDER_TOUR_ID = 'mobile_create_workorder';

// Each step with `target` is found through
// useWalkthroughTarget(CREATE_WORK_ORDER_TOUR_ID, id) in CreateWorkOrderScreen.
// The sync icon only shows offline, the search box only with more than three
// work orders, and the duplicate step needs at least one work order; missing
// ones are skipped.
export const CREATE_WORK_ORDER_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'sync', target: true, title: T.SYNC_TITLE, body: T.SYNC_BODY},
  {id: 'createNew', target: true, title: T.CREATE_NEW_TITLE, body: T.CREATE_NEW_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'duplicate', target: true, title: T.DUPLICATE_TITLE, body: T.DUPLICATE_BODY},
];
