// Copy for this tour lives here, not in walkthroughText.js, so each screen's
// tour can change on its own.
const T = {
  WELCOME_TITLE: 'Submitted claim',
  WELCOME_BODY:
    'A summary of the warranty claim you just submitted. Tap Next to move through this tutorial, or the X to close it.',
  EDIT_TITLE: 'Edit',
  EDIT_BODY: 'Tap the pencil to go back to the claim form and change it.',
  CUSTOMER_TITLE: 'Customer',
  CUSTOMER_BODY: 'Who the claim is for. Tap the phone number to call, the email to write, or the address for directions.',
  INFO_TITLE: 'Claim details',
  INFO_BODY: 'What was sent on the claim. Empty fields are left out.',
  REGISTRY_TITLE: 'Parts',
  REGISTRY_BODY: 'The parts sent with the claim.',
};

export const WARRANTY_INFO_TOUR_ID = 'mobile_warranty_info';

// Each step with `target` is found through
// useWalkthroughTarget(WARRANTY_INFO_TOUR_ID, id) in WarrantyInfo, the
// sections inside the ScrollView the tour scrolls. Edit, customer and details
// are each behind their own role permission and skipped without it.
export const WARRANTY_INFO_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'edit', target: true, title: T.EDIT_TITLE, body: T.EDIT_BODY},
  {id: 'customer', target: true, scroll: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
  {id: 'info', target: true, scroll: true, title: T.INFO_TITLE, body: T.INFO_BODY},
  {id: 'registry', target: true, scroll: true, title: T.REGISTRY_TITLE, body: T.REGISTRY_BODY},
];
