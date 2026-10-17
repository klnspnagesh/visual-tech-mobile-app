import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Image,
  ActivityIndicator,
} from 'react-native';
import { WebView } from 'react-native-webview';
import RNFS from 'react-native-fs';
import { Buffer } from 'buffer';
import { extract } from 'letterparser';
import MsgReader from '@kenjiuno/msgreader';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import { scaleIconBox } from '../../../../utils/Values';
import { useFontSize } from '../../../../components/FontSizeContext';

const BACK_ICON = require('../../../../assets/Images/Backimg.png');

// Neither platform has a native viewer for .eml/.msg/.rtf (and the system
// browser only downloads raw email content instead of rendering it), and
// .txt deserves an in-app view too — this screen handles all four kinds
// instead of handing off to the native FileViewer.
const getFileKind = (fileType, fileName) => {
  const ft = (fileType || '').toLowerCase();
  const name = (fileName || '').toLowerCase();
  if (ft.includes('msg') || ft.includes('outlook') || name.endsWith('.msg')) return 'msg';
  if (ft.includes('rfc822') || name.endsWith('.eml')) return 'eml';
  if (ft.includes('rtf') || name.endsWith('.rtf')) return 'rtf';
  return 'text';
};

const isLocalFileUrl = (u) => typeof u === 'string' && (u.startsWith('/') || u.startsWith('file://'));

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const wrapHtml = (bodyHtml) => `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font-family: -apple-system, Roboto, sans-serif; font-size: 15px; padding: 12px; word-wrap: break-word; }
      img { max-width: 100%; height: auto; }
    </style>
  </head>
  <body>${bodyHtml}</body>
</html>`;

const formatMailbox = (mailbox) => mailbox?.name || mailbox?.address || '';
const formatMailboxList = (mailboxes) =>
  (mailboxes || []).map(formatMailbox).filter(Boolean).join(', ');

// .msg recipients only carry a display name; the fallback fields cover the
// couple of shapes @kenjiuno/msgreader has used for the resolved address.
const formatMsgRecipients = (recipients) =>
  (recipients || [])
    .map(r => r?.name || r?.smtpAddress || r?.email)
    .filter(Boolean)
    .join(', ');

// Strips RTF control words/groups down to readable plain text — good enough
// for a preview, no need to pull in a full RTF renderer for this.
const rtfToPlainText = (rtf) => {
  return rtf
    .replace(/\\par[d]?\b/g, '\n')
    .replace(/\\tab\b/g, '\t')
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\{\\\*[^{}]*\}/g, '')
    .replace(/\\[a-zA-Z]+-?\d*[ ]?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const FilePreviewScreen = ({ route, navigation }) => {
  const { fileUrl, fileName, fileType } = route?.params || {};
  const { fontSize, iconSize } = useFontSize();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [content, setContent] = useState(null);

  const kind = getFileKind(fileType, fileName);
  const isMail = kind === 'msg' || kind === 'eml';

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      let localPath;
      let isTempCopy = false;
      try {
        if (!fileUrl) throw new Error('No file url provided');

        if (isLocalFileUrl(fileUrl)) {
          // Already on-device — read it in place, never delete the caller's file.
          localPath = fileUrl.startsWith('file://') ? fileUrl.slice('file://'.length) : fileUrl;
        } else {
          localPath = `${RNFS.CachesDirectoryPath}/file_preview_${Date.now()}.${kind === 'text' ? 'txt' : kind}`;
          await RNFS.downloadFile({ fromUrl: fileUrl, toFile: localPath }).promise;
          isTempCopy = true;
        }

        let parsed;
        if (kind === 'msg') {
          const base64 = await RNFS.readFile(localPath, 'base64');
          const bytes = Buffer.from(base64, 'base64');
          const data = new MsgReader(bytes).getFileData();
          parsed = {
            subject: data?.subject || fileName,
            from: data?.senderName || '',
            to: formatMsgRecipients(data?.recipients),
            date: data?.messageDeliveryTime ? String(data.messageDeliveryTime) : '',
            html: data?.bodyHtml,
            text: data?.body,
          };
        } else if (kind === 'eml') {
          const raw = await RNFS.readFile(localPath, 'utf8');
          const mail = extract(raw);
          parsed = {
            subject: mail?.subject || fileName,
            from: formatMailbox(mail?.from),
            to: formatMailboxList(mail?.to),
            date: '',
            html: mail?.html,
            text: mail?.text,
          };
        } else {
          const raw = await RNFS.readFile(localPath, 'utf8');
          parsed = { text: kind === 'rtf' ? rtfToPlainText(raw) : raw };
        }

        if (!cancelled) setContent(parsed);
      } catch (err) {
        if (!cancelled) setError(isMail ? 'Unable to preview this email.' : 'Unable to preview this file.');
      } finally {
        if (!cancelled) setLoading(false);
        if (isTempCopy && localPath) RNFS.unlink(localPath).catch(() => {});
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [fileUrl, fileType, fileName]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Image source={BACK_ICON} style={styles.backIcon(iconSize)} />
        </Pressable>
        <Text
          style={styles.headerTitle(fontSize)}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}>
          {fileName || (isMail ? 'Email' : 'Document')}
        </Text>
        <View style={styles.backIcon(iconSize)} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.blue7} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <>
          {isMail && (
            // Capped so a long recipient list at a large text size leaves room
            // for the body below.
            <ScrollView style={styles.metaScroll} contentContainerStyle={styles.metaBlock}>
              {!!content?.subject && <Text style={styles.subject(fontSize)}>{content.subject}</Text>}
              {!!content?.from && <Text style={styles.metaLine(fontSize)}>From: {content.from}</Text>}
              {!!content?.to && <Text style={styles.metaLine(fontSize)}>To: {content.to}</Text>}
              {!!content?.date && <Text style={styles.metaLine(fontSize)}>Date: {content.date}</Text>}
            </ScrollView>
          )}
          <View style={styles.bodyContainer}>
            {content?.html ? (
              <WebView
                originWhitelist={['*']}
                source={{ html: wrapHtml(content.html) }}
                style={styles.webview}
              />
            ) : (
              <ScrollView style={styles.webview} contentContainerStyle={styles.plainTextPadding}>
                <Text style={styles.bodyText(fontSize)}>
                  {content?.text || 'No content available.'}
                </Text>
              </ScrollView>
            )}
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#f8f8f8',
  },
  backIcon: iconSize => ({
    width: scaleIconBox(theme.iconSize.px25),
    height: scaleIconBox(theme.iconSize.px25),
  }),
  headerTitle: fontSize => ({
    flex: 1,
    textAlign: 'center',
    color: Colors.black3,
    fontSize: theme.fontSize.px19,
    fontFamily: theme.fontFamily.bold,
  }),
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  errorText: { color: Colors.red, fontSize: theme.fontSize.md, textAlign: 'center' },
  metaScroll: {
    flexGrow: 0,
    maxHeight: '40%',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  metaBlock: {
    padding: 12,
  },
  subject: fontSize => ({
    fontSize: theme.fontSize.px19,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    marginBottom: 6,
  }),
  metaLine: fontSize => ({
    fontSize: theme.fontSize.lg,
    color: Colors.black2,
    marginTop: 2,
  }),
  bodyContainer: { flex: 1 },
  webview: { flex: 1 },
  plainTextPadding: { padding: 12 },
  bodyText: fontSize => ({
    fontSize: theme.fontSize.lg,
    color: Colors.black3,
  }),
});

export default FilePreviewScreen;
