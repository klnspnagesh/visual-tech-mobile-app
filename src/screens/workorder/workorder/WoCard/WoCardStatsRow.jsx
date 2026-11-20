import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import styles from './WoCardStyles';
import Workorderstyles from '../WorkorderStyles';
import { EQUIPMENT, MEDIA, WORK_FLOW } from '../../../../utils/constants';
import CustomText from '../../../../components/atoms/CustomText';
import WoListAttachments from '../WoListAttachments';
import WoCardStatsIconsRow from './WoCardStatsIconsRow';
import { useFontSize } from '../../../../components/FontSizeContext';
import { shallow, useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { fetchWorkOrderWorkflowDetails, getwoAttachmentDetails } from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { useWalkthroughTarget } from '../../../../components/organisms/walkthrough/walkthroughRegistry';

const WoCardStatsRow = ({
  woId,
  assignId,
  navigateTo,
  navigation,
  description,
  workComment,
  billComment,
  isRemotePreview = false,
  previewMediaCount = 0,
  walkthroughTourId = null,
}) => {
  const countsTourRef = useWalkthroughTarget(walkthroughTourId, 'counts');
  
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
  // A preview has nothing in SQLite yet; its counts come from the API row.
  if (isRemotePreview) return;
  fetchStatCount(woId, { attachment: true, workflow: false });
}, [woId, isRemotePreview]);

useEffect(() => {
  if (!woStatFlags) return;

  if (woStatFlags.attachment || woStatFlags.workflow) {
    fetchStatCount(woId, woStatFlags);
  }
}, [woStatFlags]);

  return (
    <View style={styles.statsRow}>
      <WoCardStatsIconsRow
        workflowCount={workflowCount}
        equipmentCount={equipmentCount}
        mediaCount={isRemotePreview ? previewMediaCount || 0 : attachCount}
        onWorkflowPress={async () => {
          await navigateTo(WORK_FLOW)();
        }}
        onEquipmentPress={async () => {
          await navigateTo(EQUIPMENT)();
        }}
        onMediaPress={async () => {
          await navigateTo(MEDIA)();
        }}
        tourRef={countsTourRef}
      />
      {description || workComment || billComment ? (
        <View style={Workorderstyles.descriptionView}>
          {description ? (
            <CustomText
            testID={work_order_test_ids.work_order_card_description}
            accessible={true}
            accessibilityLabel={work_order_test_ids.work_order_card_description}
              txtStyle={Workorderstyles.reqDate(fontSize)}
              text={<><Text style={Workorderstyles.woCardFieldLabel}>Description : </Text>{description}</>}
            />
          ) : null}
          {workComment ? (
            <CustomText
            testID={work_order_test_ids.work_order_card_work_comment}
            accessible={true}
            accessibilityLabel={work_order_test_ids.work_order_card_work_comment}
              txtStyle={Workorderstyles.reqDate(fontSize)}
              text={<><Text style={Workorderstyles.woCardFieldLabel}>Work Comment : </Text>{workComment}</>}
            />
          ) : null}
          {billComment ? (
            <CustomText
            testID={work_order_test_ids.work_order_card_bill_comment}
            accessible={true}
            accessibilityLabel={work_order_test_ids.work_order_card_bill_comment}
              txtStyle={Workorderstyles.reqDate(fontSize)}
              text={<><Text style={Workorderstyles.woCardFieldLabel}>Bill Comment : </Text>{billComment}</>}
            />
          ) : null}
        </View>
      ) : (
        ''
      )}
      {!isRemotePreview && (
        <View style={{ marginTop: 4 }}>
          <WoListAttachments
            assignId={assignId}
            woId={woId}
            attachmentList={attachments}
            navigation={navigation}
            HandleAttachCount={HandleAttachCount}
          />
        </View>
      )}
    </View>
  );
};

export default React.memo(WoCardStatsRow);