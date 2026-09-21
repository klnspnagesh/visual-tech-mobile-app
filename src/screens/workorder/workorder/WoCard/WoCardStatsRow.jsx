import React, { useEffect, useState } from 'react';
import { View, Pressable, Text } from 'react-native';
import styles from './WoCardStyles';
import Workorderstyles from '../WorkorderStyles';
import { EQUIPMENT, MEDIA, WORK_FLOW } from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';
import WrenchIcon from '../../../../assets/Images/WrenchOutline.svg';
import MediaIcon from '../../../../assets/Images/bookOutline.svg';
import EqptOutlineIcon from '../../../../assets/Images/EqptOutline.svg';
import CustomText from '../../../../components/atoms/CustomText';
import WoListAttachments from '../WoListAttachments';
import { useFontSize } from '../../../../components/FontSizeContext';
import { shallow, useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { fetchWorkOrderWorkflowDetails, getwoAttachmentDetails } from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { theme } from '../../../../theme';

/**
 * One size for all three icons, so the row reads as a set. These are .svg
 * components, so the <Svg> wrapper scales them with the user's icon setting -
 * do NOT wrap this in scaleIconBox(), which would apply that scale a second
 * time. See src/theme/README.md.
 */
const STAT_ICON_SIZE = theme.iconSize.sm;

const STAT_HIT_SLOP = { top: 6, bottom: 10, left: 0, right: 0 };

const WoCardStatsRow = ({
  woId,
  assignId,
  navigateTo,
  navigation,
  description
}) => {
  
  const [attachments, setAttachments] = useState([]);
  const [attachCount, setAttachCount] = useState(0);
  const { fontSize } = useFontSize();
  const HandleAttachCount = count => {
    setAttachCount(count);
  };
  const equipmentCount = useWorkOrderListStore(
    state => state.workOrdersById[assignId]?.equipmentCount || 0
  );
  const workflowCount = useWorkOrderListStore(state => state.workOrdersById[assignId]?.workflow_count || 0);

  const woStatFlags = useWorkOrderListStore(
  state => state.woStatRenderFlagsById[woId],
  shallow
);

const fetchStatCount = async (id, flags) => {
  const { updateWorkOrderField, getWoStatsBasedOnId } =
    useWorkOrderListStore.getState();

  try {
    const [attachmentDetails, workflowRes] = await Promise.all([
      flags.attachment ? getwoAttachmentDetails(id) : null,
      flags.workflow ? fetchWorkOrderWorkflowDetails(id) : null
    ]);
    if (flags.attachment) {
      setAttachments(attachmentDetails || []);
      setAttachCount(attachmentDetails?.length || 0);
    }

    if (flags.workflow) {
      updateWorkOrderField(assignId, 'workflow_count', workflowRes);
    }

    getWoStatsBasedOnId(id, {
      ...(flags.attachment && { attachment: false }),
      ...(flags.workflow && { workflow: false }),
    });

  } catch (error) {
    console.error('Failed to fetch stats:', error);
  }
};


useEffect(() => {
  fetchStatCount(woId, { attachment: true, workflow: false });
}, [woId]);

useEffect(() => {
  if (!woStatFlags) return;

  if (woStatFlags.attachment || woStatFlags.workflow) {
    fetchStatCount(woId, woStatFlags);
  }
}, [woStatFlags]);

  // One definition for all three, so they cannot drift apart again.
  const stats = [
    {
      key: 'workflow',
      testID: work_order_test_ids.work_order_card_workflows,
      Icon: WrenchIcon,
      label: Strings.WORKFLOW,
      count: workflowCount,
      route: WORK_FLOW,
    },
    {
      key: 'equipment',
      testID: work_order_test_ids.work_order_card_equipment,
      Icon: EqptOutlineIcon,
      label: Strings.EQUIPMENTS,
      count: equipmentCount,
      route: EQUIPMENT,
    },
    {
      key: 'media',
      testID: work_order_test_ids.work_order_card_media,
      Icon: MediaIcon,
      label: Strings.MEDIA,
      count: attachCount,
      route: MEDIA,
    },
  ];

  return (
    <View style={styles.statsRow}>
      <View style={styles.statsGroup}>
        {stats.map(({ key, testID, Icon, label, count, route }) => (
          <Pressable
            key={key}
            testID={testID}
            accessible={true}
            accessibilityLabel={testID}
            accessibilityRole="button"
            style={styles.statItem}
            hitSlop={STAT_HIT_SLOP}
            onPress={async () => {
              await navigateTo(route)();
            }}>
            <Icon width={STAT_ICON_SIZE} height={STAT_ICON_SIZE} />
            <View style={styles.statTextContainer}>
            <Text style={styles.statText} numberOfLines={1}>
              {`${label}`}
            </Text>
            <Text style={styles.startCount} numberOfLines={1}>
              {`(${count})`}
            </Text>
            </View>
          </Pressable>
        ))}
      </View>
      {description ? (
        <View style={Workorderstyles.descriptionView}>
          <CustomText
          testID={work_order_test_ids.work_order_card_description}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_card_description}
            txtStyle={Workorderstyles.reqDate(fontSize)}
            text={description}
          />
        </View>
      ) : (
        ''
      )}
      <View style={{ marginTop: 4 }}>
        <WoListAttachments
          assignId={assignId}
          woId={woId}
          attachmentList={attachments}
          navigation={navigation}
          HandleAttachCount={HandleAttachCount}
        />
      </View>
    </View>
  );
};

export default React.memo(WoCardStatsRow);