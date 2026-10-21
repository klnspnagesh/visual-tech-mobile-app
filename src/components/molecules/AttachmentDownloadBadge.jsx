import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import useAttachmentDownloadStore, {
  selectDownloadProgress,
} from '../../store/AttachmentDownloadStore';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';

/**
 * Overlay for an attachment thumbnail showing that its file is being fetched to
 * this device for offline use, and how far along it is.
 *
 * Background downloads were previously invisible: a video could be minutes from
 * being available offline with nothing on screen to say so, which made "is it
 * cached yet?" unanswerable without reading logs. Renders nothing at all when no
 * download is in flight for this attachment, so it costs nothing in the common
 * case.
 */
const AttachmentDownloadBadge = ({ attachmentId, style }) => {
  const progress = useAttachmentDownloadStore(selectDownloadProgress(attachmentId));

  if (!progress) return null;

  const failed = progress.state === 'failed';
  // Never let a bad value reach the label: a non-finite percent used to render
  // literally as "NaN%". An unknown percentage shows the bar without a number.
  const raw = Number(progress.percent);
  const hasPercent = Number.isFinite(raw);
  const percent = failed ? 100 : hasPercent ? Math.max(0, Math.min(100, Math.round(raw))) : 0;

  return (
    <View style={[styles.overlay, style]} pointerEvents="none">
      {/* Drawn over a fixed-size thumbnail, so it ignores the device font
          size rather than outgrowing it. */}
      <Text style={styles.label} numberOfLines={1} allowFontScaling={false}>
        {failed ? 'Failed' : hasPercent ? `${percent}%` : '…'}
      </Text>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${percent}%` },
            failed && styles.fillFailed,
          ]}
        />
      </View>
    </View>
  );
};

export default React.memo(AttachmentDownloadBadge);

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
    alignItems: 'stretch',
    paddingHorizontal: 3,
    paddingBottom: 3,
    borderRadius: 2,
  },
  label: {
    color: '#fff',
    fontSize: theme.fontSize.px9,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 2,
  },
  track: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
  },
  fill: {
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.white,
  },
  fillFailed: {
    backgroundColor: Colors.red,
  },
});
