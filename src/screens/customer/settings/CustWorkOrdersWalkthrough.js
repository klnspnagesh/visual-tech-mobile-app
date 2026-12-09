// Copy for the customer Work Orders tab tour. Kept here rather than in the
// shared walkthroughText.js so this tour's wording lives next to its screen.
const T = {
  WELCOME_TITLE: 'Customer work orders',
  WELCOME_BODY:
    'This customer’s work orders. Tap Next to move through this tutorial, or the X to close it.',
  TABS_TITLE: 'Tabs',
  TABS_BODY:
    'Move between this customer’s tabs, such as Info and equipment. You can also swipe left and right.',
  SEARCH_TITLE: 'Search',
  SEARCH_BODY:
    'Type to search this customer’s work orders. The buttons beside it switch between cards and a table.',
  CARD_TITLE: 'Work order',
  CARD_BODY:
    'Each card shows the work order’s name, number, status, address and date. Tap it to open the work order. When you’re online, pull down to refresh the list.',
  ASSIGNMENTS_TITLE: 'Assignments',
  ASSIGNMENTS_BODY:
    'Who the work order is assigned to, with their status and scheduled time. Swipe sideways to see more.',
};

export const CUST_WORK_ORDERS_TOUR_ID = 'mobile_customer_work_orders';

// Each step with `target` is found through
// useWalkthroughTarget(CUST_WORK_ORDERS_TOUR_ID, id). 'tabs' lives in
// TopCustTabsNavigation, registered under this id only while this tab is open;
// the search box in CustSettings; the card steps in CustWoCard (the topmost
// card on screen). The card steps are skipped in table view or on an empty list.
export const CUST_WORK_ORDERS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'tabs', target: true, title: T.TABS_TITLE, body: T.TABS_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'card', target: true, title: T.CARD_TITLE, body: T.CARD_BODY},
  {id: 'assignments', target: true, title: T.ASSIGNMENTS_TITLE, body: T.ASSIGNMENTS_BODY},
];
