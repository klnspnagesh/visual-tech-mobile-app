import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import {
  createPayPalOrder,
  capturePayPalOrder,
} from '../../../../services/PaymentGatewayService';
import { payments_test_ids } from '../../../../utils/AutomationTestId';
import DynamicButton from '../../../../components/DynamicButton';
import ModalHeader from '../../../../components/molecules/ModalHeader';

const formatUsd = n => `$ ${(Number(n) || 0).toFixed(2)}`;

// PayPal's own Buttons SDK only tells the buyer's approval to the page via a real popup window's
// window.opener/postMessage link. react-native-webview's onOpenWindow (RNCWebChromeClient.onCreateWindow)
// intercepts a window.open() call only to read its target URL and then blocks the navigation outright —
// there is no RN WebView path that preserves that opener relationship, on Android or iOS. So instead of
// rendering PayPal's JS SDK buttons (which mirrors visual-tech-web's paypal_buttons.js but can never
// receive onApprove here), mobile drives the same /Payments/paypal/orders create+capture endpoints the
// web buttons use, but opens PayPal's hosted approval page (checkoutnow, with the order id as its
// `token` query param) as a plain navigation in a modal WebView — no SDK, no popup.
//
// The hosted page also accepts a `fundingSource` param (the same value PayPal's own SDK posts to its
// internal UpdateClientConfig call when one of its branded buttons is tapped: "paypal", "venmo",
// "paylater", "card") that jumps the buyer straight into that flow instead of landing on the generic
// chooser — that's how we reproduce web's PayPal/Venmo/Pay Later/Card button row without the SDK widget.
const FUNDING_SOURCES = [
  {
    key: 'paypal',
    label: 'Pay with PayPal',
    testId: 'paypal_pay_button',
    style: 'paypal',
    icon: 'logo-paypal',
  },
  {
    key: 'venmo',
    label: 'Pay with Venmo',
    testId: 'paypal_venmo_button',
    style: 'venmo',
    icon: 'logo-venmo',
  },
  {
    key: 'paylater',
    label: 'Pay Later',
    testId: 'paypal_paylater_button',
    style: 'paypal',
    icon: 'time-outline',
  },
  {
    key: 'card',
    label: 'Debit or Credit Card',
    testId: 'paypal_card_button',
    style: 'card',
    icon: 'card-outline',
  },
];

// Matches each funding button's text color so the icon reads as part of the same brand mark.
const ICON_COLORS = {
  paypal: '#003087',
  venmo: Colors.white,
  card: Colors.white,
};

const approvalUrl = (orderId, environment, fundingSource) =>
  `https://www.${
    environment === 'sandbox' ? 'sandbox.' : ''
  }paypal.com/checkoutnow?token=${encodeURIComponent(
    orderId,
  )}&fundingSource=${encodeURIComponent(fundingSource)}`;

const startsWithUrl = (url, prefix) =>
  !!prefix && typeof url === 'string' && url.startsWith(prefix);

