// Copy for the customer Info tab tour. Kept here rather than in the shared
// walkthroughText.js so this tour's wording lives next to the screen it describes.
const T = {
  WELCOME_TITLE: 'Customer info',
  WELCOME_BODY:
    'Everything about this customer: their details, tags, contacts and notes. Tap Next to move through this tutorial, or the X to close it.',
  TITLE_TITLE: 'Customer',
  TITLE_BODY:
    'The customer’s name and number. Tap it to collapse or expand every section below. Press and hold to see the full name.',
  EDIT_TITLE: 'Edit customer',
  EDIT_BODY: 'Tap the pencil to edit this customer’s details.',
  TABS_TITLE: 'Tabs',
  TABS_BODY:
    'Move between this customer’s tabs, such as their work orders and equipment. You can also swipe left and right.',
  INFO_TITLE: 'Info',
  INFO_BODY:
    'The customer’s name, phone, email and address. Tap the Info header to collapse or expand it.',
  QUICK_ACTIONS_TITLE: 'Quick actions',
  QUICK_ACTIONS_BODY:
    'Open the address in maps, call or message the customer when communications are on, and add them to your memory board (or open it if they’re already there).',
  TAGS_TITLE: 'Tags',
  TAGS_BODY: 'Tap Add Tag to tag this customer. Press and hold a tag to remove it.',
  CONTACTS_TITLE: 'Contacts',
  CONTACTS_BODY:
    'The primary contact and up to three others. Tap a contact to edit it, or press and hold to delete it, if your role allows. Tap the Contacts title to see them all.',
  NOTES_TITLE: 'Notes',
  NOTES_BODY:
    'Notes on this customer. Tap the pencil to open all of them, or + to add one if your role allows.',
};

export const CUST_INFO_TOUR_ID = 'mobile_customer_info';

// Each step with `target` is found through useWalkthroughTarget(CUST_INFO_TOUR_ID, id).
// 'title' and 'action' live in CustDynamicHeader and 'tabs' in TopCustTabsNavigation,
// both registered under this id only while the Info tab is open. The section
// steps are in CustInfo, whose ScrollView the tour scrolls to reach them.
// Sections hidden by role permissions or customer preferences are skipped.
export const CUST_INFO_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'title', target: true, title: T.TITLE_TITLE, body: T.TITLE_BODY},
  {id: 'action', target: true, title: T.EDIT_TITLE, body: T.EDIT_BODY},
  {id: 'tabs', target: true, title: T.TABS_TITLE, body: T.TABS_BODY},
  {id: 'info', target: true, scroll: true, title: T.INFO_TITLE, body: T.INFO_BODY},
  {id: 'quickActions', target: true, scroll: true, title: T.QUICK_ACTIONS_TITLE, body: T.QUICK_ACTIONS_BODY},
  {id: 'tags', target: true, scroll: true, title: T.TAGS_TITLE, body: T.TAGS_BODY},
  {id: 'contacts', target: true, scroll: true, title: T.CONTACTS_TITLE, body: T.CONTACTS_BODY},
  {id: 'notes', target: true, scroll: true, title: T.NOTES_TITLE, body: T.NOTES_BODY},
];
