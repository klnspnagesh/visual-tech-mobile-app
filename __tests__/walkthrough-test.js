import {
  POPOVER_GAP,
  VIEWPORT_MARGIN,
  computePopoverPosition,
  spotlightRect,
} from '../src/components/organisms/walkthrough/walkthroughPosition';
import React from 'react';
import {act, create} from 'react-test-renderer';
import {
  measureStepTarget,
  resolveSteps,
  useWalkthroughScroller,
  useWalkthroughTarget,
} from '../src/components/organisms/walkthrough/walkthroughRegistry';

import {applyRenames, buildRenamePairs} from '../src/utils/permissionTerms';
import {
  WALKTHROUGH_LABELS,
  WORK_ORDER_WALKTHROUGH,
} from '../src/components/organisms/walkthrough/walkthroughText';
import {
  WORK_ORDER_WALKTHROUGH_STEPS,
  WORK_ORDER_WALKTHROUGH_STEPS_WITH_TASKS,
  workOrderWalkthroughSteps,
} from '../src/screens/workorder/workorder/WorkOrderWalkthrough';

import {
  profileMenuBody,
  withProfileMenuBody,
} from '../src/components/organisms/walkthrough/useProfileMenuStep';

// The profile step's hook reads the survey screen's permission hook; the
// screen itself (a WebView) isn't needed to build the text.
jest.mock('../src/screens/survey/SurveyFormsScreen', () => ({useCanOpenSurveyForms: () => false}));

// A phone in portrait.
const VP = {width: 390, height: 844};
const POP = {width: 340, height: 220};

/**
 * Where the popover lands. What matters is that it never runs off-screen and
 * never covers the element it is describing. Ported from the web's
 * walkthrough_position.test.js; phones prefer below/above to the sides.
 */
describe('computePopoverPosition', () => {
  it('centres the popover when the step has no target', () => {
    const pos = computePopoverPosition(null, POP, VP);
    expect(pos.placement).toBe('center');
    expect(pos.left).toBe((VP.width - POP.width) / 2);
    expect(pos.top).toBe((VP.height - POP.height) / 2);
    expect(pos.arrowOffset).toBeNull();
  });

  it('puts the popover below a header control', () => {
    const button = {top: 40, left: 300, width: 40, height: 40};
    const pos = computePopoverPosition(button, POP, VP);
    expect(pos.placement).toBe('bottom');
    expect(pos.top).toBe(80 + POPOVER_GAP);
  });

  it('falls back above a target near the bottom of the screen', () => {
    const nearBottom = {top: 760, left: 20, width: 200, height: 40};
    const pos = computePopoverPosition(nearBottom, POP, VP, 'bottom');
    expect(pos.placement).toBe('top');
    expect(pos.top + POP.height).toBeLessThanOrEqual(760 - POPOVER_GAP);
  });

  it('centres rather than overflowing when the target fills the screen', () => {
    const huge = {top: 0, left: 0, width: VP.width, height: VP.height};
    expect(computePopoverPosition(huge, POP, VP, 'bottom').placement).toBe('center');
  });

  it('keeps the popover inside the screen for a target at the right edge', () => {
    const edge = {top: 40, left: 350, width: 30, height: 30};
    const pos = computePopoverPosition(edge, POP, VP);
    expect(pos.left + POP.width).toBeLessThanOrEqual(VP.width - VIEWPORT_MARGIN);
    // The popover slid left, so the arrow slides right to keep pointing at the target.
    expect(pos.left + pos.arrowOffset).toBeGreaterThan(VP.width - POP.width);
  });
});

describe('spotlightRect', () => {
  it('pads the target', () => {
    expect(spotlightRect({y: 100, x: 100, width: 50, height: 20}, VP, 6)).toEqual({
      top: 94,
      left: 94,
      width: 62,
      height: 32,
    });
  });

  it('clips a target taller than the screen', () => {
    const rect = spotlightRect({y: -200, x: 0, width: 300, height: 2000}, VP, 6);
    expect(rect.top).toBe(0);
    expect(rect.top + rect.height).toBe(VP.height);
  });

  it('returns nothing for a target scrolled completely out of view', () => {
    expect(spotlightRect({y: 1200, x: 0, width: 300, height: 100}, VP, 6)).toBeNull();
  });
});

