import React, { useLayoutEffect, useState } from 'react';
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
import { getwoAttachmentDetails } from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';


const WoCardStatsRow = ({
  item,
  assignId,
  navigateTo,
  navigation
}) => {
  
  const [attachments, setAttachments] = useState([]);
  const [attachCount, setAttachCount] = useState(0);
  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const HandleAttachCount = count => {
    setAttachCount(count);
  };
  const equipmentCount = useWorkOrderListStore(
      state => state.assignments[assignId]?.equipmentIds || [],
      shallow
    ).length;
   const workflowCount = item?.workflow_count ?? (item?.workflows ? item.workflows.length : 0);

  const fetchAttachments = async () => {
    try {
      const res = await getwoAttachmentDetails(item?.id);
      setAttachments(res || []);
      setAttachCount(res?.length || 0);
    } catch (error) {
      console.error('Failed to fetch attachments:', error);
    }
  };

    useLayoutEffect(() => {
    // Update attachCount if item.attachments changes
    fetchAttachments();
  }, []);
   

  return (
    <View style={styles.statsRow}>
      <View style={Workorderstyles.woEquipLibMainView}>
        <Pressable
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
      {item?.description ? (
        <View style={Workorderstyles.descriptionView}>
          <CustomText
            txtStyle={Workorderstyles.reqDate(fontSize)}
            text={item?.description}
          />
        </View>
      ) : (
        ''
      )}

      <View style={{ marginTop: 4 }}>
        <WoListAttachments
          assignId={assignId}
          attachmentList={attachments}
          navigation={navigation}
          HandleAttachCount={HandleAttachCount}
        />
      </View>
    </View>
  );
};

export default React.memo(WoCardStatsRow);