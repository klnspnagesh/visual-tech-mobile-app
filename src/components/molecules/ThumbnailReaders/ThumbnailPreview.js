// Draws a thumbnail reader's preview in the space the attachment tile gives
// it (the style the tile would have given its Image). Text: a small page with
// the file's first lines and a badge naming the format (TXT, CSV, EML, ...),
// the way the PDF badge marks a PDF.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../../../theme';
import Colors from '../../../utils/Colors';
import { reusable_component_test_ids } from '../../../utils/AutomationTestId';

// The format badge, in the PDF badge's place and shape, coloured per format
// (a Colors token name; TXT blue when none is given).
export const FileBadge = ({ label, color, tileWidth = 50 }) => (
  <View pointerEvents="none" style={[styles.badge, { backgroundColor: Colors[color] || Colors.fileBadgeTxt }]}>
    <Text
      allowFontScaling={false}
      style={[styles.badgeText, { fontSize: Math.max(7, Math.round(tileWidth * 0.16)) }]}>
      {label}
    </Text>
  </View>
);

const TextPreview = ({ preview, style, attachmentId }) => {
  const flat = StyleSheet.flatten(style) || {};
  const width = typeof flat.width === 'number' ? flat.width : 50;
  const height = typeof flat.height === 'number' ? flat.height : width;
  // Text sized to the tile: readable on a large grid tile, a texture of lines
  // on a small list icon.
  const fontSize = Math.max(4, Math.min(11, Math.round(width * 0.075)));
  const lineHeight = Math.round(fontSize * 1.3);
  const padding = Math.max(2, Math.round(width * 0.06));
  const visibleLines = Math.max(1, Math.floor((height - padding * 2) / lineHeight));

  return (
    // testID only, not accessible: the tile around it is the tappable,
    // labelled element; this lets a test tell a preview from the file icon.
    <View
      testID={reusable_component_test_ids.attachment_thumbnail_preview(
        String(preview.badge || 'txt').toLowerCase(),
        attachmentId ?? 'unknown',
      )}
      accessible={false}
      style={[style, styles.page, { padding }]}>
      <Text
        allowFontScaling={false}
        numberOfLines={visibleLines}
        style={[styles.text, { fontSize, lineHeight }]}>
        {preview.lines.join('\n')}
      </Text>
      <FileBadge label={preview.badge || 'TXT'} color={preview.badgeColor} tileWidth={width} />
    </View>
  );
};

const ThumbnailPreview = ({ preview, style, attachmentId }) => {
  if (preview?.kind === 'text') {
    return <TextPreview preview={preview} style={style} attachmentId={attachmentId} />;
  }
  return null;
};

export default ThumbnailPreview;

const styles = StyleSheet.create({
  page: {
    backgroundColor: Colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.gray4,
    overflow: 'hidden',
  },
  text: {
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
  },
  // The PDF badge's place and shape; the colour is per format.
  badge: {
    position: 'absolute',
    left: 3,
    bottom: 3,
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: 3,
  },
  badgeText: {
    color: Colors.white,
    fontFamily: theme.fontFamily.bold,
  },
});
