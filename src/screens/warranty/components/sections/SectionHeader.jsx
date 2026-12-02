import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { theme } from '../../../../theme';
import { create_warranty_screen_test_ids } from '../../../../utils/AutomationTestId';
import AddIcon from '../../../../assets/Images/AddIcon.svg';
import { styles } from '../../WarrantyStyles';
import { useRenamedText } from '../../../../Hooks/usePageNames';

export const SectionHeader = React.memo(function SectionHeader({ Icon, title, showAdd, onAddPress, expanded, onToggle, disabled }) {
  // The shown title uses the sponsor's page names; the testIDs keep the
  // built-in title so Appium ids don't change.
  const rt = useRenamedText();
  return (
    <Pressable
      onPress={onToggle}
      disabled={disabled}
      style={({ pressed }) => [styles.sectionHeader, pressed && styles.pressed]}
      testID={create_warranty_screen_test_ids.section_header(title)}
      accessible={true}
      accessibilityLabel={create_warranty_screen_test_ids.section_header(title)}
    >
      <View style={styles.sectionHeaderLeft}>
        <Icon width={theme.iconSize.base} height={theme.iconSize.base} />
        <Text style={styles.sectionTitle}>{rt(title)}</Text>
      </View>
      <View style={styles.sectionHeaderRight}>
        {showAdd && (
          <Pressable
            onPress={e => { e.stopPropagation?.(); onAddPress(); }}
            disabled={disabled}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => pressed && styles.pressed}
            testID={create_warranty_screen_test_ids.section_header_add_button(title)}
            accessible={true}
            accessibilityLabel={create_warranty_screen_test_ids.section_header_add_button(title)}
          >
            <AddIcon width={theme.iconSize.px22} height={theme.iconSize.px22} />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
});

export default SectionHeader;
