// Copy for this tour lives here, not in walkthroughText.js, so each screen's
// tour can change on its own.
const T = {
  WELCOME_TITLE: 'Part Details',
  WELCOME_BODY:
    'Everything about one part, and how many of it the work order needs. Tap Next to move through this tutorial, or the X to close it.',
  IMAGE_TITLE: 'Picture',
  IMAGE_BODY: 'The part’s picture, or your company logo when the part has none.',
  INFO_TITLE: 'Product information',
  INFO_BODY: 'Part number, description, manufacturer, net price and how many are in stock.',
  STATUS_TITLE: 'Status',
  STATUS_BODY: 'Tap to pick the part’s status from the list.',
  QUANTITY_TITLE: 'Quantity',
  QUANTITY_BODY:
    'Tap Add to put the part in the cart, then use - and + or type a number. Some parts can’t have their quantity changed here.',
  SAVE_TITLE: 'Save',
  SAVE_BODY:
    'After a change, a save icon appears at the top right. Going back without saving asks whether to discard the change.',
};

export const PARTS_DETAILS_TOUR_ID = 'mobile_part_details';

// Each step with `target` is found through
// useWalkthroughTarget(PARTS_DETAILS_TOUR_ID, id) in PartsDetails, inside the
// ScrollView the tour scrolls. Status is only shown for catalog parts, not
// for lines already on the work order, so it is skipped for those.
export const PARTS_DETAILS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'image', target: true, scroll: true, title: T.IMAGE_TITLE, body: T.IMAGE_BODY},
  {id: 'info', target: true, scroll: true, title: T.INFO_TITLE, body: T.INFO_BODY},
  {id: 'status', target: true, scroll: true, title: T.STATUS_TITLE, body: T.STATUS_BODY},
  {id: 'quantity', target: true, scroll: true, title: T.QUANTITY_TITLE, body: T.QUANTITY_BODY},
  {id: 'save', title: T.SAVE_TITLE, body: T.SAVE_BODY},
];
