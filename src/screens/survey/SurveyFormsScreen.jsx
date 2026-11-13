import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useFocusEffect } from '@react-navigation/native';
import KioskHeader from './components/KioskHeader';
import { KIOSK_COLORS as C, kioskStyles as styles } from './surveyKioskStyles';
import { SURVEY_FORMS } from './surveyKioskStrings';
import { useHasSurveyPackage } from './components/CustomerSurveyMenuItem';
import useIsConnected from '../../components/atoms/useIsConnected';
import Environment from '../../config/Environment';
import { getToken, useRolePermissionsStore } from '../../store/globalStore';
import { refreshAuthToken } from '../../services/AuthService';
import { survey_forms_test_ids as ids } from '../../utils/AutomationTestId';

const MESSAGE = {
  READY: 'VTW_SURVEY_READY',
  AUTH_EXPIRED: 'VTW_SURVEY_AUTH_EXPIRED',
  OVERLAY: 'VTW_SURVEY_OVERLAY',
};

const READY_TIMEOUT_MS = 20000;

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

  const surveyUrl = Environment.surveyUrl || '';
  const surveyOrigin = originOf(surveyUrl);
  const [status, setStatus] = useState(surveyUrl ? 'loading' : 'unconfigured');
  const [reloadKey, setReloadKey] = useState(0);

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
      initialRoute: { path: '/Survey' },
    };
    webViewRef.current?.injectJavaScript(
      `window.__ninepackSurveyReceiveAuth && window.__ninepackSurveyReceiveAuth(${JSON.stringify(payload)}); true;`,
    );
  }, []);

  useEffect(() => {
    if (status === 'ready') sendAuth();
  }, [settings, status, sendAuth]);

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
        default:
          break;
      }
    },
    [handleAuthExpired, sendAuth],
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
      <KioskHeader title={SURVEY_FORMS.TITLE} onClose={leave} closeTestID={ids.close} closeIcon="close" />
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
            setSupportMultipleWindows={false}
            domStorageEnabled
            javaScriptEnabled
            style={styles.fill}
          />
        )}
        {status !== 'ready' && (
          <View style={[styles.center, local.cover]}>
            {status === 'loading' ? (
              <ActivityIndicator size="large" color={C.primary} />
            ) : (
              <>
                <Text style={styles.mutedText} testID={ids.message}>
                  {message}
                </Text>
                {status !== 'unconfigured' && (
                  <Pressable
                    testID={ids.retry}
                    accessible={true}
                    accessibilityLabel={ids.retry}
                    accessibilityRole="button"
                    style={[styles.button, styles.singleButton]}
                    onPress={reload}>
                    <Text style={styles.buttonText}>{SURVEY_FORMS.RETRY}</Text>
                  </Pressable>
                )}
              </>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFillObject, backgroundColor: C.screen },
});
