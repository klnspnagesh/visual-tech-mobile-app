import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import SaveIcon from '../../../../assets/Images/save.svg';
import EditIcon from '../../../../assets/Images/PencilMain.svg';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import { dynamic_screen_header_test_ids, create_warranty_screen_test_ids } from '../../../../utils/AutomationTestId';
import { styles } from '../../WarrantyStyles';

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
}) {
  const rightButton = isViewMode ? (
    canEditWarranty ? (
      <Pressable
        onPress={onEditPress}
        disabled={Boolean(activeDropdownId)}
        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        testID={create_warranty_screen_test_ids.edit_button}
        accessible={true}
        accessibilityLabel={create_warranty_screen_test_ids.edit_button}
      >
        <EditIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
      </Pressable>
    ) : (
      <View style={styles.headerSpacer} />
    )
  ) : null;

  return (
    <View style={styles.header}>
      <Pressable
        onPress={onBackPress ?? (() => navigation.goBack())}
        disabled={Boolean(activeDropdownId)}
        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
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
            : `${warrantyName} warranty`
          : 'Create Warranty'}
      </Text>
      {rightButton ?? (canSaveWarranty ? (
        <Pressable
          onPress={handlePostClaims}
          disabled={submittingClaim || Boolean(activeDropdownId)}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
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
        <View style={styles.headerSpacer} />
      ))}
    </View>
  );
});

export default MainHeader;
