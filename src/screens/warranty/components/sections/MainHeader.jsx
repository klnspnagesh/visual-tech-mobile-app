import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import SaveIcon from '../../../../assets/Images/save.svg';
import EditIcon from '../../../../assets/Images/PencilMain.svg';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import { scaleIconBox } from '../../../../utils/Values';
import { useFontSize } from '../../../../components/FontSizeContext';
import { dynamic_screen_header_test_ids, create_warranty_screen_test_ids } from '../../../../utils/AutomationTestId';
import { styles } from '../../WarrantyStyles';
import { useWalkthroughTarget } from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import { renameText } from '../../../../Hooks/usePageNames';

// The 40 / 38 boxes at the default size, growing by as much as the 26px icons
// inside them so a large icon setting doesn't clip them.
const headerBoxSizes = () => {
  const growth = scaleIconBox(theme.iconSize.px26) - theme.iconSize.px26;
  return {
    button: { width: 40 + growth, height: 40 + growth },
    spacer: { width: 38 + growth },
  };
};

const MainHeader = React.memo(function MainHeader({
  navigation,
  activeDropdownId,
  warrantyName,
  canSaveWarranty,
  submittingClaim,
  handlePostClaims,
  // Saved claim opened read-only: Edit (when allowed) takes Save's place.
  isViewMode = false,
  canEditWarranty = false,
  onEditPress,
  // Defaults to leaving the screen; editing a saved claim goes back to its view instead.
  onBackPress,
  // Page tour that points at the save / edit button; null registers nothing.
  walkthroughTourId = null,
}) {
  // Re-renders on an icon size change so the button boxes keep fitting their icons.
  useFontSize();
  const saveTourRef = useWalkthroughTarget(walkthroughTourId, 'save');
  const editTourRef = useWalkthroughTarget(walkthroughTourId, 'edit');
  const boxSizes = headerBoxSizes();
  const rightButton = isViewMode ? (
    canEditWarranty ? (
      <Pressable
        ref={editTourRef}
        onPress={onEditPress}
        disabled={Boolean(activeDropdownId)}
        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        style={({ pressed }) => [styles.backButton, boxSizes.button, pressed && styles.pressed]}
        testID={create_warranty_screen_test_ids.edit_button}
        accessible={true}
        accessibilityLabel={create_warranty_screen_test_ids.edit_button}
      >
        <EditIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
      </Pressable>
    ) : (
      <View style={[styles.headerSpacer, boxSizes.spacer]} />
    )
  ) : null;

  return (
    <View style={styles.header}>
      <Pressable
        onPress={onBackPress ?? (() => navigation.goBack())}
        disabled={Boolean(activeDropdownId)}
        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        style={({ pressed }) => [styles.backButton, boxSizes.button, pressed && styles.pressed]}
        testID={dynamic_screen_header_test_ids.back_button}
        accessible={true}
        accessibilityLabel={dynamic_screen_header_test_ids.back_button}
      >
        <ArrowIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
      </Pressable>
      <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
        {warrantyName
          ? /warranty/i.test(warrantyName)
            ? warrantyName
            : `${warrantyName} ${renameText('warranty')}`
          : renameText('Create Warranty')}
      </Text>
      {rightButton ?? (canSaveWarranty ? (
        <Pressable
          ref={saveTourRef}
          onPress={handlePostClaims}
          disabled={submittingClaim || Boolean(activeDropdownId)}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.backButton, boxSizes.button, pressed && styles.pressed]}
          testID={create_warranty_screen_test_ids.post_claims_button}
          accessible={true}
          accessibilityLabel={create_warranty_screen_test_ids.post_claims_button}
        >
          {submittingClaim ? (
            <ActivityIndicator size="small" color={Colors.blue7} />
          ) : (
            <SaveIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
          )}
        </Pressable>
      ) : (
        <View style={[styles.headerSpacer, boxSizes.spacer]} />
      ))}
    </View>
  );
});

export default MainHeader;
