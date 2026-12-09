// Copy for the equipment Library tab tour. Kept here rather than in the shared
// walkthroughText.js so this screen's wording changes on its own.
const T = {
  WELCOME_TITLE: 'Library',
  WELCOME_BODY:
    'Photos, videos, documents and manuals for this equipment. Tap Next to move through this tutorial, or the X to close it.',
  TITLE_TITLE: 'Collapse or expand',
  TITLE_BODY: 'Tap the equipment’s name to collapse or expand Gallery and Documents together.',
  ATTACH_TITLE: 'Add files',
  ATTACH_BODY:
    'Add photos, videos or files to this equipment, from the camera or from your device.',
  TABS_TITLE: 'Tabs',
  TABS_BODY: 'Move between the equipment’s tabs. You can also swipe left and right.',
  GALLERY_TITLE: 'Gallery',
  GALLERY_BODY:
    'Photos and videos. Tap the header to collapse or expand it, and the buttons on the right to switch between a list and a grid. Tap a file to open it; press and hold to delete it.',
  DOCUMENTS_TITLE: 'Documents',
  DOCUMENTS_BODY: 'PDFs and other files. Tap one to open it; press and hold to delete it.',
  MANUALS_TITLE: 'Manuals',
  MANUALS_BODY: 'Manuals for this equipment’s make and model. Tap one to open it.',
  AI_MANUALS_TITLE: 'AI manuals',
  AI_MANUALS_BODY:
    'Tap the icon on the right to search for this model’s manuals with AI. The ones it finds are listed here.',
  REFRESH_TITLE: 'Refresh',
  REFRESH_BODY: 'When you are online, pull the list down to bring in the latest files.',
};

export const EQUIPMENT_LIBRARY_TOUR_ID = 'mobile_equipment_library';

// Each step with `target` is found through
// useWalkthroughTarget(EQUIPMENT_LIBRARY_TOUR_ID, id). The title, add and tab
// bar steps live in EquipDynamicHeader / TopEquipTabsNavigation; the sections
// in EquipmentLibrary, whose list the tour scrolls to reach them. The manuals
// sections are skipped without the manuals permission.
export const EQUIPMENT_LIBRARY_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'title', target: true, title: T.TITLE_TITLE, body: T.TITLE_BODY},
  {id: 'attach', target: true, title: T.ATTACH_TITLE, body: T.ATTACH_BODY},
  {id: 'tabs', target: true, title: T.TABS_TITLE, body: T.TABS_BODY},
  {id: 'gallery', target: true, scroll: true, title: T.GALLERY_TITLE, body: T.GALLERY_BODY},
  {id: 'documents', target: true, scroll: true, title: T.DOCUMENTS_TITLE, body: T.DOCUMENTS_BODY},
  {id: 'manuals', target: true, scroll: true, title: T.MANUALS_TITLE, body: T.MANUALS_BODY},
  {id: 'aiManuals', target: true, scroll: true, title: T.AI_MANUALS_TITLE, body: T.AI_MANUALS_BODY},
  {id: 'refresh', title: T.REFRESH_TITLE, body: T.REFRESH_BODY},
];
