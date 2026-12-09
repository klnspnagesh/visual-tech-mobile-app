// Copy for the Edit Customer tour. Kept here rather than in the shared
// walkthroughText.js so this tour's wording lives next to its screen.
const T = {
  WELCOME_TITLE: 'Edit customer',
  WELCOME_BODY:
    'Change this customer’s details, primary contact and additional fields. Tap Next to move through this tutorial, or the X to close it.',
  BACK_TITLE: 'Back',
  BACK_BODY: 'Leave without saving. If you’ve changed something, you’ll be asked whether to discard it.',
  SAVE_TITLE: 'Save',
  SAVE_BODY:
    'Tap to save your changes. If a required field is empty, you’ll see a list of what still needs filling in.',
  INFO_TITLE: 'Info',
  INFO_BODY:
    'The customer’s name, phone, email and address. Fields your role or settings don’t let you change can’t be edited. Tap the Info header to collapse or expand them.',
  ADDRESS_TITLE: 'Address',
  ADDRESS_BODY:
    'Tap the address to pick it on a map. The city, state, zip and country fill in from the place you choose.',
  CONTACTS_TITLE: 'Primary contact',
  CONTACTS_BODY:
    'The customer’s primary contact. Tap the card to edit it, or press and hold to remove it as primary. Use + to choose a different contact.',
  ADDITIONAL_TITLE: 'Additional fields',
  ADDITIONAL_BODY:
    'Extra fields your organisation adds to customers. A * means at least one of them is required. Tap the header to collapse or expand them.',
};

export const CUSTOMER_EDIT_TOUR_ID = 'mobile_customer_edit';

// Each step with `target` is found through useWalkthroughTarget(CUSTOMER_EDIT_TOUR_ID, id)
// in CustomerEditScreen. The form steps sit inside its scroll view, which the
// tour scrolls to reach them. Fields hidden by role permissions or customer
// preferences are skipped.
export const CUSTOMER_EDIT_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'back', target: true, title: T.BACK_TITLE, body: T.BACK_BODY},
  {id: 'save', target: true, title: T.SAVE_TITLE, body: T.SAVE_BODY},
  {id: 'info', target: true, scroll: true, title: T.INFO_TITLE, body: T.INFO_BODY},
  {id: 'address', target: true, scroll: true, title: T.ADDRESS_TITLE, body: T.ADDRESS_BODY},
  {id: 'contacts', target: true, scroll: true, title: T.CONTACTS_TITLE, body: T.CONTACTS_BODY},
  {id: 'additional', target: true, scroll: true, title: T.ADDITIONAL_TITLE, body: T.ADDITIONAL_BODY},
];
