import {DASHBOARD_WALKTHROUGH as T} from '../../components/organisms/walkthrough/walkthroughText';

// Mobile tour ids are their own (not the web's): the screens and copy differ,
// so dismissing one shouldn't hide the other.
export const DASHBOARD_TOUR_ID = 'mobile_dashboard';

// The boards are a WebView, so the tour points at the native parts around
// them: the header's profile button (registered in Header) and the board area.
// 'edit' only applies with dashboard.edit (DashboardScreen leaves it out).
export const DASHBOARD_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'profile', target: true, title: T.PROFILE_TITLE, body: T.PROFILE_BODY},
  {id: 'board', target: true, title: T.BOARD_TITLE, body: T.BOARD_BODY},
  {id: 'edit', title: T.EDIT_TITLE, body: T.EDIT_BODY},
];