const isPayerReturnUrl = (url, orderId) =>
  typeof url === 'string' &&
  /^https?:\/\//i.test(url) &&
  !/^https?:\/\/([^/?#]+\.)?paypal\.com([/?#:]|$)/i.test(url) &&
  /[?&]PayerID=/.test(url) &&
  new RegExp(`[?&]token=${orderId}(&|#|$)`).test(url);

const PayPalButtonsPanel = ({
  clientId,
  environment,
  workOrderId,
  amount,
  blockedReason,
  onDone,
  itemId = payments_test_ids.paypal_buttons_webview,
}) => {
  const [state, setState] = useState('idle');
  const [message, setMessage] = useState('');
  const [order, setOrder] = useState(null);
  const webViewRef = useRef(null);
  const captureStartedRef = useRef(false);

  const webViewSource = useMemo(
    () =>
      order?.order_id
        ? { uri: approvalUrl(order.order_id, environment, order.fundingSource) }
        : null,
    [order?.order_id, order?.fundingSource, environment],
  );

  const start = async fundingSource => {
    console.log('[PayPalButtonsPanel] funding source tapped:', fundingSource);
    if (blockedReason) {
      setMessage(blockedReason);
      return;
    }
    setState('starting');
    setMessage('');
    captureStartedRef.current = false;
    const res = await createPayPalOrder({ workOrderId, amount });
    if (!res.ok || !res.data?.order_id) {
      setState('idle');
      setMessage(res.reason || 'Could not start PayPal checkout.');
      return;
    }
    const url = approvalUrl(res.data.order_id, environment, fundingSource);
    console.log('[PayPalButtonsPanel] approval webview url:', url);
    setOrder({ ...res.data, fundingSource });
    setState('approving');
  };

  const cancel = useCallback(() => {
    if (state === 'capturing') return;
    setState('idle');
    setOrder(null);
    setMessage('');
    captureStartedRef.current = false;
  }, [state]);

  const confirm = useCallback(
    async orderId => {
      if (!orderId || captureStartedRef.current) return;
      captureStartedRef.current = true;
      setState('capturing');
      setMessage('');
      const res = await capturePayPalOrder(orderId);
      if (!res.ok) {
        captureStartedRef.current = false;
        setState('failed');
        setMessage(res.reason || 'Could not complete the PayPal payment.');
        return;
      }
      setState('captured');
      setMessage('Payment captured.');
      onDone?.(res.data);
    },
    [onDone],
  );

  const handleRedirect = useCallback(
    url => {
      if (!order?.order_id) return false;
      if (startsWithUrl(url, order.return_url) || isPayerReturnUrl(url, order.order_id)) {
        confirm(order.order_id);
        return true;
      }
      if (startsWithUrl(url, order.cancel_url)) {
        cancel();
        return true;
      }
      return false;
    },
    [order?.order_id, order?.return_url, order?.cancel_url, confirm, cancel],
  );

  // When fundingSource=venmo, PayPal's hosted page hands the buyer off to the native Venmo app via
  // a non-http(s) URL (venmo://, or an Android app-link/intent) instead of a normal page navigation.
  // RN WebView has no app it can hand that off to by itself and silently drops the request, which
  // looks like "tapping Venmo does nothing" — so open those URLs through the OS instead of the WebView.
  const handleShouldStartLoad = useCallback(
    ({ url }) => {
      if (handleRedirect(url)) return false;
      if (/^https?:\/\//i.test(url)) return true;
      Linking.openURL(url).catch(() => {});
      return false;
    },
    [handleRedirect],
  );

  // Some PayPal checkout steps (e.g. the bank-account funding source's verification step) open
  // via window.open() rather than a normal navigation. react-native-webview drops that call by
  // default — the popup never appears and the calling page's JS waits on it forever, which looks
  // like checkout "just loading, not stopping". There's no popup window to give it here either, so
  // instead we navigate this same WebView to the popup's target URL and let the flow continue in
  // place; it still ends on PayPal's redirect carrying PayerID, which is what we watch for below.
  const handleOpenWindow = useCallback(({ nativeEvent }) => {
    const targetUrl = nativeEvent?.targetUrl;
    console.log('[PayPalButtonsPanel] onOpenWindow:', targetUrl);
    if (!targetUrl) return;
    webViewRef.current?.injectJavaScript(
      `window.location.href = ${JSON.stringify(targetUrl)}; true;`,
    );
  }, []);

  // Diagnostics only: surfaces whatever is actually stalling the "Review Order" step (a JS error
  // on PayPal's page, a blocked/failed network call, or a window.open() we aren't catching) in the
  // Metro/logcat console, since the WebView's own stuck spinner gives no visibility on its own.
  const handleWebViewMessage = useCallback(event => {
    console.log('[PayPalButtonsPanel][page]', event?.nativeEvent?.data);
  }, []);

  const consoleForwarderScript = `
    (function () {
      var post = function (tag, args) {
        try {
          window.ReactNativeWebView.postMessage(tag + ': ' + Array.prototype.map.call(args, function (a) {
            try { return typeof a === 'string' ? a : JSON.stringify(a); } catch (e) { return String(a); }
          }).join(' '));
        } catch (e) {}
      };
      ['log', 'warn', 'error'].forEach(function (level) {
        var orig = console[level];
        console[level] = function () {
          post('console.' + level, arguments);
          orig.apply(console, arguments);
        };
      });
      window.addEventListener('error', function (e) {
        post('window.onerror', [e.message, e.filename, e.lineno]);
      });
      window.addEventListener('unhandledrejection', function (e) {
        post('unhandledrejection', [e.reason && (e.reason.message || e.reason)]);
      });
      var origOpen = window.open;
      window.open = function () {
        post('window.open', arguments);
        return origOpen.apply(window, arguments);
      };
      true;
    })();
  `;

  // Once the buyer approves on PayPal's hosted page, it redirects the WebView to the order's
  // return URL with the buyer's PayerID appended (`...?token=<order id>&PayerID=<id>`) — the
  // same signal PayPal's own JS SDK reads to fire onApprove. handleShouldStartLoad normally
  // catches it first; this covers navigations that skip that hook.
  const handleNavigationStateChange = useCallback(
    navState => {
      handleRedirect(navState?.url);
    },
    [handleRedirect],
  );

  if (!clientId) return null;

  return (
    // Not an accessibility element: it wraps the funding buttons, which iOS automation would
    // otherwise not see.
    <View
      testID={itemId}
      accessible={false}
      accessibilityLabel={itemId}
      style={styles.container}
    >
      {state === 'idle' && (
        <View style={styles.fundingList}>
          <Text style={styles.statusText}>{`Pay ${formatUsd(amount)}`}</Text>
          {FUNDING_SOURCES.map(source => (
            <Pressable
              key={source.key}
              style={[styles.fundingBtn, styles[`fundingBtn_${source.style}`]]}
              onPress={() => start(source.key)}
              testID={payments_test_ids[source.testId]}
              accessible
              accessibilityLabel={payments_test_ids[source.testId]}
            >
              <Icon
                name={source.icon}
                size={theme.iconSize.sm}
                color={ICON_COLORS[source.style]}
                style={styles.fundingBtnIcon}
              />
              <Text
                style={[
                  styles.fundingBtnText,
                  styles[`fundingBtnText_${source.style}`],
                ]}
              >
                {source.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      {state === 'starting' && (
        <Text style={styles.statusText}>Starting checkout…</Text>
      )}
      {!!message && state !== 'failed' && (
        <Text
          style={
            state === 'idle' || state === 'approving'
              ? styles.errorText
              : styles.statusText
          }
          testID={`${itemId}_message`}
        >
          {message}
        </Text>
      )}

      <Modal
        visible={
          state === 'approving' ||
          state === 'capturing' ||
          state === 'failed' ||
          state === 'captured'
        }
        transparent
        animationType="slide"
        onRequestClose={cancel}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {/* <View style={styles.modalHeader}> */}
              {/* <Text */}
                {/* style={styles.modalTitle} */}
                {/* numberOfLines={1} */}
                {/* adjustsFontSizeToFit */}
                {/* minimumFontScale={0.5} */}
              {/* > */}
                {/* PayPal Checkout */}
              {/* </Text> */}
              {/* <Pressable */}
                {/* onPress={cancel} */}
                {/* disabled={state === 'capturing'} */}
                {/* hitSlop={8} */}
                {/* testID={payments_test_ids.paypal_cancel_button} */}
                {/* accessible */}
                {/* accessibilityLabel={payments_test_ids.paypal_cancel_button} */}
              {/* > */}
                {/* <Icon */}
                  {/* name="close" */}
                  {/* size={theme.iconSize.base} */}
                  {/* color={Colors.black3} */}
                  {/* // color={Colors.modalHeaderText} */}
                {/* /> */}
              {/* </Pressable> */}
            {/* </View> */}
            <ModalHeader
              radius={16}
              style={styles.modalHeaderBar}
              title={
                <Text
                  style={[styles.modalTitle, styles.modalHeaderText]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.5}
                >
                  PayPal Checkout
                </Text>
              }
              onClose={cancel}
              closeDisabled={state === 'capturing'}
              closeTestID={payments_test_ids.paypal_cancel_button}
              closeIcon={
                <Icon
                  name="close"
                  size={theme.iconSize.base}
                  color={Colors.modalHeaderText}
                />
              }
            />
            {webViewSource && (
              <WebView
                ref={webViewRef}
                source={webViewSource}
                style={styles.webview}
                setSupportMultipleWindows
                javaScriptCanOpenWindowsAutomatically
                onOpenWindow={handleOpenWindow}
                injectedJavaScriptBeforeContentLoaded={consoleForwarderScript}
                onLoadEnd={e =>
                  console.log(
                    '[PayPalButtonsPanel] onLoadEnd:',
                    e?.nativeEvent?.url,
                  )
                }
                onMessage={handleWebViewMessage}
                onError={e =>
                  console.log('[PayPalButtonsPanel] onError:', e?.nativeEvent)
                }
                onHttpError={e =>
                  console.log(
                    '[PayPalButtonsPanel] onHttpError:',
                    e?.nativeEvent,
                  )
                }
                onLoadStart={e =>
                  console.log(
                    '[PayPalButtonsPanel] onLoadStart:',
                    e?.nativeEvent?.url,
                  )
                }
                // PayPal's hosted login page checks for a real mobile browser before it will start a
                // session — Android's default WebView user agent carries a "; wv)" marker that flags it
                // as an embedded WebView and gets the login blocked. A normal mobile Safari/Chrome UA
                // avoids that, and the storage/cookie flags let the session set during login actually
                // persist through to approval.
                userAgent="Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"
                domStorageEnabled
                thirdPartyCookiesEnabled
                sharedCookiesEnabled
                onShouldStartLoadWithRequest={handleShouldStartLoad}
                onNavigationStateChange={handleNavigationStateChange}
              />
            )}
            {state === 'capturing' && (
              <View style={[styles.modalFooter, styles.capturingRow]}>
                <ActivityIndicator size="small" color={Colors.black3} />
                <Text
                  style={styles.footerHint}
                  testID={payments_test_ids.paypal_capturing_status}
                  accessibilityLabel={payments_test_ids.paypal_capturing_status}
                >
                  Confirming payment…
                </Text>
              </View>
            )}
            {state === 'failed' && (
              <View style={styles.modalFooter}>
                <Text
                  style={styles.errorText}
                  testID={`${itemId}_message`}
                  accessibilityLabel={`${itemId}_message`}
                >
                  {message}
                </Text>
                <DynamicButton
                  title="Retry"
                  onPress={() => confirm(order?.order_id)}
                  disabled={!order?.order_id}
                  testID={payments_test_ids.paypal_retry_capture_button}
                  style={styles.confirmBtn}
                />
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default PayPalButtonsPanel;

// PayPal's own buttons use these fixed brand colors (yellow/blue/black) regardless of the app's own
// theme — the same way the real PayPal/Venmo logos elsewhere in this app aren't tinted to match light
// or dark mode, since they're a third party's brand mark, not this app's UI.
const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  fundingList: {
    gap: 8,
  },
  fundingBtn: {
    minHeight: theme.control.height.md,
    borderRadius: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
    // Room for the label to wrap inside the pill at a large text size.
    paddingHorizontal: 12,
  },
  fundingBtnIcon: {
    flexShrink: 0,
    marginRight: 8,
  },
  fundingBtn_paypal: {
    backgroundColor: '#FFC439',
  },
  fundingBtn_venmo: {
    backgroundColor: '#3D95CE',
  },
  fundingBtn_card: {
    backgroundColor: '#2C2E2F',
  },
  fundingBtnText: {
    flexShrink: 1,
    textAlign: 'center',
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    letterSpacing: theme.letterSpacing.wider,
  },
  fundingBtnText_paypal: {
    color: '#003087',
  },
  fundingBtnText_venmo: {
    color: Colors.white,
  },
  fundingBtnText_card: {
    color: Colors.white,
  },
  statusText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  errorText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.red ?? '#d32f2f',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    height: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  modalHeaderBar: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 0,
  },
  modalHeaderText: {
    color: Colors.modalHeaderText,
  },
  modalTitle: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
  },
  webview: {
    flex: 1,
  },
  modalFooter: {
    padding: 14,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.gray5,
  },
  capturingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerHint: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.gray6,
  },
  confirmBtn: {
    width: '100%',
  },
});