// The tour renders its copy through useRenamedText, so a sponsor that calls
// work orders "Jobs" (Service Fusion) sees its own name in every step.
describe('tour copy with page renames', () => {
  const pairs = buildRenamePairs({workOrders: 'Jobs'});

  it('swaps the page name in titles and mid-sentence', () => {
    expect(applyRenames(WORK_ORDER_WALKTHROUGH.WELCOME_BODY, pairs)).toMatch(/^Jobs lists your jobs/);
    expect(applyRenames(WORK_ORDER_WALKTHROUGH.CREATE_BODY, pairs)).toBe(
      'Start a new job or estimate, whichever your role allows.',
    );
  });

  it('names tasks on the welcome card only in the tasks version of the tour', () => {
    const welcome = steps => steps.find(s => s.id === 'welcome').body;
    expect(welcome(WORK_ORDER_WALKTHROUGH_STEPS_WITH_TASKS)).toMatch(/jobs, tasks and estimates/);
    expect(welcome(WORK_ORDER_WALKTHROUGH_STEPS)).not.toMatch(/tasks/);
    expect(applyRenames(welcome(WORK_ORDER_WALKTHROUGH_STEPS_WITH_TASKS), pairs)).toMatch(
      /^Jobs lists your jobs, tasks and estimates/,
    );
    // Only the welcome card differs.
    expect(WORK_ORDER_WALKTHROUGH_STEPS_WITH_TASKS.map(s => s.id)).toEqual(
      WORK_ORDER_WALKTHROUGH_STEPS.map(s => s.id),
    );
  });

  it('lists only the "+" menu options the role has on the Create step', () => {
    const body = keys =>
      workOrderWalkthroughSteps({canViewTasks: true, createKeys: keys}).find(s => s.id === 'create').body;
    expect(body(['create_work_order', 'create_task', 'create_estimate'])).toBe(
      'Start a new work order, task or estimate.',
    );
    expect(body(['create_work_order', 'create_estimate'])).toBe('Start a new work order or estimate.');
    expect(body(['create_task'])).toBe('Start a new task.');
    expect(body([])).toBe(WORK_ORDER_WALKTHROUGH.CREATE_BODY);
    expect(applyRenames(body(['create_work_order', 'create_task']), pairs)).toBe(
      'Start a new job or task.',
    );
  });

  it('leaves the copy as it is when nothing is renamed', () => {
    expect(applyRenames(WORK_ORDER_WALKTHROUGH.CREATE_BODY, buildRenamePairs(null))).toBe(
      WORK_ORDER_WALKTHROUGH.CREATE_BODY,
    );
    expect(applyRenames(WALKTHROUGH_LABELS.NEXT, pairs)).toBe('Next');
  });
});

// "Your menu" lists the settings drawer's rows for this user, in its order.
describe('profile menu step', () => {
  it('lists every row the drawer always shows', () => {
    expect(profileMenuBody()).toBe(
      'Tap your picture to open your menu: Clock In / Clock Out, Change Password, Time Log, ' +
        'Transaction Log, 3rd Party Sync, Offline Sync, Report a Bug, Text and Icon Manager, ' +
        'Page Tutorials, Pin Manager and Log Out.',
    );
  });

  it('adds Survey Forms and the AI button switch only when the drawer shows them', () => {
    const body = profileMenuBody({survey: true, ai: true});
    // The drawer's own label for the survey row (SURVEY_FORMS_TEXT.TITLE) is "Survey".
    expect(body).toMatch(/Transaction Log, Survey, 3rd Party Sync/);
    expect(body).toMatch(/Page Tutorials, Show AI Assistant Button, Pin Manager/);
    expect(profileMenuBody({survey: false, ai: false})).not.toMatch(/Survey|AI Assistant/);
  });

  it('leaves out Clock In / Clock Out when the drawer does not show it', () => {
    const body = profileMenuBody({clock: false});
    expect(body).not.toMatch(/Clock In/);
    expect(body).toMatch(/^Tap your picture to open your menu: Change Password, Time Log/);
  });

  it('replaces only the profile step', () => {
    const steps = [{id: 'welcome', body: 'a'}, {id: 'profile', body: 'b'}];
    expect(withProfileMenuBody(steps, 'menu')).toEqual([
      {id: 'welcome', body: 'a'},
      {id: 'profile', body: 'menu'},
    ]);
  });
});

