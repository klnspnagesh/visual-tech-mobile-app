// CustomDropdown renders its header text from item[valueField], so `value`
// carries the display label here (label is used for the in-list search filter).
const asOptions = labels => labels.map(label => ({ label, value: label }));

export const DATE_RANGE_OPTIONS = asOptions([
  'Today (Global Default)',
  'Yesterday',
  'This Week',
  'This Month',
  'Custom Range',
]);

const VIEW_MODE_OPTIONS = asOptions(['List', 'Grid', 'Calendar']);

const PARTS_SEARCH_OPTIONS = asOptions(['My Truck Stock', 'Warehouse', 'All Locations']);
const STOCK_LOCATION_OPTIONS = asOptions(['Primary Truck', 'Warehouse A', 'Warehouse B']);
const STOCK_SOURCE_OPTIONS = asOptions(['Truck First', 'Warehouse First', 'Nearest Location']);
const LOW_STOCK_OPTIONS = asOptions(['Below 5 units', 'Below 10 units', 'Below 20 units']);

const TIMESHEET_VIEW_OPTIONS = asOptions(['Daily', 'Weekly', 'By Job']);
const LABOR_TIME_OPTIONS = asOptions(['Clocked In', 'Clocked Out', 'On Break']);

export const COLOR_FIELDS = [
  { key: 'primaryColor', label: 'Primary Color' },
  { key: 'secondaryColor', label: 'Secondary Color' },
  { key: 'tertiaryColor', label: 'Tertiary Color' },
];

export const SYSTEM_DROPDOWN_FIELDS = [
  { key: 'dateRange', label: 'Default Date Range', options: DATE_RANGE_OPTIONS, placeholder: 'Select' },
  { key: 'viewMode', label: 'View Mode', options: VIEW_MODE_OPTIONS, placeholder: 'Select' },
];

export const PARTS_DROPDOWN_FIELDS = [
  { key: 'partsSearch', label: 'Parts Search', options: PARTS_SEARCH_OPTIONS, placeholder: 'Search' },
  { key: 'defaultStockLocation', label: 'Default Stock Location', options: STOCK_LOCATION_OPTIONS, placeholder: 'Parts Location' },
  { key: 'stockSourcePriority', label: 'Stock Source Priority', options: STOCK_SOURCE_OPTIONS, placeholder: 'Stock Source' },
  { key: 'lowStock', label: 'Low Stock', options: LOW_STOCK_OPTIONS, placeholder: 'Low Stock' },
];

export const LABOR_DROPDOWN_FIELDS = [
  { key: 'timesheetView', label: 'Timesheet View', options: TIMESHEET_VIEW_OPTIONS, placeholder: 'View Time' },
  { key: 'laborTime', label: 'Labor Time', options: LABOR_TIME_OPTIONS, placeholder: 'Status' },
];

export const PARTS_TOGGLE_FIELDS = [
  { key: 'scanToAddDefault', title: 'Scan-to-add by default', subtitle: 'Open the barcode scanner when adding a part to a job' },
  { key: 'confirmQuantityAfterScanning', title: 'Confirm quantity after scanning', subtitle: 'Ask for quantity instead of adding one unit per scan' },
  { key: 'autoAddUsedPartsToWorkOrder', title: 'Auto-add used parts to work order', subtitle: 'Parts I mark as used are added to the job automatically' },
  { key: 'askAboutLeftoverParts', title: 'Ask about leftover parts when I close a job', subtitle: "So parts I didn't use go back on my truck count" },
  { key: 'warnBeforeLastOne', title: 'Warn me before I use my last one', subtitle: 'Show a warning when a part will hit zero in my stock list' },
  { key: 'suggestAlternativesOutOfStock', title: 'Suggest alternatives when out of stock', subtitle: 'Show compatible substitute parts in search results' },
  { key: 'askForSerialNumbers', title: 'Ask for serial numbers', subtitle: 'Prompt for a serial number when adding serialized parts' },
  { key: 'suggestPartsForJobType', title: 'Suggest parts for the job type', subtitle: 'Parts that fit the job' },
];

export const LABOR_TOGGLE_FIELDS = [
  { key: 'remindSwitchLaborCodes', title: 'Remind me to switch labor codes', subtitle: 'Ask before continuing under the default code on a new task type' },
  { key: 'pauseClockOnBreaks', title: 'Pause my clock on breaks', subtitle: 'Stop the labor clock automatically for breaks on my schedule' },
  { key: 'clockOutReminderEndOfShift', title: 'Clock-out reminder at the end of shift', subtitle: 'Remind me if my timer is still running past my shift end' },
  { key: 'warnCloseJobNoTime', title: 'Warn me if I close a job with no time on it', subtitle: 'Catch jobs closed without any time entry' },
  { key: 'keepClockOnScreen', title: 'Keep my clock on screen', subtitle: 'Keep the active job timer visible while I navigate the app' },
  { key: 'showHoursVsSchedule', title: 'Show my hours vs. my schedule', subtitle: 'Compare logged time to my availability on the timesheet' },
];
