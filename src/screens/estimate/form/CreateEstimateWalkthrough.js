// Page tour for the estimate form (CreateEstimateScreen), used to create and
// edit an estimate.
const T = {
  WELCOME_TITLE: 'Estimate form',
  WELCOME_BODY:
    'Fill in the estimate here. The same form is used to create and edit an estimate. Tap Next to move through this tutorial, or the X to close it.',
  HEADER_TITLE: 'Close and save',
  HEADER_BODY:
    'Tap X to close; with unsaved changes you’re asked to discard them first. Tap save when you’re done. Missing required fields are listed; tap one to jump to it.',
  NAME_TITLE: 'Estimate name',
  NAME_BODY: 'Give the estimate a name.',
  CUSTOMER_TITLE: 'Site customer',
  CUSTOMER_BODY:
    'Tap to pick the customer from your customer list; their address, phone and email fill in. Tap the pin in the address field to pick a spot on the map.',
  BILLING_TITLE: 'Billing details',
  BILLING_BODY:
    'While this is ticked, billing uses the site details. Untick it to enter a different billing customer.',
  CALL_TYPE_TITLE: 'Call type and status',
  CALL_TYPE_BODY: 'Tap to choose from the list. You can type to search it.',
  SCHEDULE_TITLE: 'Schedule',
  SCHEDULE_BODY: 'Set the date and time the estimate is scheduled for.',
  ADDITIONAL_FIELDS_TITLE: 'Additional fields',
  ADDITIONAL_FIELDS_BODY: 'Extra fields your organisation has set up. Fields marked * are required.',
};

export const CREATE_ESTIMATE_TOUR_ID = 'mobile_create_estimate';

// Each step with `target` is found through
// useWalkthroughTarget(CREATE_ESTIMATE_TOUR_ID, id): the header in
// CreateEstimateScreen, the fields in sections/EstimateFormInfoSection, inside
// the scroll view the tour scrolls. Additional Fields is skipped when there
// are none.
export const CREATE_ESTIMATE_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'header', target: true, title: T.HEADER_TITLE, body: T.HEADER_BODY},
  {id: 'name', target: true, scroll: true, title: T.NAME_TITLE, body: T.NAME_BODY},
  {id: 'customer', target: true, scroll: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
  {id: 'billing', target: true, scroll: true, title: T.BILLING_TITLE, body: T.BILLING_BODY},
  {id: 'callType', target: true, scroll: true, title: T.CALL_TYPE_TITLE, body: T.CALL_TYPE_BODY},
  {id: 'schedule', target: true, scroll: true, title: T.SCHEDULE_TITLE, body: T.SCHEDULE_BODY},
  {
    id: 'additionalFields',
    target: true,
    scroll: true,
    title: T.ADDITIONAL_FIELDS_TITLE,
    body: T.ADDITIONAL_FIELDS_BODY,
  },
];
