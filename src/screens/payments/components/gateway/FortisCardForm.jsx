import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import { getPaymentConfig } from '../../../../services/PaymentGatewayService';
import { payments_test_ids } from '../../../../utils/AutomationTestId';

// Fortis Elements is a browser JS SDK (iframe-based tokenization) with no React Native SDK, so it is
// hosted in a WebView running the same Commerce.elements script web uses, bridged back to RN via
// postMessage. Mirrors visual-tech-web's fortis_card_form.js: load the gateway config, start an
// intention for a client token, mount the script, then wait for its ready/done/error events.
const buildHtml = (scriptUrl, clientToken, environment) => `<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
    <style>
      html, body { margin: 0; padding: 8px; background: transparent; font-family: -apple-system, Roboto, sans-serif; }
      #fortis-card { min-height: 1px; }
    </style>
  </head>
  <body>
    <div id="fortis-card"></div>
    <script src="${scriptUrl}"></script>
    <script>
      (function () {
        function post(type, payload) {
          try { window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, payload: payload })); } catch (e) {}
        }
        try {
          var elements = new window.Commerce.elements(${JSON.stringify(clientToken)});
          elements.on('ready', function () { post('ready'); });
          elements.on('done', function (result) { post('done', result); });
          elements.on('error', function (event) {
            post('error', (event && (event.message || (event.data && event.data.message))) || 'The card was not accepted.');
          });
          elements.create({
            container: '#fortis-card',
            environment: ${JSON.stringify(environment)},
            showSubmitButton: true,
            showReceipt: false,
            language: 'en-us',
            defaultCountry: 'US',
          });
        } catch (e) {
          post('error', e && e.message ? e.message : 'Could not start the card form.');
        }
      })();
    </script>
  </body>
</html>`;

const FortisCardForm = ({
  provider,
  loadIntention,
  onDone,
  onError,
  itemId = payments_test_ids.fortis_card_webview,
}) => {
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [html, setHtml] = useState(null);
  const handlers = useRef({ onDone, onError });
  handlers.current = { onDone, onError };

  useEffect(() => {
    let cancelled = false;
    const fail = reason => {
      if (cancelled) return;
      setStatus('error');
      setMessage(reason);
      handlers.current.onError?.(reason);
    };

    (async () => {
      const config = await getPaymentConfig(provider);
      if (cancelled) return;
      if (!config.ok) return fail(config.reason);
      if (!config.data?.configured || !config.data?.elements_script_url)
        return fail(config.data?.message || 'Card payments are not set up for this account.');

      const intention = await loadIntention();
      if (cancelled) return;
      const clientToken = intention?.data?.client_token;
      if (!intention?.ok || !clientToken) return fail(intention?.reason || 'Could not start the card form.');

      setHtml(buildHtml(config.data.elements_script_url, clientToken, config.data.environment));
    })();

    return () => {
      cancelled = true;
    };
  }, [loadIntention, provider]);

  const handleMessage = event => {
    let parsed;
    try {
      parsed = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (parsed.type === 'ready') {
      setStatus('ready');
    } else if (parsed.type === 'done') {
      handlers.current.onDone?.(parsed.payload);
    } else if (parsed.type === 'error') {
      setStatus('error');
      setMessage(parsed.payload || 'The card was not accepted.');
      handlers.current.onError?.(parsed.payload);
    }
  };

  return (
    // Not an accessibility element: it wraps the card form WebView, which iOS automation would
    // otherwise see as one opaque element.
    <View testID={itemId} accessible={false} accessibilityLabel={itemId} style={styles.container}>
      {status === 'loading' && (
        <ActivityIndicator style={styles.loader} size="small" color={Colors.blue7} />
      )}
      {status === 'error' && (
        <Text
          style={styles.errorText}
          testID={`${itemId}_error`}
          accessible
          accessibilityLabel={`${itemId}_error`}
        >
          {message}
        </Text>
      )}
      {html && status !== 'error' && (
        <WebView
          source={{ html }}
          onMessage={handleMessage}
          style={styles.webview}
          scrollEnabled={false}
          originWhitelist={['*']}
        />
      )}
    </View>
  );
};

export default FortisCardForm;

const styles = StyleSheet.create({
  container: {
    minHeight: 220,
  },
  loader: {
    paddingVertical: 24,
  },
  webview: {
    minHeight: 220,
    backgroundColor: 'transparent',
  },
  errorText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.red ?? '#d32f2f',
    paddingVertical: 8,
  },
});
