/* eslint-env jest */
// Tab tours (work order details: Workflows, Media, Registry) follow the tab on
// show through a context, so switching tabs doesn't re-render the tab screens;
// and a target that never answers its measure doesn't hang the tour.
import React from 'react';
import {act, create} from 'react-test-renderer';
import TabWalkthrough, {TabTourContext} from '../src/components/organisms/walkthrough/TabWalkthrough';
import {
  measureStepTarget,
  useWalkthroughTarget,
} from '../src/components/organisms/walkthrough/walkthroughRegistry';

// Stand-in for the real tour: shows whether it was enabled.
jest.mock('../src/components/organisms/walkthrough/Walkthrough', () => {
  const ReactMock = require('react');
  return props => ReactMock.createElement('Tour', {enabled: props.enabled, tourId: props.tourId});
});

const tourEnabled = tree => tree.root.findByType('Tour').props.enabled;

describe('TabWalkthrough', () => {
  const render = (value, props = {}) => {
    let tree;
    act(() => {
      tree = create(
        <TabTourContext.Provider value={value}>
          <TabWalkthrough tabKey="media" tourId="dummy_media" steps={[]} {...props} />
        </TabTourContext.Provider>,
      );
    });
    return tree;
  };

  it('runs only on its own tab, once the host is ready', () => {
    expect(tourEnabled(render({activeTabKey: 'media', ready: true}))).toBe(true);
    expect(tourEnabled(render({activeTabKey: 'workflow', ready: true}))).toBe(false);
    expect(tourEnabled(render({activeTabKey: 'media', ready: false}))).toBe(false);
  });

  it("keeps the screen's own off switch", () => {
    expect(tourEnabled(render({activeTabKey: 'media', ready: true}, {enabled: false}))).toBe(false);
  });

  it('outside a tab host it is a plain tour', () => {
    let tree;
    act(() => {
      tree = create(<TabWalkthrough tabKey="media" tourId="dummy_media" steps={[]} />);
    });
    expect(tourEnabled(tree)).toBe(true);
  });

  it('switching tabs re-renders the tour, not the tab screen', () => {
    const renders = {screen: 0};
    // A tab screen like Library: memoised by its host, holds its tour.
    const Screen = React.memo(() => {
      renders.screen += 1;
      return <TabWalkthrough tabKey="media" tourId="dummy_media" steps={[]} />;
    });
    const Host = ({activeTabKey}) => {
      const value = React.useMemo(() => ({activeTabKey, ready: true}), [activeTabKey]);
      return (
        <TabTourContext.Provider value={value}>
          <Screen />
        </TabTourContext.Provider>
      );
    };
    let tree;
    act(() => {
      tree = create(<Host activeTabKey="details" />);
    });
    expect(tourEnabled(tree)).toBe(false);
    act(() => tree.update(<Host activeTabKey="media" />));
    act(() => tree.update(<Host activeTabKey="workflow" />));
    act(() => tree.update(<Host activeTabKey="media" />));
    expect(tourEnabled(tree)).toBe(true);
    expect(renders.screen).toBe(1);
  });
});

describe('measuring a target', () => {
  afterEach(() => jest.useRealTimers());

  const register = (tourId, stepId, node) => {
    const Probe = () => {
      const ref = useWalkthroughTarget(tourId, stepId);
      ref(node);
      return null;
    };
    act(() => {
      create(<Probe />);
    });
  };

  it('a view that never answers counts as not on screen, after a moment', async () => {
    jest.useFakeTimers();
    register('dummy_silent', 'card', {measureInWindow: () => {}});
    let result = 'pending';
    measureStepTarget('dummy_silent', 'card', {width: 390, height: 844}).then(r => {
      result = r;
    });
    await act(async () => {
      jest.advanceTimersByTime(499);
    });
    expect(result).toBe('pending');
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result).toBeNull();
  });

  it('a view that answers is measured as before', async () => {
    register('dummy_ok', 'card', {measureInWindow: cb => cb(10, 100, 200, 40)});
    await expect(measureStepTarget('dummy_ok', 'card', {width: 390, height: 844})).resolves.toEqual({
      x: 10,
      y: 100,
      width: 200,
      height: 40,
    });
  });
});
