// Copy for the work order Equipment screen tour. Kept here rather than in the
// shared walkthroughText.js so this screen's wording changes on its own.
const T = {
  WELCOME_TITLE: 'Equipment',
  WELCOME_BODY:
    'The equipment on this work order. Tap Next to move through this tutorial, or the X to close it.',
  CUSTOMER_TITLE: 'Customer',
  CUSTOMER_BODY: 'The work order’s customer. Tap the name to see their details.',
  ADD_TITLE: 'Add equipment',
  ADD_BODY:
    'Add equipment to this work order: pick from the customer’s equipment, or create a new one.',
  SEARCH_TITLE: 'Search and view',
  SEARCH_BODY:
    'Type to filter by type, manufacturer, serial or model number. The buttons on the right switch between cards and a table.',
  SORT_TITLE: 'Sort',
  SORT_BODY: 'Sort the list by equipment ID, type or model. Tap again to reverse the order.',
  CARD_TITLE: 'Equipment card',
  CARD_BODY:
    'Each card shows the equipment’s type, model and serial number, its tags and photos. Tap a card to open the equipment. If your role allows, press and hold it to remove it from the work order.',
  MEMORY_TITLE: 'Memory board',
  MEMORY_BODY:
    'Tap the board icon to add this equipment to your memory board. Once it is there, the icon turns blue; tap it to preview the entry.',
  TAGS_TITLE: 'Tags',
  TAGS_BODY: 'Tap Add Tag to tag the equipment. Press and hold a tag to remove it.',
};

export const EQUIPMENT_TOUR_ID = 'mobile_equipment';

// Each step with `target` is found through useWalkthroughTarget(EQUIPMENT_TOUR_ID, id)
// in Equipment.js, EquipmentFilters and EquipmentCard (which registers only when
// this screen passes walkthroughTourId). The card steps match the topmost card
// on screen. Steps hidden by role permissions, an empty list or the table view
// are skipped automatically.
export const EQUIPMENT_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'customer', target: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
  {id: 'add', target: true, title: T.ADD_TITLE, body: T.ADD_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'sort', target: true, title: T.SORT_TITLE, body: T.SORT_BODY},
  {id: 'card', target: true, title: T.CARD_TITLE, body: T.CARD_BODY},
  {id: 'memory', target: true, title: T.MEMORY_TITLE, body: T.MEMORY_BODY},
  {id: 'tags', target: true, title: T.TAGS_TITLE, body: T.TAGS_BODY},
];
