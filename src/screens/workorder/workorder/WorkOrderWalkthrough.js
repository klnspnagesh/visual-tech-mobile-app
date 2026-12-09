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

// The same tour for a role that sees tasks in the list (workOrders.task.view):
// the welcome card names them too.
export const WORK_ORDER_WALKTHROUGH_STEPS_WITH_TASKS = WORK_ORDER_WALKTHROUGH_STEPS.map(step =>
  step.id === 'welcome' ? {...step, body: T.WELCOME_BODY_WITH_TASKS} : step,
);

// What each "+" menu option creates, by its key in useCreateMenuItems.
const CREATE_NOUNS = {
  create_work_order: T.CREATE_NOUN_WORK_ORDER,
  create_task: T.CREATE_NOUN_TASK,
  create_estimate: T.CREATE_NOUN_ESTIMATE,
};

/**
 * The Create step's text for the options this role has in the "+" menu:
 * "Start a new work order, task or estimate." Unknown or no keys keep the
 * generic text.
 */
export const createStepBody = createKeys => {
  const nouns = (createKeys || []).map(key => CREATE_NOUNS[key]).filter(Boolean);
  if (!nouns.length) return T.CREATE_BODY;
  const last = nouns[nouns.length - 1];
  const items = nouns.length === 1 ? last : `${nouns.slice(0, -1).join(', ')} ${T.OR} ${last}`;
  return T.CREATE_BODY_FOR.replace('{items}', items);
};

/**
 * The Work Orders tour for this role: tasks named on the welcome card with
 * workOrders.task.view, and the Create step listing what "+" offers
 * (createKeys: the visible useCreateMenuItems keys).
 */
export const workOrderWalkthroughSteps = ({canViewTasks, createKeys}) =>
  (canViewTasks ? WORK_ORDER_WALKTHROUGH_STEPS_WITH_TASKS : WORK_ORDER_WALKTHROUGH_STEPS).map(step =>
    step.id === 'create' ? {...step, body: createStepBody(createKeys)} : step,
  );
