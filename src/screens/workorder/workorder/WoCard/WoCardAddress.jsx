import React, { use } from 'react';
import { View, Text } from 'react-native';
import styles from './WoCardStyles';
import Workorderstyles from '../WorkorderStyles';
import { useFontSize } from '../../../../components/FontSizeContext';
import CustomText from '../../../../components/atoms/CustomText';
import Colors, { getContrastTextColor } from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import { alignProps, JustifyContentProps } from '../../../../utils/Values';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { scale } from '../../../../utils/Responsive';
import { useWalkthroughTarget } from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import WoStatusSyncIcon from '../../../../components/molecules/WoStatusSyncIcon';

const WoCardAddress = ({assignId, address, statusData, walkthroughTourId = null }) => {
  const statusTourRef = useWalkthroughTarget(walkthroughTourId, 'status');
  const customerName = useWorkOrderListStore((state) => state.customersById[state.assignments[assignId]?.customerId]?.name);
  const assignStatus = useWorkOrderListStore((state) => state.workOrdersById[assignId]?.assignStatus);
  const workOrderId = useWorkOrderListStore((state) => state.assignments[assignId]?.woId);
  const { fontSize } = useFontSize();
  const orientation = HandleModeChange();
  const bgColor =
    statusData?.color ?? Colors.STATUS_DEFAULT_COLOR;
  const textColor = getContrastTextColor(bgColor);

  return (
    <View>
      <View style={Workorderstyles.woCustNameandstatusView}>
        {customerName && (
          <CustomText
          testID={work_order_test_ids.work_order_card_customer_name}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_card_customer_name}
            txtStyle={Workorderstyles.customerText(fontSize)}
            text={customerName}
            numberOfLines={2}
          />
        )}

        <View style={{ flexDirection: 'row', alignItems: alignProps.ITEMSCENTER }}>

          <View
          ref={statusTourRef}
          testID={work_order_test_ids.work_order_card_status_badge}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_card_status_badge}
            style={{
              backgroundColor: bgColor?.length > 0 ? bgColor : Colors.STATUS_DEFAULT_COLOR,
              // marginLeft: 3,
              minHeight: 20,
              paddingHorizontal: scale(10),
              justifyContent: JustifyContentProps.CONTENTCENTER,
              alignItems: alignProps.ITEMSCENTER,
              borderRadius: 5,
              flexWrap: 'wrap',
            }}>
            <CustomText
              txtStyle={{
                color: textColor,
                fontSize: theme.fontSize.xxs,
                numberOfLines: 1,
                fontFamily: theme.fontFamily.regular,
                letterSpacing: theme.letterSpacing.widest,
                fontWeight: theme.fontWeight.bold,
              }}
              text={assignStatus || statusData?.status || ''}
            />
          </View>
          {/* yellow / green / red: the last status change sending, synced, refused by the ERP */}
          <WoStatusSyncIcon
            workOrderId={workOrderId}
            testID={work_order_test_ids.work_order_card_status_sync}
          />
        </View>
      </View>

      {(
        address?.street_1?.trim()?.length > 0 ||
        address?.city?.trim()?.length > 0 ||
        address?.state?.trim()?.length > 0 ||
        address?.country?.trim()?.length > 0 ||
        address?.zip?.trim()?.length > 0
      ) && (
          <View style={Workorderstyles.addressView(orientation)}>
            <CustomText
              testID={work_order_test_ids.work_order_card_address}
              accessible={true}
              accessibilityLabel={work_order_test_ids.work_order_card_address}
              txtStyle={Workorderstyles.reqDate(fontSize)}
              text={[
                address?.street_1,
                address?.city,
                address?.state,
                address?.country,
                address?.zip,
              ]
                .filter(Boolean)
                .join(', ')}
            />
          </View>
        )}

    </View>
  );
};

export default React.memo(WoCardAddress);