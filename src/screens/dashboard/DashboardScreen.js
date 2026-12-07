import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, BackHandler, Linking, Pressable, StyleSheet, Text, View} from 'react-native';
import {WebView} from 'react-native-webview';
import {useFocusEffect} from '@react-navigation/native';
import Header from '../../components/molecules/Header';
import {CommunicationsStyles} from '../communication/CommunicationStyles';
import useIsConnected from '../../components/atoms/useIsConnected';
import Environment from '../../config/Environment';
import {getToken, useLoginDetailsStore} from '../../store/globalStore';
import {refreshAuthToken} from '../../services/AuthService';
import {useRolePermission} from '../../utils/rolePermissions';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {buttonPaint, getThemeColors, Surface, theme, useThemeColors} from '../../theme';
import {
  confirmDiscardDashboardChanges,
  registerDashboardDiscard,
  setDashboardDirty,
} from './dashboardUnsavedChanges';
import {reusable_component_test_ids} from '../../utils/AutomationTestId';
// import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import {useWalkthroughTarget} from '../../components/organisms/walkthrough/walkthroughRegistry';
import {DASHBOARD_TOUR_ID, DASHBOARD_WALKTHROUGH_STEPS} from './DashboardWalkthrough';
import ProfileMenuWalkthrough from '../../components/organisms/walkthrough/ProfileMenuWalkthrough';

// The layout step only for a role that can change the layout.
const STEPS_WITH_EDIT = DASHBOARD_WALKTHROUGH_STEPS;
const STEPS_VIEW_ONLY = DASHBOARD_WALKTHROUGH_STEPS.filter(step => step.id !== 'edit');

// Hosts the 9pack-dashboard app - the same deployment visual-tech-web embeds
// in an iframe - in a WebView. The dashboard detects window.ReactNativeWebView
// and runs its native-host handshake (9pack-dashboard app/authBridge.js):
//   page -> app  {type: 'VTW_DASHBOARD_READY'}             answered with auth
//   page -> app  {type: 'VTW_DASHBOARD_UNSAVED_CHANGES'}   layout edits pending
//   page -> app  {type: 'VTW_DASHBOARD_AUTH_EXPIRED'}      middleware said 401
//   page -> app  {type: 'VTW_DASHBOARD_OVERLAY', open}     a card is expanded
//   app -> page  window.__ninepackDashboardReceiveAuth(payload)
// The payload carries the same fields visual-tech-web sends.

const MESSAGE = {
  READY: 'VTW_DASHBOARD_READY',
  UNSAVED_CHANGES: 'VTW_DASHBOARD_UNSAVED_CHANGES',
  AUTH_EXPIRED: 'VTW_DASHBOARD_AUTH_EXPIRED',
  OVERLAY: 'VTW_DASHBOARD_OVERLAY',
};

// A dashboard build without native-host support never sends READY - opened
// outside an iframe it drops into demo mode with sample data instead. The
// WebView stays covered until READY, and after this long it is treated as
// unavailable so that sample data is never shown as real.
const READY_TIMEOUT_MS = 20000;

// The tenant colours in the dashboard's own --dsh-* theme names, mapped the
// way visual-tech-web's dashboard page does it (features/dashboard/dashboard.js
// buildDshThemeVars): body colour -> surface, its contrast -> text, header
// colour -> accent. Web's input border (--eqpbord) is Colors.TXTINPT. Web's
// fixed shape/type tokens (radius, 13px fonts) are left to the dashboard's
// own mobile defaults.
export const dashboardThemeVars = palette => ({
  '--dsh-surface': palette.body,
  '--dsh-surface-raised': palette.body,
  '--dsh-text': palette.bodyText,
  '--dsh-text-muted': palette.placeholder,
  '--dsh-border': Colors.TXTINPT,
  '--dsh-border-strong': Colors.TXTINPT,
  '--dsh-accent': palette.header,
  '--dsh-accent-contrast': palette.headerText,
  '--dsh-accent-soft': palette.tertiary15,
  '--dsh-danger': palette.error,
});

