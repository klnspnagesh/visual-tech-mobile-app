import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { View, Pressable, Text, Image } from 'react-native';
import styles from './WoCardStyles';
import { saveUserInLocalStorageAsync } from '../../../../services/LocalStorage';
import Workorderstyles from '../WorkorderStyles';
import { EQUIPMENT, MEDIA, TOP_TABS_NAVIGATION, WORK_FLOW } from '../../../../utils/constants';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import Strings from '../../../../utils/Strings';
import Vektor from '../../../../assets/Images/Eqptimg.png';
import WrenchIcon from '../../../../assets/Images/WrenchOutline.svg';
import MediaIcon from '../../../../assets/Images/bookOutline.svg';
import CustomText from '../../../../components/atoms/CustomText';
import WoListAttachments from '../WoListAttachments';
import { useFontSize } from '../../../../components/FontSizeContext';
import { increaseIconSize } from '../../../../utils/Values';
import { shallow, useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { fetchWorkOrderWorkflowDetails, getwoAttachmentDetails } from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';


const WoCardStatsRow = ({
  woId,
  assignId,
  navigateTo,
  navigation,
  description
}) => {
  
  const [attachments, setAttachments] = useState([]);
  const [attachCount, setAttachCount] = useState(0);
  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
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

  return (
    <View style={styles.statsRow}>
      <View style={Workorderstyles.woEquipLibMainView}>
        <Pressable
        testID={work_order_test_ids.work_order_card_workflows}
        accessible={true}
        accessibilityLabel={work_order_test_ids.work_order_card_workflows}
         style={styles.touchWrapper}
          hitSlop={{ top: 0, bottom: 10, left: 10, right: 0 }}
          onPress={async () => {
            await navigateTo(WORK_FLOW)();
          }}>
          <View style={Workorderstyles.woEqipLibInsideView}>
            <View style={Workorderstyles.wrenchIconstyle(iconSize)}>
              <WrenchIcon
                width={iconSizeValue}
                height={iconSizeValue}
              />
            </View>

            <CustomText
              txtStyle={Workorderstyles.WoEquipLibText(fontSize)}
              text={`${Strings.WORKFLOW}${workflowCount > 1 || workflowCount < 1
                  ? ''
                  : ''
                }  (${workflowCount})`}
            />
          </View>
        </Pressable>
        <Pressable
        testID={work_order_test_ids.work_order_card_equipment}
        accessible={true}
        accessibilityLabel={work_order_test_ids.work_order_card_equipment}
           style={styles.touchWrapper}
          hitSlop={{ top: 0, bottom: 10, left: 0, right: 0 }}
          onPress={async () => {
            await navigateTo(EQUIPMENT)();
          }}>
          <View style={Workorderstyles.woEqipLibInsideView}>
            <Image
              source={Vektor}
              style={Workorderstyles.eqptIconStyle(iconSize)}
            />

            <View>
              <CustomText
                txtStyle={Workorderstyles.WoEquipLibText(fontSize)}
                text={`Equipment (${equipmentCount})`}
              />
            </View>
          </View>
        </Pressable>

        <Pressable
        testID={work_order_test_ids.work_order_card_media}
        accessible={true}
        accessibilityLabel={work_order_test_ids.work_order_card_media}
           style={styles.touchWrapper}
          hitSlop={{ top: 0, bottom: 10, left: 0, right: 0 }}
          onPress={async () => {
            await navigateTo(MEDIA)();
          }}>
          <View style={Workorderstyles.woEqipLibInsideView}>
            <View style={Workorderstyles.libraryIcon(iconSize)}>
              <MediaIcon
                width={iconSizeValue}
                height={iconSizeValue}
              />
            </View>

            <CustomText
              txtStyle={Workorderstyles.WoEquipLibText(fontSize)}
              text={`${Strings.MEDIA} (${attachCount})`}
            />
          </View>
        </Pressable>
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