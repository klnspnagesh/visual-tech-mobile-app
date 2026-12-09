// Copy for this tour lives here, not in walkthroughText.js, so each screen's
// tour can change on its own.
const T = {
  WELCOME_TITLE: 'Parts Catalog',
  WELCOME_BODY:
    'Find parts and add them to the work order. This short tutorial shows you around. Tap Next to move through it, or the X to close it.',
  HEADER_TITLE: 'Scan and cart',
  HEADER_BODY:
    'Tap the barcode icon to scan a part. The cart icon counts the parts you’ve picked; tap it to review them. The save icon appears once there’s something to save.',
  SEARCH_TITLE: 'Search',
  SEARCH_BODY:
    'Type what you’re looking for, such as a part number. The list fills in a moment after you stop typing.',
  VIEW_TITLE: 'List or table',
  VIEW_BODY: 'Switch between cards and a compact table.',
  FILTER_TITLE: 'Filters',
  FILTER_BODY: 'Narrow the search by warehouse, part number or available stock. Needs a connection.',
};

export const PARTS_TOUR_ID = 'mobile_parts';

// Each step with `target` is found through useWalkthroughTarget(PARTS_TOUR_ID, id):
// the header wrapper and toolbar row in PartsScreen, the view toggle and the
// filter button in PartsSearch. The filter step is skipped when the role
// can't filter or the device is offline.
export const PARTS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'header', target: true, title: T.HEADER_TITLE, body: T.HEADER_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'view', target: true, title: T.VIEW_TITLE, body: T.VIEW_BODY},
  {id: 'filter', target: true, title: T.FILTER_TITLE, body: T.FILTER_BODY},
];
