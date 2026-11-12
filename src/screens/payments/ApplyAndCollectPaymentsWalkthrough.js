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
  CHARGES_TITLE: 'Additional charges',
  CHARGES_BODY: 'Extra charges on the work order. Tap an amount to change it; Total Labor is filled in for you.',
  BALANCES_TITLE: 'Balances',
  BALANCES_BODY:
    'What’s already been paid, what you’re collecting now and what will be left. Current Amount starts at the balance due; tap it to take part of it.',
  TOTALS_TITLE: 'Total charges',
  TOTALS_BODY: 'Parts, labor and additional charges, the sale order total, tax and the total amount.',
  PAY_TITLE: 'Go To Payment',
  PAY_BODY: 'Tap to take the payment for the current amount.',
};

export const PAYMENTS_TOUR_ID = 'mobile_collect_payment';

// Each step with `target` is found through useWalkthroughTarget(PAYMENTS_TOUR_ID, id):
// the customer name in DynamicHeader (walkthroughTourId), the sections in
// ApplyAndCollectPayments (inside the ScrollView the tour scrolls) and the
// footer below it.
export const PAYMENTS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'customer', target: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
  {id: 'invoice', target: true, scroll: true, title: T.INVOICE_TITLE, body: T.INVOICE_BODY},
  {id: 'charges', target: true, scroll: true, title: T.CHARGES_TITLE, body: T.CHARGES_BODY},
  {id: 'balances', target: true, scroll: true, title: T.BALANCES_TITLE, body: T.BALANCES_BODY},
  {id: 'totals', target: true, title: T.TOTALS_TITLE, body: T.TOTALS_BODY},
  {id: 'pay', target: true, title: T.PAY_TITLE, body: T.PAY_BODY},
];
