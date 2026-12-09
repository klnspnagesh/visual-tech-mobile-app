const T = {
  WELCOME_TITLE: 'Write a note',
  WELCOME_BODY:
    'Add a new note here, or change the one you opened. Tap Next to move through this tutorial, or the X to close it.',
  NOTE_TITLE: 'Your note',
  NOTE_BODY: 'Type the note here. A note can’t be saved without text.',
  HISTORY_TITLE: 'Note history',
  HISTORY_BODY: 'Tap the book to see the note’s history.',
  SAVE_TITLE: 'Save',
  SAVE_BODY: 'Tap the save icon to save the note.',
  BACK_TITLE: 'Back',
  BACK_BODY: 'Tap the arrow to leave without saving.',
};

export const ADD_EDIT_NOTE_TOUR_ID = 'mobile_note_edit';

// Each step with `target` is found through useWalkthroughTarget(ADD_EDIT_NOTE_TOUR_ID, id)
// in AddEditNote. The history step is skipped where the screen shows no book
// icon, and the save step while a save is running.
export const ADD_EDIT_NOTE_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'note', target: true, title: T.NOTE_TITLE, body: T.NOTE_BODY},
  {id: 'history', target: true, title: T.HISTORY_TITLE, body: T.HISTORY_BODY},
  {id: 'save', target: true, title: T.SAVE_TITLE, body: T.SAVE_BODY},
  {id: 'back', target: true, title: T.BACK_TITLE, body: T.BACK_BODY},
];
