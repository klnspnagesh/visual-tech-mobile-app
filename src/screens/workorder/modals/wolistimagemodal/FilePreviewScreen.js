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
import FileViewer from 'react-native-file-viewer';
import Share from 'react-native-share';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialIcon from 'react-native-vector-icons/MaterialIcons';
import { Buffer } from 'buffer';
import { extract } from 'letterparser';
import MsgReader from '@kenjiuno/msgreader';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import { scaleIconBox } from '../../../../utils/Values';
import { useFontSize } from '../../../../components/FontSizeContext';
import { decodeText, detectTextFormat, toPreviewLines } from '../../../../components/molecules/ThumbnailReaders/textPreview';
import { file_preview_test_ids } from '../../../../utils/AutomationTestId';
import { showGlobalToast } from '../../../../utils/GlobalToast';
import Strings from '../../../../utils/Strings';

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
  const format = detectTextFormat({ filename: fileName }, fileType);
  // Contact cards and calendar invites show their fields, not raw vCard /
  // iCalendar text; HTML renders.
  if (format === 'vcf' || format === 'ics' || format === 'html') return format;
  return 'text';
};

// MIME type each preview kind is shared as.
const SHARE_TYPES = {
  eml: 'message/rfc822',
  msg: 'application/vnd.ms-outlook',
  rtf: 'application/rtf',
  html: 'text/html',
  vcf: 'text/vcard',
  ics: 'text/calendar',
};

const readTextFile = path =>
  RNFS.readFile(path, 'utf8').catch(async () => decodeText(await RNFS.readFile(path, 'ascii')));

