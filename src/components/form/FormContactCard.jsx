import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {moderateScale, scale} from '../../utils/Responsive';
import {scaleIconBox} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import formStyles, {formColors, formTextStyles} from './form.styles';

const AVATAR_SIZE = theme.iconSize.base;

const getInitial = name => (name?.trim()?.[0] ?? '').toUpperCase();

/**
 * Pressable card showing a selected person / customer with an initial avatar
 * (Figma "Contact Cards"). Shows `placeholder` when nothing is selected.
 */
const FormContactCard = ({name, placeholder, onPress, disabled = false, hasError = false, testID}) => {
  // Re-render on the icon-size setting so the avatar box tracks it.
  useFontSize();
  const avatarSize = scaleIconBox(AVATAR_SIZE);

  return (
    <Pressable
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.card,
        hasError && formStyles.fieldBoxError,
        disabled && formStyles.fieldBoxDisabled,
      ]}>
      <View style={styles.details}>
        {name ? (
          <View
            style={[
              styles.avatar,
              {width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2},
            ]}>
            <Text style={styles.avatarText}>{getInitial(name)}</Text>
          </View>
        ) : null}
        <Text
          numberOfLines={1}
          style={[formStyles.valueText, !name && formStyles.placeholderText]}>
          {name || placeholder}
        </Text>
      </View>
    </Pressable>
  );
};

export default React.memo(FormContactCard);

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: formColors.border,
    borderRadius: moderateScale(theme.radius.base),
    backgroundColor: formColors.surface,
    paddingHorizontal: scale(theme.spacing.xs),
    paddingVertical: scale(theme.spacing.xxs),
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
    paddingLeft: scale(theme.spacing.xs),
    paddingVertical: scale(theme.spacing.xs),
  },
  avatar: {
    backgroundColor: Colors.FAB_BTNCOLOR,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarText: {
    ...formTextStyles.sub,
    color: Colors.white,
  },
});
