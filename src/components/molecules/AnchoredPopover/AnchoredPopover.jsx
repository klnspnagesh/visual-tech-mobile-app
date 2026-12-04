import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Keyboard, Modal, Pressable, View} from 'react-native';
import {useResponsive} from '../../../utils/Responsive';
import {ScaleLimitReset} from '../../../theme/ScaleLimit';
import {SvgTintReset} from '../../../theme/SvgTint';
import styles, {POPOVER_ANCHOR_GAP, POPOVER_SCREEN_GUTTER} from './AnchoredPopover.styles';

/**
 * Measures a trigger and remembers where it sits on screen.
 * Pair with <AnchoredPopover anchor={anchor} />.
 */
export const useAnchor = () => {
  const anchorRef = useRef(null);
  const [anchor, setAnchor] = useState(null);
  const {width, height} = useResponsive();

  const open = useCallback(() => {
    anchorRef.current?.measureInWindow((x, y, w, h) => {
      setAnchor({x, y, width: w, height: h});
    });
  }, []);

  const close = useCallback(() => setAnchor(null), []);

  // The measured position is stale after a rotation / window resize.
  useEffect(() => {
    close();
  }, [width, height, close]);

  return {anchorRef, anchor, isOpen: !!anchor, open, close};
};

/** Height of the on-screen keyboard while it is up, else 0. */
const useKeyboardHeight = enabled => {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    const show = Keyboard.addListener('keyboardDidShow', e => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [enabled]);

  return height;
};

/**
 * Floating panel positioned against a measured anchor. Opens below the anchor
 * and fills the space down to the screen edge (or the keyboard), capped at
 * maxHeight. Opens above instead when less than minHeight fits below and
 * there is more room above. Always kept inside the screen gutters.
 *
 * align:         'right' | 'left' | 'stretch' (stretch matches the anchor's width)
 * dimmed:        darken everything behind the panel
 * anchorContent: drawn exactly over the anchor, above the dimming - e.g. the
 *                open state of the field that opened the panel
 * statusBarTranslucent: set when the trigger sits in a statusBarTranslucent Modal, so this
 *                panel's window starts at the same top and the measured position lines up
 *                (Android; edge-to-edge is off)
 */
const AnchoredPopover = ({
  anchor,
  onClose,
  align = 'right',
  maxHeight,
  minHeight,
  dimmed = false,
  anchorContent,
  style,
  children,
  testID,
  statusBarTranslucent = false,
}) => {
  const {width: windowWidth, height: windowHeight} = useResponsive();
  const keyboardHeight = useKeyboardHeight(!!anchor);

  if (!anchor) {
    return null;
  }

  const bottomEdge = windowHeight - keyboardHeight;
  const spaceBelow =
    bottomEdge - (anchor.y + anchor.height) - POPOVER_ANCHOR_GAP - POPOVER_SCREEN_GUTTER;
  const spaceAbove = anchor.y - POPOVER_ANCHOR_GAP - POPOVER_SCREEN_GUTTER;
  const threshold = minHeight ?? maxHeight;
  const openAbove = threshold ? spaceBelow < threshold && spaceAbove > spaceBelow : false;
  const availableHeight = Math.max(openAbove ? spaceAbove : spaceBelow, 0);

  const vertical = openAbove
    ? {bottom: windowHeight - anchor.y + POPOVER_ANCHOR_GAP}
    : {top: anchor.y + anchor.height + POPOVER_ANCHOR_GAP};

  let horizontal;
  if (align === 'stretch') {
    horizontal = {
      left: Math.max(anchor.x, POPOVER_SCREEN_GUTTER),
      width: Math.min(anchor.width, windowWidth - POPOVER_SCREEN_GUTTER * 2),
    };
  } else if (align === 'left') {
    horizontal = {left: Math.max(anchor.x, POPOVER_SCREEN_GUTTER)};
  } else {
    horizontal = {
      right: Math.max(windowWidth - (anchor.x + anchor.width), POPOVER_SCREEN_GUTTER),
    };
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      statusBarTranslucent={statusBarTranslucent}
      onRequestClose={onClose}>
      <Pressable
        testID={testID ? `${testID}_backdrop` : undefined}
        // Not accessible: the backdrop wraps the panel, and an accessible
        // container hides the menu items (and their testIDs) from VoiceOver
        // and iOS automation. Pressable is accessible by default.
        accessible={false}
        accessibilityLabel={testID ? `${testID}_backdrop` : undefined}
        style={[styles.backdrop, dimmed && styles.backdropDimmed]}
        onPress={onClose}>
        {anchorContent ? (
          <View
            style={[
              styles.anchorSlot,
              {top: anchor.y, left: anchor.x, width: anchor.width, minHeight: anchor.height},
            ]}>
            {anchorContent}
          </View>
        ) : null}
        <View
          style={[
            styles.panel,
            vertical,
            horizontal,
            {
              maxWidth: windowWidth - POPOVER_SCREEN_GUTTER * 2,
              maxHeight: maxHeight ? Math.min(maxHeight, availableHeight) : availableHeight,
            },
            style,
          ]}>
          {/* The panel is content: it grows fully even when its trigger sits
              in size-limited chrome (theme/ScaleLimit), and its icons keep
              their own colours under a tinted header (theme/SvgTint). */}
          <ScaleLimitReset>
            <SvgTintReset>{children}</SvgTintReset>
          </ScaleLimitReset>
        </View>
      </Pressable>
    </Modal>
  );
};

export default AnchoredPopover;
