import {WORK_ORDER_DETAILS_WALKTHROUGH as T} from '../../components/organisms/walkthrough/walkthroughText';

export const WORK_ORDER_DETAILS_TOUR_ID = 'mobile_workorder_details';

// Each step with `target` is found through
// useWalkthroughTarget(WORK_ORDER_DETAILS_TOUR_ID, id). The header, tab bar
// and status steps live in TopTabsNavigation / DynamicHeader; the section
// steps in WorkOrderDetails, whose ScrollView the tour scrolls to reach them.
// Sections hidden by role permissions or work order preferences are skipped.
export const WORK_ORDER_DETAILS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'title', target: true, title: T.TITLE_TITLE, body: T.TITLE_BODY},
  {id: 'customer', target: true, title: T.CUSTOMER_TITLE, body: T.CUSTOMER_BODY},
  {id: 'status', target: true, title: T.STATUS_TITLE, body: T.STATUS_BODY},
  {id: 'actions', target: true, title: T.ACTIONS_TITLE, body: T.ACTIONS_BODY},
  {id: 'tabs', target: true, title: T.TABS_TITLE, body: T.TABS_BODY},
  {id: 'labor', target: true, title: T.LABOR_TITLE, body: T.LABOR_BODY},
  {id: 'info', target: true, scroll: true, title: T.INFO_TITLE, body: T.INFO_BODY},
  {id: 'contacts', target: true, scroll: true, title: T.CONTACTS_TITLE, body: T.CONTACTS_BODY},
  {id: 'equipment', target: true, scroll: true, title: T.EQUIPMENT_TITLE, body: T.EQUIPMENT_BODY},
  {id: 'notes', target: true, scroll: true, title: T.NOTES_TITLE, body: T.NOTES_BODY},
];
