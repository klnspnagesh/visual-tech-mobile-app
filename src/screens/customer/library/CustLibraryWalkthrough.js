// Copy for the customer Library tab tour. Kept here rather than in the shared
// walkthroughText.js so this tour's wording lives next to its screen.
const T = {
  WELCOME_TITLE: 'Customer library',
  WELCOME_BODY:
    'Photos, videos and documents saved against this customer. Tap Next to move through this tutorial, or the X to close it.',
  TITLE_TITLE: 'Customer',
  TITLE_BODY:
    'Tap the customer’s name to collapse or expand Gallery and Documents together. Press and hold to see the full name.',
  ADD_TITLE: 'Add files',
  ADD_BODY: 'Tap here to take a photo, record a video, or add files from your gallery or device.',
  TABS_TITLE: 'Tabs',
  TABS_BODY:
    'Move between this customer’s tabs, such as Info and work orders. You can also swipe left and right.',
  GALLERY_TITLE: 'Gallery',
  GALLERY_BODY:
    'Photos and videos. Tap the header to collapse or expand it. Once it has files, the buttons on the right switch between a list and a grid.',
  DOCUMENTS_TITLE: 'Documents',
  DOCUMENTS_BODY: 'PDFs and other documents, with the same collapse and list or grid controls.',
  FILE_TITLE: 'Files',
  FILE_BODY:
    'Tap a file to open it. Press and hold to delete it. When you’re online, pull down to refresh the library.',
};

export const CUST_LIBRARY_TOUR_ID = 'mobile_customer_library';

// Each step with `target` is found through useWalkthroughTarget(CUST_LIBRARY_TOUR_ID, id).
// 'title' and 'action' live in CustDynamicHeader and 'tabs' in TopCustTabsNavigation,
// both registered under this id only while the Library tab is open. The section
// and file steps are in CustLibrary; 'file' is the first file in the list and
// is skipped when the library is empty.
export const CUST_LIBRARY_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'title', target: true, title: T.TITLE_TITLE, body: T.TITLE_BODY},
  {id: 'action', target: true, title: T.ADD_TITLE, body: T.ADD_BODY},
  {id: 'tabs', target: true, title: T.TABS_TITLE, body: T.TABS_BODY},
  {id: 'gallery', target: true, title: T.GALLERY_TITLE, body: T.GALLERY_BODY},
  {id: 'documents', target: true, title: T.DOCUMENTS_TITLE, body: T.DOCUMENTS_BODY},
  {id: 'file', target: true, title: T.FILE_TITLE, body: T.FILE_BODY},
];
