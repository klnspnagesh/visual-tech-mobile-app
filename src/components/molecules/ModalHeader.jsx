import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Colors from '../../utils/Colors';
import {theme, SvgTint, useThemeColors} from '../../theme';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import {useRenamedText} from '../../Hooks/usePageNames';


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
  // A string title shows the sponsor's page names ("Work Order Status" ->
  // "Job Status"). Pass false when the title is record data (a customer,
  // technician or equipment name) so it is shown as stored.
  renameTitle = true,
}) => {
  const themeColors = useThemeColors();
  const rt = useRenamedText();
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
        // A one-line title shrinks to fit at a large text size rather than
        // being cut with an ellipsis; a caller's 0 / 2+ keeps wrapping.
        adjustsFontSizeToFit={numberOfLines === 1}
        minimumFontScale={numberOfLines === 1 ? 0.5 : undefined}
        style={[
          styles.title,
          {color: headerText},
          centerTitle && styles.centered,
          titleStyle,
        ]}>
        {renameTitle && typeof title === 'string' ? rt(title) : title}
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
          style={styles.close}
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
    flexShrink: 0,
    marginRight: 8,
  },
  // Takes the room the side actions leave, and gives way first at large text.
  titleWrap: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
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
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    // marginHorizontal: 8,
  },
  // Keeps the gap between `right` actions and the default close button.
  rightBeforeClose: {
    marginRight: 8,
  },
  close: {
    flexShrink: 0,
  },
  // Small left slop so the close target doesn't overlap `right` actions.
  hitSlop: {top: 15, bottom: 15, left: 4, right: 15},
});
