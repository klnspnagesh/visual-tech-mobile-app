import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {formTextStyles} from '../../../components/form';
import {theme} from '../../../theme';
import Colors from '../../../utils/Colors';
import {scale} from '../../../utils/Responsive';
import {estimate_details_test_ids} from '../../../utils/AutomationTestId';
import textStyles from './estimateDetails.styles';
import BackIcon from '../../../assets/Images/HeaderBack.svg';
import KebabIcon from '../../../assets/Images/HeaderKebab.svg';
import PlusIcon from '../../../assets/Images/PlusMain.svg';
import ChevronDownSmallIcon from '../../../assets/Images/ChevronDownSmall.svg';
import ActionMenu from '../../../components/molecules/ActionMenu';

const HIT_SLOP = {top: 12, bottom: 12, left: 12, right: 12};

/**
 * Figma "Mobile Navigation" on Estimate / Details: back, title, menu, then the
 * customer link and status.
 * menuItems: the ⋮ menu for the current tab (ActionMenu items, e.g. the Media tab's
 * Add media / Customer View / Share / Search); without any it stays display-only.
 * addAction: optional { onPress, testID } - a "+" before the ⋮ (Workflows tab: add a
 * workflow, as on the work order Workflows tab).
 * TODO: customer link and status change are display-only for now.
 */
const EstimateDetailsHeader = ({title, customerName, status, onBack, menuItems, addAction}) => (
  <View>
    <View style={styles.titleRow}>
      <Pressable
        testID={estimate_details_test_ids.back_button}
        accessible={true}
        accessibilityLabel={estimate_details_test_ids.back_button}
        accessibilityRole="button"
        hitSlop={HIT_SLOP}
        onPress={onBack}>
        <BackIcon width={theme.iconSize.base} height={theme.iconSize.base} />
      </Pressable>
      <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
        {title}
      </Text>
      {addAction ? (
        <Pressable
          testID={addAction.testID}
          accessible={true}
          accessibilityLabel={addAction.testID}
          accessibilityRole="button"
          hitSlop={HIT_SLOP}
          onPress={addAction.onPress}>
          <PlusIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </Pressable>
      ) : null}
      {menuItems?.some(item => item.visible !== false) ? (
        <ActionMenu
          items={menuItems}
          triggerTestID={estimate_details_test_ids.header_menu}
          hitSlop={HIT_SLOP}>
          <KebabIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </ActionMenu>
      ) : (
        <KebabIcon width={theme.iconSize.base} height={theme.iconSize.base} />
      )}
    </View>

    <View style={styles.statusRow}>
      <Text style={[textStyles.link, styles.customer]} numberOfLines={1}>
        {customerName}
      </Text>
      <View style={styles.status}>
        <Text style={[textStyles.text, styles.statusText]} numberOfLines={1}>
          {status}
        </Text>
        <ChevronDownSmallIcon width={theme.iconSize.xs} height={theme.iconSize.xs} />
      </View>
    </View>
  </View>
);

export default React.memo(EstimateDetailsHeader);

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
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: scale(theme.spacing.sm),
    paddingTop: scale(theme.spacing.sm),
    paddingBottom: scale(theme.spacing.xs),
    paddingHorizontal: scale(theme.spacing.sm),
    borderBottomWidth: 2,
    borderBottomColor: Colors.TXTINPT,
  },
  customer: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.xs),
    maxWidth: '40%',
  },
  statusText: {
    flexShrink: 1,
    textAlign: 'right',
  },
});
