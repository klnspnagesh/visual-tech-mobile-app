// Copy for this tour lives here, not in walkthroughText.js, so each screen's
// tour can change on its own. The same screen shows the labor, flat rate and
// miscellaneous catalogs, so the wording fits all three.
const T = {
  WELCOME_TITLE: 'Catalog',
  WELCOME_BODY:
    'Pick items from this catalog and hand them back to the screen you came from. Tap Next to move through this tutorial, or the X to close it.',
  HEADER_TITLE: 'Close or save',
  HEADER_BODY:
    'Tap save once you’ve picked something to take your picks back with you. Closing with picks asks before throwing them away.',
  CART_TITLE: 'Picked so far',
  CART_BODY: 'How many items you’ve picked in this catalog.',
  FILTERS_TITLE: 'View, search and filter',
  FILTERS_BODY:
    'Switch between cards and a table, search the catalog, or tap the filter icon to filter by name, description or type, or to switch to another catalog.',
  CARD_TITLE: 'Catalog item',
  CARD_BODY: 'Each card shows the item’s name, price and description. Tap the name to open its details.',
  QUANTITY_TITLE: 'Add',
  QUANTITY_BODY: 'Tap to pick the item, then + to add more. The bin removes it from your picks.',
};

export const LABOR_CATALOG_TOUR_ID = 'mobile_service_catalog';

// Each step with `target` is found through
// useWalkthroughTarget(LABOR_CATALOG_TOUR_ID, id): the header, cart count and
// filter bar wrappers in LaborCatalogScreen, the card and its counter in
// LaborCatalogCard (the topmost card on screen). The card steps are skipped
// in table view or when the catalog is empty.
export const LABOR_CATALOG_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'header', target: true, title: T.HEADER_TITLE, body: T.HEADER_BODY},
  {id: 'cart', target: true, title: T.CART_TITLE, body: T.CART_BODY},
  {id: 'filters', target: true, title: T.FILTERS_TITLE, body: T.FILTERS_BODY},
  {id: 'card', target: true, title: T.CARD_TITLE, body: T.CARD_BODY},
  {id: 'quantity', target: true, title: T.QUANTITY_TITLE, body: T.QUANTITY_BODY},
];
