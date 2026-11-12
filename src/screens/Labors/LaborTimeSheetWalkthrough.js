// Copy for this tour lives here, not in walkthroughText.js, so each screen's
// tour can change on its own.
const T = {
  WELCOME_TITLE: 'Time Log',
  WELCOME_BODY:
    'Your clock-ins and time on each work order for the day. Tap Next to move through this tutorial, or the X to close it.',
  VIEW_TITLE: 'Group and date',
  VIEW_BODY:
    'Group entries by Time, Work Order # or Activities, and tap Today to look at another day. Save or discard your changes first.',
  CLOCK_TITLE: 'Clock in or out',
  CLOCK_BODY: 'Tap to clock in or out. The button shows which one is next.',
  LIST_TITLE: 'Entries',
  LIST_BODY:
    'Tap a workflow to open its entries, then tap a time to change it. The other entries move by the same amount, so the day’s total stays the same. Pull down to refresh.',
  SHARE_TITLE: 'Share',
  SHARE_BODY: 'Share the entries on screen as a PDF.',
  LOCK_TITLE: 'Lock',
  LOCK_BODY:
    'Unlock to change one time on its own instead of moving every entry. Times that no longer line up turn red, and the total must match again before you can save.',
  TOTAL_TITLE: 'Total hours',
  TOTAL_BODY: 'The total time for the day you’re looking at.',
  SAVE_TITLE: 'Save',
  SAVE_BODY:
    'After you change a time, a save icon appears at the top right. Going back without saving asks whether to discard your changes.',
};

export const LABOR_TIME_SHEET_TOUR_ID = 'mobile_time_log';

// Each step with `target` is found through
// useWalkthroughTarget(LABOR_TIME_SHEET_TOUR_ID, id): the header, list and
// total in LaborTimeSheet, the filters and clock button in
// LaborDropdownHeader. Share, list and total only show when there are
// entries; the lock only in the Time view.
export const LABOR_TIME_SHEET_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'view', target: true, title: T.VIEW_TITLE, body: T.VIEW_BODY},
  {id: 'clock', target: true, title: T.CLOCK_TITLE, body: T.CLOCK_BODY},
  {id: 'list', target: true, title: T.LIST_TITLE, body: T.LIST_BODY},
  {id: 'share', target: true, title: T.SHARE_TITLE, body: T.SHARE_BODY},
  {id: 'lock', target: true, title: T.LOCK_TITLE, body: T.LOCK_BODY},
  {id: 'total', target: true, title: T.TOTAL_TITLE, body: T.TOTAL_BODY},
  {id: 'save', title: T.SAVE_TITLE, body: T.SAVE_BODY},
];
