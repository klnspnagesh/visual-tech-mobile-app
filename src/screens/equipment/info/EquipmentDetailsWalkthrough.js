// Copy for the equipment Details tab tour. Kept here rather than in the shared
// walkthroughText.js so this screen's wording changes on its own.
const T = {
  WELCOME_TITLE: 'Welcome',
  WELCOME_BODY:
    'This screen holds everything about one piece of equipment: its details, work orders and library. This tutorial covers the Details tab. Tap Next to move through it, or the X to close it.',
  TITLE_TITLE: 'Equipment',
  TITLE_BODY:
    'The equipment’s name and number. Tap it to collapse or expand every section below. Press and hold to see the full title.',
  CUSTOMER_TITLE: 'Customer',
  CUSTOMER_BODY: 'The customer this equipment belongs to. Tap the name to see their details.',
  ACTIONS_TITLE: 'Edit and share',
  ACTIONS_BODY:
    'Tap the pencil to edit this equipment, if your role allows. Tap share to send a link to it; sharing needs a connection.',
  TABS_TITLE: 'Tabs',
  TABS_BODY: 'Move between the equipment’s tabs. You can also swipe left and right.',
  INFO_TITLE: 'Info',
  INFO_BODY:
    'Model, serial number, dates, location, type and manufacturer. Tap the header to collapse or expand it. The board icon adds the equipment to your memory board.',
  TAGS_TITLE: 'Tags',
  TAGS_BODY: 'Tap Add Tag to tag this equipment. Press and hold a tag to remove it.',
  ADDITIONAL_TITLE: 'Additional fields',
  ADDITIONAL_BODY: 'Extra fields set up for this equipment. Tap the header to show or hide them.',
  LINKED_TITLE: 'Linked equipment',
  LINKED_BODY:
    'Equipment linked to this one. Tap a card to open it. If your role can edit equipment, tap + to link more, or press and hold a card to unlink it.',
  REPORTS_TITLE: 'Reports & History',
  REPORTS_BODY:
    'Charts of the readings recorded on this equipment across its work orders. Tap the header to show or hide them.',
  WARRANTY_TITLE: 'Warranty',
  WARRANTY_BODY:
    'Warranty claims for this equipment. If your role allows, tap + to start a new claim; this needs a connection.',
};

export const EQUIPMENT_DETAILS_TOUR_ID = 'mobile_equipment_details';

// Each step with `target` is found through
// useWalkthroughTarget(EQUIPMENT_DETAILS_TOUR_ID, id). The header and tab bar
// steps live in EquipDynamicHeader / TopEquipTabsNavigation; the section steps
// in EquipmentInfo, whose ScrollView the tour scrolls to reach them. Sections
// hidden by role permissions, collapsed or empty are skipped.
export const EQUIPMENT_DETAILS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'title', target: true, title: T.TITLE_TITLE, body: T.TITLE_BODY},
  {id: 'customer', target: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
  {id: 'actions', target: true, title: T.ACTIONS_TITLE, body: T.ACTIONS_BODY},
  {id: 'tabs', target: true, title: T.TABS_TITLE, body: T.TABS_BODY},
  {id: 'info', target: true, scroll: true, title: T.INFO_TITLE, body: T.INFO_BODY},
  {id: 'tags', target: true, scroll: true, title: T.TAGS_TITLE, body: T.TAGS_BODY},
  {id: 'additional', target: true, scroll: true, title: T.ADDITIONAL_TITLE, body: T.ADDITIONAL_BODY},
  {id: 'linked', target: true, scroll: true, title: T.LINKED_TITLE, body: T.LINKED_BODY},
  {id: 'reports', target: true, scroll: true, title: T.REPORTS_TITLE, body: T.REPORTS_BODY},
  {id: 'warranty', target: true, scroll: true, title: T.WARRANTY_TITLE, body: T.WARRANTY_BODY},
];
