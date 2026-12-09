// Copy for this tour lives here, not in walkthroughText.js, so each screen's
// tour can change on its own.
const T = {
  WELCOME_TITLE: 'Add technicians',
  WELCOME_BODY:
    'Choose who is assigned to this work order. Tap Next to move through this tutorial, or the X to close it.',
  SEARCH_TITLE: 'Search',
  SEARCH_BODY: 'Find a technician by name or technician code.',
  TECH_TITLE: 'Technician',
  TECH_BODY: 'Tap a technician to tick or untick them. Ticked ones are assigned.',
  SAVE_TITLE: 'Save',
  SAVE_BODY: 'Tap save to assign the ticked technicians. At least one must be ticked.',
};

export const ALL_TECHNICIANS_TOUR_ID = 'mobile_add_technicians';

// Each step with `target` is found through
// useWalkthroughTarget(ALL_TECHNICIANS_TOUR_ID, id) in AllTechnicians. The
// technician step points at the first row of the list.
export const ALL_TECHNICIANS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'tech', target: true, title: T.TECH_TITLE, body: T.TECH_BODY},
  {id: 'save', target: true, title: T.SAVE_TITLE, body: T.SAVE_BODY},
];
