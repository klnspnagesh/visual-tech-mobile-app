const T = {
  WELCOME_TITLE: 'Welcome',
  WELCOME_BODY:
    'Tag Search looks things up by their tags. Tap Next to move through this tutorial, or the X to close it.',
  SEARCH_TITLE: 'Search',
  SEARCH_BODY: 'Type at least 4 characters to search.',
};

export const TAG_SEARCH_TOUR_ID = 'mobile_tag_search';

// Each step with `target` is found through
// useWalkthroughTarget(TAG_SEARCH_TOUR_ID, id) in TagSearch. The date icon and
// the results list are left out: the picked date isn't used by the search,
// and the results list doesn't render the API's response yet.
export const TAG_SEARCH_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
];
