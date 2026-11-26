import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  PixelRatio,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useFocusEffect } from '@react-navigation/native';
import ArrowIcon from '../../assets/Images/arrow.svg';
import Colors from '../../utils/Colors';
import { buttonPaint, getThemeColors, Surface, theme, useThemeColors } from '../../theme';
import { applyLimit, HEADER_SCALE_LIMIT, ScaleLimit, useLimitedIconScale } from '../../theme/ScaleLimit';
import { KIOSK_COLORS as C, kioskStyles as styles } from './surveyKioskStyles';
import { SURVEY_FORMS } from './surveyKioskStrings';
import { useHasSurveyPackage } from './components/CustomerSurveyMenuItem';
import useIsConnected from '../../components/atoms/useIsConnected';
import Environment from '../../config/Environment';
import { getToken, useRolePermissionsStore } from '../../store/globalStore';
import { refreshAuthToken } from '../../services/AuthService';
import { survey_forms_test_ids as ids } from '../../utils/AutomationTestId';
import { surveyThemeVars } from '../../utils/constants';

const MESSAGE = {
  READY: 'VTW_SURVEY_READY',
  AUTH_EXPIRED: 'VTW_SURVEY_AUTH_EXPIRED',
  OVERLAY: 'VTW_SURVEY_OVERLAY',
  PULL_REFRESH: 'VTM_SURVEY_PULL_REFRESH',
};

const PULL_REFRESH_SCRIPT = `(function () {
  if (window.__vtmPullRefresh) return;
  window.__vtmPullRefresh = true;
  var startX = null, startY = null, pulled = false;
  var atTop = function (el) {
    for (var n = el; n && n !== document.documentElement; n = n.parentElement) {
      var style = getComputedStyle(n);
      if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && n.scrollHeight > n.clientHeight && n.scrollTop > 0) return false;
    }
    var page = document.scrollingElement;
    return !page || page.scrollTop <= 0;
  };
  document.addEventListener('touchstart', function (e) {
    pulled = false;
    if (e.touches.length !== 1 || document.body.classList.contains('modal-open') || !atTop(e.target)) {
      startY = null;
      return;
    }
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (startY === null) return;
    var dy = e.touches[0].clientY - startY;
    var dx = Math.abs(e.touches[0].clientX - startX);
    pulled = dy > 90 && dy > dx * 2;
  }, { passive: true });
  document.addEventListener('touchend', function () {
    if (startY !== null && pulled && window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'VTM_SURVEY_PULL_REFRESH' }));
    }
    startY = null;
    pulled = false;
  }, { passive: true });
})();
true;`;

const READY_TIMEOUT_MS = 20000;

// Designed width of the header's side slots (back arrow / balancing spacer).
const HEADER_SIDE_WIDTH = 40;

