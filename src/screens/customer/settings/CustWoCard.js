import React from 'react';
import {View, Text, TouchableHighlight, StyleSheet} from 'react-native';
import moment from 'moment';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {scale} from '../../../utils/Responsive';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {customer_test_ids} from '../../../utils/AutomationTestId';
import WoAssignmentsRow from '../../../components/WoAssignmentsRow';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';

const formatAddress = item =>
  [item.address, item.city, item.state, item.country, item.zip_code]
    .filter(Boolean)
    .join(', ');

// walkthroughTourId: the page tour whose 'card' and 'assignments' steps this
// card registers for (the customer Work Orders tab passes its tour). Null registers nothing.
const CustWoCard = ({item, fontSize, isFetching, custName, onPress, walkthroughTourId = null}) => {
  const testID = customer_test_ids.customer_settings_wo_card(item?.work_order_id);
  const cardTourRef = useWalkthroughTarget(walkthroughTourId, 'card');
  const assignmentsTourRef = useWalkthroughTarget(walkthroughTourId, 'assignments');

  return (
    <View ref={cardTourRef} collapsable={false} style={Workorderstyles.listPageMainView}>
      <TouchableHighlight
        testID={testID}
        accessible={true}
        accessibilityLabel={testID}
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        disabled={isFetching}
        onPress={() => onPress(item)}>
        <View>
          {/* Header — WoCardHeader */}
          <View style={styles.headerRow}>
            <View style={styles.nameNumRow}>
              <Text numberOfLines={1} style={Workorderstyles.woNameText2(fontSize)}>
                {item.name}
              </Text>
              <Text style={Workorderstyles.woNameTextname(fontSize)}>
                #{item.interface_number || item.work_order_id}
              </Text>
            </View>
          </View>

          {/* Customer + Status — WoCardAddress */}
          <View style={Workorderstyles.woCustNameandstatusView}>
            {custName ? (
              <Text numberOfLines={2} style={Workorderstyles.customerText(fontSize)}>
                {custName}
              </Text>
            ) : null}
            <View style={styles.statusColumn}>
              {item.status ? (
                <View style={styles.statusBadge}>
                  <Text style={styles.statusBadgeText(fontSize)}>{item.status}</Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* Address — WoCardAddress */}
          {formatAddress(item).length > 0 ? (
            <View style={Workorderstyles.addressView()}>
              <Text style={Workorderstyles.reqDate(fontSize)}>{formatAddress(item)}</Text>
            </View>
          ) : null}

          {/* Date — WoCardSchedule */}
          {item.created_date ? (
            <View style={Workorderstyles.statusMainView}>
              <View style={styles.dateInnerRow}>
                {/* <Text style={Workorderstyles.reqDate(fontSize)}>
                  {moment(item.created_date).format('h:mm A')}
                </Text> */}
                {/* <Text style={Workorderstyles.reqONDate(fontSize)}>on</Text> */}
                <Text style={Workorderstyles.reqDate(fontSize)}>
                  {moment(item.created_date).format('MM/DD/YY')}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Description — WoCardStatsRow */}
          {item.description || item.work_comment || item.bill_comment ? (
            <View style={[Workorderstyles.descriptionView, styles.descriptionBottom]}>
              {item.description ? (
                <Text style={Workorderstyles.reqDate(fontSize)}>
                  <Text style={Workorderstyles.woCardFieldLabel}>Description : </Text>
                  {item.description}
                </Text>
              ) : null}
              {item.work_comment ? (
                <Text style={Workorderstyles.reqDate(fontSize)}>
                  <Text style={Workorderstyles.woCardFieldLabel}>Work Comment : </Text>
                  {item.work_comment}
                </Text>
              ) : null}
              {item.bill_comment ? (
                <Text style={Workorderstyles.reqDate(fontSize)}>
                  <Text style={Workorderstyles.woCardFieldLabel}>Bill Comment : </Text>
                  {item.bill_comment}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </TouchableHighlight>

      <View ref={assignmentsTourRef} collapsable={false}>
        <WoAssignmentsRow assignments={item?.assignments} />
      </View>
    </View>
  );
};

export default React.memo(CustWoCard);

const styles = StyleSheet.create({
  headerRow: {
    paddingHorizontal: scale(4),
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: scale(2),
  },
  nameNumRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
    alignItems: 'center',
    marginRight: scale(8),
  },
  statusColumn: {
    alignItems: 'flex-end',
    position: 'relative',
  },
  statusBadge: {
    minHeight: 20,
    paddingHorizontal: scale(10),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 5,
    backgroundColor: Colors.blue7 || '#007AFF',
  },
  statusBadgeText: fontSize => ({
    color: '#fff',
    fontSize: theme.fontSize.xxs,
    fontFamily: theme.fontFamily.regular,
    fontWeight: 'bold',
  }),
  dateInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  descriptionBottom: {
    marginBottom: scale(6),
  },
});
