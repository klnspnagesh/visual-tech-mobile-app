/* eslint-env jest */
// "Tutorials" in a screen's ⋮ menu: closes the menu and runs that screen's tour
// right away (on iOS the moment the menu has dismissed), even with Page
// Tutorials off or the tour dismissed; only the tour of the screen on show
// runs, and a request is dropped if the user leaves first.
import React from 'react';
import {Platform} from 'react-native';
import {act, create} from 'react-test-renderer';
import Walkthrough from '../src/components/organisms/walkthrough/Walkthrough';
import PageTutorialsMenuRow, {
  useTutorialsMenuAction,
} from '../src/components/organisms/walkthrough/PageTutorialsMenuRow';
import {useWalkthroughStore} from '../src/store/walkthroughStore';
import {useLoginDetailsStore} from '../src/store/globalStore';
import Strings from '../src/utils/Strings';
import {walkthrough_test_ids as ids} from '../src/utils/AutomationTestId';

let mockFocused = true;
jest.mock('@react-navigation/native', () => ({useIsFocused: () => mockFocused}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');
jest.mock('../src/services/UserSettingsService', () => ({
  fetchUserSettings: jest.fn(() => Promise.resolve(null)),
  updateUserSettingsSection: jest.fn(() => Promise.resolve(true)),
}));

// Dummy tour: one centred card, so nothing needs measuring.
const STEPS = [{id: 'welcome', title: 'Welcome', body: 'A dummy page tour.'}];
const shown = tree => tree.root.findAll(n => n.props?.testID === ids.popover).length > 0;
const advance = async ms => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
};

let tree;
beforeEach(() => {
  jest.useFakeTimers();
  mockFocused = true;
  // Tutorials switched off and this tour dismissed: it never opens by itself.
  // Already loaded for the signed-in user, so the tour doesn't reload the defaults.
  useWalkthroughStore.setState({
    userId: useLoginDetailsStore.getState()?.[Strings.USER_ID] ?? null,
    enabled: false,
    dismissed: ['dummy_tour'],
    resolved: true,
    fromServer: true,
    drawerOpen: false,
    tourRequest: 0,
  });
});
afterEach(() => {
  act(() => tree?.unmount());
  tree = null;
  jest.useRealTimers();
});

// Taps Tutorials, then lets pending promises settle (no timers move: the tour
// must open without waiting for any).
const request = async () => {
  await act(async () => useWalkthroughStore.getState().requestTour());
  await act(async () => {});
};

const mount = async () => {
  await act(async () => {
    tree = create(<Walkthrough tourId="dummy_tour" steps={STEPS} />);
  });
  await advance(1000);
};

it('opens at once on request, even with tutorials off and the tour dismissed, and stays open', async () => {
  await mount();
  expect(shown(tree)).toBe(false);
  await request();
  // No timer: open as soon as it is asked.
  expect(shown(tree)).toBe(true);
  // Tutorials are still off, but a tour the user asked for is not closed.
  await advance(1000);
  expect(shown(tree)).toBe(true);
});

it('closes with the X like any tour, and can be asked for again', async () => {
  await mount();
  await request();
  const close = tree.root.findAll(n => n.props?.testID === ids.close && typeof n.props.onPress === 'function')[0];
  await act(async () => close.props.onPress());
  expect(shown(tree)).toBe(false);
  await request();
  expect(shown(tree)).toBe(true);
});

it('does nothing on a screen that is not on show', async () => {
  mockFocused = false;
  await mount();
  await request();
  await advance(1000);
  expect(shown(tree)).toBe(false);
});

it('drops the request if the user leaves the screen before it opens', async () => {
  await mount();
  await request();
  mockFocused = false;
  await act(async () => tree.update(<Walkthrough tourId="dummy_tour" steps={STEPS} />));
  mockFocused = true;
  await act(async () => tree.update(<Walkthrough tourId="dummy_tour" steps={STEPS} />));
  await advance(1000);
  expect(shown(tree)).toBe(false);
});

describe('edge cases', () => {
  const popover = () => tree.root.findAll(n => n.props?.testID === ids.popover && typeof n.type === 'string');
  const press = async testID => {
    const node = tree.root.findAll(n => n.props?.testID === testID && typeof n.props.onPress === 'function')[0];
    await act(async () => node.props.onPress());
  };

  it('a double tap opens one tour, on its first step', async () => {
    await mount();
    await act(async () => {
      useWalkthroughStore.getState().requestTour();
      useWalkthroughStore.getState().requestTour();
    });
    expect(popover()).toHaveLength(1);
    expect(JSON.stringify(tree.toJSON())).toContain('Welcome');
  });

  it('waits for a screen that is still loading, then opens', async () => {
    await act(async () => {
      tree = create(<Walkthrough tourId="dummy_tour" steps={STEPS} ready={false} />);
    });
    await request();
    expect(shown(tree)).toBe(false);
    await act(async () => tree.update(<Walkthrough tourId="dummy_tour" steps={STEPS} ready />));
    expect(shown(tree)).toBe(true);
  });

  it('does nothing while the settings drawer is open', async () => {
    useWalkthroughStore.setState({drawerOpen: true});
    await mount();
    await request();
    expect(shown(tree)).toBe(false);
  });

  it('survives the screen closing right after the request', async () => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    await mount();
    await act(async () => {
      useWalkthroughStore.getState().requestTour();
      tree.unmount();
    });
    tree = null;
    await advance(1000);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it('Android Back closes a requested tour', async () => {
    await mount();
    await request();
    const modal = tree.root.findAll(n => typeof n.props?.onRequestClose === 'function')[0];
    await act(async () => modal.props.onRequestClose());
    expect(shown(tree)).toBe(false);
  });

  it('a request that finds nothing to show leaves later tours closing with the switch', async () => {
    // Nothing of this tour is on screen: the request opens nothing.
    const offScreen = [{id: 'missing', target: true, title: 'Missing', body: 'Not on screen.'}];
    await act(async () => {
      tree = create(<Walkthrough tourId="dummy_tour" steps={offScreen} startDelay={0} />);
    });
    await request();
    expect(shown(tree)).toBe(false);
    // Later: tutorials switched on, the screen's tour opens by itself...
    await act(async () => tree.update(<Walkthrough tourId="dummy_tour" steps={STEPS} startDelay={0} />));
    await act(async () => useWalkthroughStore.setState({enabled: true, dismissed: []}));
    await advance(100);
    expect(shown(tree)).toBe(true);
    // ...and closes when they are switched off again (it wasn't asked for).
    await act(async () => useWalkthroughStore.setState({enabled: false}));
    expect(shown(tree)).toBe(false);
  });

  it('Skip on a requested tour closes it and it can be asked for again', async () => {
    const two = [...STEPS, {id: 'second', title: 'Second', body: 'Another dummy card.'}];
    await act(async () => {
      tree = create(<Walkthrough tourId="dummy_tour" steps={two} />);
    });
    await request();
    await press(ids.skip);
    expect(shown(tree)).toBe(false);
    await request();
    expect(shown(tree)).toBe(true);
  });
});

describe('the menu action', () => {
  const realOS = Platform.OS;
  afterEach(() => {
    Platform.OS = realOS;
  });
  // A ⋮ menu: the action, and its Modal's onDismiss.
  let action;
  const Menu = ({closeMenu}) => {
    action = useTutorialsMenuAction(closeMenu);
    return <PageTutorialsMenuRow onPress={action.onPress} iconSize={20} />;
  };
  const tapTutorials = async closeMenu => {
    await act(async () => {
      tree = create(<Menu closeMenu={closeMenu} />);
    });
    const row = tree.root.findAll(n => n.props?.testID === ids.menu_tutorials && typeof n.props.onPress === 'function')[0];
    await act(async () => row.props.onPress());
  };

  it('Android: closes the menu and asks for the tour at once', async () => {
    Platform.OS = 'android';
    const closeMenu = jest.fn();
    await tapTutorials(closeMenu);
    expect(closeMenu).toHaveBeenCalledTimes(1);
    expect(useWalkthroughStore.getState().tourRequest).toBe(1);
    // The menu's dismiss afterwards doesn't ask again.
    await act(async () => action.onMenuDismiss());
    expect(useWalkthroughStore.getState().tourRequest).toBe(1);
  });

  it('iOS: asks for the tour the moment the menu has dismissed, once', async () => {
    Platform.OS = 'ios';
    const closeMenu = jest.fn();
    await tapTutorials(closeMenu);
    expect(closeMenu).toHaveBeenCalledTimes(1);
    expect(useWalkthroughStore.getState().tourRequest).toBe(0);
    await act(async () => action.onMenuDismiss());
    expect(useWalkthroughStore.getState().tourRequest).toBe(1);
    await act(async () => action.onMenuDismiss());
    expect(useWalkthroughStore.getState().tourRequest).toBe(1);
  });

  it('the row is a button, not a switch', async () => {
    await tapTutorials(jest.fn());
    expect(tree.root.findAll(n => n.props?.value !== undefined && n.props?.onValueChange)).toHaveLength(0);
  });
});
