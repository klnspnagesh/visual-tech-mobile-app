import {WORK_ORDER_WALKTHROUGH as T} from '../../../components/organisms/walkthrough/walkthroughText';

// Mobile tour ids are their own (not the web's "workorders"): the screens and
// copy differ, so dismissing one shouldn't hide the other.
export const WORK_ORDER_TOUR_ID = 'mobile_workorders';

// Each step with `target` is found through useWalkthroughTarget(WORK_ORDER_TOUR_ID, id)
// on the element it describes. The card steps match the topmost card on
// screen. Steps whose target isn't rendered - because of role permissions,
// being offline (calendar, global search), an empty list or a collapsed
// card - are skipped automatically.
export const WORK_ORDER_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'profile', target: true, title: T.PROFILE_TITLE, body: T.PROFILE_BODY},
  {id: 'openAll', target: true, title: T.OPEN_ALL_TITLE, body: T.OPEN_ALL_BODY},
  {id: 'create', target: true, title: T.CREATE_TITLE, body: T.CREATE_BODY},
  {id: 'globalSearch', target: true, title: T.GLOBAL_SEARCH_TITLE, body: T.GLOBAL_SEARCH_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'calendar', target: true, title: T.CALENDAR_TITLE, body: T.CALENDAR_BODY},
  {id: 'card', target: true, title: T.CARD_TITLE, body: T.CARD_BODY},
  {id: 'status', target: true, title: T.STATUS_TITLE, body: T.STATUS_BODY},
  {id: 'actions', target: true, title: T.ACTIONS_TITLE, body: T.ACTIONS_BODY},
  {id: 'tags', target: true, title: T.TAGS_TITLE, body: T.TAGS_BODY},
  {id: 'counts', target: true, title: T.COUNTS_TITLE, body: T.COUNTS_BODY},
  {id: 'refresh', title: T.REFRESH_TITLE, body: T.REFRESH_BODY},
];
