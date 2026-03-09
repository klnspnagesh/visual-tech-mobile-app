import React, { useState } from 'react';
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


const WoCardStatsRow = ({
  item,
  assignId,
  navigation,
}) => {
  const customerData = useWorkOrderListStore((state) => state.customersById[state.assignments[assignId]?.customerId]);
  const [attachCount, setAttachCount] = useState(
    item?.attachments_count ?? (item?.attachments ? item?.attachments.length : 0),
  );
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

  return (
    <View style={styles.statsRow}>
      <View style={Workorderstyles.woEquipLibMainView}>
        <Pressable
          hitSlop={{ top: 0, bottom: 10, left: 10, right: 0 }}
          onPress={async () => {
            const navParams = {
              sono: item?.id,
              interfacenumber: item?.interfacenumber,
              custNo: customerData?.id,
              customerName: customerData?.name,
              customerDesc: customerData?.description
                ? customerData?.description
                : '',
              jobStatus: item?.status,
              attachment: item?.attachments,
              woObject: item,
              woName: item?.name || '',
              screen: WORK_FLOW,
              assignmentId: assignId,
            }
            SubNavigation({
              to: TOP_TABS_NAVIGATION,
              params: navParams,
              navigation: navigation,
            });
            let navigationObject = JSON.stringify({
              to: TOP_TABS_NAVIGATION,
              params: navParams,
              navigation: navigation,
            });
            await saveUserInLocalStorageAsync(
              navigationObject,
              'dynamicNavigation',
            );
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
            SubNavigation({
              to: EQUIPMENT,
              params: {
                woId: item?.id,
                custId: customerData?.id,
                orderAttachments: item?.attachments,
                sono: item?.id,
                interfacenumber: item?.interfacenumber,
                custNo: customerData?.id,
                customerName: customerData?.name,
                equipmentId: '',
                customerDesc: customerData?.description,
                jobStatus: item?.status,
                pageName: 'equipment',
                params: {
                  route: {
                    sono: item?.id,
                    customerName: customerData?.name,
                  },
                },
              },
              navigation: navigation,
            });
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
            SubNavigation({
              to: TOP_TABS_NAVIGATION,
              params: {
                sono: item?.id,
                interfacenumber: item?.interfacenumber
                  ? item?.interfacenumber
                  : item?.interface_id,
                custNo: customerData?.id,
                customerName: customerData?.name,
                customerDesc: customerData?.description
                  ? customerData?.description
                  : '',
                jobStatus: item?.status,
                attachment: item?.attachments,
                woObject: item,
                woName: item?.name || '',
                screen: MEDIA,
                assignmentId: assignId,
              },
              navigation: navigation,
            });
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
      {/* <View style={{ marginTop: 4 }}>
        <WoListAttachments
          attachmentList={item?.attachments}
          data={item}
          imageViewExpanded={imageViewExpanded}
          setimageViewExpanded={setimageViewExpanded}
          navigation={navigation}
          HandleAttachCount={HandleAttachCount}

        />
      </View> */}
    </View>
  );
};

export default React.memo(WoCardStatsRow);