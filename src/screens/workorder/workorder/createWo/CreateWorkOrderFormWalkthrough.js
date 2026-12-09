// Page tour for the work order form (CreateWorkOrderUi), used to create,
// duplicate and edit a work order.
const T = {
  WELCOME_TITLE: 'Work order form',
  WELCOME_BODY:
    'Fill in the work order here. The same form is used to create, duplicate and edit a work order. Tap Next to move through this tutorial, or the X to close it.',
  SYNC_TITLE: 'You’re offline',
  SYNC_BODY:
    'Changes are kept on this device until you’re back online. Tap this icon to open the transaction logs.',
  TITLE_TITLE: 'Show or hide sections',
  TITLE_BODY: 'Tap the title to collapse or expand the Info, Contacts and Additional Fields sections.',
  AI_TITLE: 'Rewrite with AI',
  AI_BODY:
    'Tap the AI icon to reword the name, description, work comment and bill comment you’ve typed. Needs a connection.',
  SAVE_TITLE: 'Save',
  SAVE_BODY:
    'Tap save when you’re done. Missing required fields are listed first; tap one to jump to it.',
  INFO_TITLE: 'Info',
  INFO_BODY:
    'The main details: customer, name, type, address, status, call type, date and time, reason, description and comments. Tap Info to hide or show them.',
  ADDRESS_TITLE: 'Address',
  ADDRESS_BODY: 'Tap the address to pick the location on a map.',
  TECHNICIANS_TITLE: 'Technicians',
  TECHNICIANS_BODY: 'Tap to choose the technicians assigned to this work order.',
  CONTACTS_TITLE: 'Contact',
  CONTACTS_BODY:
    'The work order’s contact. Where you see +, tap it to pick one from the customer’s contacts. Press and hold the contact card to remove it.',
  ADDITIONAL_FIELDS_TITLE: 'Additional fields',
  ADDITIONAL_FIELDS_BODY: 'Extra fields your organisation has set up. Fields marked * are required.',
};

export const CREATE_WORK_ORDER_FORM_TOUR_ID = 'mobile_create_workorder_form';

// Each step with `target` is found through
// useWalkthroughTarget(CREATE_WORK_ORDER_FORM_TOUR_ID, id) in CreateWorkOrderUi.
// The section steps sit inside its scroll view. Fields hidden by work order
// preferences or role permissions, the AI icon (offline or no AI package) and
// the sync icon (online) are skipped.
export const CREATE_WORK_ORDER_FORM_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'sync', target: true, title: T.SYNC_TITLE, body: T.SYNC_BODY},
  {id: 'title', target: true, title: T.TITLE_TITLE, body: T.TITLE_BODY},
  {id: 'ai', target: true, title: T.AI_TITLE, body: T.AI_BODY},
  {id: 'save', target: true, title: T.SAVE_TITLE, body: T.SAVE_BODY},
  {id: 'info', target: true, scroll: true, title: T.INFO_TITLE, body: T.INFO_BODY},
  {id: 'address', target: true, scroll: true, title: T.ADDRESS_TITLE, body: T.ADDRESS_BODY},
  {id: 'technicians', target: true, scroll: true, title: T.TECHNICIANS_TITLE, body: T.TECHNICIANS_BODY},
  {id: 'contacts', target: true, scroll: true, title: T.CONTACTS_TITLE, body: T.CONTACTS_BODY},
  {
    id: 'additionalFields',
    target: true,
    scroll: true,
    title: T.ADDITIONAL_FIELDS_TITLE,
    body: T.ADDITIONAL_FIELDS_BODY,
  },
];