const originOf = url => (url.match(/^https?:\/\/[^/?#]+/i)?.[0] || '').toLowerCase();

const DashboardScreen = ({navigation}) => {
  const webViewRef = useRef(null);
  const readyTimerRef = useRef(null);
  const dirtyRef = useRef(false);
  const overlayOpenRef = useRef(false);
  const isConnected = useIsConnected();
  const canEdit = useRolePermission('dashboard.edit');
  const canEditRef = useRef(canEdit);
  canEditRef.current = canEdit;
  const themeColors = useThemeColors();
  const boardTourRef = useWalkthroughTarget(DASHBOARD_TOUR_ID, 'board');

  // 'loading' until the dashboard asks for auth, then 'ready'. 'error' covers
  // load failures and builds that never ask.
  const [status, setStatus] = useState('loading');
  const [reloadKey, setReloadKey] = useState(0);

  const dashboardUrl = Environment.dashboardUrl;
  const dashboardOrigin = originOf(dashboardUrl);

  const clearReadyTimer = () => {
    if (readyTimerRef.current) {
      clearTimeout(readyTimerRef.current);
      readyTimerRef.current = null;
    }
  };

  useEffect(() => clearReadyTimer, []);

  const reload = useCallback(() => {
    clearReadyTimer();
    dirtyRef.current = false;
    setDashboardDirty(false);
    overlayOpenRef.current = false;
    setStatus('loading');
    setReloadKey(key => key + 1);
  }, []);

  const sendAuth = useCallback(() => {
    const shareUrl = Environment.shareUrl.replace(/\/+$/, '');
    const payload = {
      token: getToken(),
      middlewareUrl: Environment.middleWareUrl,
      apiUrl: Environment.ninePackUrl,
      technicianId: String(useLoginDetailsStore.getState()?.[Strings.TECH_ID] ?? ''),
      canEdit: !!canEditRef.current,
      // visual-tech-web's own Maps proxy (anonymous Azure Function), the same
      // URL visual-tech-web passes - the app has no proxy of its own.
      mapsScriptUrl: `${shareUrl}/api/maps-script`,
      // themeVars: null,
      themeVars: dashboardThemeVars(getThemeColors()),
      // The boards admins set up in web Settings > Dashboard > Mobile Views,
      // shown with the layout arranged there.
      surface: 'mobile',
    };
    webViewRef.current?.injectJavaScript(
      `window.__ninepackDashboardReceiveAuth && window.__ninepackDashboardReceiveAuth(${JSON.stringify(payload)}); true;`,
    );
  }, []);

  // Permission changes (refetched after login / PIN unlock) and tenant colour
  // changes reach an open board.
  useEffect(() => {
    if (status === 'ready') {
      sendAuth();
    }
  }, [canEdit, themeColors, status, sendAuth]);

  const handleAuthExpired = useCallback(async () => {
    const newToken = await refreshAuthToken();
    if (!newToken) {
      return;
    }
    // Requests that already failed are not retried by the dashboard, so a
    // reload is the clean recovery - unless layout edits would be lost, in
    // which case just hand over the new token so the next save succeeds.
    if (dirtyRef.current) {
      sendAuth();
    } else {
      reload();
    }
  }, [reload, sendAuth]);

  const onMessage = useCallback(
    event => {
      let message;
      try {
        message = JSON.parse(event?.nativeEvent?.data);
      } catch {
        return;
      }
      switch (message?.type) {
        case MESSAGE.READY:
          clearReadyTimer();
          sendAuth();
          setStatus('ready');
          break;
        case MESSAGE.UNSAVED_CHANGES:
          dirtyRef.current = !!message.dirty;
          setDashboardDirty(message.dirty);
          break;
        case MESSAGE.OVERLAY:
          overlayOpenRef.current = !!message.open;
          break;
        case MESSAGE.AUTH_EXPIRED:
          handleAuthExpired();
          break;
        default:
          break;
      }
    },
    [handleAuthExpired, sendAuth],
  );

  const onLoadEnd = useCallback(() => {
    if (status !== 'loading' || readyTimerRef.current) {
      return;
    }
    readyTimerRef.current = setTimeout(() => {
      readyTimerRef.current = null;
      setStatus(current => (current === 'loading' ? 'error' : current));
    }, READY_TIMEOUT_MS);
  }, [status]);

  const onLoadError = useCallback(() => {
    clearReadyTimer();
    setStatus('error');
  }, []);

  // Keep the WebView on the dashboard; anything else (help links etc.) opens
  // in the system browser. Sub-frames (e.g. maps) load normally.
  const onShouldStartLoadWithRequest = useCallback(
    request => {
      if (request.isTopFrame === false) {
        return true;
      }
      const url = request?.url || '';
      if (url.startsWith('about:') || originOf(url) === dashboardOrigin) {
        return true;
      }
      if (/^https?:/i.test(url)) {
        Linking.openURL(url).catch(() => {});
      }
      return false;
    },
    [dashboardOrigin],
  );

  // Android back: first closes an expanded card (the overlay already closes on
  // Escape, so that's what gets dispatched); then, with unsaved layout
  // changes, asks before anything else happens - Discard resets the board and
  // stays here, so a second Back behaves as usual.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (overlayOpenRef.current) {
          webViewRef.current?.injectJavaScript(
            "document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); true;",
          );
          return true;
        }
        return confirmDiscardDashboardChanges({leaving: false});
      });
      return () => subscription.remove();
    }, []),
  );

  // Lets the bottom tabs' "Discard & leave" reset this board, so coming back
  // doesn't show the edits that were meant to be thrown away.
  useEffect(() => {
    const unregister = registerDashboardDiscard(() => {
      dirtyRef.current = false;
      webViewRef.current?.injectJavaScript(
        'window.__ninepackDashboardDiscardLayout && window.__ninepackDashboardDiscardLayout(); true;',
      );
    });
    return () => {
      unregister();
      setDashboardDirty(false);
    };
  }, []);

  // Coming back online after a failed load retries automatically.
  useEffect(() => {
    if (isConnected && status === 'error') {
      reload();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected]);

  const renderOverlay = () => {
    if (status === 'ready') {
      return null;
    }
    return (
      <View style={styles.overlay}>
        {status === 'loading' ? (
          <ActivityIndicator size="large" color={Colors.blue7} />
        ) : (
          <>
            <Text style={styles.messageText}>
              {isConnected ? Strings.DASHBOARD_UNAVAILABLE : Strings.DASHBOARD_OFFLINE}
            </Text>
            {/* <Pressable
              accessible
              accessibilityRole="button"
              accessibilityLabel={Strings.RETRY}
              style={styles.retryButton}
              onPress={reload}>
              <Text style={styles.retryText}>{Strings.RETRY}</Text>
            </Pressable> */}
            {/* Tenant button colours: header fill, tertiary while pressed. */}
            <Pressable
              testID={reusable_component_test_ids.dashboard_retry_button}
              accessible
              accessibilityRole="button"
              accessibilityLabel={reusable_component_test_ids.dashboard_retry_button}
              style={({pressed}) => [
                styles.retryButton,
                {backgroundColor: buttonPaint(themeColors, pressed).fill},
              ]}
              onPress={reload}>
              {({pressed}) => {
                const paint = buttonPaint(themeColors, pressed);
                return (
                  <Surface color={paint.fill}>
                    <Text style={[styles.retryText, {color: paint.text}]}>
                      {Strings.RETRY}
                    </Text>
                  </Surface>
                );
              }}
            </Pressable>
          </>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Header
        IconWidth={theme.iconSize.px23}
        IconHeight={theme.iconSize.px23}
        headerText={Strings.DASHBOARD}
        pageKey="dashboard"
        headerStyle={CommunicationsStyles.headerStyle}
        textColor={Colors.shadow}
        textSize={theme.fontSize.xl}
        navigation={navigation}
        // Work-order actions (create, filter, global search) aren't for this
        // screen, and the title tap would expand the work order list.
        showActions={false}
        onTitlePress={() => {}}
        walkthroughTourId={DASHBOARD_TOUR_ID}
      />
      <View ref={boardTourRef} collapsable={false} style={styles.body}>
        <WebView
          key={reloadKey}
          ref={webViewRef}
          source={{uri: dashboardUrl}}
          originWhitelist={['https://*', 'http://*', 'about:*']}
          onMessage={onMessage}
          onLoadEnd={onLoadEnd}
          onError={onLoadError}
          onHttpError={event => {
            // Only the page itself failing matters; widget API errors are
            // shown inside the dashboard.
            if (originOf(event?.nativeEvent?.url || '') === dashboardOrigin) {
              onLoadError();
            }
          }}
          onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
          setSupportMultipleWindows={false}
          domStorageEnabled
          javaScriptEnabled
          // The WebView is not one of the body-colour wrappers: painted here so
          // no white shows before the page draws.
          style={[styles.webView, {backgroundColor: themeColors.body}]}
        />
        {renderOverlay()}
      </View>
      {/* Starts right away (the landing tab after login), not after the
          board loads: the steps point at the board area, not into it. */}
      {/* ProfileMenuWalkthrough: "Your menu" lists this user's settings drawer. */}
      <ProfileMenuWalkthrough
        tourId={DASHBOARD_TOUR_ID}
        steps={canEdit ? STEPS_WITH_EDIT : STEPS_VIEW_ONLY}
      />
    </View>
  );
};

export default React.memo(DashboardScreen);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  body: {
    flex: 1,
  },
  webView: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: Colors.white,
  },
  messageText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.base,
    color: Colors.shadow,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: Colors.blue7,
    borderRadius: 6,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  retryText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    color: Colors.white,
  },
});
