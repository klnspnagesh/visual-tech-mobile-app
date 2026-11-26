// Copy for All Logs; matches web's ACTIVITY_LOG values so both apps read the same.
export const ACTIVITY_LOG = {
  TITLE: 'All Logs',
  INTRO: 'Changes made by the people in your company: who changed what, and when.',
  RANGE: 'Time range',
  RANGE_24H: 'Last 24 hours',
  RANGE_7D: 'Last 7 days',
  RANGE_30D: 'Last 30 days',
  RANGE_CUSTOM: 'Custom range',
  FROM: 'From',
  TO: 'To',
  PICK_DATE: 'Any date',
  INVERTED: 'From date is after the To date.',
  USER: 'User',
  ALL_USERS: 'All users',
  ACTION: 'Type of change',
  ALL_ACTIONS: 'All changes',
  SEARCH_PLACEHOLDER: 'Search changes',
  RECORD: 'Record',
  DETAILS: 'Change',
  EMPTY: 'No changes in this time range.',
  NO_ACCESS: 'You do not have permission to view the logs.',
  SHOWING: (shown, total) => `Showing ${shown} of ${total}`,
  // Record line when a row has no name, by record_type.
  RECORD_FALLBACK: {
    customer: 'Customer #',
    work_order: 'Work Order #',
    equipment: 'Equipment #',
    estimate: 'Estimate #',
    contact: 'Contact #',
  },
};

// Copy for the Logs section on a record's details page.
export const RECORD_LOGS = {
  TITLE: 'Logs',
  EMPTY: 'No changes recorded for this record yet.',
  OFFLINE: 'Logs are available when you are online.',
  LOAD_MORE: 'Load more',
};
