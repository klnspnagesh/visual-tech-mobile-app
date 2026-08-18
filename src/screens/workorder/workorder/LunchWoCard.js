import {
  View,
  TouchableHighlight,
  Text,
} from 'react-native';
import React from 'react';
import moment from 'moment';
import Workorderstyles from './WorkorderStyles';
import { SubNavigation } from '../../../navigation/SubNavigation';
import {
  TOP_TABS_NAVIGATION,
} from '../../../utils/constants';
import CustomText from '../../../components/atoms/CustomText';
import Colors, { getContrastTextColor } from '../../../utils/Colors';
import Strings from '../../../utils/Strings';
import {
  alignProps,
  FontsFamily,
  FontsValues,
  FontWeight,
  increaseFontSize,
  JustifyContentProps,
  LettersSpacing,
} from '../../../utils/Values';
import { useFontSize } from '../../../components/FontSizeContext';
import 'react-native-get-random-values';
import { shallow, useWorkOrderListStore } from '../Store/WorkOrderListStore';
import { useAssignmentTechnicians } from '../../workorderdetails/WorkorderContainer/AssignSectionData/useAssignSplitData';
import { work_order_test_ids } from '../../../utils/AutomationTestId';


const LunchWoCard = ({ navigation, assignmentId }) => {
  const { fontSize } = useFontSize();

  const item = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId],
    shallow
  );
  const TechData = useAssignmentTechnicians(assignmentId);

  const scheduledTime = Array.isArray(TechData)
    ? TechData[0]?.scheduled_time
    : TechData?.scheduled_time || '';

  const scheduledDate = Array.isArray(TechData)
    ? TechData[0]?.scheduled
    : TechData?.scheduled || '';

  const bgColor =
    item?.status_data?.color ?? Colors.STATUS_DEFAULT_COLOR;
  const textColor = getContrastTextColor(bgColor);

  const formatViewDate = dateStr => {
    if (!dateStr) return 'Select Date';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].padStart(2, '0');
      return `${month}/${day}/${year}`;
    }
    return dateStr;
  };


  return (
    <View style={Workorderstyles.listPageMainView}>
      <TouchableHighlight
        testID={work_order_test_ids.lunch_wo_card(assignmentId)}
        accessible={true}
        accessibilityLabel={work_order_test_ids.lunch_wo_card(assignmentId)}
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        onPress={() => {
          SubNavigation({
            to: TOP_TABS_NAVIGATION,
            params: {
              sono: item?.id,
              interfacenumber: item?.interfacenumber,
              custNo: item?.Customer?.id,
              customerName: item?.Customer?.name,
              customerDesc: item?.Customer?.description
                ? item?.Customer?.description
                : '',
              // cookies: params?.cookies,
              woObject: item,
              woName: item?.name || '',
              screen: Strings.DETAILS,
              assignmentId: item.assignment_id || item.assignmentId,
            },
            navigation: navigation,
          });
        }}>
        <View key={item.assignment_id || item.assignmentId} style={{padding:4}}>

          <View style={Workorderstyles.woCustNameandstatusView}>
            <View style={Workorderstyles.namenumView}>
              <Text
                numberOfLines={1}
                style={Workorderstyles.woNameText2(fontSize)}>
                LUNCH
              </Text>
              <Text
                style={Workorderstyles.woNameTextname(fontSize)}
                numberOfLines={1}>
                #{item?.interfacenumber ? item?.interfacenumber : item?.id}
              </Text>
            </View>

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
                text={Strings.LUNCH}
              />
            </View>


          </View>
          <View style={Workorderstyles.statusMainView}>
            {(scheduledTime?.trim().length > 0 ||
              scheduledDate?.trim().length > 0) && (
                <View style={Workorderstyles.reqDate}>
                  <View style={{ flexDirection: 'row' }}>
                    <CustomText
                      txtStyle={Workorderstyles.reqDate(fontSize)}
                      text={moment(scheduledTime, 'HH:mm:ss')
                        .local()
                        .format('h:mm A')
                        .replace(':00', '')}
                    />
                    <View>
                      <Text style={Workorderstyles.reqONDate(fontSize)}>
                        on
                      </Text>
                    </View>

                    <CustomText
                      txtStyle={Workorderstyles.reqDate(fontSize)}
                      text={formatViewDate(scheduledDate)}
                    />
                  </View>
                </View>
              )}
          </View>
        </View>
      </TouchableHighlight>
    </View>
  );
};

export default LunchWoCard;
