import React from 'react';
import {Pressable, StyleSheet, TextInput, View} from 'react-native';
import {formColors, formStyles} from '../../../../components/form';
import ActionMenu from '../../../../components/molecules/ActionMenu';
import {theme} from '../../../../theme';
import {moderateScale, scale} from '../../../../utils/Responsive';
import {estimate_edit_sections_test_ids} from '../../../../utils/AutomationTestId';
import PencilIcon from '../../../../assets/Images/PencilMain.svg';
import PlusIcon from '../../../../assets/Images/PlusMain.svg';
import TrashIcon from '../../../../assets/Images/CounterTrash.svg';
import EyeIcon from '../../../../assets/Images/Eye.svg';
import EyeClosedIcon from '../../../../assets/Images/EyeClosed.svg';
import menuStyles from './proposalMenu.styles';

const HIT_SLOP = {top: 8, bottom: 8, left: 8, right: 8};
const NAME_FIELD_WIDTH = 240;

/**
 * Figma "Item Manager / Header": editable proposal name, customer view
 * toggle, the add-items menu and delete.
 */
const ProposalSectionHeader = ({
  name,
  onNameChange,
  isCustomerVisible = true,
  onToggleCustomerView,
  addItemsMenu,
  onDelete,
}) => (
  <View style={styles.header}>
    <View style={[formStyles.fieldBox, styles.nameField]}>
      <TextInput
        value={name}
        onChangeText={onNameChange}
        placeholder="Section name"
        placeholderTextColor={formColors.placeholder}
        testID={estimate_edit_sections_test_ids.section_name}
        accessible={true}
        accessibilityLabel={estimate_edit_sections_test_ids.section_name}
        style={[formStyles.valueText, styles.nameInput]}
      />
      <PencilIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
    </View>

    <View style={styles.actions}>
      {/* Figma "Customer View Toggle" - icon shows the action, like the line menu. */}
      <Pressable
        testID={estimate_edit_sections_test_ids.section_customer_view}
        accessible={true}
        accessibilityLabel={isCustomerVisible ? 'Hide section from customer' : 'Show section to customer'}
        accessibilityRole="switch"
        accessibilityState={{checked: isCustomerVisible}}
        hitSlop={HIT_SLOP}
        onPress={onToggleCustomerView}>
        {isCustomerVisible ? (
          <EyeClosedIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        ) : (
          <EyeIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        )}
      </Pressable>
      <ActionMenu
        items={addItemsMenu}
        triggerStyle={styles.addButton}
        openTriggerStyle={menuStyles.openTrigger}
        itemLabelStyle={menuStyles.itemLabel}
        itemStyle={menuStyles.item}
        triggerTestID={estimate_edit_sections_test_ids.add_items}
        hitSlop={HIT_SLOP}>
        <PlusIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
      </ActionMenu>
      <View style={styles.divider} />
      <Pressable
        testID={estimate_edit_sections_test_ids.delete_section}
        accessible={true}
        accessibilityLabel={estimate_edit_sections_test_ids.delete_section}
        accessibilityRole="button"
        hitSlop={HIT_SLOP}
        onPress={onDelete}>
        <TrashIcon width={theme.iconSize.base} height={theme.iconSize.base} />
      </Pressable>
    </View>
  </View>
);

export default React.memo(ProposalSectionHeader);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
  },
  nameField: {
    width: scale(NAME_FIELD_WIDTH),
  },
  nameInput: {
    padding: 0,
    margin: 0,
    includeFontPadding: false,
  },
  actions: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: scale(theme.spacing.sm),
    paddingRight: scale(theme.spacing.xs),
    alignSelf: 'stretch',
  },
  addButton: {
    height: scale(36),
    paddingHorizontal: scale(theme.spacing.sm),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: moderateScale(24),
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: formColors.border,
  },
});
