// Copy for this tour lives here, not in walkthroughText.js, so each screen's
// tour can change on its own.
const T = {
  WELCOME_TITLE: 'Collect payment',
  WELCOME_BODY:
    'Check what the work order costs and take a payment for it. Tap Next to move through this tutorial, or the X to close it.',
  CUSTOMER_TITLE: 'Customer',
  CUSTOMER_BODY: 'Who you’re collecting from. Tap the name to open the customer.',
  INVOICE_TITLE: 'Invoice lines',
  INVOICE_BODY: 'Parts, labor and miscellaneous items with their subtotals. Tap a line to show or hide its items.',
  PAY_TITLE: 'Go To Payment',
  PAY_BODY: 'Tap to take the payment for the current amount.',
};

export const PAYMENTS_TOUR_ID = 'mobile_collect_payment';

// Each step with `target` is found through useWalkthroughTarget(PAYMENTS_TOUR_ID, id):
// the customer name in DynamicHeader (walkthroughTourId), the invoice lines in
// ApplyAndCollectPayments (inside the ScrollView the tour scrolls) and the
// footer below it.
export const PAYMENTS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'customer', target: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
  {id: 'invoice', target: true, scroll: true, title: T.INVOICE_TITLE, body: T.INVOICE_BODY},
  {id: 'pay', target: true, title: T.PAY_TITLE, body: T.PAY_BODY},
];
