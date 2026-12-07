// Copy for the page tours. Kept apart from each screen's step list so the
// wording can change without touching which element a step points at. The web
// has its own copy (visual-tech-web common/components/constants.js); mobile
// screens differ, so the text here is written for them, not copied across.

export const WALKTHROUGH_LABELS = {
  NEXT: 'Next',
  BACK: 'Back',
  SKIP: 'Skip',
  DONE: 'Done',
  OF: 'of',
  DONT_SHOW: 'Don’t show this again',
  CLOSE: 'Close tutorial',
  // Settings drawer: the user-level switch for every page tour.
  MENU_TITLE: 'Page Tutorials',
  // The work order details ⋮ menus' shorter label for the same switch.
  MENU_TITLE_SHORT: 'Tutorials',
  MENU_RESET: 'Show all tutorials again',
  MENU_RESET_DONE: 'Tutorials will show again on each page.',
};

// The "Your menu" step: what the settings drawer holds for this user, listed in
// {items} by useProfileMenuStep.js (the rest are the drawer's own Strings).
export const PROFILE_MENU_WALKTHROUGH = {
  BODY: 'Tap your picture to open your menu: {items}.',
  CLOCK: 'Clock In / Clock Out',
  THIRD_PARTY_SYNC: '3rd Party Sync',
  OFFLINE_SYNC: 'Offline Sync',
  AND: 'and',
};

export const WORK_ORDER_WALKTHROUGH = {
  WELCOME_TITLE: 'Welcome',
  WELCOME_BODY:
    'Work Orders lists your jobs and estimates. This short tutorial shows you around. Tap Next to move through it, or the X to close it.',
  // For a role with workOrders.task.view, whose list shows tasks too.
  WELCOME_BODY_WITH_TASKS:
    'Work Orders lists your jobs, tasks and estimates. This short tutorial shows you around. Tap Next to move through it, or the X to close it.',
  PROFILE_TITLE: 'Your menu',
  PROFILE_BODY:
    'Tap your picture to open the menu: clock in and out, your time log, offline sync, text size and Page Tutorials.',
  OPEN_ALL_TITLE: 'Open or all',
  OPEN_ALL_BODY:
    'Switch between only your open assignments and every assignment, including departed ones.',
  CREATE_TITLE: 'Create',
  CREATE_BODY: 'Start a new work order or estimate, whichever your role allows.',
  // The "+" menu's options for this role, listed in {items} (WorkOrderWalkthrough).
  CREATE_BODY_FOR: 'Start a new {items}.',
  CREATE_NOUN_WORK_ORDER: 'work order',
  CREATE_NOUN_TASK: 'task',
  CREATE_NOUN_ESTIMATE: 'estimate',
  OR: 'or',
  GLOBAL_SEARCH_TITLE: 'Global search',
  GLOBAL_SEARCH_BODY:
    'Search work orders, customers, equipment and contacts, including ones that aren’t on this device yet. Needs a connection.',
  SEARCH_TITLE: 'Search this list',
  SEARCH_BODY:
    'Filter the list by work order name or number, customer, address or tag. Type a number to also look it up on the server.',
  CALENDAR_TITLE: 'Pick dates',
  CALENDAR_BODY:
    'Show the work orders scheduled on the days you choose. Ones that aren’t on the device yet download when you open them.',
  CARD_TITLE: 'Work order card',
  CARD_BODY:
    'Each card shows the work order name and number, the customer, the address and the scheduled time. Tap a card to open the work order. Tap its title row to collapse or expand it.',
  STATUS_TITLE: 'Status',
  STATUS_BODY: 'The work order’s current status. Its color matches the status.',
  ACTIONS_TITLE: 'Quick actions',
  ACTIONS_BODY:
    'Open the customer’s contacts, get directions, or share the work order, all without opening it.',
  TAGS_TITLE: 'Tags',
  TAGS_BODY: 'The work order’s tags. Press and hold a tag to remove it.',
  COUNTS_TITLE: 'Workflows, equipment and media',
  COUNTS_BODY:
    'How many workflows, pieces of equipment and files the work order has. Tap one to open the work order on that tab.',
  REFRESH_TITLE: 'Refresh',
  REFRESH_BODY: 'Pull the list down to bring in the latest changes.',
};

export const DASHBOARD_WALKTHROUGH = {
  WELCOME_TITLE: 'Welcome',
  WELCOME_BODY:
    'The Dashboard shows the boards your admin set up for mobile. This short tutorial shows you around. Tap Next to move through it, or the X to close it.',
  PROFILE_TITLE: 'Your menu',
  PROFILE_BODY:
    'Tap your picture to open the menu: clock in and out, your time log, offline sync, text size and Page Tutorials.',
  BOARD_TITLE: 'Your boards',
  BOARD_BODY:
    'Your boards, set up in web Settings > Dashboard > Mobile Views. Tap a card to expand it; Back closes it again. The dashboard needs a connection.',
  EDIT_TITLE: 'Change the layout',
  EDIT_BODY:
    'Your role can rearrange this board. If you leave with layout changes you haven’t saved, the app asks whether to discard them.',
};

export const WORK_ORDER_DETAILS_WALKTHROUGH = {
  WELCOME_TITLE: 'Welcome',
  WELCOME_BODY:
    'This screen holds everything about one work order: its details, workflows, equipment, media and parts. Tap Next to move through this tutorial, or the X to close it.',
  TITLE_TITLE: 'Work order',
  // TITLE_BODY: 'The work order’s name and number. Press and hold to see the full title.',
  TITLE_BODY:
    'The work order’s name and number. Tap it to expand or collapse all the sections below. Press and hold to see the full title.',
  CUSTOMER_TITLE: 'Customer',
  CUSTOMER_BODY: 'The customer this work order is for. Tap the name to see their details.',
  STATUS_TITLE: 'Status',
  STATUS_BODY: 'The work order’s current status. The line under the header takes its color.',
  ACTIONS_TITLE: 'Actions',
  ACTIONS_BODY:
    'Actions for the tab you are on, such as Edit on Info. The ⋮ menu holds the rest.',
  TABS_TITLE: 'Tabs',
  TABS_BODY: 'Move between the work order’s tabs. You can also swipe left and right.',
  LABOR_TITLE: 'Your status',
  LABOR_BODY: 'Your own status on this work order. Tap it to change it.',
  INFO_TITLE: 'Info',
  INFO_BODY:
    'The work order’s details and tags. Tap a section header to collapse or expand it.',
  CONTACTS_TITLE: 'Contacts',
  CONTACTS_BODY: 'The people to contact about this work order.',
  EQUIPMENT_TITLE: 'Equipment',
  EQUIPMENT_BODY: 'The equipment this work order covers.',
  NOTES_TITLE: 'Notes',
  NOTES_BODY: 'Notes on this work order. Use + to add one.',
};
