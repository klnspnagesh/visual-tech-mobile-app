import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import React, { useEffect, useState } from 'react';
import moment from 'moment';
import Avatar from '../../../../components/atoms/Avatar';
import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import {theme} from '../../../../theme';
import { YEARMONTHDATE } from '../../../../utils/Values';
import { useFontSize } from '../../../../components/FontSizeContext';
import PenIcon from '../../../../assets/Images/signature.svg';
import DeleteIcon from '../../../../assets/Images/Delete.svg';
import UserCircleIcon from '../../../../assets/Images/UserCircle.svg';
import { workflows_test_ids } from '../../../../utils/AutomationTestId';

const getInitials = name =>
  name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '';

const toUri = rawPath => {
  // Step names (and therefore filenames like "Signature of customer_....png")
  // contain literal spaces — an unescaped space in a file:// URI silently fails
  // to load on both platforms, which read as "signature not showing".
  const safePath = rawPath.replace(/ /g, '%20');
  if (safePath.startsWith('http') || safePath.startsWith('file://') || safePath.startsWith('data:')) {
    return safePath;
  }
  return `file://${safePath}`;
};

// The server-generated `thumbnail_url` (and, it turns out, the plain `file_path`/
// `path_url` the server hands back) are resized/cropped previews meant for generic
// photo grids — unusable for a signature, which must render uncropped. A signature
// PNG is tiny, so there's no size concern with always loading the true original.
//
// `attachment.thumbnail` is only trustworthy right after signing, where it's
// always a full `data:image/png;base64,...` URL. The local-DB rehydration path
// reuses the same field name for a URL/PATH preview — defaulting to
// `thumbnail_url`, which after a fresh sync is a bare local file path like
// "/storage/.../thumb_....png" (no scheme at all, so a naive "not http" check
// lets it through and wraps it as `data:image/png;base64,<path string>` —
// garbage, not an image). Only ever trust it when it's already a real data: URL.
//
// A locally-cached original/thumbnail file can also just not exist yet (still
// downloading right after a fresh sync, or wiped along with app data) even though
// the DB row is present — so this returns every candidate in priority order and
// the component falls through them on Image onError, ending on the freshly-issued
// remote SAS url, which is the one candidate that's essentially always valid.
const getSignatureUriCandidates = attachment => {
  const candidates = [];
  const thumbnail = attachment?.thumbnail;
  if (thumbnail?.startsWith('data:')) {
    candidates.push(thumbnail);
  }

  [
    attachment?.original_file_path,
    attachment?.original_path_url,
    attachment?.local_file_path,
    attachment?.file_path,
    attachment?.path_url,
  ].forEach(rawPath => {
    if (rawPath) candidates.push(toUri(rawPath));
  });

  return [...new Set(candidates)];
};

const SignatureAttachmentCard = ({ attachment, onEdit, onDelete }) => {
  const { fontSize } = useFontSize();
  const techName = useLoginDetailsStore(state => state?.[Strings.TECH_NAME]);
  const candidates = getSignatureUriCandidates(attachment);
  const [candidateIndex, setCandidateIndex] = useState(0);

  // Reset back to the first (best) candidate whenever the underlying attachment
  // changes — e.g. after a resign, or once the store rehydrates with fresh data.
  useEffect(() => { setCandidateIndex(0); }, [attachment?.id, attachment?.attachment_id]);

  if (!attachment) return null;

  const imageUri = candidates[candidateIndex];
  const signedDate = attachment?.created_date || attachment?.modified_date;
  const attachmentId = attachment?.id ?? attachment?.attachment_id;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        {/* Rounding lives on the inner view instead of the Image itself — RN
            Android's Fresco image pipeline can silently switch resizeMode to
            a cropping mode when borderRadius is applied directly to <Image>,
            which was the actual source of the crop. */}
        <Pressable
          testID={workflows_test_ids.workflow_signature_card_edit_image(attachmentId)}
          accessible={true}
          accessibilityLabel={workflows_test_ids.workflow_signature_card_edit_image(attachmentId)}
          style={styles.imageBorder} onPress={onEdit}>
          <View style={styles.imageClip}>
            {imageUri ? (
              <Image
                key={imageUri}
                source={{ uri: imageUri }}
                style={styles.signatureImage}
                resizeMode="contain"
                onError={() => setCandidateIndex(i => (i + 1 < candidates.length ? i + 1 : i))}
              />
            ) : null}
          </View>
        </Pressable>

        <View style={styles.actionsRow}>
          <Pressable
            testID={workflows_test_ids.workflow_signature_card_edit(attachmentId)}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_signature_card_edit(attachmentId)}
            onPress={onEdit} hitSlop={10} style={styles.actionBtn}>
            <PenIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
          </Pressable>
          <Pressable
            testID={workflows_test_ids.workflow_signature_card_delete(attachmentId)}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_signature_card_delete(attachmentId)}
            onPress={onDelete} hitSlop={10} style={styles.actionBtn}>
            <DeleteIcon width={theme.iconSize.px18} height={theme.iconSize.px18} />
          </Pressable>
        </View>
      </View>

      <View style={styles.signerRow}>
        <View style={styles.signerIdentity}>
          {techName ? (
            <Avatar.Text
              label={getInitials(techName)}
              style={styles.avatar}
              labelStyle={styles.avatarLabel}
              size={22}
            />
          ) : (
            <UserCircleIcon width={theme.iconSize.px22} height={theme.iconSize.px22} />
          )}
          <Text style={styles.signerName(fontSize)} numberOfLines={1}>
            {techName || ''}
          </Text>
        </View>
        {signedDate ? (
          <Text style={styles.signerDate(fontSize)}>
            {moment(signedDate).format(YEARMONTHDATE.MMDDYYYY)} - {moment(signedDate).format(YEARMONTHDATE.HHMMA)}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    padding: 8,
    marginTop: 6,
    marginBottom: 4,
    backgroundColor: Colors.white,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  imageBorder: {
    flex: 1,
    height: 42,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.gray5,
    backgroundColor: Colors.white,
  },
  imageClip: {
    flex: 1,
    borderRadius: 6,
    overflow: 'hidden',
    padding: 3,
  },
  signatureImage: {
    width: '100%',
    height: '100%',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 10,
  },
  actionBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  signerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  signerIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  avatar: {
    backgroundColor: '#dddddd',
  },
  avatarLabel: {
    color: 'black',
    fontSize: theme.fontSize.px11,
  },
  signerName: fontSize => ({
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    flexShrink: 1,
    marginLeft: 8,
  }),
  signerDate: fontSize => ({
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray10,
    marginLeft: 8,
  }),
});

export default React.memo(SignatureAttachmentCard);
