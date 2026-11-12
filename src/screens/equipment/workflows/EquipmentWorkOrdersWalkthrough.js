// Copy for the equipment Work Orders tab tour. Kept here rather than in the
// shared walkthroughText.js so this screen's wording changes on its own.
const T = {
  WELCOME_TITLE: 'Work Orders',
  WELCOME_BODY:
    'The work orders this equipment has been on. Tap Next to move through this tutorial, or the X to close it.',
  CUSTOMER_TITLE: 'Customer',
  CUSTOMER_BODY: 'The customer this equipment belongs to. Tap the name to see their details.',
  TABS_TITLE: 'Tabs',
  TABS_BODY: 'Move between the equipment’s tabs. You can also swipe left and right.',
  SEARCH_TITLE: 'Search and view',
  SEARCH_BODY:
    'Type to find a work order. The buttons on the right switch between cards and a table.',
  CARD_TITLE: 'Work order card',
  CARD_BODY:
    'Each card shows the work order’s name and number, the customer, its status, address and date. Tap a card to open the work order.',
  REFRESH_TITLE: 'Refresh',
  REFRESH_BODY:
    'When you are online, pull the list down to refresh it. More work orders load as you scroll.',
};

export const EQUIPMENT_WORK_ORDERS_TOUR_ID = 'mobile_equipment_workorders';

// Each step with `target` is found through
// useWalkthroughTarget(EQUIPMENT_WORK_ORDERS_TOUR_ID, id). The customer and tab
// bar steps live in EquipDynamicHeader / TopEquipTabsNavigation; the rest in
// EquipmentWorkFlows and EquipmentWoCard. The card step is skipped on an empty
// list or in table view.
export const EQUIPMENT_WORK_ORDERS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'customer', target: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
  {id: 'tabs', target: true, title: T.TABS_TITLE, body: T.TABS_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'card', target: true, title: T.CARD_TITLE, body: T.CARD_BODY},
  {id: 'refresh', title: T.REFRESH_TITLE, body: T.REFRESH_BODY},
];
