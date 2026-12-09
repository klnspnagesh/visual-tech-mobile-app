const T = {
  WELCOME_TITLE: 'Welcome',
  WELCOME_BODY:
    'The File Room gathers today’s time log, your memory board notes, and the photos and documents from your assigned work orders. This short tutorial shows you around. Tap Next to move through it, or the X to close it.',
  PROFILE_TITLE: 'Your menu',
  PROFILE_BODY: 'Tap your picture to open the settings menu.',
  TITLE_TITLE: 'Collapse or expand',
  TITLE_BODY:
    'Tap a section’s header to collapse or expand it. Tap File Room to do all of them at once.',
  TIMELOG_TITLE: 'Daily Time Log',
  TIMELOG_BODY:
    'Today’s time on your work orders, by time, work order and activity. Tap the arrow on a card to open the full time sheet. Needs a connection.',
  MEMORY_TITLE: 'Memory Board',
  MEMORY_BODY:
    'The latest memory board notes on today’s work orders. Tap a note to open it.',
  GALLERY_TITLE: 'Gallery',
  GALLERY_BODY:
    'Photos, videos and audio from your assigned work orders. Tap one to view it. When there are files, the buttons on the right switch between grid and list.',
  DOCS_TITLE: 'Documents',
  DOCS_BODY:
    'PDFs and other documents from the same work orders. Tap one to open it. The buttons on the right switch between grid and list.',
  REFRESH_TITLE: 'Refresh',
  REFRESH_BODY: 'Pull the page down to bring in the latest files and notes.',
};

export const MEDIA_CENTER_TOUR_ID = 'mobile_media_center';

// Each step with `target` is found through
// useWalkthroughTarget(MEDIA_CENTER_TOUR_ID, id). The profile and title steps
// live in the shared Header (registered through its walkthroughTourId prop),
// the section steps on the section headers in Mediacenter. The list is a
// FlashList, which the tour can't scroll, so a section header that's below
// the screen is skipped.
export const MEDIA_CENTER_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'profile', target: true, title: T.PROFILE_TITLE, body: T.PROFILE_BODY},
  {id: 'title', target: true, title: T.TITLE_TITLE, body: T.TITLE_BODY},
  {id: 'timelog', target: true, title: T.TIMELOG_TITLE, body: T.TIMELOG_BODY},
  {id: 'memory', target: true, title: T.MEMORY_TITLE, body: T.MEMORY_BODY},
  {id: 'gallery', target: true, title: T.GALLERY_TITLE, body: T.GALLERY_BODY},
  {id: 'docs', target: true, title: T.DOCS_TITLE, body: T.DOCS_BODY},
  {id: 'refresh', title: T.REFRESH_TITLE, body: T.REFRESH_BODY},
];
