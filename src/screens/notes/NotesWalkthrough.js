const T = {
  WELCOME_TITLE: 'Notes',
  WELCOME_BODY:
    'All the notes for this work order or customer, newest first. Work order notes also include notes added on workflow steps. Tap Next to move through this tutorial, or the X to close it.',
  ADD_TITLE: 'Add a note',
  ADD_BODY: 'Tap + to write a new note.',
  CUSTOMER_TITLE: 'Customer',
  CUSTOMER_BODY: 'Tap the customer’s name to open their details.',
  SEARCH_TITLE: 'Search notes',
  SEARCH_BODY: 'Type to show only the notes whose text, title or workflow step matches.',
  NOTE_TITLE: 'A note',
  NOTE_BODY:
    'Tap a note to edit it, or press and hold it to show the bin and delete it, if your role allows it. Notes from workflow steps are changed on the Workflows tab.',
};

export const NOTES_TOUR_ID = 'mobile_notes';

// Each step with `target` is found through useWalkthroughTarget(NOTES_TOUR_ID, id)
// in Notes. The note step matches the topmost note. Steps whose target isn't
// rendered (permissions, customer notes, no notes) are skipped.
export const NOTES_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'add', target: true, title: T.ADD_TITLE, body: T.ADD_BODY},
  {id: 'customer', target: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'note', target: true, title: T.NOTE_TITLE, body: T.NOTE_BODY},
];