const tempExtension = (fileName, kind) => {
  const match = /\.([a-z0-9]{1,8})$/i.exec(String(fileName || '').split('?')[0]);
  if (match) return match[1].toLowerCase();
  return kind === 'text' ? 'txt' : kind;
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
  // The file on the device, kept while the screen is open so "open in
  // another app" can hand it over.
  const [localFile, setLocalFile] = useState(null);

  const kind = getFileKind(fileType, fileName);
  const isMail = kind === 'msg' || kind === 'eml';

  useEffect(() => {
    let cancelled = false;
    let tempCopy = null;

    const load = async () => {
      let localPath;
      try {
        if (!fileUrl) throw new Error('No file url provided');

        if (isLocalFileUrl(fileUrl)) {
          // Already on-device — read it in place, never delete the caller's file.
          localPath = fileUrl.startsWith('file://') ? fileUrl.slice('file://'.length) : fileUrl;
        } else {
          localPath = `${RNFS.CachesDirectoryPath}/file_preview_${Date.now()}.${tempExtension(fileName, kind)}`;
          tempCopy = localPath;
          await RNFS.downloadFile({ fromUrl: fileUrl, toFile: localPath }).promise;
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
          const raw = await readTextFile(localPath);
          const mail = extract(raw);
          parsed = {
            subject: mail?.subject || fileName,
            from: formatMailbox(mail?.from),
            to: formatMailboxList(mail?.to),
            date: '',
            html: mail?.html,
            text: mail?.text,
          };
        } else if (kind === 'html') {
          parsed = { html: await readTextFile(localPath) };
        } else if (kind === 'vcf' || kind === 'ics') {
          const raw = await readTextFile(localPath);
          parsed = { text: (toPreviewLines(raw, 200, kind) || []).join('\n') };
        } else {
          const raw = await readTextFile(localPath);
          parsed = { text: kind === 'rtf' ? rtfToPlainText(raw) : raw };
        }

        if (!cancelled) {
          setContent(parsed);
          setLocalFile(localPath);
        }
      } catch (err) {
        if (!cancelled) setError(isMail ? 'Unable to preview this email.' : 'Unable to preview this file.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
      // A downloaded copy lives only as long as the screen; a file already on
      // the device belongs to the caller and is never deleted.
      if (tempCopy) RNFS.unlink(tempCopy).catch(() => {});
    };
  }, [fileUrl, fileType, fileName]);

  // The two hand-offs, matching the PDF viewer's share:
  //  - Share sends the file itself (mail, Teams, Drive, Quick Share...).
  //  - Open shows the file in whichever app registers to view its type:
  //    Contacts for a .vcf, Calendar for an .ics, a mail app for .eml when one
  //    offers a viewer. Gmail's .eml viewer is not exported to other apps, so
  //    on a phone with only Gmail an email opens in the browser instead.
  const shareFile = async () => {
    try {
      // react-native-share can only hand over files in the cache (or
      // Download/); cached attachments live in external app storage, so share
      // a cache copy that keeps the attachment's own name.
      const name = (fileName || `file.${kind === 'text' ? 'txt' : kind}`).replace(/[\\/:*?"<>|]/g, '_');
      const shareCopy = `${RNFS.CachesDirectoryPath}/${name}`;
      if (shareCopy !== localFile) {
        await RNFS.unlink(shareCopy).catch(() => {});
        await RNFS.copyFile(localFile.replace(/^file:\/\//, ''), shareCopy);
      }
      await Share.open({
        url: `file://${shareCopy}`,
        type: SHARE_TYPES[kind] || fileType || 'text/plain',
        filename: name,
        failOnCancel: false,
      });
    } catch (err) {
      showGlobalToast(Strings.NO_APP_TO_OPEN_FILE_MSG);
    }
  };

  const openWithAnotherApp = () => {
    FileViewer.open(localFile, { showOpenWithDialog: true, showAppsSuggestions: true }).catch(() =>
      showGlobalToast(Strings.NO_APP_TO_OPEN_FILE_MSG),
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={12}
          testID={file_preview_test_ids.file_preview_back_button}
          accessible={true}
          accessibilityLabel={file_preview_test_ids.file_preview_back_button}>
          <Image source={BACK_ICON} style={styles.backIcon(iconSize)} />
        </Pressable>
        <Text
          testID={file_preview_test_ids.file_preview_title}
          accessible={true}
          accessibilityLabel={file_preview_test_ids.file_preview_title}
          style={styles.headerTitle(fontSize)}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}>
          {fileName || (isMail ? 'Email' : 'Document')}
        </Text>
        {localFile && !error ? (
          <View style={styles.headerActions}>
            {/* Glyph sizes stay plain numbers: vector icons are already scaled
                by the Text wrapper, and scaleIconBox here scaled them twice. */}
            <Pressable
              onPress={shareFile}
              hitSlop={8}
              testID={file_preview_test_ids.file_preview_share_button}
              accessible={true}
              accessibilityLabel={file_preview_test_ids.file_preview_share_button}>
              {/* The PDF viewer's share glyph and colour (Material "share", black in its light theme). */}
              <MaterialIcon name="share" size={theme.iconSize.px25} color={Colors.black} />
            </Pressable>
            <Pressable
              onPress={openWithAnotherApp}
              hitSlop={8}
              testID={file_preview_test_ids.file_preview_open_with_button}
              accessible={true}
              accessibilityLabel={file_preview_test_ids.file_preview_open_with_button}>
              <Icon name="open-outline" size={theme.iconSize.px25} color={Colors.black} />
            </Pressable>
          </View>
        ) : (
          <View style={styles.backIcon(iconSize)} />
        )}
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
              {!!content?.subject && (
                <Text
                  testID={file_preview_test_ids.file_preview_subject_title}
                  accessible={true}
                  accessibilityLabel={file_preview_test_ids.file_preview_subject_title}
                  style={styles.subject(fontSize)}>
                  {content.subject}
                </Text>
              )}
              {!!content?.from && <Text style={styles.metaLine(fontSize)}>From: {content.from}</Text>}
              {!!content?.to && <Text style={styles.metaLine(fontSize)}>To: {content.to}</Text>}
              {!!content?.date && <Text style={styles.metaLine(fontSize)}>Date: {content.date}</Text>}
            </ScrollView>
          )}
          <View style={styles.bodyContainer} testID={file_preview_test_ids.file_preview_body_view}>
            {content?.html ? (
              <WebView
                // Attachment HTML is untrusted: show it, never run its scripts.
                javaScriptEnabled={false}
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
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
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
