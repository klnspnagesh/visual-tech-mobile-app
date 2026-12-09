import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {
  SearchDimensions,
} from '../../../utils/Values';
import Search from '../../workorder/search/Search';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {TOP_TABS_NAVIGATION} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';
import {useWebSocket} from '../../WebSocket/WebSocketContext';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import {MathTruncHandler, MathTruncStringHandler} from '../../../components/MathTruncHandler';
import {useLoginDetailsStore, useSubscribedPackagesStore } from '../../../store/globalStore';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {
  buildStoredWorkOrderParams,
  findStoredAssignmentKey,
} from '../../workorder/workorder/workOrderUtils/StoredWorkOrderNav';
import {scale} from '../../../utils/Responsive';
import { fetchDetails } from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import {
  // checkRecordExists,
  getTechDataFromSync,
  ProcessTechDataApi,
  processWoAttachmentApi,
  searchWorkordersBasedCustomerApi,
  getHighestAssignment,
  fetchLocalWorkOrderAndAssignment,
  ProcessTechEnrichedDataApi,
} from '../../../services/WorkOrderService';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { customer_test_ids } from '../../../utils/AutomationTestId';
import ViewToggle from '../../../components/molecules/ViewToggle';
import CustWoCard from './CustWoCard';
import WoTableView from '../../../components/molecules/WoTableView';
import EmptyListView from '../../../components/molecules/EmptyListView';
import ShowMessageModal from '../../workflow/WorkFlowModals/ShowMessageModal';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {CUST_WORK_ORDERS_TOUR_ID, CUST_WORK_ORDERS_WALKTHROUGH_STEPS} from './CustWorkOrdersWalkthrough';

const SEARCH_DEBOUNCE_DELAY = 1200;

