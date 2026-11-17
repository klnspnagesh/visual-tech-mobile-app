import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { theme } from '../../../../theme';
import { user_main_header_test_ids } from '../../../../utils/AutomationTestId';
import AddIcon from '../../../../assets/Images/AddIcon.svg';
import { styles } from '../../../warranty/WarrantyStyles';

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
  return (
    <Pressable
      onPress={onToggle}
      disabled={disabled}
      style={({ pressed }) => [styles.sectionHeader, pressed && styles.pressed]}
      testID={user_main_header_test_ids.section_header(title)}
      accessible={true}
      accessibilityLabel={user_main_header_test_ids.section_header(title)}
    >
      <View style={styles.sectionHeaderLeft}>
        <Icon width={theme.iconSize.base} height={theme.iconSize.base} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={styles.sectionHeaderRight}>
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
