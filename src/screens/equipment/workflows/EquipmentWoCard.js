import React from 'react';
import {View, Text, TouchableHighlight, Pressable, ActivityIndicator, StyleSheet} from 'react-native';
import moment from 'moment';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {scale} from '../../../utils/Responsive';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {equipment_test_ids, work_order_test_ids} from '../../../utils/AutomationTestId';
import WoCardStatsIconsRow from '../../workorder/workorder/WoCard/WoCardStatsIconsRow';
import WoAssignmentsRow, {formatAssignmentTime} from '../../../components/WoAssignmentsRow';
import DownloadIcon from '../../../assets/Images/download.svg';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';

const formatAddress = item =>
  [item.address, item.city, item.state, item.country, item.zip_code]
    .filter(Boolean)
    .join(', ');

// walkthroughTourId: the page tour this card's 'card' step belongs to; null
// (the default) registers nothing.
const EquipmentWoCard = ({item, fontSize, isFetching, onPress, onDownloadPress, isDownloading, walkthroughTourId = null}) => {
  const cardTourRef = useWalkthroughTarget(walkthroughTourId, 'card');
  const testID = equipment_test_ids.equipment_workflow_card(item?.interface_number);
  const downloadTestID = work_order_test_ids.work_order_list_download(item?.interface_number);
  const isAssignmentCard = item?.assignment_id != null;
  const statusText = item.status;
  const displayDate = isAssignmentCard ? item.scheduled : item.work_order_date;
  const displayTime = isAssignmentCard
    ? (item.scheduled_time != null ? formatAssignmentTime(item.scheduled_time) : null)
    : (item.work_order_date ? moment(item.work_order_date).format('h:mm A') : null);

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
                #{item.interface_number}
              </Text>
            </View>
            {onDownloadPress ? (
              isDownloading ? (
                <View style={styles.downloadBtn}>
                  <ActivityIndicator size="small" color={Colors.blue7} />
                </View>
              ) : (
                <Pressable
                  testID={downloadTestID}
                  accessible={true}
                  accessibilityLabel={downloadTestID}
                  style={styles.downloadBtn}
                  hitSlop={8}
                  onPress={() => onDownloadPress(item)}>
                  <DownloadIcon width={20} height={20} color={Colors.blue7} />
                </Pressable>
              )
            ) : null}
          </View>

          {/* Customer + Status — WoCardAddress */}
          <View style={Workorderstyles.woCustNameandstatusView}>
            {item.customer?.name ? (
              <Text numberOfLines={2} style={Workorderstyles.customerText(fontSize)}>
                {item.customer.name}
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
          {displayDate ? (
            <View style={Workorderstyles.statusMainView}>
              <View style={styles.dateInnerRow}>
                {/* <Text style={Workorderstyles.reqDate(fontSize)}>
                  {moment(item.work_order_date).format('h:mm A')}
                </Text>
                <Text style={Workorderstyles.reqONDate(fontSize)}>on</Text> */}
                <Text style={Workorderstyles.reqDate(fontSize)}>
                  {moment(displayDate).format('MM/DD/YY')}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Description — WoCardStatsRow */}
          {item.description || item.work_comment || item.bill_comment ? (
            <View style={[Workorderstyles.descriptionView, styles.descriptionBottom]}>
              {item.description ? (
                <Text style={Workorderstyles.reqDate(fontSize)}>
                  <Text style={styles.fieldLabel}>Description : </Text>
                  {item.description}
                </Text>
              ) : null}
              {item.work_comment ? (
                <Text style={Workorderstyles.reqDate(fontSize)}>
                  <Text style={styles.fieldLabel}>Work Comment : </Text>
                  {item.work_comment}
                </Text>
              ) : null}
              {item.bill_comment ? (
                <Text style={Workorderstyles.reqDate(fontSize)}>
                  <Text style={styles.fieldLabel}>Bill Comment : </Text>
                  {item.bill_comment}
                </Text>
              ) : null}
            </View>
          ) : null}

      {isAssignmentCard ? (
        <WoCardStatsIconsRow
          workflowCount={item.workflow_count || 0}
          equipmentCount={item.equipment_count || 0}
          mediaCount={item.media_count || 0}/>
      ) : (
        <WoAssignmentsRow assignments={item?.assignments} />
      )}
        </View>
      </TouchableHighlight>


    </View>
  );
};

export default React.memo(EquipmentWoCard);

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
  fieldLabel: {
    fontFamily: theme.fontFamily.bold,
    color: Colors.black2,
  },
  downloadBtn: {
    marginLeft: scale(8),
    padding: scale(4),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
