import React, { use } from 'react';
import { View, Text } from 'react-native';
import styles from './WoCardStyles';
import Workorderstyles from '../WorkorderStyles';
import { useFontSize } from '../../../../components/FontSizeContext';
import CustomText from '../../../../components/atoms/CustomText';
import Colors, { getContrastTextColor } from '../../../../utils/Colors';
import { alignProps, FontsFamily, FontsValues, FontWeight, increaseFontSize, JustifyContentProps, LettersSpacing } from '../../../../utils/Values';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';

const WoCardAddress = ({assignId, address, statusData, status }) => {
  const customerName = useWorkOrderListStore((state) => state.customersById[state.assignments[assignId]?.customerId]?.name);
  const { fontSize, iconSize } = useFontSize();
  const orientation = HandleModeChange();
  const bgColor =
    statusData?.color ?? Colors.STATUS_DEFAULT_COLOR;
  const textColor = getContrastTextColor(bgColor);

  return (
    <View>
      <View style={Workorderstyles.woCustNameandstatusView}>
        {customerName && (
          <View style={Workorderstyles.custNameView}>
            <CustomText
              txtStyle={Workorderstyles.customerText(fontSize)}
              text={customerName}
              numberOfLines={2}
            />
          </View>
        )}

        <View>

          <View
            style={{
              backgroundColor: bgColor?.length > 0 ? bgColor : Colors.STATUS_DEFAULT_COLOR,
              marginLeft: 3,
              height: 20,
              paddingHorizontal: 10,
              justifyContent: JustifyContentProps.CONTENTCENTER,
              alignItems: alignProps.ITEMSCENTER,
              borderRadius: 5,
              flexWrap: 'wrap',
            }}>
            <CustomText
              txtStyle={{
                color: textColor,
                fontSize: increaseFontSize(
                  FontsValues.VERYSMALL,
                  fontSize,
                ),
                numberOfLines: 1,
                fontFamily: FontsFamily.SOFIAPROREGULAR,
                letterSpacing: LettersSpacing.EMTIGHT,
                fontWeight: FontWeight.BOLD,
              }}
              text={status}
            />
          </View>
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
              txtStyle={Workorderstyles.reqDate(fontSize)}
              text={[
                address?.street_1 || item?.address,
                address?.city || item?.city,
                address?.state || item?.state,
                address?.country || item?.country,
                address?.zip || item?.zip_code,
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