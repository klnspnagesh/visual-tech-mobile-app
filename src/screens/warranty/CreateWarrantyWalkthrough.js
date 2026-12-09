// Copy for this tour lives here, not in walkthroughText.js, so each screen's
// tour can change on its own.
const T = {
  WELCOME_TITLE: 'Warranty claim',
  WELCOME_BODY:
    'Fill in a warranty claim for this work order and send it to the vendor. Tap Next to move through this tutorial, or the X to close it.',
  SAVE_TITLE: 'Submit',
  SAVE_BODY:
    'Tap save to submit the claim. Any required field that’s still empty is listed and highlighted in red.',
  EDIT_TITLE: 'Edit',
  EDIT_BODY: 'This claim is saved and shown read-only. Tap the pencil to change it and submit it again.',
  CUSTOMER_TITLE: 'Customer',
  CUSTOMER_BODY: 'Who the claim is for. Tap + to pick a customer. Tap a section’s header to fold it away.',
  EQUIPMENT_TITLE: 'Equipment',
  EQUIPMENT_BODY:
    'The unit under warranty. Tap + to pick it; its serial number, model and install date fill in for you.',
  INFO_TITLE: 'Claim details',
  INFO_BODY: 'The vendor’s claim fields. Required ones are marked.',
  REGISTRY_TITLE: 'Parts',
  REGISTRY_BODY: 'Parts on the claim. Tap + to add parts from the catalog.',
  LABOR_TITLE: 'Labor',
  LABOR_BODY: 'Labor on the claim. Tap + to add a labor line.',
};

export const CREATE_WARRANTY_TOUR_ID = 'mobile_warranty_claim';

// Each step with `target` is found through
// useWalkthroughTarget(CREATE_WARRANTY_TOUR_ID, id): save and edit in the
// warranty MainHeader (only one of them shows, and only with the role's
// save / edit permission), the sections in CreateWarrantyScreen, inside the
// ScrollView the tour scrolls.
export const CREATE_WARRANTY_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'save', target: true, title: T.SAVE_TITLE, body: T.SAVE_BODY},
  {id: 'edit', target: true, title: T.EDIT_TITLE, body: T.EDIT_BODY},
  {id: 'customer', target: true, scroll: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
  {id: 'equipment', target: true, scroll: true, title: T.EQUIPMENT_TITLE, body: T.EQUIPMENT_BODY},
  {id: 'info', target: true, scroll: true, title: T.INFO_TITLE, body: T.INFO_BODY},
  {id: 'registry', target: true, scroll: true, title: T.REGISTRY_TITLE, body: T.REGISTRY_BODY},
  {id: 'labor', target: true, scroll: true, title: T.LABOR_TITLE, body: T.LABOR_BODY},
];