const originOf = url => (String(url || '').match(/^https?:\/\/[^/?#]+/i)?.[0] || '').toLowerCase();

const catalogOf = settings => settings?.masterForm?.surveyCatalog ?? settings?.masterForm?.formCatalog;

export const useCanOpenSurveyForms = () => {
  const hasPackage = useHasSurveyPackage();
  const settings = useRolePermissionsStore(state => state.rolePermissions?.settings);
  return hasPackage && catalogOf(settings)?.details !== false;
};

export default function SurveyFormsScreen({ navigation }) {
  const webViewRef = useRef(null);
  const readyTimerRef = useRef(null);
  const overlayOpenRef = useRef(false);
  const canGoBackRef = useRef(false);
  const isConnected = useIsConnected();
  const settings = useRolePermissionsStore(state => state.rolePermissions?.settings);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const themeColors = useThemeColors();

  const surveyUrl = Environment.surveyUrl || '';
  const surveyOrigin = originOf(surveyUrl);
  const [status, setStatus] = useState(surveyUrl ? 'loading' : 'unconfigured');
  const [reloadKey, setReloadKey] = useState(0);
  // The header bar follows the icon setting only up to HEADER_SCALE_LIMIT, so
  // its side slots grow with the (limited) back arrow and never squeeze it.
  const barIconScale = applyLimit(useLimitedIconScale(), HEADER_SCALE_LIMIT);
  const sideWidth = Math.max(
    HEADER_SIDE_WIDTH,
    PixelRatio.roundToNearestPixel(HEADER_SIDE_WIDTH * barIconScale),
  );

  const clearReadyTimer = () => {
    if (readyTimerRef.current) {
      clearTimeout(readyTimerRef.current);
      readyTimerRef.current = null;
    }
  };

  useEffect(() => clearReadyTimer, []);

  const reload = useCallback(() => {
    if (!surveyUrl) return;
    clearReadyTimer();
    overlayOpenRef.current = false;
    canGoBackRef.current = false;
    setStatus('loading');
    setReloadKey(key => key + 1);
  }, [surveyUrl]);

  const sendAuth = useCallback(() => {
    const payload = {
      token: getToken(),
      middlewareUrl: Environment.middleWareUrl,
      permissions: { settings: settingsRef.current || {} },
      theme: 'light',
      themeVars: surveyThemeVars(getThemeColors()),
      initialRoute: { path: '/Survey' },
    };
    webViewRef.current?.injectJavaScript(
      `window.__ninepackSurveyReceiveAuth && window.__ninepackSurveyReceiveAuth(${JSON.stringify(payload)}); true;`,
    );
  }, []);

  // Permission and tenant colour changes reach an open survey page.
  useEffect(() => {
    if (status === 'ready') sendAuth();
  }, [settings, themeColors, status, sendAuth]);

  const handleAuthExpired = useCallback(async () => {
    const newToken = await refreshAuthToken();
    if (newToken) sendAuth();
  }, [sendAuth]);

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
        case MESSAGE.OVERLAY:
          overlayOpenRef.current = !!message.open;
          break;
        case MESSAGE.AUTH_EXPIRED:
          handleAuthExpired();
          break;
        case MESSAGE.PULL_REFRESH:
          reload();
          break;
        default:
          break;
      }
    },
    [handleAuthExpired, reload, sendAuth],
  );

  const onLoadEnd = useCallback(() => {
    if (status !== 'loading' || readyTimerRef.current) return;
    readyTimerRef.current = setTimeout(() => {
      readyTimerRef.current = null;
      setStatus(current => (current === 'loading' ? 'error' : current));
    }, READY_TIMEOUT_MS);
  }, [status]);

  const onLoadError = useCallback(() => {
    clearReadyTimer();
    setStatus('error');
  }, []);

  const onShouldStartLoadWithRequest = useCallback(
    request => {
      if (request.isTopFrame === false) return true;
      const url = request?.url || '';
      if (url.startsWith('about:') || originOf(url) === surveyOrigin) return true;
      if (/^https?:/i.test(url)) Linking.openURL(url).catch(() => {});
      return false;
    },
    [surveyOrigin],
  );

  const leave = useCallback(() => navigation.goBack(), [navigation]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (overlayOpenRef.current) {
          webViewRef.current?.injectJavaScript(
            "document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); true;",
          );
          return true;
        }
        if (canGoBackRef.current) {
          webViewRef.current?.goBack();
          return true;
        }
        return false;
      });
      return () => subscription.remove();
    }, []),
  );

  useEffect(() => {
    if (isConnected && status === 'error') reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected]);

  const message =
    status === 'unconfigured'
      ? SURVEY_FORMS.NOT_CONFIGURED
      : isConnected
        ? SURVEY_FORMS.UNAVAILABLE
        : SURVEY_FORMS.OFFLINE;

  return (
    <View style={styles.screen} testID={ids.screen}>
      <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
        <View style={local.header}>
          <View style={[local.side, { width: sideWidth }]}>
            <Pressable
              testID={ids.back}
              accessible={true}
              accessibilityLabel={ids.back}
              accessibilityRole="button"
              hitSlop={10}
              onPress={leave}
              style={[local.back, { width: sideWidth }]}>
              <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
            </Pressable>
          </View>
          <View style={local.titleWrap}>
            <Text style={local.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
              {SURVEY_FORMS.TITLE}
            </Text>
          </View>
          <View style={[local.side, { width: sideWidth }]} />
        </View>
      </ScaleLimit>
      <View style={local.borderLine} />
      <View style={styles.fill}>
        {!!surveyUrl && (
          <WebView
            key={reloadKey}
            ref={webViewRef}
            testID={ids.web_view}
            source={{ uri: surveyUrl }}
            originWhitelist={['https://*', 'http://*', 'about:*']}
            onMessage={onMessage}
            onLoadEnd={onLoadEnd}
            onError={onLoadError}
            onHttpError={event => {
              if (originOf(event?.nativeEvent?.url) === surveyOrigin) onLoadError();
            }}
            onNavigationStateChange={nav => {
              canGoBackRef.current = !!nav?.canGoBack;
            }}
            onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
            injectedJavaScript={PULL_REFRESH_SCRIPT}
            setSupportMultipleWindows={false}
            domStorageEnabled
            javaScriptEnabled
            // style={styles.fill}
            // The WebView is not one of the body-colour wrappers: painted here so
            // no white shows before the page draws.
            style={[styles.fill, { backgroundColor: themeColors.body }]}
          />
        )}
        {status !== 'ready' && (
          // A ScrollView so the message and both buttons stay reachable at 2x text.
          <ScrollView style={local.cover} contentContainerStyle={styles.center}>
            {status === 'loading' ? (
              // <ActivityIndicator size="large" color={C.primary} />
              <ActivityIndicator size="large" color={themeColors.tertiary} />
            ) : (
              <>
                <Text style={styles.mutedText} testID={ids.message}>
                  {message}
                </Text>
                {/* {status !== 'unconfigured' && (
                  <Pressable
                    testID={ids.retry}
                    accessible={true}
                    accessibilityLabel={ids.retry}
                    accessibilityRole="button"
                    style={[styles.button, styles.singleButton]}
                    onPress={reload}>
                    <Text
                      style={styles.buttonText}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.5}>
                      {SURVEY_FORMS.RETRY}
                    </Text>
                  </Pressable>
                )} */}
                {/* Tenant button colours: header fill, tertiary while pressed. */}
                {status !== 'unconfigured' && (
                  <Pressable
                    testID={ids.retry}
                    accessible={true}
                    accessibilityLabel={ids.retry}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.button,
                      styles.singleButton,
                      { backgroundColor: buttonPaint(themeColors, pressed).fill },
                    ]}
                    onPress={reload}>
                    {({ pressed }) => {
                      const paint = buttonPaint(themeColors, pressed);
                      return (
                        <Surface color={paint.fill}>
                          <Text
                            style={[styles.buttonText, { color: paint.text }]}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.5}>
                            {SURVEY_FORMS.RETRY}
                          </Text>
                        </Surface>
                      );
                    }}
                  </Pressable>
                )}
                {/* <Pressable
                  testID={ids.close}
                  accessible={true}
                  accessibilityLabel={ids.close}
                  accessibilityRole="button"
                  style={[styles.button, styles.buttonSecondary, styles.singleButton]}
                  onPress={leave}>
                  <Text
                    style={[styles.buttonText, styles.buttonTextSecondary]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}>
                    {SURVEY_FORMS.CLOSE}
                  </Text>
                </Pressable> */}
                {/* Outlined on the body: border and label in the body's contrast colour. */}
                <Pressable
                  testID={ids.close}
                  accessible={true}
                  accessibilityLabel={ids.close}
                  accessibilityRole="button"
                  style={[
                    styles.button,
                    styles.buttonSecondary,
                    styles.singleButton,
                    { borderColor: themeColors.bodyText },
                  ]}
                  onPress={leave}>
                  <Text
                    style={[styles.buttonText, { color: themeColors.bodyText }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}>
                    {SURVEY_FORMS.CLOSE}
                  </Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFillObject, backgroundColor: C.screen },
  header: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    backgroundColor: Colors.white,
  },
  side: { width: HEADER_SIDE_WIDTH, flexShrink: 0, flexDirection: 'row', alignItems: 'center' },
  back: { width: HEADER_SIDE_WIDTH, alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, justifyContent: 'center', alignItems: 'center' },
  title: {
    fontSize: theme.fontSize.base,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  },
  borderLine: { width: '100%', height: 2, backgroundColor: Colors.blue7 },
});
