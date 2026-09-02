import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableHighlight,
  StyleSheet,
  RefreshControl,
  Modal,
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
import {MathTruncHandler, MathTruncStringHandler} from '../../../components/MathTruncHandler';
import {useLoginDetailsStore} from '../../../store/globalStore';
import {scale} from '../../../utils/Responsive';
import { ActivityIndicator } from 'react-native-paper';
import { fetchDetails } from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import {
  // checkRecordExists,
  getTechDataApi,
  ProcessTechDataApi,
  processWoAttachmentApi,
  searchWorkordersBasedCustomerApi,
  getHighestAssignment,
  fetchLocalWorkOrderAndAssignment,
} from '../../../services/WorkOrderService';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { customer_test_ids } from '../../../utils/AutomationTestId';
import WoAssignmentsRow from '../../../components/WoAssignmentsRow';

const SEARCH_DEBOUNCE_DELAY = 1200;

const parseAssignments = assignments => {
  try {
    const parsed =
      typeof assignments === 'string' ? JSON.parse(assignments) : assignments ?? [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
};

const CustSettings = ({route, navigation}) => {
  const {fontSize} = useFontSize();
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [customerWorkOrders, setcustomerWorkOrders] = useState([]);
  const [custInterfaceId, setCustInterfaceId]=useState(0)
  const [refreshing, setRefreshing] = useState(false);
  const [custListPageNo, setCustListPageNo] = useState(1);
  const [onlineCustomerWorkOrders, setOnlineCustomerWorkOrders]= useState([]);
  const [fetchingKeys, setFetchingKeys] = useState(() => new Set());

  const abortApiCall = useRef(false)
  const searchDebounceRef = useRef(null)
  const preSearchStateRef = useRef(null)
  const isConnected = useIsConnected();
  const {getFlagForSocketRender} = useWebSocket();
  const {saveFlagForTabRender} = useTabData();
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const addAssignmentWithDetails = useWorkOrderListStore.getState().addAssignmentWithDetails;

  const searchOnlineWorkOrders = useCallback(async text => {
    try {
      const data = await searchWorkordersBasedCustomerApi({custInterfaceId, searchTerm: text});
      setOnlineCustomerWorkOrders(data?.length > 0 ? data : []);
      // A search hit returns its full match set in one shot — no pagination.
      abortApiCall.current = true;
    } catch (error) {
      console.error('searchOnlineWorkOrders error', error);
    }
  }, [custInterfaceId]);

  const searchFilterFunction = text => {
    setSearch(text);

    if (isConnected) {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

      if (!text) {
        // Backspaced back to empty — restore what was on screen before the
        // search started instead of re-hitting the API.
        if (preSearchStateRef.current) {
          const {data, pageNo, abort} = preSearchStateRef.current;
          setOnlineCustomerWorkOrders(data);
          setCustListPageNo(pageNo);
          abortApiCall.current = abort;
          preSearchStateRef.current = null;
        }
        return;
      }

      if (!preSearchStateRef.current) {
        preSearchStateRef.current = {
          data: onlineCustomerWorkOrders,
          pageNo: custListPageNo,
          abort: abortApiCall.current,
        };
      }

      searchDebounceRef.current = setTimeout(() => {
        searchOnlineWorkOrders(text);
      }, SEARCH_DEBOUNCE_DELAY);
      return;
    }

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
  };

  useEffect(()=>{
    if(isConnected) {
      getCustomerInterfacenumber()
    }
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  },[])

  const getCustomerInterfacenumber = () => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT interface_number FROM customer WHERE customer_id = ?`,
        [route?.params?.custItem],
        async(_, results) => {
          const interfaceId = results.rows.item(0)?.interface_number
          setCustInterfaceId(interfaceId)
          const data = await searchWorkordersBasedCustomerApi({custInterfaceId:interfaceId})
           if (data?.length > 0) {
              setCustListPageNo(prev => prev + 1);
              setOnlineCustomerWorkOrders(data)
            } else {
              abortApiCall.current = true
            }
        },
        () => {
          // setLoading(false);
        },
      );
    });
  }

  useEffect(() => {
    const {fetchFlag, workOrderData} = getFlagForSocketRender();
    setSocketUpdate(fetchFlag, workOrderData);
  }, [getFlagForSocketRender]);

  const setSocketUpdate = useCallback(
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

  const getCustomerWoInfo = useCallback(() => {
    setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
        `
        SELECT
          wo.*,
          a.assignment_id,
          a.technician_code,
          a.scheduled AS sdate,
          a.scheduled_time AS stime,
          t.name AS technician_name
        FROM work_order wo
        LEFT JOIN assignment a
          ON a.work_order_id = wo.work_order_id
        LEFT JOIN technician t
          ON t.technician_code = a.technician_code
        WHERE wo.customer_id = ?
        AND a.technician_code = ?
        `,
        [route?.params?.custItem, Tech_Id],
        (_, results) => {
          let custWoData = [];
          for (let i = 0; i < results.rows.length; i++) {
            const row = results.rows.item(i);
            const {assignment_id, technician_code, sdate, stime, technician_name} = row;
            custWoData.push({
              ...row,
              isFromApi: false,
              // assignment_id/technician_code stay on the row too (keyExtractor and
              // handleCardPress's isFromApi branch still read them directly) — this
              // just also wraps the same assignment into the array shape WoAssignmentsRow expects.
              assignments:
                assignment_id != null
                  ? [{assignment_id, technician_code, sdate, stime, technician_name}]
                  : [],
            });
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

  useEffect(() => {
    getCustomerWoInfo();
  }, [getCustomerWoInfo]);

  const formatAddress = item =>
    [item.address, item.city, item.state, item.country, item.zip_code]
      .filter(Boolean)
      .join(', ');

  const handleCardPress = async (item) => {
    saveFlagForTabRender(true);
    if (Object.hasOwn(item, "isFromApi")) {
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
        isRemoveAssignment:false
      });
      return;
    }

    // Previously checked checkRecordExists(item?.work_order_id) and only called
    // onlineWorkOrderPress when no local copy existed. Now we always hit the API
    // so the card data (and its loader) stays consistent.
    await onlineWorkOrderPress(item);
  };

  const navigateFromLocalDb = async (item) => {
    const {assignment, woRow, assignmentRow} = await fetchLocalWorkOrderAndAssignment(
      item.work_order_id,
      item?.assignments,
    );

    const navWoData = await fetchDetails(
      woRow?.work_order_id ?? item.work_order_id,
      woRow?.customer_id ?? route?.params?.custItem,
      woRow?.interface_number ?? item.work_order_id,
      '',
      assignmentRow?.assignment_id ?? assignment?.assignment_id,
      null,
    );

    await addAssignmentWithDetails(navWoData);

    await navigation.navigate(TOP_TABS_NAVIGATION, {
      sono: woRow?.work_order_id ?? item.work_order_id,
      interfacenumber: woRow?.interface_number ?? item.work_order_id,
      custNo: navWoData?.Customer?.id || woRow?.customer_id || route?.params?.custItem,
      customerName: navWoData?.Customer?.name || route?.params?.custName,
      customerDesc: item?.description,
      screen: Strings.WODETAIL,
      from_screen: route?.params?.from_screen,
      route: route?.params,
      woName: navWoData?.name || item?.name || '',
      assignmentId: MathTruncHandler(assignmentRow?.assignment_id ?? assignment?.assignment_id),
      isRemoveAssignment:false
    });
  };

  const onlineWorkOrderPress = async (item) => {
    if(isConnected) {
    const assignments = Array.isArray(item?.assignments) ? item.assignments : [];
    try {
      if (assignments.length > 0) {
        setFetchingKeys(prev => new Set(prev).add(item.work_order_id));

        // 1. GetTechData below depends on this having finished server-side — must await.
        for (const assignment of assignments) {
          await ProcessTechDataApi({
            TechCode: assignment?.technician_code,
            TechDate: "Today",
            SponsorId: loggedInSponsor,
            WorkOrderNo: item?.work_order_id,
            rowid: assignment?.assignment_id,
            Operation: "2",
          })
        }

        // 2. Attachments processing result isn't used here — let it run in the background.
        await processWoAttachmentApi(item?.work_order_id).catch(error => console.error('processWoAttachmentApi error', error));

        const firstAssignment = assignments[0];
        const listAsyncdata = await getTechDataApi(item?.work_order_id, firstAssignment?.technician_code, firstAssignment?.sdate)
        // 3. Combine your results

        const workOrderObjects = listAsyncdata?.data?.find(({ tableName }) => tableName === 'work_order')?.objects;
        const assignmentObjects = listAsyncdata?.data?.find(({ tableName }) => tableName === 'assignment')?.objects;
        const primaryAssignment = getHighestAssignment(assignmentObjects);

        if (workOrderObjects?.[0] && primaryAssignment) {
          const navWoData = await fetchDetails(
            workOrderObjects[0]?.work_order_id,
            route?.params?.custItem,
            workOrderObjects[0]?.interface_number,
            '',
            primaryAssignment.assignment_id,
            null
          );
          const assignmentKey = MathTruncStringHandler(navWoData?.assignmentId ?? primaryAssignment.assignment_id);
          const alreadyInStore = !!useWorkOrderListStore.getState().assignments[assignmentKey];
          if (!alreadyInStore) {
            await addAssignmentWithDetails(navWoData);
          }
          await navigation.navigate(TOP_TABS_NAVIGATION, {
            sono: workOrderObjects[0]?.work_order_id,
            interfacenumber: workOrderObjects[0]?.interface_number,
            custNo: route?.params?.custItem,
            customerName: route?.params?.custName,
            customerDesc: item?.description || '',
            screen: Strings.WODETAIL,
            from_screen: route?.params?.from_screen,
            route: route?.params,
            woName: item?.name || '',
            assignmentId: MathTruncHandler(primaryAssignment.assignment_id),
            isRemoveAssignment:false
          });
        }
      }
    } catch (error) {
      console.error("Error fetching work order data:", error);
    } finally {
      setFetchingKeys(prev => {
        const next = new Set(prev);
        next.delete(item.work_order_id);
        return next;
      });
    }
  }
}
 
  const handleOnRefresh = async (isFromRefresh) => {
    if(isConnected) {
        isFromRefresh && setRefreshing(true);
        try {
          const data = await searchWorkordersBasedCustomerApi({custInterfaceId, pageNo: isFromRefresh ? 1 : custListPageNo})
           if (data?.length > 0) {
              setCustListPageNo(prev => prev + 1);
              const dataList = isFromRefresh ? data : [...onlineCustomerWorkOrders, ...data]
              setOnlineCustomerWorkOrders(dataList)
            } else {
              abortApiCall.current = true
            }
        } catch (error) {
          console.error('onRefreshAttachments error', error);
        } finally {
          setRefreshing(false);
        }
    }
  }

  

  const normalizedOnlineWorkOrders = useMemo(() => {
    return onlineCustomerWorkOrders.map(item => ({
      ...item,
      assignments: parseAssignments(item?.assignments),
    }));
  }, [onlineCustomerWorkOrders])

  return (
    <View style={Workorderstyles.mainView}>
      {loading ? (
        <WorkOrderSkeleton />
      ) : (
        <FlatList
          // data={[...customerWorkOrders, ...normalizedOnlineWorkOrders]}
          data={isConnected ? normalizedOnlineWorkOrders : customerWorkOrders}
          keyExtractor={(item, i) =>
            (item?.assignment_id || item?.work_order_id || i)?.toString()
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
          renderItem={({item}) => {
            const isFetching = fetchingKeys.has(item.work_order_id);
            return (
            <View style={Workorderstyles.listPageMainView}>
              <TouchableHighlight
                testID={customer_test_ids.customer_settings_wo_card(item?.work_order_id)}
                accessible={true}
                accessibilityLabel={customer_test_ids.customer_settings_wo_card(item?.work_order_id)}
                activeOpacity={0.6}
                underlayColor={Colors.tochableColor}
                disabled={isFetching}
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
                    <View style={styles.statusColumn}>
                      {item.status ? (
                        <View style={styles.statusBadge}>
                          <Text style={styles.statusBadgeText(fontSize)}>
                            {item.status}
                          </Text>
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

              <WoAssignmentsRow assignments={item.assignments} />
            </View>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.noResultsText(fontSize)}>No results found</Text>
          }
          refreshing={!refreshing}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{
            abortApiCall.current = false
            handleOnRefresh(true)
          }}/>}
          onEndReachedThreshold={0.7}
          onEndReached={()=>{
              if(!abortApiCall.current && custListPageNo > 1 && isConnected) {              
                handleOnRefresh(false)
              }
          }}

        />
      )}

      <Modal
        visible={fetchingKeys.size > 0}
        transparent
        statusBarTranslucent
        onRequestClose={() => {}}
      />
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
  loaderBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  loaderCard: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#cfcfcf',
    width: 300,
    height: 200,
    borderRadius: 8,
  },
  noResultsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    textAlign: 'center',
    marginTop: 20,
    color: Colors.black,
  }),
});
