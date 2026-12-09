// Copy for the Create / Edit Equipment screen tour. Kept here rather than in
// the shared walkthroughText.js so this screen's wording changes on its own.
const T = {
  WELCOME_TITLE: 'Equipment form',
  WELCOME_BODY:
    'Fill in the equipment’s details here, then tap Save. Tap Next to move through this tutorial, or the X to close it.',
  SCAN_TITLE: 'Scan the dataplate',
  SCAN_BODY:
    'Take or pick a photo of the equipment’s dataplate. The app reads it and fills in the fields it can.',
  SAVE_TITLE: 'Save',
  SAVE_BODY: 'Save the equipment. If a required field is empty, you’ll see a list of what’s missing.',
  INFO_TITLE: 'Info',
  INFO_BODY:
    'Type, model, serial number, manufacturer, location, dates and note. Required fields are marked *. Tap Info to collapse or expand it.',
  ADDITIONAL_TITLE: 'Additional fields',
  ADDITIONAL_BODY: 'Extra fields set up for this equipment. Tap the header to show or hide them.',
  GALLERY_TITLE: 'Gallery',
  GALLERY_BODY: 'Photos on this equipment, such as a scanned dataplate. Tap one to view it.',
};

export const CREATE_EQUIPMENT_TOUR_ID = 'mobile_equipment_create';

// Each step with `target` is found through
// useWalkthroughTarget(CREATE_EQUIPMENT_TOUR_ID, id): the header steps in
// CreateEQHeader, the sections in EquipementUI, whose scroll view the tour
// scrolls to reach them. Scan is skipped without the upload permission;
// Additional fields and Gallery when there are none.
export const CREATE_EQUIPMENT_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'scan', target: true, title: T.SCAN_TITLE, body: T.SCAN_BODY},
  {id: 'save', target: true, title: T.SAVE_TITLE, body: T.SAVE_BODY},
  {id: 'info', target: true, scroll: true, title: T.INFO_TITLE, body: T.INFO_BODY},
  {id: 'additional', target: true, scroll: true, title: T.ADDITIONAL_TITLE, body: T.ADDITIONAL_BODY},
  {id: 'gallery', target: true, scroll: true, title: T.GALLERY_TITLE, body: T.GALLERY_BODY},
];
