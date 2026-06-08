import React, {useCallback, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableHighlight,
  StyleSheet,
} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  SearchDimensions,
  increaseFontSize,
} from '../../../utils/Values';
import Search from '../../workorder/search/Search';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import moment from 'moment';
import {TOP_TABS_NAVIGATION} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';
import {useWebSocket} from '../../WebSocket/WebSocketContext';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import {MathTruncHandler} from '../../../components/MathTruncHandler';
import {useLoginDetailsStore} from '../../../store/globalStore';
import {scale} from '../../../utils/Responsive';

const CustSettings = ({route, navigation}) => {
  const {fontSize} = useFontSize();
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [loading, setLoading] = React.useState(false);
  const [search, setSearch] = useState('');
  const [customerWorkOrders, setcustomerWorkOrders] = React.useState([]);
  const {getFlagForSocketRender} = useWebSocket();
  const {saveFlagForTabRender} = useTabData();
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...woListforFilter].filter(
          item =>
            item?.work_order_id?.toString().toLowerCase().includes(lowercaseText) ||
            item?.interface_number?.toLowerCase().includes(lowercaseText) ||
            item?.description?.toLowerCase().includes(lowercaseText) ||
            item?.name?.toLowerCase().includes(lowercaseText),
        )
      : woListforFilter;
    setcustomerWorkOrders(searchResults);
    setSearch(text);
  };

  React.useEffect(() => {
    const {fetchFlag, workOrderData} = getFlagForSocketRender();
    setSocketUpdate(fetchFlag, workOrderData);
  }, [getFlagForSocketRender]);

  const setSocketUpdate = React.useCallback(
    async (fetchFlag, workOrderData) => {
      if (Array.isArray(workOrderData) && workOrderData?.length > 0) {
        const [firstEntry] = workOrderData;
        if (
          firstEntry?.operation === 'INSERT' &&
          firstEntry?.tableName === 'work_order'
        ) {
          setcustomerWorkOrders(previous => [
            ...previous,
            firstEntry?.objects[0],
          ]);
        } else if (
          firstEntry?.operation === 'UPDATE' &&
          firstEntry?.tableName === 'work_order'
        ) {
          setcustomerWorkOrders(previous =>
            previous.map(workOrder =>
              MathTruncHandler(workOrder?.work_order_id)?.toString() ===
              MathTruncHandler(firstEntry?.work_order_id)?.toString()
                ? {...workOrder, ...firstEntry?.objects[0]}
                : workOrder,
            ),
          );
        }
      }
    },
    [customerWorkOrders],
  );

  const getCustomerWoInfo = React.useCallback(() => {
    setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
        `
        SELECT
          wo.*,
          a.assignment_id,
          a.technician_code
        FROM work_order wo
        LEFT JOIN assignment a
          ON a.work_order_id = wo.work_order_id
        WHERE wo.customer_id = ?
        AND a.technician_code = ?
        `,
        [route?.params?.custItem, Tech_Id],
        (_, results) => {
          let custWoData = [];
          for (let i = 0; i < results.rows.length; i++) {
            custWoData.push(results.rows.item(i));
          }
          setcustomerWorkOrders(custWoData);
          setWoListforFilter(custWoData);
          setLoading(false);
        },
        () => {
          setLoading(false);
        },
      );
    });
  }, [route?.params?.custItem]);

  React.useEffect(() => {
    getCustomerWoInfo();
  }, [getCustomerWoInfo]);

  const formatAddress = item =>
    [item.address, item.city, item.state, item.country, item.zip_code]
      .filter(Boolean)
      .join(', ');

  const handleCardPress = useCallback(
    item => {
      saveFlagForTabRender(true);
      navigation.replace(TOP_TABS_NAVIGATION, {
        sono: item?.work_order_id,
        interfacenumber: item.interface_number,
        custNo: item.customer_id,
        customerName: route?.params?.custName,
        customerDesc: item.description,
        screen: Strings.CUSTOMER,
        from_screen: route?.params?.from_screen,
        route: route?.params,
        woName: route?.params?.woName || '',
        assignmentId: MathTruncHandler(item.assignment_id),
      });
    },
    [navigation, route, saveFlagForTabRender],
  );

  return (
    <View style={Workorderstyles.mainView}>
      {loading ? (
        <WorkOrderSkeleton />
      ) : (
        <FlatList
          data={customerWorkOrders}
          keyExtractor={item =>
            (item?.assignment_id || item?.work_order_id)?.toString()
          }
          contentContainerStyle={{flexGrow: 1}}
          ListHeaderComponent={
            woListforFilter?.length > 0 ? (
              <View style={{marginTop: 8}}>
                <Search
                  onChangeText={text => searchFilterFunction(text)}
                  placeholder={'Search'}
                  value={search}
                  width={SearchDimensions.WIDTH98}
                  height={SearchDimensions.HEIGHT}
                  borderWidth={1}
                  elevation={5}
                  borderColor={Colors.gray4}
                  backgroundColor={Colors.white}
                  inputStyle={{
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    fontSize: 15,
                    height: 42,
                    marginTop: 2,
                  }}
                  borderBottomWidth={4}
                  borderBottomColor={Colors.shadowColor}
                  isIconVisible={true}
                />
              </View>
            ) : null
          }
          renderItem={({item}) => (
            <View style={Workorderstyles.listPageMainView}>
              <TouchableHighlight
                activeOpacity={0.6}
                underlayColor={Colors.tochableColor}
                disabled={true}
                onPress={() => handleCardPress(item)}>
                <View>
                  {/* Header — WoCardHeader */}
                  <View style={styles.headerRow}>
                    <View style={styles.nameNumRow}>
                      <Text
                        numberOfLines={1}
                        style={Workorderstyles.woNameText2(fontSize)}>
                        {item.name}
                      </Text>
                      <Text
                        // numberOfLines={1}
                        style={Workorderstyles.woNameTextname(fontSize)}>
                        #{item.interface_number || item.work_order_id}
                      </Text>
                    </View>
                  </View>

                  {/* Customer + Status — WoCardAddress */}
                  <View style={Workorderstyles.woCustNameandstatusView}>
                    {route?.params?.custName ? (
                      <Text
                        numberOfLines={2}
                        style={Workorderstyles.customerText(fontSize)}>
                        {route.params.custName}
                      </Text>
                    ) : null}
                    {item.status ? (
                      <View style={styles.statusBadge}>
                        <Text style={styles.statusBadgeText(fontSize)}>
                          {item.status}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Address — WoCardAddress */}
                  {formatAddress(item).length > 0 ? (
                    <View style={Workorderstyles.addressView()}>
                      <Text style={Workorderstyles.reqDate(fontSize)}>
                        {formatAddress(item)}
                      </Text>
                    </View>
                  ) : null}

                  {/* Date — WoCardSchedule */}
                  {item.created_date ? (
                    <View style={Workorderstyles.statusMainView}>
                      <View style={styles.dateInnerRow}>
                        <Text style={Workorderstyles.reqDate(fontSize)}>
                          {moment(item.created_date).format('h:mm A')}
                        </Text>
                        <Text style={Workorderstyles.reqONDate(fontSize)}>
                          on
                        </Text>
                        <Text style={Workorderstyles.reqDate(fontSize)}>
                          {moment(item.created_date).format('MM/DD/YY')}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {/* Description — WoCardStatsRow */}
                  {item.description ? (
                    <View
                      style={[
                        Workorderstyles.descriptionView,
                        styles.descriptionBottom,
                      ]}>
                      <Text style={Workorderstyles.reqDate(fontSize)}>
                        {item.description}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </TouchableHighlight>
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.noResultsText(fontSize)}>No results found</Text>
          }
        />
      )}
    </View>
  );
};

export default CustSettings;

const styles = StyleSheet.create({
  headerRow: {
    paddingHorizontal: scale(4),
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: scale(2),
  },
  nameNumRow: {
    flexDirection: 'row',
    flexWrap:'wrap',
    flex: 1,
    alignItems: 'center',
    marginRight: scale(8),
  },
  statusBadge: {
    height: 20,
    paddingHorizontal: scale(10),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 5,
    backgroundColor: Colors.blue7 || '#007AFF',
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
  noResultsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    textAlign: 'center',
    marginTop: 20,
    color: Colors.black,
  }),
});
