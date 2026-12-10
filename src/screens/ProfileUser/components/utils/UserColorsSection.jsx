import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import ResetIcon from '../../../../assets/Images/Refresh.svg';
import DynamicButton from '../../../../components/DynamicButton';
import Colors from '../../../../utils/Colors';
import Loader from '../../../../utils/Loader';
import { theme, getContrastTextColor, useThemeColors, switchPaint } from '../../../../theme';
import { THEME_COLOR_KEYS, pickThemeColors } from '../../../../theme/themeColors';
import { useSoftBody, useSoftLayers, useUserColorDefaults } from '../../../../store/themeColorStore';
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
// The switches under the title row. Soft primary: softenBodyColor on the
// body. Soft layers: the YouTube-style cards / outlines / gradient app-wide,
// only on top of Soft primary.
const SOFT_PRIMARY_LABEL = 'Soft primary';
const SOFT_LAYERS_LABEL = 'Soft layers';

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
  const themeColors = useThemeColors();
  // Both apply at once and stay on this device; not part of the Details Save.
  const [softBody, setSoftBody] = useSoftBody();
  const [softLayers, setSoftLayers] = useSoftLayers();
  // Soft layers only works on top of Soft primary: off and greyed out without it
  // (the choice is kept for when Soft primary is turned back on).
  const softLayersOn = softBody && softLayers;
  const softLayersDisabled = !!loading || !softBody;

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

      {/* OLD: Soft primary sat in the title row, left of Reset to Defaults. */}
      <View style={styles.toggleRow}>
        <View style={styles.softToggle}>
          <Text style={styles.softLabel} numberOfLines={1}>{SOFT_PRIMARY_LABEL}</Text>
          <Switch
            value={softBody}
            onValueChange={setSoftBody}
            disabled={loading}
            {...switchPaint(themeColors, softBody)}
            testID={user_profile_test_ids.colors_soft_primary_toggle}
            accessible={true}
            accessibilityLabel={user_profile_test_ids.colors_soft_primary_toggle}
            accessibilityRole="switch"
            accessibilityState={{ checked: softBody, disabled: !!loading }}
          />
        </View>
        <View style={[styles.softToggle, softLayersDisabled && styles.toggleDisabled]}>
          <Text style={styles.softLabel} numberOfLines={1}>{SOFT_LAYERS_LABEL}</Text>
          <Switch
            value={softLayersOn}
            onValueChange={setSoftLayers}
            disabled={softLayersDisabled}
            {...switchPaint(themeColors, softLayersOn)}
            testID={user_profile_test_ids.colors_soft_layers_toggle}
            accessible={true}
            accessibilityLabel={user_profile_test_ids.colors_soft_layers_toggle}
            accessibilityRole="switch"
            accessibilityState={{ checked: softLayersOn, disabled: softLayersDisabled }}
          />
        </View>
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
  // Soft primary and Soft layers, side by side under the title row; they wrap
  // onto two lines when the row is too narrow.
  toggleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 16,
    rowGap: 6,
    marginBottom: 8,
  },
  // Soft layers without Soft primary: shown, but greyed out.
  toggleDisabled: {
    opacity: 0.5,
  },
  softToggle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  softLabel: {
    marginRight: 4,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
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
