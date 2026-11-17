import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import RNFS from 'react-native-fs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../../theme';
import Colors from '../../../utils/Colors';
import Strings from '../../../utils/Strings';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
import { attachmentCachePath } from '../../../services/LocalDeviceStorage';
import ModalHeader from '../../../components/molecules/ModalHeader';

/*
 * Fetches a manual that the app's native downloader is refused (HTTP 403 etc.)
 * because the host sits behind a bot check such as Cloudflare's "Just a
 * moment..." page. The check needs a real browser engine, so the file is
 * fetched from inside a WebView on the manual's own site:
 *
 * 1. A blank page with the manual site's origin tries a same-origin fetch of
 *    the file. Hosts that only reject the native downloader pass here.
 * 2. Otherwise the WebView opens the manual URL, the bot check runs (the user
 *    completes it if it asks), and when it navigates on to the file that
 *    navigation is stopped and the file is fetched from the page instead. The
 *    WebView never loads the PDF itself: Android would hand it to the system
 *    DownloadManager instead of the app.
 * 3. The bytes come back to the app in base64 chunks, one per request so the
 *    bridge isn't flooded, and are saved at the path downloadAttachmentToCache
 *    uses, so the next open is served from the cache.
 */

// Multiple of 3 so every chunk is whole base64 without padding.
const CHUNK_BYTES = 786432;
const PHASE_TIMEOUT_MS = {
  connecting: 30000,
  // Long enough for a person to complete an interactive check.
  verifying: 120000,
  downloading: 60000,
  saving: 60000,
};

