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
import { FontsFamily, FontsValues, IconSizes, increaseFontSize, increaseIconSize } from '../../../../utils/Values';
import { useFontSize } from '../../../../components/FontSizeContext';

const BACK_ICON = require('../../../../assets/Images/Backimg.png');

const isMsgFile = (fileType, fileName) => {
  const ft = (fileType || '').toLowerCase();
  const name = (fileName || '').toLowerCase();
  return ft.includes('msg') || ft.includes('outlook') || name.endsWith('.msg');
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

const EmailPreviewScreen = ({ route, navigation }) => {
  const { fileUrl, fileName, fileType } = route?.params || {};
  const { fontSize, iconSize } = useFontSize();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mail, setMail] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      let localPath;
      let isTempCopy = false;
      try {
        if (!fileUrl) throw new Error('No file url provided');

        const msg = isMsgFile(fileType, fileName);

        if (isLocalFileUrl(fileUrl)) {
          // Already on-device — read it in place, never delete the caller's file.
          localPath = fileUrl.startsWith('file://') ? fileUrl.slice('file://'.length) : fileUrl;
        } else {
          localPath = `${RNFS.CachesDirectoryPath}/email_preview_${Date.now()}.${msg ? 'msg' : 'eml'}`;
          await RNFS.downloadFile({ fromUrl: fileUrl, toFile: localPath }).promise;
          isTempCopy = true;
        }

        let parsedMail;
        if (msg) {
          const base64 = await RNFS.readFile(localPath, 'base64');
          const bytes = Buffer.from(base64, 'base64');
          const data = new MsgReader(bytes).getFileData();
          parsedMail = {
            subject: data?.subject || fileName,
            from: data?.senderName || '',
            to: formatMsgRecipients(data?.recipients),
            date: data?.messageDeliveryTime ? String(data.messageDeliveryTime) : '',
            html: data?.bodyHtml,
            text: data?.body,
          };
        } else {
          const raw = await RNFS.readFile(localPath, 'utf8');
          const parsed = extract(raw);
          parsedMail = {
            subject: parsed?.subject || fileName,
            from: formatMailbox(parsed?.from),
            to: formatMailboxList(parsed?.to),
            date: '',
            html: parsed?.html,
            text: parsed?.text,
          };
        }

        if (!cancelled) setMail(parsedMail);
      } catch (err) {
        if (!cancelled) setError('Unable to preview this email.');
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
        <Text style={styles.headerTitle(fontSize)} numberOfLines={1}>
          {fileName || 'Email'}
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
          <View style={styles.metaBlock}>
            {!!mail?.subject && <Text style={styles.subject(fontSize)}>{mail.subject}</Text>}
            {!!mail?.from && <Text style={styles.metaLine(fontSize)}>From: {mail.from}</Text>}
            {!!mail?.to && <Text style={styles.metaLine(fontSize)}>To: {mail.to}</Text>}
            {!!mail?.date && <Text style={styles.metaLine(fontSize)}>Date: {mail.date}</Text>}
          </View>
          <View style={styles.bodyContainer}>
            {mail?.html ? (
              <WebView
                originWhitelist={['*']}
                source={{ html: wrapHtml(mail.html) }}
                style={styles.webview}
              />
            ) : (
              <ScrollView style={styles.webview} contentContainerStyle={styles.plainTextPadding}>
                <Text style={styles.bodyText(fontSize)}>
                  {mail?.text || 'No content available.'}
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
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    height: increaseIconSize(IconSizes.LARGE, iconSize),
  }),
  headerTitle: fontSize => ({
    flex: 1,
    textAlign: 'center',
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  errorText: { color: Colors.red, fontSize: 15, textAlign: 'center' },
  metaBlock: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  subject: fontSize => ({
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    marginBottom: 6,
  }),
  metaLine: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: Colors.black2,
    marginTop: 2,
  }),
  bodyContainer: { flex: 1 },
  webview: { flex: 1 },
  plainTextPadding: { padding: 12 },
  bodyText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: Colors.black3,
  }),
});

export default EmailPreviewScreen;
