import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {formTextStyles} from '../../../components/form';
import {theme, useThemeColors} from '../../../theme';
import Colors from '../../../utils/Colors';
import {scale} from '../../../utils/Responsive';
import {estimate_details_test_ids} from '../../../utils/AutomationTestId';
import textStyles from './estimateDetails.styles';
import BackIcon from '../../../assets/Images/HeaderBack.svg';
import KebabIcon from '../../../assets/Images/HeaderKebab.svg';
import PlusIcon from '../../../assets/Images/PlusMain.svg';
import ChevronDownSmallIcon from '../../../assets/Images/ChevronDownSmall.svg';
import ActionMenu from '../../../components/molecules/ActionMenu';
import TitleTooltipModal from '../../../components/molecules/TitleTooltipModal';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';

const HIT_SLOP = {top: 12, bottom: 12, left: 12, right: 12};

/**
 * Figma "Mobile Navigation" on Estimate / Details: back, title, menu, then the
 * customer link and status.
 * titleName / titleNumber: the title in two parts, so the name ellipsizes and the
 * number never does (title is the fallback, and the long-press tooltip's text).
 * menuItems: the ⋮ menu for the current tab (ActionMenu items, e.g. the Media tab's
 * Add media / Customer View / Share / Search); without any it stays display-only.
 * addAction: optional { onPress, testID } - a "+" before the ⋮ (Workflows tab: add a
 * workflow, as on the work order Workflows tab).
 * walkthroughTourId: the page tour of the open tab, if it has one; the status
 * row and the menu register as its 'status' and 'menu' steps. null registers nothing.
 * TODO: customer link and status change are display-only for now.
 */
const EstimateDetailsHeader = ({
  title,
  titleName,
  titleNumber,
  customerName,
  status,
  onBack,
  menuItems,
  addAction,
  walkthroughTourId = null,
}) => {
  const themeColors = useThemeColors();
  // Long-press the title to see it in full, as on the work order header (DynamicHeader).
  const [showTitleTooltip, setShowTitleTooltip] = useState(false);
  useEffect(() => {
    if (!showTitleTooltip) {
      return undefined;
    }
    const timer = setTimeout(() => setShowTitleTooltip(false), 2500);
    return () => clearTimeout(timer);
  }, [showTitleTooltip]);
  const titleTooltipText = (title ?? `${titleName ?? ''} ${titleNumber ?? ''}`).trim();

  const statusTourRef = useWalkthroughTarget(walkthroughTourId, 'status');
  const menuTourRef = useWalkthroughTarget(walkthroughTourId, 'menu');

  return (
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
      {/* <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
        {title}
      </Text> */}
      {/* Like the work order header: the name ellipsizes, the number never does. */}
      <Pressable
        testID={estimate_details_test_ids.header_title}
        accessible={true}
        accessibilityLabel={estimate_details_test_ids.header_title}
        onLongPress={() => setShowTitleTooltip(true)}
        style={styles.title}>
        <Text style={[styles.titleText, styles.titleName]} numberOfLines={1} ellipsizeMode="tail">
          {titleName ?? title}
        </Text>
        {titleNumber ? (
          <Text style={[styles.titleText, styles.titleNumber]} numberOfLines={1}>
            {' '}{titleNumber}
          </Text>
        ) : null}
      </Pressable>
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
        <View ref={menuTourRef} collapsable={false}>
          <ActionMenu
            items={menuItems}
            triggerTestID={estimate_details_test_ids.header_menu}
            hitSlop={HIT_SLOP}>
            <KebabIcon width={theme.iconSize.base} height={theme.iconSize.base} />
          </ActionMenu>
        </View>
      ) : (
        <KebabIcon width={theme.iconSize.base} height={theme.iconSize.base} />
      )}
    </View>

    <View ref={statusTourRef} collapsable={false} style={styles.statusRow}>
      <Text style={[textStyles.link, styles.customer, { color: themeColors.link }]} numberOfLines={1}>
        {customerName}
      </Text>
      <View style={styles.status}>
        <Text style={[textStyles.text, styles.statusText]} numberOfLines={1}>
          {status}
        </Text>
        <ChevronDownSmallIcon width={theme.iconSize.xs} height={theme.iconSize.xs} />
      </View>
    </View>
    <TitleTooltipModal
      visible={showTitleTooltip && titleTooltipText.length > 0}
      text={titleTooltipText}
    />
  </View>
  );
};

export default React.memo(EstimateDetailsHeader);

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
    paddingHorizontal: scale(theme.spacing.xs),
  },
  title: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  titleText: {
    ...formTextStyles.headerBold,
  },
  titleName: {
    flexShrink: 1,
  },
  titleNumber: {
    flexShrink: 0,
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
