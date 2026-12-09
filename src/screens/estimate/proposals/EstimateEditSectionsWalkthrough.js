// Page tour for Edit Proposals (EstimateEditSectionsScreen): the estimate's
// proposal sections and their line items.
const T = {
  WELCOME_TITLE: 'Edit proposals',
  WELCOME_BODY:
    'Build the estimate’s proposal sections, such as Good, Better or Add On, and their parts, labor and other lines. Tap Next to move through this tutorial, or the X to close it.',
  HEADER_TITLE: 'Close and save',
  HEADER_BODY:
    'Tap X to close; with unsaved changes you’re asked to discard them first. Save turns on once you change something and saves every section.',
  SHOW_AS_TITLE: 'Show as',
  SHOW_AS_BODY:
    'Tap to show the lines as one mixed list or grouped by category, and to show or hide line details.',
  ACCEPT_TITLE: 'Accept in Full and total',
  ACCEPT_BODY:
    'Accept in Full sets whether the estimate is accepted only as a whole. Tap Estimate Total to see the totals by type.',
  CHIPS_TITLE: 'Sections',
  CHIPS_BODY:
    'One chip per section; swipe sideways to see them all. Tap a chip to open that section. If your role allows, tap + to add a section.',
  NAME_TITLE: 'Section name',
  NAME_BODY: 'If your role allows, type here to rename the open section.',
  ACTIONS_TITLE: 'Section actions',
  ACTIONS_BODY:
    'Tap + to add parts, flat rate, labor, miscellaneous items or media. If your role allows, the eye shows or hides the section from the customer and the bin deletes it.',
  SUMMARY_TITLE: 'Section total',
  SUMMARY_BODY:
    'The open section’s total. If your role allows, tick Optional to mark the section as optional.',
  LINE_ITEM_TITLE: 'Line items',
  LINE_ITEM_BODY:
    'Each line shows its price and quantity. Use + and the bin to change the quantity (the bin removes the line at 1), and ⋮ for its details or to hide it from the customer.',
};

export const ESTIMATE_EDIT_SECTIONS_TOUR_ID = 'mobile_estimate_edit_sections';

// Each step with `target` is found through
// useWalkthroughTarget(ESTIMATE_EDIT_SECTIONS_TOUR_ID, id): the header in
// EstimateEditSectionsScreen, the rest in components/Proposal*, inside the
// ScrollView the tour scrolls. A section with no lines skips the line step;
// controls hidden by role permissions are skipped or not mentioned as given.
export const ESTIMATE_EDIT_SECTIONS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'header', target: true, title: T.HEADER_TITLE, body: T.HEADER_BODY},
  {id: 'showAs', target: true, title: T.SHOW_AS_TITLE, body: T.SHOW_AS_BODY},
  {id: 'acceptInFull', target: true, scroll: true, title: T.ACCEPT_TITLE, body: T.ACCEPT_BODY},
  {id: 'chips', target: true, scroll: true, title: T.CHIPS_TITLE, body: T.CHIPS_BODY},
  {id: 'name', target: true, scroll: true, title: T.NAME_TITLE, body: T.NAME_BODY},
  {id: 'actions', target: true, scroll: true, title: T.ACTIONS_TITLE, body: T.ACTIONS_BODY},
  {id: 'summary', target: true, scroll: true, title: T.SUMMARY_TITLE, body: T.SUMMARY_BODY},
  {id: 'lineItem', target: true, scroll: true, title: T.LINE_ITEM_TITLE, body: T.LINE_ITEM_BODY},
];
