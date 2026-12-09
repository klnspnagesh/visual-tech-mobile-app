const T = {
  WELCOME_TITLE: 'Media',
  WELCOME_BODY:
    'Media holds the photos, videos and documents for this job, including ones added on workflow steps. Tap Next to move through this tutorial, or the X to close it.',
  TITLE_TITLE: 'Open or close both lists',
  TITLE_BODY: 'Tap the title to open or close Gallery and Documents at once.',
  ACTIONS_TITLE: 'Add media',
  ACTIONS_BODY:
    'Tap the picture icon to take a photo or video, or pick one from your gallery or files. The ⋮ menu holds Share, Summary and, if your role allows it, Update Status.',
  GALLERY_TITLE: 'Gallery',
  GALLERY_BODY:
    'Photos and videos, with how many there are. Tap the header to open or close the list, and use the buttons on the right to switch between a list and a grid.',
  ITEM_TITLE: 'A file',
  ITEM_BODY:
    'Tap a file to open it. Press and hold it to delete it, if your role allows it.',
  DOCUMENTS_TITLE: 'Documents',
  DOCUMENTS_BODY: 'PDFs and other documents. Tap the header to open or close the list.',
  REFRESH_TITLE: 'Refresh',
  REFRESH_BODY: 'Pull the list down to bring in the latest files from the server.',
};

export const MEDIA_TOUR_ID = 'mobile_workorder_media';

// Each step with `target` is found through useWalkthroughTarget(MEDIA_TOUR_ID, id).
// The title and actions steps are the work order header's (DynamicHeader,
// registered by TopTabsNavigation while this tab is open); the rest are in
// Library's list. The item step matches the first file of either section.
// Steps whose target isn't on screen (an empty or collapsed section, no header
// on the stack screen) are skipped.
export const MEDIA_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'title', target: true, title: T.TITLE_TITLE, body: T.TITLE_BODY},
  {id: 'actions', target: true, title: T.ACTIONS_TITLE, body: T.ACTIONS_BODY},
  {id: 'gallery', target: true, title: T.GALLERY_TITLE, body: T.GALLERY_BODY},
  {id: 'item', target: true, title: T.ITEM_TITLE, body: T.ITEM_BODY},
  {id: 'documents', target: true, title: T.DOCUMENTS_TITLE, body: T.DOCUMENTS_BODY},
  {id: 'refresh', title: T.REFRESH_TITLE, body: T.REFRESH_BODY},
];
