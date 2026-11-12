// Page tour for the Details tab of Estimate Details.
const T = {
  WELCOME_TITLE: 'Estimate details',
  WELCOME_BODY:
    'Everything about this estimate, split into tabs. This tutorial covers the Details tab. Tap Next to move through it, or the X to close it.',
  STATUS_TITLE: 'Customer and status',
  STATUS_BODY: 'The estimate’s site customer, with its current status on the right.',
  MENU_TITLE: 'Estimate menu',
  MENU_BODY:
    'Tap ⋮ for actions on this estimate. If your role allows, Edit opens the estimate form and Delete removes the estimate with its workflows, equipment, proposals, notes, tags and media.',
  TABS_TITLE: 'Tabs',
  TABS_BODY:
    'Switch between Details, Workflows, Media and Registry, where proposals and the cart live. You see the tabs your role allows.',
  INFO_TITLE: 'Site and billing',
  INFO_BODY:
    'Site details on the left, billing on the right, then call type and status. Tap an address to open maps, a phone number to call or an email to write.',
  MEMORY_BOARD_TITLE: 'Memory board',
  MEMORY_BOARD_BODY:
    'Tap M to add a memory board note. It turns blue once there is a note; tap it again to view or change the note.',
  TAGS_TITLE: 'Tags',
  TAGS_BODY:
    'Tags on the estimate. If your role allows, tap Add Tag to add one, and press and hold a tag to delete it.',
  ADDITIONAL_FIELDS_TITLE: 'Additional fields',
  ADDITIONAL_FIELDS_BODY: 'Extra fields your organisation has set up for estimates.',
  CONTACTS_TITLE: 'Contacts',
  CONTACTS_BODY:
    'The estimate’s primary contact. Search to filter it. If your role allows, tap + or the contact card to choose a contact from the customer’s contacts.',
  EQUIPMENT_TITLE: 'Equipment',
  EQUIPMENT_BODY:
    'Equipment on this estimate. Search the list. If your role allows, tap + to add the customer’s equipment or create new equipment.',
};

export const ESTIMATE_DETAILS_TOUR_ID = 'mobile_estimate_details';

// Each step with `target` is found through
// useWalkthroughTarget(ESTIMATE_DETAILS_TOUR_ID, id). The header and tab bar
// steps live in EstimateDetailsHeader / EstimateDetailsScreen (registered only
// while the Details tab is open); the section steps in tabs/EstimateDetailsTab
// and its sections, whose ScrollView the tour scrolls. Pieces hidden by role
// permissions (menu actions, Add Tag, contact +, Equipment) or with nothing to
// show (additional fields) are skipped.
export const ESTIMATE_DETAILS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'status', target: true, title: T.STATUS_TITLE, body: T.STATUS_BODY},
  {id: 'menu', target: true, title: T.MENU_TITLE, body: T.MENU_BODY},
  {id: 'tabs', target: true, title: T.TABS_TITLE, body: T.TABS_BODY},
  {id: 'info', target: true, scroll: true, title: T.INFO_TITLE, body: T.INFO_BODY},
  {id: 'memoryBoard', target: true, scroll: true, title: T.MEMORY_BOARD_TITLE, body: T.MEMORY_BOARD_BODY},
  {id: 'tags', target: true, scroll: true, title: T.TAGS_TITLE, body: T.TAGS_BODY},
  {
    id: 'additionalFields',
    target: true,
    scroll: true,
    title: T.ADDITIONAL_FIELDS_TITLE,
    body: T.ADDITIONAL_FIELDS_BODY,
  },
  {id: 'contacts', target: true, scroll: true, title: T.CONTACTS_TITLE, body: T.CONTACTS_BODY},
  {id: 'equipment', target: true, scroll: true, title: T.EQUIPMENT_TITLE, body: T.EQUIPMENT_BODY},
];
