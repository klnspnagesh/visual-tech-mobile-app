import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ResetIcon from '../../../../assets/Images/Refresh.svg';
import DynamicButton from '../../../../components/DynamicButton';
import Colors from '../../../../utils/Colors';
import Loader from '../../../../utils/Loader';
import { theme, getContrastTextColor } from '../../../../theme';
import { THEME_COLOR_KEYS, pickThemeColors } from '../../../../theme/themeColors';
import { useUserColorDefaults } from '../../../../store/themeColorStore';
import { user_profile_test_ids } from '../../../../utils/AutomationTestId';
import UserColorPickerModal, { ColorSwatch } from './UserColorPickerModal';

// Same labels and note as web's User Profile colours (USER_SETUP constants).
const COLOR_LABELS = {
  color_primary: 'Primary Color',
  color_secondary: 'Secondary Color',
  color_tertiary: 'Tertiary Color',
};
const COLORS_NOTE = 'The app uses these colors for you. Without them it follows the division, then the sponsor.';
const NOT_SET = 'Not set';

// color_primary -> "primary", for the testIDs.
const idKey = key => key.replace('color_', '');

const ColorCard = ({ colorKey, color, onPress }) => {
  const label = COLOR_LABELS[colorKey];
  const content = ink => (
    <>
      <Text style={[styles.cardLabel, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
        {label}
      </Text>
      <Text style={[styles.cardValue, { color: ink }]} testID={user_profile_test_ids.color_card_value(idKey(colorKey))}>
        {color || NOT_SET}
      </Text>
    </>
  );
  return (
    <Pressable
      onPress={() => onPress(colorKey)}
      style={({ pressed }) => pressed && styles.pressed}
      testID={user_profile_test_ids.color_card(idKey(colorKey))}
      accessible={true}
      accessibilityLabel={user_profile_test_ids.color_card(idKey(colorKey))}
    >
      {color ? (
        <ColorSwatch color={color} style={styles.card}>
          {content(getContrastTextColor(color))}
        </ColorSwatch>
      ) : (
        <View style={[styles.card, styles.cardUnset]}>{content(Colors.black3)}</View>
      )}
    </Pressable>
  );
};

/**
 * The user's own three theme colours - the mobile port of web's UserColors
 * (features/user-profile-settings/colors/user_colors.js). They win over the
 * division's and sponsor's (src/theme/themeColors.js). Editing only changes
 * `colors`; the Details Save posts them to setting_data.colors.
 *
 * - colors: { color_primary, color_secondary, color_tertiary }, "" = not set.
 * - onChange(nextColors).
 * - loading: the user setting is still being fetched.
 */
const UserColorsSection = ({ colors, onChange, loading }) => {
  const [editingKey, setEditingKey] = useState(null);
  const current = pickThemeColors(colors);
  // What applies without the user's colours - the picker starts there for an
  // unset colour, and Reset to Defaults sets them (web's userColorDefaults).
  const defaults = useUserColorDefaults();

  const closePicker = useCallback(() => setEditingKey(null), []);
  const handlePicked = picked => {
    onChange({ ...current, [editingKey]: picked });
    setEditingKey(null);
  };
  const resetToDefaults = () => onChange({ ...defaults });

  return (
    <View style={styles.section} testID={user_profile_test_ids.colors_section}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Colors</Text>
        <DynamicButton
          title="Reset to Defaults"
          Icon={ResetIcon}
          onPress={resetToDefaults}
          disabled={loading}
          btnSizeValue={16}
          style={styles.resetButton}
          testID={user_profile_test_ids.colors_reset_defaults}
        />
      </View>

      {loading ? (
        <Loader />
      ) : (
        THEME_COLOR_KEYS.map(key => (
          <ColorCard key={key} colorKey={key} color={current[key]} onPress={setEditingKey} />
        ))
      )}

      <Text style={styles.note}>{COLORS_NOTE}</Text>

      {editingKey && (
        <UserColorPickerModal
          visible={!!editingKey}
          label={COLOR_LABELS[editingKey]}
          initialColor={current[editingKey] || defaults[editingKey]}
          otherColors={THEME_COLOR_KEYS.filter(key => key !== editingKey).map(key => current[key])}
          onSave={handlePicked}
          onClose={closePicker}
        />
      )}
    </View>
  );
};

export default React.memo(UserColorsSection);

const styles = StyleSheet.create({
  section: {
    marginTop: 16,
  },
  // One row: the title gives way, the button keeps its whole label.
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    flexShrink: 1,
    marginRight: 8,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    letterSpacing: 0.5,
  },
  // Sized to its label instead of DynamicButton's 45%, which squeezed the
  // label onto two lines.
  resetButton: {
    width: 'auto',
    flexShrink: 0,
    paddingHorizontal: 12,
  },
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray5,
  },
  cardUnset: {
    borderStyle: 'dashed',
  },
  cardLabel: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium,
  },
  cardValue: {
    flexShrink: 0,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: 1,
  },
  note: {
    marginTop: 4,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black3,
  },
  pressed: {
    opacity: 0.6,
  },
});
