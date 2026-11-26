import {Alert} from 'react-native';

// Whether the Dashboard tab's board has unsaved layout changes, shared with
// the bottom tabs so they can ask before leaving it. Set by DashboardScreen
// from the dashboard's VTW_DASHBOARD_UNSAVED_CHANGES message; `discard` is
// registered by DashboardScreen and resets the board in its WebView.

let dirty = false;
let discardHandler = null;

export const setDashboardDirty = value => {
  dirty = !!value;
};

export const isDashboardDirty = () => dirty;

export const registerDashboardDiscard = handler => {
  discardHandler = handler;
  return () => {
    if (discardHandler === handler) {
      discardHandler = null;
    }
  };
};

const discard = () => {
  discardHandler?.();
  dirty = false;
};

/**
 * Asks before leaving the board with unsaved layout changes. `onDiscard`
 * runs after the changes are thrown away (e.g. go to the tab that was
 * tapped). Returns false - nothing to ask - when the board is clean.
 */
export const confirmDiscardDashboardChanges = ({onDiscard, leaving = true} = {}) => {
  if (!dirty) {
    return false;
  }
  Alert.alert(
    'Unsaved layout changes',
    leaving
      ? 'Your dashboard layout changes are not saved. Leaving will reset them.'
      : 'Your dashboard layout changes are not saved. Discard them?',
    [
      {text: 'Stay', style: 'cancel'},
      {
        text: leaving ? 'Discard & leave' : 'Discard changes',
        style: 'destructive',
        onPress: () => {
          discard();
          onDiscard?.();
        },
      },
    ],
  );
  return true;
};
