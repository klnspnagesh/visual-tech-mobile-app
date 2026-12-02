import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { theme } from '../../../../theme';
import { user_main_header_test_ids } from '../../../../utils/AutomationTestId';
import AddIcon from '../../../../assets/Images/AddIcon.svg';
import { styles } from '../../../warranty/WarrantyStyles';
import { useRenamedText } from '../../../../Hooks/usePageNames';

export const UserMainHeader = React.memo(function UserMainHeader({
  Icon,
  title,
  showAdd,
  onAddPress,
  expanded,
  onToggle,
  disabled,
  rightAccessory,
}) {
  // A header holding its own controls (a switch, the add button) must not be one
  // accessibility element, or iOS hides those controls from Appium.
  const containsControls = !!rightAccessory || !!showAdd;
  // The shown title uses the sponsor's page names; the testIDs keep the
  // built-in title so Appium ids don't change.
  const rt = useRenamedText();
  return (
    <Pressable
      onPress={onToggle}
      disabled={disabled}
      style={({ pressed }) => [styles.sectionHeader, localStyles.sectionHeaderWrap, pressed && styles.pressed]}
      testID={user_main_header_test_ids.section_header(title)}
      accessible={!containsControls}
      accessibilityLabel={user_main_header_test_ids.section_header(title)}
    >
      <View style={styles.sectionHeaderLeft}>
        <Icon width={theme.iconSize.base} height={theme.iconSize.base} />
        <Text style={styles.sectionTitle}>{rt(title)}</Text>
      </View>
      <View style={[styles.sectionHeaderRight, localStyles.sectionHeaderRightShrink]}>
        {rightAccessory}
        {showAdd && (
          <Pressable
            onPress={e => { e.stopPropagation?.(); onAddPress(); }}
            disabled={disabled}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => pressed && styles.pressed}
            testID={user_main_header_test_ids.section_header_add_button(title)}
            accessible={true}
            accessibilityLabel={user_main_header_test_ids.section_header_add_button(title)}
          >
            <AddIcon width={theme.iconSize.px22} height={theme.iconSize.px22} />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
});

export default UserMainHeader;

// At a large text size the right-hand controls drop below the title instead of
// running off the screen; at the default size everything fits on one row.
const localStyles = StyleSheet.create({
  sectionHeaderWrap: {
    flexWrap: 'wrap',
    rowGap: 4,
  },
  sectionHeaderRightShrink: {
    flexShrink: 1,
  },
});
