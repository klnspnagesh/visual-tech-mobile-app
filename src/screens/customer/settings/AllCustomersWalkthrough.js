// Copy for the Add Customer (all customers) picker tour. Kept here rather than
// in the shared walkthroughText.js so this tour's wording lives next to its screen.
const T = {
  BACK_TITLE: 'Back',
  BACK_BODY: 'Go back without picking a customer.',
  WELCOME_TITLE: 'Add customer',
  WELCOME_BODY:
    'Find the customer to use, then tap them to pick them. Tap Next to move through this tutorial, or the X to close it.',
  SEARCH_TITLE: 'Search',
  SEARCH_BODY:
    'Online, type at least 3 letters (or press search on the keyboard) to search all customers. Offline, type 3 or more letters to filter the customers already on this device by name, address or phone.',
  NEW_TITLE: 'New customer',
  NEW_BODY:
    'Customer not in the list? Tap + to enter their name, email, phone and address instead.',
  CUSTOMER_TITLE: 'Customer',
  CUSTOMER_BODY:
    'Tap a customer to pick them. If they aren’t on this device yet, their details are downloaded first. Scroll down for more results.',
};

export const ALL_CUSTOMERS_TOUR_ID = 'mobile_all_customers';

// Each step with `target` is found through useWalkthroughTarget(ALL_CUSTOMERS_TOUR_ID, id)
// in AllCustomers. 'customer' is the first row of the list and is skipped until
// there is one (online, the list is empty until you search).
export const ALL_CUSTOMERS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'back', target: true, title: T.BACK_TITLE, body: T.BACK_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'new', target: true, title: T.NEW_TITLE, body: T.NEW_BODY},
  {id: 'customer', target: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
];
