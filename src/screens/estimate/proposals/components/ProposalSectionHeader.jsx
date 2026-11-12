import React from 'react';
import {Pressable, StyleSheet, TextInput, View} from 'react-native';
import {formColors, formStyles} from '../../../../components/form';
import ActionMenu from '../../../../components/molecules/ActionMenu';
import InputPlaceholder, {
  showsPlaceholderOverlay,
} from '../../../../components/atoms/InputPlaceholder';
import {theme} from '../../../../theme';
import {moderateScale, scale} from '../../../../utils/Responsive';
import {estimate_edit_sections_test_ids} from '../../../../utils/AutomationTestId';
import PencilIcon from '../../../../assets/Images/PencilMain.svg';
import PlusIcon from '../../../../assets/Images/PlusMain.svg';
import TrashIcon from '../../../../assets/Images/CounterTrash.svg';
import EyeIcon from '../../../../assets/Images/Eye.svg';
import EyeClosedIcon from '../../../../assets/Images/EyeClosed.svg';
import menuStyles from './proposalMenu.styles';
import {useWalkthroughTarget} from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import {ESTIMATE_EDIT_SECTIONS_TOUR_ID} from '../EstimateEditSectionsWalkthrough';

const HIT_SLOP = {top: 8, bottom: 8, left: 8, right: 8};
const NAME_FIELD_WIDTH = 240;
const NAME_PLACEHOLDER = 'Section name';

/**
 * Figma "Item Manager / Header": editable proposal name, customer view
 * toggle, the add-items menu and delete.
 */
const ProposalSectionHeader = ({
  name,
  onNameChange,
  canEdit = true,
  canDelete = true,
  isCustomerVisible = true,
  onToggleCustomerView,
  addItemsMenu,
  onDelete,
  onGeneratePdf,
  showPdfAction = true,
}) => {
  const nameTourRef = useWalkthroughTarget(ESTIMATE_EDIT_SECTIONS_TOUR_ID, 'name');
  const actionsTourRef = useWalkthroughTarget(ESTIMATE_EDIT_SECTIONS_TOUR_ID, 'actions');
  const showNameOverlay = showsPlaceholderOverlay({
    placeholder: NAME_PLACEHOLDER,
    isEmpty: !name,
  });
  return (
    <View style={styles.header}>
      <View ref={nameTourRef} collapsable={false} style={[formStyles.fieldBox, styles.nameField]}>
        <View style={styles.nameInputWrap}>
          <TextInput
            value={name}
            onChangeText={onNameChange}
            editable={canEdit}
            placeholder={showNameOverlay ? undefined : NAME_PLACEHOLDER}
            placeholderTextColor={formColors.placeholder}
            testID={estimate_edit_sections_test_ids.section_name}
            accessible={true}
            accessibilityLabel={estimate_edit_sections_test_ids.section_name}
            style={[formStyles.valueText, styles.nameInput]}
          />
          {showNameOverlay && (
            <InputPlaceholder
              text={NAME_PLACEHOLDER}
              style={[formStyles.valueText, styles.nameInput, styles.noInset]}
              color={formColors.placeholder}
            />
          )}
        </View>
        {canEdit && <PencilIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />}
      </View>

      <View ref={actionsTourRef} collapsable={false} style={styles.actions}>
        {/* Figma "Customer View Toggle" - icon shows the action, like the line menu. */}
        {canEdit && (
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
        )}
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
        {/* Figma "PDF" action - generates the full estimate proposals PDF; hidden with nothing to put in it. */}
        {/* Moved to the Registry proposal card, beside its edit pencil.
        {showPdfAction && (
          <Pressable
            testID={estimate_edit_sections_test_ids.section_pdf}
            accessible={true}
            accessibilityLabel={estimate_edit_sections_test_ids.section_pdf}
            accessibilityRole="button"
            hitSlop={HIT_SLOP}
            onPress={onGeneratePdf}>
            <PdfIcon width={theme.iconSize.base} height={theme.iconSize.base} />
          </Pressable>
        )}
        */}
        {canDelete && (
          <>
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
          </>
        )}
      </View>
    </View>
  );
};

export default React.memo(ProposalSectionHeader);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
  },
  // Gives way to the actions when their icons grow.
  nameField: {
    flexBasis: scale(NAME_FIELD_WIDTH),
    flexShrink: 1,
    minWidth: 0,
  },
  nameInputWrap: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  nameInput: {
    flex: 0,
    padding: 0,
    margin: 0,
    includeFontPadding: false,
  },
  // The input has no text inset, so drop InputPlaceholder's EditText one.
  noInset: {
    paddingLeft: 0,
    paddingRight: 0,
  },
  actions: {
    flexGrow: 1,
    flexShrink: 0,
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
