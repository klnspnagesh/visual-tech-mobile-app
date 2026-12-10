import React from 'react';
import { View, Pressable, Text } from 'react-native';
import styles from './WoCardStyles';
import Strings from '../../../../utils/Strings';
import WrenchIcon from '../../../../assets/Images/WrenchOutline.svg';
import MediaIcon from '../../../../assets/Images/bookOutline.svg';
import EqptOutlineIcon from '../../../../assets/Images/EqptOutline.svg';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { theme, useThemeColors } from '../../../../theme';
import { useNodeText } from '../../../../Hooks/usePageNames';

/**
 * One size for all three icons, so the row reads as a set. These are .svg
 * components, so the <Svg> wrapper scales them with the user's icon setting -
 * do NOT wrap this in scaleIconBox(), which would apply that scale a second
 * time. See src/theme/README.md.
 */
const STAT_ICON_SIZE = theme.iconSize.sm;

const STAT_HIT_SLOP = { top: 6, bottom: 10, left: 0, right: 0 };

// Pure presentational workflow/equipment/media stats row — no data fetching, no
// zustand. WoCardStatsRow wraps this with real counts + navigation for downloaded
// work orders. Callers with no live local data (e.g. EquipmentWoCard, rendering
// work orders straight from a date-search API response) can render it with static
// counts and no press handlers for a display-only row.
const WoCardStatsIconsRow = ({
  workflowCount = 0,
  equipmentCount = 0,
  mediaCount = 0,
  onWorkflowPress,
  onEquipmentPress,
  onMediaPress,
  tourRef, // optional page-tour target ref (Work Orders list only)
  // Permission prefix of the matching detail tabs; estimates pass 'estimates.details.tabs'.
  tabsLabelPrefix = 'workOrders.details.tabs',
}) => {
  // Built-in text shows the sponsor's page names (display only); a stat with a
  // labelPath shows that tab node's own name when set (e.g. "Images").
  const nt = useNodeText();
  const themeColors = useThemeColors();
  // One definition for all three, so they cannot drift apart again.
  const stats = [
    {
      key: 'workflow',
      testID: work_order_test_ids.work_order_card_workflows,
      Icon: WrenchIcon,
      label: Strings.WORKFLOW,
      count: workflowCount,
      onPress: onWorkflowPress,
    },
    {
      key: 'equipment',
      testID: work_order_test_ids.work_order_card_equipment,
      Icon: EqptOutlineIcon,
      label: Strings.DETAILEQUIPMENTS,
      count: equipmentCount,
      onPress: onEquipmentPress,
    },
    {
      key: 'media',
      testID: work_order_test_ids.work_order_card_media,
      Icon: MediaIcon,
      label: Strings.MEDIA,
      labelPath: `${tabsLabelPrefix}.mediaCenter`,
      count: mediaCount,
      onPress: onMediaPress,
    },
  ];

  return (
    <View ref={tourRef} collapsable={false} style={styles.statsGroup}>
      {stats.map(({ key, testID, Icon, label, labelPath, count, onPress }) => (
        <Pressable
          key={key}
          testID={testID}
          accessible={true}
          accessibilityLabel={testID}
          accessibilityRole="button"
          style={styles.statItem}
          hitSlop={STAT_HIT_SLOP}
          onPress={onPress}>
          {/* <View style={styles.statTextContainer}> */}
          <Icon width={STAT_ICON_SIZE} height={STAT_ICON_SIZE} />
            <Text style={[styles.statText, { color: themeColors.link }]} numberOfLines={1}>
              {`${nt(labelPath, label)}(${count})`}
            {/* <Text style={styles.startCount} numberOfLines={1}>
              {}
            </Text> */}
            </Text>
          {/* </View> */}
        </Pressable>
      ))}
    </View>
  );
};

export default React.memo(WoCardStatsIconsRow);