// The customer work order API can answer with a bare array, { data: [...] }, or a non-array
// (e.g. a message string) when there are no rows. Only ever keep an array in state.
const toWorkOrderRows = response => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const parseAssignments = assignments => {
  try {
    const parsed =
      typeof assignments === 'string' ? JSON.parse(assignments) : assignments ?? [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
};

const getWoTableTestId = item => customer_test_ids.customer_settings_wo_card(item?.work_order_id);
const getWoTableItemId = item => item.work_order_id;
const getWoTableRowKey = (item, index) => item?.assignment_id || item?.work_order_id || index;

// tourActive: TopCustTabsNavigation sets it while Work Orders is the open tab,
// so the page tour only runs there.
const CustSettings = ({route, navigation, tourActive = false}) => {
  const {fontSize} = useFontSize();
  const searchTourRef = useWalkthroughTarget(CUST_WORK_ORDERS_TOUR_ID, 'search');
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [customerWorkOrders, setcustomerWorkOrders] = useState([]);
  const [custInterfaceId, setCustInterfaceId]=useState(0)
  const [refreshing, setRefreshing] = useState(false);
  const [custListPageNo, setCustListPageNo] = useState(1);
  const [onlineCustomerWorkOrders, setOnlineCustomerWorkOrders]= useState([]);
  const [fetchingKeys, setFetchingKeys] = useState(() => new Set());
  const [viewMode, setViewMode] = useState('list');

  const abortApiCall = useRef(false)
  // onEndReached can fire again before the previous page lands; without this the
  // same page would be appended twice.
  const loadingMoreRef = useRef(false)
  const searchDebounceRef = useRef(null)
  const preSearchStateRef = useRef(null)
  const isConnected = useIsConnected();
  const [onlineLoading, setOnlineLoading] = useState(isConnected);
  const {getFlagForSocketRender} = useWebSocket();
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const addAssignmentWithDetails = useWorkOrderListStore.getState().addAssignmentWithDetails;
  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);

  const searchOnlineWorkOrders = useCallback(async text => {
    try {
      const data = await searchWorkordersBasedCustomerApi({custInterfaceId, searchTerm: text});
      setOnlineCustomerWorkOrders(toWorkOrderRows(data));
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
          try {
            const interfaceId = results.rows.item(0)?.interface_number
            setCustInterfaceId(interfaceId)
            const data = toWorkOrderRows(
              await searchWorkordersBasedCustomerApi({custInterfaceId: interfaceId}),
            );
             if (data.length > 0) {
                setCustListPageNo(prev => prev + 1);
                setOnlineCustomerWorkOrders(data)
              } else {
                abortApiCall.current = true
              }
          } finally {
            setOnlineLoading(false);
          }
        },
        () => {
          setOnlineLoading(false);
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
          a.status AS assignment_status,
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
            const {
              assignment_id,
              technician_code,
              assignment_status,
              sdate,
              stime,
              technician_name,
            } = row;
            custWoData.push({
              ...row,
              isFromApi: false,
              // assignment_id/technician_code stay on the row too (keyExtractor and
              // handleCardPress's isFromApi branch still read them directly) — this
              // just also wraps the same assignment into the array shape WoAssignmentsRow expects.
              assignments:
                assignment_id != null
                  ? [{assignment_id, technician_code, assignment_status, sdate, stime, technician_name}]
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

  const handleCardPress = async (item) => {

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

    // Already loaded in the work order store: open it as-is instead of re-fetching
    // from the API and re-writing the store.
    if (await navigateFromStore(item)) {
      return;
    }

    await onlineWorkOrderPress(item);
  };

  // Same params WoCard's navigateTo passes, so the details tabs render straight from the store.
  const navigateFromStore = async (item) => {
    const assignmentKey = findStoredAssignmentKey(item);
    if (!assignmentKey) {
      return false;
    }
    const params = await buildStoredWorkOrderParams(assignmentKey, subscribedPackages);
    SubNavigation({
      to: TOP_TABS_NAVIGATION,
      params: {
        ...params,
        screen: Strings.DETAILS,
        from_screen: route?.params?.from_screen,
        route: route?.params,
      },
      navigation,
    });
    return true;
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
        const enrichedData = await ProcessTechEnrichedDataApi(item, { includeData: true });

        // 2. Attachments processing result isn't used here — let it run in the background.
        await processWoAttachmentApi(item?.work_order_id).catch(error => console.error('processWoAttachmentApi error', error));

        const firstAssignment = assignments[0];
        const listAsyncdata = await getTechDataFromSync(enrichedData, item?.work_order_id, firstAssignment?.technician_code, firstAssignment?.sdate)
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
           const rows = toWorkOrderRows(data);
           if (rows.length > 0) {
              setCustListPageNo(prev => prev + 1);
              setOnlineCustomerWorkOrders(prev =>
                isFromRefresh ? rows : [...toWorkOrderRows(prev), ...rows],
              );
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
    return toWorkOrderRows(onlineCustomerWorkOrders).map(item => ({
      ...item,
      assignments: parseAssignments(item?.assignments),
    }));
  }, [onlineCustomerWorkOrders])

  const filteredOnlineWorkOrders = useMemo(() => {
    if (!search) {
      return normalizedOnlineWorkOrders;
    }
    const lowercaseText = search.toLowerCase();
    return normalizedOnlineWorkOrders.filter(
      item =>
        item?.work_order_id?.toString().toLowerCase().includes(lowercaseText) ||
        item?.interface_number?.toLowerCase().includes(lowercaseText) ||
        item?.description?.toLowerCase().includes(lowercaseText) ||
        item?.name?.toLowerCase().includes(lowercaseText),
    );
  }, [search, normalizedOnlineWorkOrders]);

  const currentWorkOrders = isConnected ? filteredOnlineWorkOrders : customerWorkOrders;
  const isInitialLoading = loading || (isConnected && onlineLoading);

  const renderWoCard = ({item}) => (
    <CustWoCard
      item={item}
      fontSize={fontSize}
      isFetching={fetchingKeys.has(item.work_order_id)}
      custName={route?.params?.custName}
      onPress={handleCardPress}
      walkthroughTourId={CUST_WORK_ORDERS_TOUR_ID}
    />
  );

  const handlePullToRefresh = () => {
    abortApiCall.current = false;
    handleOnRefresh(true);
  };

  const handleLoadMore = () => {
    if (!abortApiCall.current && !loadingMoreRef.current && custListPageNo > 1 && isConnected) {
      loadingMoreRef.current = true;
      handleOnRefresh(false).finally(() => {
        loadingMoreRef.current = false;
      });
    }
  };

  return (
    <View style={Workorderstyles.mainView}>
      {isInitialLoading ? (
        <WorkOrderSkeleton />
      ) : (
        <>
            <View style={{marginTop: 8}}>
              <View style={styles.toolsRow}>
                <View ref={searchTourRef} collapsable={false} style={styles.searchWrapper}>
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
                      fontFamily: theme.fontFamily.medium,
                      fontSize: theme.fontSize.md,
                      // Fill the box so the whole bar stays tappable, with the text centred in it.
                      alignSelf: 'stretch',
                      paddingVertical: 0,
                      includeFontPadding: false,
                      textAlignVertical: 'center',
                    }}
                    borderBottomWidth={4}
                    borderBottomColor={Colors.shadowColor}
                    isIconVisible={true}
                  />
                </View>
                <ViewToggle
                  viewMode={viewMode}
                  onChangeMode={setViewMode}
                  listTestID={customer_test_ids.customer_settings_view_toggle_list}
                  gridTestID={customer_test_ids.customer_settings_view_toggle_grid}
                  toggleBtnStyle={styles.viewToggleBtn}
                  iconSize={20}
                />
              </View>
            </View>

          {viewMode === 'grid' ? (
            <WoTableView
              data={currentWorkOrders}
              fontSize={fontSize}
              fetchingKeys={fetchingKeys}
              onPress={handleCardPress}
              custName={route?.params?.custName}
              refreshing={refreshing}
              onRefresh={handlePullToRefresh}
              onEndReached={handleLoadMore}
              emptyText={Strings.NO_RESULTS_FOUND}
              getTestId={getWoTableTestId}
              getItemId={getWoTableItemId}
              getRowKey={getWoTableRowKey}
            />
          ) : (
            <FlatList
              data={currentWorkOrders}
              keyExtractor={(item, i) =>
                (item?.assignment_id || item?.work_order_id || i)?.toString()
              }
              contentContainerStyle={{flexGrow: 1}}
              renderItem={renderWoCard}
              ListEmptyComponent={
                <EmptyListView message={Strings.NO_RESULTS_FOUND} />
              }
              refreshing={!refreshing}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={handlePullToRefresh} />
              }
              onEndReachedThreshold={0.7}
              onEndReached={handleLoadMore}
            />
          )}
        </>
      )}

      <ShowMessageModal
        messageModalVisible={fetchingKeys.size > 0}
        showMessage="Fetching data..."
        isLoading
      />

      <Walkthrough
        tourId={CUST_WORK_ORDERS_TOUR_ID}
        steps={CUST_WORK_ORDERS_WALKTHROUGH_STEPS}
        ready={!isInitialLoading}
        enabled={tourActive}
      />
    </View>
  );
};

export default CustSettings;

const styles = StyleSheet.create({
  toolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: scale(6),
  },
  searchWrapper: {
    flex: 1,
    marginRight: scale(8),
  },
  viewToggleBtn: {
    width: 40,
    height: 36,
  },
});
