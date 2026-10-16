import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {moderateScale, scale} from '../../utils/Responsive';
import Avatar from '../atoms/Avatar';
import formStyles, {formColors, formTextStyles} from './form.styles';

const AVATAR_SIZE = theme.iconSize.base;

const getInitial = name => (name?.trim()?.[0] ?? '').toUpperCase();

/**
 * Pressable card showing a selected person / customer with an initial avatar
 * (Figma "Contact Cards"). Shows `placeholder` when nothing is selected.
 */
const FormContactCard = ({name, placeholder, onPress, disabled = false, hasError = false, testID}) => {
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
          <Avatar.Text
            size={AVATAR_SIZE}
            label={getInitial(name)}
            color={Colors.white}
            style={styles.avatar}
            labelStyle={styles.avatarText}
          />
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
  },
  // Figma "Sub" without its lineHeight: Avatar.Text centres the label on the circle.
  avatarText: {
    fontFamily: formTextStyles.sub.fontFamily,
    fontSize: formTextStyles.sub.fontSize,
    letterSpacing: formTextStyles.sub.letterSpacing,
  },
});
