import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';

/**
 * Shared header bar for modals: title on the left, optional close button on
 * the right. Background and title colour come from Colors.modalHeaderBg /
 * Colors.modalHeaderText, so every modal's header changes from one place.
 *
 * Props:
 * - title: header text.
 * - onClose: shows the close button when given.
 * - closeTestID: testID + accessibilityLabel for the close button (keep the
 *   modal's existing id from AutomationTestId.js so Appium tests still work).
 * - titleTestID: optional testID for the title.
 * - left: optional node before the title (avatar, back icon, ...).
 * - right: optional node before the close button (extra actions).
 * - inset: the padding of the card the header sits in. The header cancels it
 *   with negative margins so the bar runs edge to edge. A number, or
 *   {top, horizontal}.
 * - radius: the card's top corner radius, so the bar follows the corners.
 * - subtitle: optional smaller line under the title.
 * - centerTitle: centre the title (left/close still sit at the sides).
 * - closeDisabled: disables the close button (e.g. while saving).
 * - closeIcon: optional node to draw instead of the default close icon.
 * - style / titleStyle / subtitleStyle: overrides.
 * A non-string title (e.g. a CustomText) is rendered as given.
 */
const ModalHeader = ({
  title,
  subtitle,
  onClose,
  closeTestID,
  closeDisabled = false,
  closeIcon,
  titleTestID,
  left,
  right,
  inset = 0,
  radius = 0,
  numberOfLines = 1,
  centerTitle = false,
  style,
  titleStyle,
  subtitleStyle,
}) => {
  const insetTop = typeof inset === 'number' ? inset : inset?.top ?? 0;
  const insetHorizontal =
    typeof inset === 'number' ? inset : inset?.horizontal ?? 0;
  const titleNode =
    typeof title === 'string' || typeof title === 'number' ? (
      // testID only: an accessibilityLabel would make screen readers read the
      // id instead of the title.
      <Text
        testID={titleTestID}
        numberOfLines={numberOfLines}
        style={[styles.title, centerTitle && styles.centered, titleStyle]}>
        {title}
      </Text>
    ) : (
      title
    );

  return (
    <View
      style={[
        styles.header,
        {
          marginTop: -insetTop,
          marginHorizontal: -insetHorizontal,
          // Keep the title in line with the card's body content.
          paddingHorizontal: Math.max(12, insetHorizontal),
          borderTopLeftRadius: radius,
          borderTopRightRadius: radius,
        },
        style,
      ]}>
      {left ? <View style={styles.left}>{left}</View> : null}
      <View style={styles.titleWrap}>
        {titleNode}
        {subtitle ? (
          <Text
            numberOfLines={1}
            style={[
              styles.subtitle,
              centerTitle && styles.centered,
              subtitleStyle,
            ]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
      {onClose ? (
        <Pressable
          testID={closeTestID}
          accessible={true}
          accessibilityLabel={closeTestID}
          accessibilityRole="button"
          disabled={closeDisabled}
          hitSlop={styles.hitSlop}
          onPress={onClose}>
          {closeIcon || (
            <CloseIcon
              width={theme.iconSize.px22}
              height={theme.iconSize.px22}
            />
          )}
        </Pressable>
      ) : null}
    </View>
  );
};

export default ModalHeader;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    backgroundColor: Colors.modalHeaderBg,
  },
  left: {
    marginRight: 8,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    color: Colors.modalHeaderText,
  },
  subtitle: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.modalHeaderText,
  },
  centered: {
    textAlign: 'center',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  // Small left slop so the close target doesn't overlap `right` actions.
  hitSlop: {top: 15, bottom: 15, left: 4, right: 15},
});
