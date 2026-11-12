const T = {
  WELCOME_TITLE: 'Registry',
  WELCOME_BODY:
    'Registry is this work order’s parts cart: the parts used on the job and how many of each. Tap Next to move through this tutorial, or the X to close it.',
  ACTIONS_TITLE: 'More actions',
  ACTIONS_BODY:
    'The ⋮ menu holds Share, Summary and, if your role allows it, Update Status.',
  PAYMENT_TITLE: 'Collect payment',
  PAYMENT_BODY:
    'Once the cart has parts, tap here to apply or collect a payment for this work order. Needs a connection.',
  CART_TITLE: 'Cart',
  CART_BODY:
    'The parts in the cart and their total count. On a part, change the quantity, or tick the serial numbers used for a serial-tracked part.',
  VIEW_TITLE: 'List or grid',
  VIEW_BODY: 'Switch the cart between a list and a grid.',
  SAVE_TITLE: 'Save',
  SAVE_BODY:
    'After you change the cart, tap Save to keep it. Leaving the tab first asks whether to discard your changes.',
  ADD_TITLE: 'Add parts',
  ADD_BODY: 'Tap to find parts and add them to the cart, if your role allows it.',
  REFRESH_TITLE: 'Refresh',
  REFRESH_BODY: 'In the list view, pull the cart down to reload it.',
};

export const REGISTRY_TOUR_ID = 'mobile_workorder_registry';

// Each step with `target` is found through useWalkthroughTarget(REGISTRY_TOUR_ID, id).
// The actions step is the work order header's (DynamicHeader, registered by
// TopTabsNavigation while this tab is open); the rest are in Registry. Steps
// whose target isn't rendered (permissions, an empty cart, offline, nothing to
// save) are skipped.
export const REGISTRY_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'actions', target: true, title: T.ACTIONS_TITLE, body: T.ACTIONS_BODY},
  {id: 'payment', target: true, title: T.PAYMENT_TITLE, body: T.PAYMENT_BODY},
  {id: 'cart', target: true, title: T.CART_TITLE, body: T.CART_BODY},
  {id: 'view', target: true, title: T.VIEW_TITLE, body: T.VIEW_BODY},
  {id: 'save', target: true, title: T.SAVE_TITLE, body: T.SAVE_BODY},
  {id: 'addParts', target: true, title: T.ADD_TITLE, body: T.ADD_BODY},
  {id: 'refresh', title: T.REFRESH_TITLE, body: T.REFRESH_BODY},
];
