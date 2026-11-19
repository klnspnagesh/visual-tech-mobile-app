import React, { useEffect, useMemo, useRef, useState } from 'react';
// import { View, Text, StyleSheet, Modal, Pressable } from 'react-native';
import { View, Text, StyleSheet, Modal } from 'react-native';
import { WebView } from 'react-native-webview';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import DynamicButton from '../../../../components/DynamicButton';
import {
  createPayraCheckout,
  expirePayraCheckout,
  getPayraCheckout,
} from '../../../../services/PaymentGatewayService';
import { payments_test_ids } from '../../../../utils/AutomationTestId';
import ModalHeader from '../../../../components/molecules/ModalHeader';

const POLL_MS = 3000;
const PAID = ['succeeded', 'processing'];

const formatUsd = amount => `$ ${(Number(amount) || 0).toFixed(2)}`;

// Payra hosted checkout. Web opens it in a new browser tab and polls the session; mobile keeps the
// technician in the app by opening it in a WebView modal instead, but polls the same way (the
// WebView's own navigation isn't inspected — completion is driven entirely by the session status),
// mirroring visual-tech-web's payra_checkout.js.
const PayraCheckoutPanel = ({
  workOrderId,
  amount,
  blockedReason,
  onDone,
  itemId = payments_test_ids.payra_checkout_webview,
}) => {
  const [state, setState] = useState('idle');
  const [message, setMessage] = useState('');
  const [session, setSession] = useState(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  // Memoized so the WebView's `source` keeps a stable identity across polling re-renders — an inline
  // `{ uri: session.url }` literal would construct a new object every render and cause the WebView to
  // reload the hosted checkout page repeatedly (same reload-loop bug fixed in PayPalButtonsPanel).
  const webViewSource = useMemo(() => (session?.url ? { uri: session.url } : null), [session?.url]);

  useEffect(() => {
    if (state !== 'waiting' || !session?.session_id) return undefined;
    let cancelled = false;
    let timer = null;
    const poll = async () => {
      const res = await getPayraCheckout(session.session_id);
      if (cancelled) return;
      const data = res.ok ? res.data : null;
      if (data?.status === 'complete' && PAID.includes(data.payment_status)) {
        setState('paid');
        setMessage(`Paid (${data.payment_id ?? ''}).`);
        onDoneRef.current?.(data);
        return;
      }
      if (data?.status === 'complete') {
        setState('idle');
        setSession(null);
        setMessage(`Payment failed${data.failure ? `: ${data.failure}` : '.'}`);
        return;
      }
      if (data?.status === 'expired') {
        setState('idle');
        setSession(null);
        setMessage('This checkout link has expired. Try again.');
        return;
      }
      timer = setTimeout(poll, POLL_MS);
    };
    timer = setTimeout(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state, session?.session_id]);

  const start = async () => {
    if (blockedReason) {
      setMessage(blockedReason);
      return;
    }
    setState('starting');
    setMessage('');
    const res = await createPayraCheckout({ workOrderId, amount, returnUrl: 'https://vtmapp.app/payment-complete' });
    if (!res.ok || !res.data?.url) {
      setState('idle');
      setMessage(res.reason || 'Payra is not configured for this account.');
      return;
    }
    setSession(res.data);
    setState('waiting');
  };

  const cancel = async () => {
    const id = session?.session_id;
    setState('idle');
    setSession(null);
    setMessage('');
    if (id) await expirePayraCheckout(id);
  };

  return (
    // Not an accessibility element: it wraps the Pay button, which iOS automation would otherwise
    // not see.
    <View testID={itemId} accessible={false} accessibilityLabel={itemId} style={styles.container}>
      {state === 'idle' && (
        <DynamicButton
          title={`Pay ${formatUsd(amount)}`}
          onPress={start}
          testID={payments_test_ids.payra_pay_button}
        />
      )}
      {state === 'starting' && <Text style={styles.statusText}>Starting checkout…</Text>}
      {!!message && (
        <Text
          style={state === 'idle' ? styles.errorText : styles.statusText}
          testID={`${itemId}_message`}
        >
          {message}
        </Text>
      )}

      <Modal
        visible={state === 'waiting' || state === 'paid'}
        transparent
        animationType="slide"
        onRequestClose={cancel}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <ModalHeader
              title={
                <Text
                  style={[styles.modalTitle, styles.modalHeaderTitle]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.5}
                >
                  Payra Checkout
                </Text>
              }
              onClose={cancel}
              closeTestID={payments_test_ids.payra_cancel_button}
              closeIcon={<Icon name="close" size={theme.iconSize.base} color={Colors.modalHeaderText} />}
              radius={16}
              style={styles.modalHeaderBar}
            />
            {/* <View style={styles.modalHeader}> */}
              {/* <Text style={styles.modalTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}> */}
                {/* Payra Checkout */}
              {/* </Text> */}
              {/* <Pressable */}
                {/* onPress={cancel} */}
                {/* hitSlop={8} */}
                {/* testID={payments_test_ids.payra_cancel_button} */}
                {/* accessible */}
                {/* accessibilityLabel={payments_test_ids.payra_cancel_button} */}
              {/* > */}
                {/* <Icon name="close" size={theme.iconSize.base} color={Colors.black3} /> */}
                {/* <Icon name="close" size={theme.iconSize.base} color={Colors.modalHeaderText} /> */}
              {/* </Pressable> */}
            {/* </View> */}
            {webViewSource && (
              <WebView source={webViewSource} style={styles.webview} />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default PayraCheckoutPanel;

const styles = StyleSheet.create({
  container: {
    gap: 8,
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
    height: '85%',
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
  // ModalHeader overrides: the WebView sits directly under the bar, and the
  // title node keeps its auto-fit props, so it takes the header text colour here.
  modalHeaderBar: {
    marginBottom: 0,
  },
  modalHeaderTitle: {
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
});
