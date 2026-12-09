const T = {
  WELCOME_TITLE: 'Workflows',
  WELCOME_BODY:
    'Workflows are the step-by-step checklists for this job. This short tutorial shows you around. Tap Next to move through it, or the X to close it.',
  TITLE_TITLE: 'Show or hide all steps',
  TITLE_BODY: 'Tap the title to open or close the steps of every workflow at once.',
  ACTIONS_TITLE: 'Add workflows and more',
  ACTIONS_BODY:
    'Tap + to add workflows, if your role allows it. The ⋮ menu lets you update the status, share, turn step instructions on or off, and choose which steps show.',
  CARD_TITLE: 'Workflow card',
  CARD_BODY:
    'Each card is one workflow. The numbers show how many of its steps are done, and a red * marks a required workflow. Tap the name to show or hide its steps.',
  COMPLETE_TITLE: 'Complete a workflow',
  COMPLETE_BODY:
    'Tap the box to complete the workflow. If steps are still open, you see which ones first. A tick means it’s done; tap it again to reopen it, if your role allows it.',
  SHORTCUTS_TITLE: 'Workflow shortcuts',
  SHORTCUTS_BODY:
    'Icons for this workflow, when they apply: start its timer, open its form, add or change its equipment, and add it to the memory board.',
  TAGS_TITLE: 'Tags',
  TAGS_BODY:
    'The workflow’s tags. Tap Add Tag to add one, or press and hold a tag to remove it, if your role allows it.',
  STEP_TITLE: 'Steps',
  STEP_BODY:
    'Fill in each step: tick it, enter a value or pick an answer, depending on the step. Its icons add a photo or a note, if your role allows it.',
  STATUS_TITLE: 'Update the status',
  STATUS_BODY: 'When you’re done, tap here to change the work order’s status.',
  REFRESH_TITLE: 'Refresh',
  REFRESH_BODY: 'Pull the list down to bring in the latest workflows.',
};

export const WORKFLOWS_TOUR_ID = 'mobile_workorder_workflows';

// Each step with `target` is found through useWalkthroughTarget(WORKFLOWS_TOUR_ID, id).
// The title and actions steps are the work order header's (DynamicHeader,
// registered by TopTabsNavigation while this tab is open); the rest live in the
// workflow section components and match the topmost workflow on screen.
// The status step is the list footer, which the tour scrolls to. Steps whose
// target isn't rendered (permissions, no workflows, collapsed workflows,
// estimates) are skipped.
export const WORKFLOWS_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'title', target: true, title: T.TITLE_TITLE, body: T.TITLE_BODY},
  {id: 'actions', target: true, title: T.ACTIONS_TITLE, body: T.ACTIONS_BODY},
  {id: 'card', target: true, title: T.CARD_TITLE, body: T.CARD_BODY},
  {id: 'complete', target: true, title: T.COMPLETE_TITLE, body: T.COMPLETE_BODY},
  {id: 'shortcuts', target: true, title: T.SHORTCUTS_TITLE, body: T.SHORTCUTS_BODY},
  {id: 'tags', target: true, title: T.TAGS_TITLE, body: T.TAGS_BODY},
  {id: 'step', target: true, title: T.STEP_TITLE, body: T.STEP_BODY},
  {id: 'statusFooter', target: true, scroll: true, title: T.STATUS_TITLE, body: T.STATUS_BODY},
  {id: 'refresh', title: T.REFRESH_TITLE, body: T.REFRESH_BODY},
];
