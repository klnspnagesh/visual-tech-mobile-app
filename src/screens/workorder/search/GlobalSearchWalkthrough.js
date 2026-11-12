const T = {
  WELCOME_TITLE: 'Welcome',
  WELCOME_BODY:
    'Global Search finds work orders, contacts, customers and equipment on the server, including ones that aren’t on this device yet. This short tutorial shows you around. Tap Next to move through it, or the X to close it.',
  SEARCH_TITLE: 'Search',
  SEARCH_BODY:
    'Type at least 2 characters. The search runs when you stop typing, or when you tap search on the keyboard.',
  FILTER_TITLE: 'Filter',
  FILTER_BODY:
    'Choose which kinds of records to search. The icon turns blue when some are turned off.',
  TITLE_TITLE: 'Collapse or expand',
  TITLE_BODY: 'Tap the title to collapse or expand every group of results at once.',
  RECENT_TITLE: 'Recent searches',
  RECENT_BODY:
    'Your recent searches and the records you opened from here. Tap a past search to run it again. Tap this row to show or hide them.',
  SECTION_TITLE: 'Result groups',
  SECTION_BODY:
    'Results are grouped into work orders, contacts, customers and equipment, with a count. Tap a group’s header to collapse or expand it.',
  RESULT_TITLE: 'Open a result',
  RESULT_BODY:
    'Tap a work order to download and open it; if it has more than one assignment, you pick one. Tap a customer or equipment to open it, or download it first if it isn’t on this device. Tap a contact to see its details.',
  DOWNLOAD_TITLE: 'Download',
  DOWNLOAD_BODY:
    'This record isn’t on your device yet. Tap the icon to download it.',
};

export const GLOBAL_SEARCH_TOUR_ID = 'mobile_global_search';

// Each step with `target` is found through
// useWalkthroughTarget(GLOBAL_SEARCH_TOUR_ID, id): the filter and title steps
// in GlobalSearchHeader, the result steps in GlobalSearchResultItem (the
// topmost one on screen), the rest in GlobalSearch. Steps whose target isn't
// shown yet - no recent searches, no results, nothing to download - are
// skipped.
export const GLOBAL_SEARCH_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'filter', target: true, title: T.FILTER_TITLE, body: T.FILTER_BODY},
  {id: 'title', target: true, title: T.TITLE_TITLE, body: T.TITLE_BODY},
  {id: 'recent', target: true, title: T.RECENT_TITLE, body: T.RECENT_BODY},
  {id: 'section', target: true, title: T.SECTION_TITLE, body: T.SECTION_BODY},
  {id: 'result', target: true, title: T.RESULT_TITLE, body: T.RESULT_BODY},
  {id: 'download', target: true, title: T.DOWNLOAD_TITLE, body: T.DOWNLOAD_BODY},
];