describe('registry', () => {
  // A registered element, as the callback ref receives it.
  const node = rect => ({
    measureInWindow: cb => cb(rect.x, rect.y, rect.width, rect.height),
  });
  // Registers nodes through the real hook: a probe component gets the
  // callback ref and hands it each node, as React would on mount.
  const register = (tourId, stepId, nodes) => {
    const Probe = () => {
      const ref = useWalkthroughTarget(tourId, stepId);
      nodes.forEach(n => ref(n));
      return null;
    };
    act(() => {
      create(<Probe />);
    });
  };
  const Scroller = ({tourId}) => {
    useWalkthroughScroller(tourId, scrollRef, offsetRef);
    return null;
  };
  const scrollRef = {current: {}};
  const offsetRef = {current: 0};

  it('keeps untargeted steps and drops missing, empty or off-screen targets', async () => {
    register('t1', 'present', [node({x: 10, y: 10, width: 50, height: 20})]);
    register('t1', 'empty', [node({x: 10, y: 10, width: 0, height: 0})]);
    register('t1', 'below', [node({x: 10, y: 2000, width: 50, height: 20})]);
    const steps = [
      {id: 'welcome'},
      {id: 'present', target: true},
      {id: 'missing', target: true},
      {id: 'empty', target: true},
      {id: 'below', target: true},
    ];
    const result = await resolveSteps('t1', steps, VP);
    expect(result.map(s => s.id)).toEqual(['welcome', 'present']);
  });

  it('keeps an off-screen target the tour can scroll to', async () => {
    register('t2', 'section', [node({x: 0, y: 2000, width: 390, height: 200})]);
    act(() => {
      create(<Scroller tourId="t2" />);
    });
    const result = await resolveSteps('t2', [{id: 'section', target: true, scroll: true}], VP);
    expect(result.map(s => s.id)).toEqual(['section']);
  });

  it('picks the topmost on-screen match, like the first card in a list', async () => {
    const half = {x: 6, y: -40, width: 378, height: 120};
    const first = {x: 6, y: 90, width: 378, height: 160};
    const second = {x: 6, y: 260, width: 378, height: 160};
    register('t3', 'card', [node(second), node(half), node(first)]);
    expect(await measureStepTarget('t3', 'card', VP)).toEqual(first);
  });

  it('copes with no steps', async () => {
    expect(await resolveSteps('none', undefined, VP)).toEqual([]);
  });

  // A shared header moves to the open tab's tour while it stays mounted; the
  // element must follow it and be gone from both tours once it unmounts.
  it('moves an element between tours and forgets it on unmount', async () => {
    const rect = {x: 10, y: 10, width: 50, height: 20};
    const Target = ({tourId}) => {
      const ref = useWalkthroughTarget(tourId, 'title');
      // A plain host element, so the ref gets createNodeMock's node (the
      // mocked View would hand it a component without a working measure).
      return React.createElement('RCTView', {ref});
    };
    const options = {createNodeMock: () => node(rect)};
    let tree;
    act(() => {
      tree = create(<Target tourId="tabA" />, options);
    });
    act(() => {
      tree.update(<Target tourId="tabB" />);
    });
    expect(await measureStepTarget('tabA', 'title', VP)).toBeNull();
    expect(await measureStepTarget('tabB', 'title', VP)).toEqual(rect);
    act(() => {
      tree.unmount();
    });
    expect(await measureStepTarget('tabB', 'title', VP)).toBeNull();
  });
});
