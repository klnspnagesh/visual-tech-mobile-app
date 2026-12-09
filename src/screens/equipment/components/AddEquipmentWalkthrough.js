// Copy for the Add Equipment screen tour. Kept here rather than in the shared
// walkthroughText.js so this screen's wording changes on its own.
const T = {
  WELCOME_TITLE: 'Add equipment',
  WELCOME_BODY:
    'Choose equipment from the customer’s list, or create a new one. Tap Next to move through this tutorial, or the X to close it.',
  SAVE_TITLE: 'Save',
  SAVE_BODY: 'Tap Save to apply the equipment you added or removed.',
  CREATE_TITLE: 'Create new equipment',
  CREATE_BODY: 'Open a blank form to add equipment the customer doesn’t have yet.',
  CURRENT_TITLE: 'Current equipment',
  CURRENT_BODY: 'The equipment already added here. Tap the bin icon to take one off.',
  CUSTOMER_TITLE: 'Customer equipment',
  CUSTOMER_BODY:
    'The customer’s other equipment. Tap a card to choose it, or its copy icon to start a new equipment from its details.',
  SEARCH_TITLE: 'Search',
  SEARCH_BODY: 'Filter the customer’s equipment by type, manufacturer, serial or model number.',
  REFRESH_TITLE: 'Refresh',
  REFRESH_BODY: 'Download the customer’s latest equipment from the server.',
};

export const ADD_EQUIPMENT_TOUR_ID = 'mobile_equipment_add';

// Each step with `target` is found through
// useWalkthroughTarget(ADD_EQUIPMENT_TOUR_ID, id) in AddEquipment and
// AddEquipHeader. Steps not shown for the page that opened this screen (Save on
// workflows, Current equipment when picking for a workflow or warranty, search
// for short lists, refresh offline) are skipped automatically.
export const ADD_EQUIPMENT_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'save', target: true, title: T.SAVE_TITLE, body: T.SAVE_BODY},
  {id: 'create', target: true, title: T.CREATE_TITLE, body: T.CREATE_BODY},
  {id: 'current', target: true, title: T.CURRENT_TITLE, body: T.CURRENT_BODY},
  {id: 'customer', target: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'refresh', target: true, title: T.REFRESH_TITLE, body: T.REFRESH_BODY},
];
