import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Colors from '../../utils/Colors';
import {theme, SvgTint, useThemeColors} from '../../theme';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';

/**
 * Shared header bar for modals: title on the left, optional close button on
 * the right. Same as web's .modal-header: the bar is the tenant's header
 * colour (color_secondary) and its title, subtitle and icons are the contrast
 * text colour computed for it (src/theme/themeColors.js), so every modal's
 * header changes from one place.
 *
 * Callers that draw their own header content (a node title, `right` actions,
 * a vector `closeIcon`) colour it with Colors.modalHeaderText; inside the bar
 * that token is swapped for the themed text colour (recolorHeaderText below),
 * and .svg icons are repainted by <SvgTint>.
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
 * - closeIcon: optional node to draw instead of the default close icon. Not
 *   repainted by the bar's tint: the close icons in use are the circled ones
 *   (CloseOverlay), which carry their own light disc and read on any bar as
 *   they are. A bare glyph should be coloured Colors.modalHeaderText.
 * - style / titleStyle / subtitleStyle: overrides.
 * A non-string title (e.g. a CustomText) is rendered as given.
 */

// Walks a caller's node and points every `color` prop or style colour that is
// Colors.modalHeaderText at the themed header text colour. Other colours (a
// disabled grey, a status colour) are left as the caller chose them.
const recolorHeaderText = (node, color) => {
  if (!React.isValidElement(node)) {
    return node;
  }
  const {props} = node;
  const next = {};
  if (props.color === Colors.modalHeaderText) {
    next.color = color;
  }
  if (props.style && StyleSheet.flatten(props.style)?.color === Colors.modalHeaderText) {
    next.style = [props.style, {color}];
  }
  const {children} = props;
  if (children === undefined || typeof children === 'function') {
    return Object.keys(next).length ? React.cloneElement(node, next) : node;
  }
  return React.cloneElement(
    node,
    next,
    React.Children.map(children, child => recolorHeaderText(child, color)),
  );
};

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
  const themeColors = useThemeColors();
  const headerText = themeColors.headerText;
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
        style={[
          styles.title,
          {color: headerText},
          centerTitle && styles.centered,
          titleStyle,
        ]}>
        {title}
      </Text>
    ) : (
      recolorHeaderText(title, headerText)
    );

  return (
    <SvgTint color={headerText} surface={themeColors.header}>
    <View
      style={[
        styles.header,
        {
          backgroundColor: themeColors.header,
          marginTop: -insetTop,
          marginHorizontal: -insetHorizontal,
          // Keep the title in line with the card's body content.
          paddingHorizontal: Math.max(12, insetHorizontal),
          borderTopLeftRadius: radius,
          borderTopRightRadius: radius,
        },
        style,
      ]}>
      {left ? <View style={styles.left}>{recolorHeaderText(left, headerText)}</View> : null}
      <View style={styles.titleWrap}>
        {titleNode}
        {subtitle ? (
          <Text
            numberOfLines={1}
            style={[
              styles.subtitle,
              {color: headerText},
              centerTitle && styles.centered,
              subtitleStyle,
            ]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? (
        <View style={[styles.right, onClose && styles.rightBeforeClose]}>
          {recolorHeaderText(right, headerText)}
        </View>
      ) : null}
      {onClose ? (
        <Pressable
          testID={closeTestID}
          accessible={true}
          accessibilityLabel={closeTestID}
          accessibilityRole="button"
          disabled={closeDisabled}
          hitSlop={styles.hitSlop}
          onPress={onClose}>
          {/* An SvgTint with no colour switches the bar's tint off again, so
              the circled close icon keeps its own disc (see closeIcon above). */}
          <SvgTint color={null}>
            {recolorHeaderText(closeIcon, headerText) || (
              <CloseIcon
                width={theme.iconSize.px22}
                height={theme.iconSize.px22}
              />
            )}
          </SvgTint>
        </Pressable>
      ) : null}
    </View>
    </SvgTint>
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
  // No right margin of its own: when `right` holds the caller's close icon
  // (memory board modals), it sits at the bar's edge like the default close.
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    // marginHorizontal: 8,
  },
  // Keeps the gap between `right` actions and the default close button.
  rightBeforeClose: {
    marginRight: 8,
  },
  // Small left slop so the close target doesn't overlap `right` actions.
  hitSlop: {top: 15, bottom: 15, left: 4, right: 15},
});
