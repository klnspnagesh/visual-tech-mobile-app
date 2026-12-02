import React from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {scale} from '../../utils/Responsive';
import {scaleIconBox} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import {formColors, formTextStyles} from './form.styles';
import {useRenamedText} from '../../Hooks/usePageNames';
import CloseIcon from '../../assets/Images/HeaderClose.svg';
import SaveIcon from '../../assets/Images/HeaderSave.svg';

const HIT_SLOP = {top: 12, bottom: 12, left: 12, right: 12};

/**
 * Header for create / edit form screens: close on the left, centred title,
 * save on the right. Pass `onSave={undefined}` to hide the save action.
 * leadingActions: icons right after close (e.g. the AI chip).
 * actions: extra icons shown just before save (e.g. a catalog's cart count).
 */
const FormScreenHeader = ({
  title,
  onClose,
  onSave,
  isSaving = false,
  saveDisabled = false,
  leadingActions,
  actions,
  closeTestID,
  saveTestID,
}) => {
  // Re-render on the icon-size setting so the save slot stays as wide as the close icon.
  useFontSize();
  // The title shows the sponsor's page names ("Create Estimate" -> "Create Quote").
  const rt = useRenamedText();

  return (
    <View>
      <View style={styles.titleRow}>
        <Pressable
          testID={closeTestID}
          accessible={true}
          accessibilityLabel={closeTestID}
          accessibilityRole="button"
          hitSlop={HIT_SLOP}
          onPress={onClose}>
          <CloseIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </Pressable>

        {leadingActions ?? null}

        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
          {rt(title)}
        </Text>

        {actions ?? null}

        <View style={[styles.actionSlot, {minWidth: scaleIconBox(theme.iconSize.base)}]}>
          {isSaving ? (
            <ActivityIndicator size="small" color={Colors.blue7} />
          ) : onSave ? (
            <Pressable
              testID={saveTestID}
              accessible={true}
              accessibilityLabel={saveTestID}
              accessibilityRole="button"
              hitSlop={HIT_SLOP}
              disabled={saveDisabled}
              style={saveDisabled && styles.disabled}
              onPress={onSave}>
              <SaveIcon width={theme.iconSize.base} height={theme.iconSize.base} />
            </Pressable>
          ) : null}
        </View>
      </View>
      <View style={styles.divider} />
    </View>
  );
};

export default React.memo(FormScreenHeader);

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
    paddingHorizontal: scale(theme.spacing.xs),
  },
  title: {
    ...formTextStyles.headerBold,
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    textAlign: 'center',
  },
  actionSlot: {
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
  divider: {
    height: scale(theme.spacing.base),
    borderBottomWidth: 1,
    borderBottomColor: formColors.border,
  },
});
