import React from 'react';
import {View, Text, TouchableHighlight, StyleSheet} from 'react-native';
import {ActivityIndicator} from 'react-native-paper';
import moment from 'moment';
import Colors from '../../../utils/Colors';
import {FontsFamily, FontsValues, increaseFontSize} from '../../../utils/Values';
import {scale} from '../../../utils/Responsive';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {equipment_test_ids} from '../../../utils/AutomationTestId';
import WoAssignmentsRow from '../../../components/WoAssignmentsRow';

const formatAddress = item =>
  [item.address, item.city, item.state, item.country, item.zip_code]
    .filter(Boolean)
    .join(', ');

const EquipmentWoCard = ({item, fontSize, isFetching, onPress}) => {
  const testID = equipment_test_ids.equipment_workflow_card(item?.interface_number);

  return (
    <View style={Workorderstyles.listPageMainView}>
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
              {isFetching && (
                <ActivityIndicator
                  size="small"
                  color={Colors.blue7}
                  style={styles.statusLoader}
                />
              )}
            </View>
          </View>

          {/* Address — WoCardAddress */}
          {formatAddress(item).length > 0 ? (
            <View style={Workorderstyles.addressView()}>
              <Text style={Workorderstyles.reqDate(fontSize)}>{formatAddress(item)}</Text>
            </View>
          ) : null}

          {/* Date — WoCardSchedule */}
          {item.work_order_date ? (
            <View style={Workorderstyles.statusMainView}>
              <View style={styles.dateInnerRow}>
                <Text style={Workorderstyles.reqDate(fontSize)}>
                  {moment(item.work_order_date).format('h:mm A')}
                </Text>
                <Text style={Workorderstyles.reqONDate(fontSize)}>on</Text>
                <Text style={Workorderstyles.reqDate(fontSize)}>
                  {moment(item.work_order_date).format('MM/DD/YY')}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Description — WoCardStatsRow */}
          {item.description ? (
            <View style={[Workorderstyles.descriptionView, styles.descriptionBottom]}>
              <Text style={Workorderstyles.reqDate(fontSize)}>{item.description}</Text>
            </View>
          ) : null}
        </View>
      </TouchableHighlight>

      <WoAssignmentsRow assignments={item?.assignments} />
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
    height: 20,
    paddingHorizontal: scale(10),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 5,
    backgroundColor: Colors.blue7 || '#007AFF',
  },
  statusLoader: {
    position: 'absolute',
    top: 26,
    right: 0,
  },
  statusBadgeText: fontSize => ({
    color: '#fff',
    fontSize: increaseFontSize(FontsValues.VERYSMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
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