const stripQueryAndHash = url => String(url ?? '').split(/[?#]/)[0];
const originOf = url => (String(url ?? '').match(/^https?:\/\/[^/?#]+/i) || [''])[0];
const safeDecode = value => {
  try {
    return decodeURI(value);
  } catch {
    return value;
  }
};
const isSameDocument = (a, b) =>
  safeDecode(stripQueryAndHash(a)).toLowerCase() === safeDecode(stripQueryAndHash(b)).toLowerCase();
// Cloudflare's own challenge round-trips carry __cf_chl_* parameters.
const isChallengeRoundTrip = url => /[?&]__cf_chl_/i.test(String(url ?? ''));

const STUB_HTML = '<!doctype html><html><head><meta name="viewport" content="width=device-width"></head><body></body></html>';

const PROBE_SCRIPT = `(function(){
  var challenge = !!(window._cf_chl_opt ||
    document.querySelector('#challenge-form, #challenge-stage, #cf-challenge-running, script[src*="/cdn-cgi/challenge-platform/"]'));
  window.ReactNativeWebView.postMessage(JSON.stringify({ vtm: 1, t: 'probe', challenge: challenge }));
})(); true;`;

const buildFetchScript = url => `(function(){
  var post = function (m) { m.vtm = 1; window.ReactNativeWebView.postMessage(JSON.stringify(m)); };
  var CHUNK = ${CHUNK_BYTES};
  fetch(${JSON.stringify(url)}, { credentials: 'include' }).then(function (res) {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    var total = Number(res.headers.get('content-length')) || 0;
    if (!res.body || !res.body.getReader) {
      return res.arrayBuffer().then(function (b) { return new Uint8Array(b); });
    }
    var reader = res.body.getReader();
    var parts = [];
    var loaded = 0;
    var lastPost = 0;
    var pump = function () {
      return reader.read().then(function (r) {
        if (r.done) {
          var out = new Uint8Array(loaded);
          var offset = 0;
          for (var k = 0; k < parts.length; k++) { out.set(parts[k], offset); offset += parts[k].length; }
          return out;
        }
        parts.push(r.value);
        loaded += r.value.length;
        var now = Date.now();
        if (now - lastPost > 400) { lastPost = now; post({ t: 'progress', loaded: loaded, total: total }); }
        return pump();
      });
    };
    return pump();
  }).then(function (bytes) {
    var head = String.fromCharCode.apply(null, bytes.subarray(0, 1024));
    if (head.indexOf('%PDF-') < 0) throw new Error('Response is not a PDF');
    var n = Math.ceil(bytes.length / CHUNK);
    window.__vtmSendChunk = function (i) {
      if (i >= n) return;
      var slice = bytes.subarray(i * CHUNK, Math.min(bytes.length, (i + 1) * CHUNK));
      var bin = '';
      for (var j = 0; j < slice.length; j += 32768) {
        bin += String.fromCharCode.apply(null, slice.subarray(j, j + 32768));
      }
      post({ t: 'chunk', i: i, data: btoa(bin) });
      if (i === n - 1) window.__vtmSendChunk = null;
    };
    post({ t: 'ready', size: bytes.length, n: n });
  }).catch(function (e) {
    post({ t: 'failed', message: String((e && e.message) || e) });
  });
})(); true;`;

const formatMb = bytes => (bytes / (1024 * 1024)).toFixed(1);

const statusText = status => {
  switch (status.phase) {
    case 'verifying':
      return Strings.MANUAL_WEB_VERIFYING;
    case 'downloading':
      if (!status.loaded) return Strings.MANUAL_WEB_DOWNLOADING;
      return status.total > 0
        ? `${Strings.MANUAL_WEB_DOWNLOADING} ${formatMb(status.loaded)} of ${formatMb(status.total)} MB`
        : `${Strings.MANUAL_WEB_DOWNLOADING} ${formatMb(status.loaded)} MB`;
    case 'saving':
      return `${Strings.MANUAL_WEB_SAVING} ${Math.round((100 * status.done) / Math.max(1, status.n))}%`;
    default:
      return Strings.MANUAL_WEB_CONNECTING;
  }
};

const ManualWebFetcher = ({ url, fileName, title, onDone, onFailed, onCancel, onOpenInBrowser }) => {
  const insets = useSafeAreaInsets();
  const webRef = useRef(null);
  const [source, setSource] = useState(() => ({ html: STUB_HTML, baseUrl: `${originOf(url)}/` }));
  const [status, setStatus] = useState({ phase: 'connecting' });

  const phaseRef = useRef('connecting');
  // True while the WebView is still on the blank same-origin page.
  const onStubRef = useRef(true);
  const challengeSeenRef = useRef(false);
  const fetchStartedRef = useRef(false);
  const settledRef = useRef(false);
  const writeRef = useRef({ tempPath: null, n: 0, chain: Promise.resolve() });
  const watchdogRef = useRef(null);
  const callbacksRef = useRef({ onDone, onFailed });
  callbacksRef.current = { onDone, onFailed };

  const armWatchdog = phase => {
    clearTimeout(watchdogRef.current);
    watchdogRef.current = setTimeout(
      () => fail(new Error(`Manual download timed out (${phase})`)),
      PHASE_TIMEOUT_MS[phase],
    );
  };

  const setPhase = (phase, extra = {}) => {
    phaseRef.current = phase;
    setStatus({ phase, ...extra });
    armWatchdog(phase);
  };

  const discardTemp = () => {
    const { tempPath } = writeRef.current;
    if (tempPath) RNFS.unlink(tempPath).catch(() => {});
  };

  const fail = error => {
    if (settledRef.current) return;
    settledRef.current = true;
    clearTimeout(watchdogRef.current);
    discardTemp();
    callbacksRef.current.onFailed(error);
  };

  useEffect(() => {
    armWatchdog('connecting');
    return () => {
      clearTimeout(watchdogRef.current);
      // Cancelled or closed before the file was saved: drop the partial file
      // and ignore anything the WebView still sends.
      if (!settledRef.current) {
        settledRef.current = true;
        discardTemp();
      }
    };
    // Runs once per fetcher; the parent remounts it for another manual.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startInPageFetch = () => {
    if (fetchStartedRef.current || settledRef.current) return;
    fetchStartedRef.current = true;
    if (phaseRef.current !== 'connecting') setPhase('downloading');
    webRef.current?.injectJavaScript(buildFetchScript(url));
  };

  const requestChunk = i => {
    webRef.current?.injectJavaScript(`window.__vtmSendChunk && window.__vtmSendChunk(${i}); true;`);
  };

  const enqueue = task => {
    const w = writeRef.current;
    w.chain = w.chain.then(() => (settledRef.current ? undefined : task())).catch(fail);
  };

  const onReady = n =>
    enqueue(async () => {
      const finalPath = await attachmentCachePath(fileName);
      const tempPath = `${finalPath}.download`;
      await RNFS.unlink(tempPath).catch(() => {});
      writeRef.current.tempPath = tempPath;
      writeRef.current.finalPath = finalPath;
      writeRef.current.n = n;
      setPhase('saving', { done: 0, n });
      requestChunk(0);
    });

  const onChunk = (i, data) =>
    enqueue(async () => {
      const w = writeRef.current;
      await RNFS.appendFile(w.tempPath, data, 'base64');
      if (i + 1 < w.n) {
        setPhase('saving', { done: i + 1, n: w.n });
        requestChunk(i + 1);
        return;
      }
      await RNFS.unlink(w.finalPath).catch(() => {});
      await RNFS.moveFile(w.tempPath, w.finalPath);
      if (settledRef.current) return;
      settledRef.current = true;
      clearTimeout(watchdogRef.current);
      callbacksRef.current.onDone(w.finalPath);
    });

  const onMessage = event => {
    if (settledRef.current) return;
    let msg;
    try {
      msg = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (!msg?.vtm) return;
    switch (msg.t) {
      case 'probe':
        if (msg.challenge) {
          challengeSeenRef.current = true;
        } else {
          // Past the check (or there was none) and the page is a document we
          // can script: fetch the file from here.
          startInPageFetch();
        }
        break;
      case 'progress':
        setPhase('downloading', { loaded: msg.loaded, total: msg.total });
        break;
      case 'ready':
        onReady(msg.n);
        break;
      case 'chunk':
        onChunk(msg.i, msg.data);
        break;
      case 'failed':
        if (onStubRef.current) {
          // Refused from the blank page as well: open the manual URL so the
          // site's check can run.
          onStubRef.current = false;
          fetchStartedRef.current = false;
          setPhase('verifying');
          setSource({ uri: url });
        } else {
          fail(new Error(msg.message || 'Manual download failed'));
        }
        break;
      default:
        break;
    }
  };

  const onLoadEnd = () => {
    if (settledRef.current) return;
    if (onStubRef.current) {
      startInPageFetch();
    } else if (phaseRef.current === 'verifying') {
      webRef.current?.injectJavaScript(PROBE_SCRIPT);
    }
  };

  const onShouldStartLoadWithRequest = request => {
    if (request.isTopFrame === false) return true;
    // The check has passed and the site is moving on to the file itself. Stay
    // on this page (same origin, clearance cookie now set) and fetch it.
    if (challengeSeenRef.current && isSameDocument(request.url, url) && !isChallengeRoundTrip(request.url)) {
      startInPageFetch();
      return false;
    }
    return true;
  };

  const busy = status.phase !== 'verifying';

  return (
    <View
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      testID={equipment_test_ids.equipment_library_manual_web_modal}
    >
      {/* <View style={styles.header}> */}
        {/* {!!title && ( */}
          {/* <Text style={styles.title} numberOfLines={2}> */}
            {/* {title} */}
          {/* </Text> */}
        {/* )} */}
        {/* <View style={styles.statusRow}> */}
          {/* {busy && <ActivityIndicator size="small" color={Colors.blue7} style={styles.spinner} />} */}
          {/* {busy && <ActivityIndicator size="small" color={Colors.modalHeaderText} style={styles.spinner} />} */}
          {/* <Text */}
            {/* style={styles.statusText} */}
            {/* testID={equipment_test_ids.equipment_library_manual_web_status} */}
            {/* accessibilityLabel={equipment_test_ids.equipment_library_manual_web_status} */}
          {/* > */}
            {/* {statusText(status)} */}
          {/* </Text> */}
        {/* </View> */}
      {/* </View> */}
      <ModalHeader
        style={styles.modalHeaderBar}
        // Title plus the live status line (it keeps its testID), so a node.
        title={
          <View>
            {!!title && (
              <Text style={[styles.title, styles.modalHeaderText]} numberOfLines={2}>
                {title}
              </Text>
            )}
            <View style={styles.statusRow}>
              {busy && <ActivityIndicator size="small" color={Colors.modalHeaderText} style={styles.spinner} />}
              <Text
                style={[styles.statusText, styles.modalHeaderText]}
                testID={equipment_test_ids.equipment_library_manual_web_status}
                accessibilityLabel={equipment_test_ids.equipment_library_manual_web_status}
              >
                {statusText(status)}
              </Text>
            </View>
          </View>
        }
      />
      <WebView
        ref={webRef}
        source={source}
        originWhitelist={['*']}
        onMessage={onMessage}
        onLoadEnd={onLoadEnd}
        onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
        setSupportMultipleWindows={false}
        style={styles.webview}
        testID={equipment_test_ids.equipment_library_manual_web_view}
      />
      <View style={styles.footer}>
        <Pressable
          onPress={onOpenInBrowser}
          style={styles.footerButton}
          testID={equipment_test_ids.equipment_library_manual_web_browser}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={equipment_test_ids.equipment_library_manual_web_browser}
        >
          <Text style={styles.footerButtonText}>{Strings.MANUAL_WEB_OPEN_BROWSER}</Text>
        </Pressable>
        <Pressable
          onPress={onCancel}
          style={styles.footerButton}
          testID={equipment_test_ids.equipment_library_manual_web_cancel}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={equipment_test_ids.equipment_library_manual_web_cancel}
        >
          <Text style={styles.footerButtonText}>{Strings.MANUAL_WEB_CANCEL}</Text>
        </Pressable>
      </View>
    </View>
  );
};

/**
 * request: { url, fileName, title } while a manual is being fetched, else null.
 * onDone(localPath) once the PDF is saved; onFailed(error) if it can't be.
 */
const ManualWebDownloadModal = ({ request, onDone, onFailed, onCancel, onOpenInBrowser }) => (
  <Modal visible={!!request} animationType="slide" onRequestClose={onCancel}>
    {request ? (
      <ManualWebFetcher
        key={request.url}
        url={request.url}
        fileName={request.fileName}
        title={request.title}
        onDone={onDone}
        onFailed={onFailed}
        onCancel={onCancel}
        onOpenInBrowser={onOpenInBrowser}
      />
    ) : null}
  </Modal>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    paddingHorizontal: theme.spacing.base,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.gray5,
    // backgroundColor: Colors.modalHeaderBg,
  },
  modalHeaderBar: {
    paddingHorizontal: theme.spacing.base,
    paddingVertical: theme.spacing.sm,
    marginBottom: 0,
  },
  modalHeaderText: {
    color: Colors.modalHeaderText,
  },
  title: {
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
    // color: Colors.modalHeaderText,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  spinner: {
    marginRight: theme.spacing.sm,
  },
  statusText: {
    flex: 1,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray6,
    // color: Colors.modalHeaderText,
  },
  webview: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    paddingHorizontal: theme.spacing.base,
    paddingVertical: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.gray5,
  },
  footerButton: {
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.base,
  },
  footerButtonText: {
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.bold,
    color: Colors.blue7,
  },
});

export default ManualWebDownloadModal;
