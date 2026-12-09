import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  FlatList,
  Alert,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import {WorkFlowStyles} from '../../workflow/WorkFlowStyles';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {
  SearchDimensions,
} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import {renameText} from '../../../Hooks/usePageNames';
import EmptyListView from '../../../components/molecules/EmptyListView';
import {
  EquipmentWorkFlows_Values,
  Status,
  TOP_TABS_NAVIGATION,
  WINDOWHEIGHT,
} from '../../../utils/constants';
import Loader from '../../../utils/Loader';
import {checkStepRules} from '../../workflow/CheckStepRules';
import {
  getTechDataFromSync,
  ProcessTechDataApi,
  processWoAttachmentApi,
  wostatusasync,
  // checkRecordExists,
  getHighestAssignment,
  fetchLocalWorkOrderAndAssignment,
  ProcessTechEnrichedDataApi,
} from '../../../services/WorkOrderService';
import {EventRegister} from 'react-native-event-listeners';
import db from '../../../sqlDatabase/SqliteMainDb';
import Search from '../../workorder/search/Search';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../../components/atoms/useIsConnected';
import {MathTruncHandler, MathTruncStringHandler} from '../../../components/MathTruncHandler';
import {getEquipInterfaceNumber, getWorkordersByEquipment} from '../../../services/EquipmentServices';
import {useFontSize} from '../../../components/FontSizeContext';
import {scale} from '../../../utils/Responsive';
import {useWorkOrderListStore} from '../../workorder/Store/WorkOrderListStore';
import { useLoginDetailsStore, useSubscribedPackagesStore } from '../../../store/globalStore';
import { fetchDetails } from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { getEquipmentDataOnSearch } from '../../../services/GlobalSearchServices';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
import ViewToggle from '../../../components/molecules/ViewToggle';
import EquipmentWoCard from './EquipmentWoCard';
import WoTableView from '../../../components/molecules/WoTableView';
import WoAssignmentsRow from '../../../components/WoAssignmentsRow';
import ShowMessageModal from '../../workflow/WorkFlowModals/ShowMessageModal';
import {
  buildStoredWorkOrderParams,
  findStoredAssignmentKey,
} from '../../workorder/workorder/workOrderUtils/StoredWorkOrderNav';
import CheckRing from '../../../assets/Images/CheckRing.svg';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {
  EQUIPMENT_WORK_ORDERS_TOUR_ID,
  EQUIPMENT_WORK_ORDERS_WALKTHROUGH_STEPS,
} from './EquipmentWorkOrdersWalkthrough';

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

const getWoTableTestId = item => equipment_test_ids.equipment_workflow_card(item?.interface_number);
const getWoTableItemId = item => item.interface_number;
const getWoTableRowKey = (item, index) => item?.interface_number || index;

const EquipmentWorkFlows = ({
  route,
  navigation,
  handleWoStatusFun,
  // Passed by TopEquipTabsNavigation (true while the Work Orders tab is on
  // screen). Left out, the page tour registers nothing and stays off.
  walkthroughActive,
}) => {
  const workOrdersTourId = walkthroughActive == null ? null : EQUIPMENT_WORK_ORDERS_TOUR_ID;
  const searchTourRef = useWalkthroughTarget(workOrdersTourId, 'search');
  const isConnected = useIsConnected();
  const {fontSize} = useFontSize();
  const abortApiCall = useRef(false)
  const hasScrolledRef = useRef(false)
  const searchDebounceRef = useRef(null)
  const preSearchStateRef = useRef(null)
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const addAssignmentWithDetails = useWorkOrderListStore.getState().addAssignmentWithDetails;
  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);

  const sono = EquipmentWorkFlows_Values.Static_SONO;
  const [workflows, setworkflows] = useState([]);
  const [workflowsFilter, setworkflowsFilter] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [custListPageNo, setCustListPageNo] = useState(1);
  const [specificEquipmentI, setSpecificEquipment] = useState(null);
  const [fetchingKeys, setFetchingKeys] = useState(() => new Set());
  const [viewMode, setViewMode] = useState('list');
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);

  function fetchEquipmentDetails(equipId) {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `
          SELECT
            woEquip.*,
            wo.*,
            a.assignment_id,
            a.technician_code,
            a.scheduled AS sdate,
            a.scheduled_time AS stime,
            t.name AS technician_name
          FROM work_order_equipment woEquip
          INNER JOIN work_order wo
            ON woEquip.work_order_id = wo.work_order_id
          LEFT JOIN assignment a
            ON a.work_order_id = wo.work_order_id
          LEFT JOIN technician t
            ON t.technician_code = a.technician_code
          WHERE woEquip.equipment_id = ?
          `,
          [MathTruncHandler(equipId)],
          (_, res) => {
            // The LEFT JOINs yield one row per (work order, assignment) pair —
            // fold those back into one row per work order with an `assignments`
            // array covering every technician assigned to it, matching the shape
            // the online path (parseAssignments) and WoAssignmentsRow expect.
            const workOrdersById = new Map();
            for (let i = 0; i < res.rows.length; i++) {
              const {assignment_id, technician_code, sdate, stime, technician_name, ...workOrderFields} =
                res.rows.item(i);
              let entry = workOrdersById.get(workOrderFields.work_order_id);
              if (!entry) {
                entry = {...workOrderFields, assignments: []};
                workOrdersById.set(workOrderFields.work_order_id, entry);
              }
              if (assignment_id != null) {
                entry.assignments.push({assignment_id, technician_code, sdate, stime, technician_name});
              }
            }
            resolve(Array.from(workOrdersById.values()));
          },
          (_, error) => reject(error),
        );
      }, reject);
    });
  }

  const getWorkFlows = async () => {
    setLoading(true);
    const equipId = route?.params?.equipmentId;
    try {
      if (isConnected) {
        const eqptResponse = await getEquipmentDataOnSearch(MathTruncHandler(equipId));
        const specificEquipment = eqptResponse?.data
        setSpecificEquipment(specificEquipment)
        const res = await getWorkordersByEquipment(
         {value: specificEquipment?.interface_number || MathTruncHandler(equipId), pageNo: 1,}
        );
        if (res?.total_count > 0) {
          setworkflows(res.data);
          setCustListPageNo(prev => prev + 1);
          setworkflowsFilter(res.data);
        } else {
          abortApiCall.current = true
        }
      } else {
        const res = await fetchEquipmentDetails(equipId);
        setworkflows(res);
        setworkflowsFilter(res);
      }
    } catch (error) {
      console.error('getWorkFlows error', error);
      abortApiCall.current = true;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getWorkFlows();
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, [route?.params?.equipmentId]);

  const setCompleteWoFun = useCallback(
    async newJobStatus => {
      if (!workflows && newJobStatus) {
        const res = await wostatusasync(sono, Status.COMPLETED);
        if (res?.success) {
          Alert.alert(EquipmentWorkFlows_Values.WOCompleted);
          handleWoStatusFun(res);
        }
      }

      const result = workflows.map(workflow => {
        const stepsMissing = workflow.Workflows_steps.filter(
          step => step.required && !checkStepRules({item: step}),
        ).map(step => step.name);
        return {
          work_order_workflow_id: workflow.work_order_workflow_id,
          workflow_name: workflow.workflow_name,
          stepsMissing,
        };
      });

      if (result.some(workflow => workflow?.stepsMissing?.length < 1)) {
        const res = await wostatusasync(sono, Status.COMPLETED);
        if (res?.success) {
          Alert.alert(EquipmentWorkFlows_Values.WOCompleted);
          handleWoStatusFun(res);
        }
      }
    },
    [handleWoStatusFun, sono, workflows],
  );

  useEffect(() => {
    const zoneWoStatusListener = EventRegister.addEventListener(
      EquipmentWorkFlows_Values.eventListener,
      () => {
        setCompleteWoFun(Status.COMPLETED);
      },
    );
    return () => {
      EventRegister.removeEventListener(zoneWoStatusListener);
    };
  }, [setCompleteWoFun]);

  const searchOnlineWorkflows = useCallback(async text => {
    try {
      const res = await getWorkordersByEquipment({
        value: specificEquipmentI?.interface_number || MathTruncHandler(route?.params?.equipmentId),
        searchTerm: text,
      });
      setworkflows(res?.data?.length > 0 ? res.data : []);
      // A search hit returns its full match set in one shot — no pagination.
      abortApiCall.current = true;
    } catch (error) {
      console.error('searchOnlineWorkflows error', error);
    }
  }, [specificEquipmentI, route?.params?.equipmentId]);

  const searchFilterFunction = text => {
    setSearch(text);

    if (isConnected) {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

      if (!text) {
        // Backspaced back to empty — restore what was on screen before the
        // search started instead of re-hitting the API.
        if (preSearchStateRef.current) {
          const {data, pageNo, abort} = preSearchStateRef.current;
          setworkflows(data);
          setCustListPageNo(pageNo);
          abortApiCall.current = abort;
          preSearchStateRef.current = null;
        }
        return;
      }

      if (!preSearchStateRef.current) {
        preSearchStateRef.current = {
          data: workflows,
          pageNo: custListPageNo,
          abort: abortApiCall.current,
        };
      }

      searchDebounceRef.current = setTimeout(() => {
        searchOnlineWorkflows(text);
      }, SEARCH_DEBOUNCE_DELAY);
      return;
    }

    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...workflowsFilter].filter(
          item =>
            item?.name?.toLowerCase().includes(lowercaseText) ||
            item?.interface_number?.toString().toLowerCase().includes(lowercaseText) ||
            item?.status?.toLowerCase().includes(lowercaseText) ||
            item?.description?.toLowerCase().includes(lowercaseText),
        )
      : workflowsFilter;
    setworkflows(searchResults);
  };

  // Look up assignment + WO id from the store via interface_number
  const findStoreMatch = useCallback(interfaceNumber => {
    const {workOrdersById} = useWorkOrderListStore.getState();
    return Object.entries(workOrdersById).find(([, wo]) => {
      if (wo?.isRemotePreview) return false;
      const stored = wo?.interfacenumber ?? wo?.interface_number;
      return String(stored) === String(interfaceNumber);
    });
  }, []);

  const onlineWorkOrderPress = async (item) => {
    const assignments = Array.isArray(item?.assignments) ? item.assignments : [];
    if (!assignments.length) {
      setShowMessage(renameText('No assignment found for this work order.'));
      setMessageModalVisible(true);
      return;
    }
    setFetchingKeys(prev => new Set(prev).add(item.interface_number));
    try {
      // 1. GetTechData below depends on this having finished server-side — must await.
        const enrichedData = await ProcessTechEnrichedDataApi(item, { includeData: true });
        if(!enrichedData?.success){
          console.warn('not processed yet...')
        }

      // 2. Attachments processing result isn't used here — let it run in the background.
      await processWoAttachmentApi(item?.interface_number).catch(error => console.error('processWoAttachmentApi error', error));

      const firstAssignment = assignments[0];
      const listAsyncdata = await getTechDataFromSync(enrichedData, item?.interface_number, firstAssignment?.technician_code, firstAssignment?.sdate)

      const workOrderObjects = listAsyncdata?.data?.find(({ tableName }) => tableName === 'work_order')?.objects;
      const assignmentObjects = listAsyncdata?.data?.find(({ tableName }) => tableName === 'assignment')?.objects;
      const primaryAssignment = getHighestAssignment(assignmentObjects);

      if (workOrderObjects?.[0] && primaryAssignment) {
        const navWoData = await fetchDetails(
          workOrderObjects[0]?.work_order_id,
          route?.params?.custNo,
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

        await navigation.replace(TOP_TABS_NAVIGATION, {
          equipmentName: route?.params?.equipmentName,
          equipmentId: MathTruncHandler(route?.params?.equipmentId),
          id: MathTruncHandler(route?.params?.id),
          sono: MathTruncHandler(workOrderObjects[0]?.work_order_id),
          interfacenumber: MathTruncHandler( workOrderObjects[0]?.interface_number),
          custNo: item.customer_id,
          customerName: item.customer?.name || route?.params?.custName,
          screen: Strings.EQUIPMENT_WORKORDERS,
          equipObj: route?.params?.equipObj,
          pageName: route?.params?.pageName,
          from_screen: route?.params?.from_screen,
          route: route?.params,
          woName:  workOrderObjects[0]?.name || route?.params?.woName || '',
          assignmentId: MathTruncHandler(primaryAssignment.assignment_id),
          isRemoveAssignment:false
        });
      }
    } catch (error) {
      console.error('Error fetching work order data:', error);
    } finally {
      setFetchingKeys(prev => {
        const next = new Set(prev);
        next.delete(item.interface_number);
        return next;
      });
    }
  };

  const navigateFromLocalDb = async (item) => {
    const {assignment, woRow, assignmentRow} = await fetchLocalWorkOrderAndAssignment(
      item?.interface_number,
      item?.assignments,
    );

    const navWoData = await fetchDetails(
      woRow?.work_order_id ?? item.interface_number,
      woRow?.customer_id ?? item.customer_id ?? route?.params?.custNo,
      woRow?.interface_number ?? item.interface_number,
      '',
      assignmentRow?.assignment_id ?? assignment?.assignment_id,
      null,
    );

    await addAssignmentWithDetails(navWoData);

    await navigation.replace(TOP_TABS_NAVIGATION, {
      equipmentName: route?.params?.equipmentName,
      equipmentId: MathTruncHandler(route?.params?.equipmentId),
      id: MathTruncHandler(route?.params?.id),
      sono: MathTruncHandler(woRow?.work_order_id ?? item.interface_number),
      interfacenumber: MathTruncHandler(woRow?.interface_number ?? item.interface_number),
      custNo: navWoData?.Customer?.id || item.customer_id,
      customerName: navWoData?.Customer?.name || item.customer?.name || route?.params?.custName,
      screen: Strings.EQUIPMENT_WORKORDERS,
      equipObj: route?.params?.equipObj,
      pageName: route?.params?.pageName,
      from_screen: route?.params?.from_screen,
      route: route?.params,
      woName: navWoData?.name || item.name || route?.params?.woName || '',
      assignmentId: MathTruncHandler(assignmentRow?.assignment_id ?? assignment?.assignment_id),
      isRemoveAssignment:false
    });
  };

  // Already loaded in the work order store: open it as-is (same params as WoCard) instead of
  // re-fetching from the API and re-writing the store.
  const navigateFromStore = async (item) => {
    const assignmentKey = findStoredAssignmentKey(item);
    if (!assignmentKey) {
      return false;
    }
    const params = await buildStoredWorkOrderParams(assignmentKey, subscribedPackages);
    navigation.replace(TOP_TABS_NAVIGATION, {
      ...params,
      equipmentName: route?.params?.equipmentName,
      equipmentId: MathTruncHandler(route?.params?.equipmentId),
      id: MathTruncHandler(route?.params?.id),
      screen: Strings.EQUIPMENT_WORKORDERS,
      equipObj: route?.params?.equipObj,
      pageName: route?.params?.pageName,
      from_screen: route?.params?.from_screen,
      route: route?.params,
    });
    return true;
  };

  const handleCardPress = useCallback(
    async (item) => {
      if (await navigateFromStore(item)) {
        return;
      }

      if (isConnected) {
        await onlineWorkOrderPress(item);
        return;
      }

      const match = findStoreMatch(item.interface_number);
      const assignmentId = match ? match[0] : undefined;
      const woId = match ? match[1]?.id : undefined;

      navigation.replace(TOP_TABS_NAVIGATION, {
        equipmentName: route?.params?.equipmentName,
        equipmentId: MathTruncHandler(route?.params?.equipmentId),
        id: MathTruncHandler(route?.params?.id),
        sono: MathTruncHandler(woId),
        interfacenumber: MathTruncHandler(item.interface_number),
        custNo: item.customer_id,
        customerName: item.customer?.name || route?.params?.custName,
        screen: Strings.EQUIPMENT_WORKORDERS,
        equipObj: route?.params?.equipObj,
        pageName: route?.params?.pageName,
        from_screen: route?.params?.from_screen,
        route: route?.params,
        woName: item.name || route?.params?.woName || '',
        assignmentId: MathTruncHandler(assignmentId),
        isRemoveAssignment:false
      });
    },
    [navigation, route, findStoreMatch, isConnected, subscribedPackages],
  );

  const handleOnRefresh = async (isFromRefresh) => {
      if(isConnected) {
          isFromRefresh && setRefreshing(true);
          try {
            const res = await getWorkordersByEquipment({value:specificEquipmentI?.interface_number || MathTruncHandler(route?.params?.equipmentId), pageNo: isFromRefresh ? 1 : custListPageNo})
             if (res?.data?.length > 0) {
                setCustListPageNo(prev => prev + 1);
                const dataList = isFromRefresh ? res.data : [...workflows, ...res.data]
                setworkflows(dataList)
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
  
  const normalizedWorkflows = useMemo(
    () =>
      workflows.map(item => ({
        ...item,
        assignments: parseAssignments(item?.assignments),
      })),
    [workflows],
  )

  const currentWorkOrders = isConnected ? normalizedWorkflows : workflows;

  const renderWorkflowCard = ({item}) => (
    <EquipmentWoCard
      item={item}
      fontSize={fontSize}
      isFetching={fetchingKeys.has(item.interface_number)}
      onPress={handleCardPress}
      walkthroughTourId={workOrdersTourId}
    />
  );

  const handlePullToRefresh = () => {
    abortApiCall.current = false;
    handleOnRefresh(true);
  };

  const handleLoadMore = () => {
    if (hasScrolledRef.current && !abortApiCall.current && custListPageNo > 1 && isConnected) {
      handleOnRefresh(false);
    }
  };

  return (
    <>
    <View style={WorkFlowStyles.mainView}>
      {loading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <>
            <View style={{marginTop: 8}}>
              <View ref={searchTourRef} collapsable={false} style={styles.toolsRow}>
                  <View style={styles.searchWrapper}>
                    <Search
                      onChangeText={text => searchFilterFunction(text)}
                      placeholder={Strings.SEARCH}
                      value={search}
                      width={SearchDimensions.WIDTH98}
                      height={SearchDimensions.HEIGHT}
                      borderWidth={1}
                      borderColor={Colors.gray4}
                      inputStyle={{fontFamily: theme.fontFamily.medium}}
                      borderBottomWidth={3}
                      borderBottomColor={Colors.shadowColor}
                      isIconVisible={true}
                    />
                  </View>
                <ViewToggle
                  viewMode={viewMode}
                  onChangeMode={setViewMode}
                  listTestID={equipment_test_ids.equipment_workflow_view_toggle_list}
                  gridTestID={equipment_test_ids.equipment_workflow_view_toggle_grid}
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
              refreshing={refreshing}
              onRefresh={handlePullToRefresh}
              onEndReached={handleLoadMore}
              emptyText={Strings.NO_WORK_ORDERS_CAP}
              getTestId={getWoTableTestId}
              getItemId={getWoTableItemId}
              getRowKey={getWoTableRowKey}
            />
          ) : (
            <FlatList
              data={currentWorkOrders}
              keyExtractor={item => item?.interface_number?.toString()}
              contentContainerStyle={{flexGrow: 1}}
              renderItem={renderWorkflowCard}
              ListEmptyComponent={
                <View style={WorkFlowStyles.noWorkFlowsView}>
                  <EmptyListView message={Strings.NO_WORK_ORDERS_CAP} style={{marginTop: (WINDOWHEIGHT * 40) / 100}} />
                </View>
              }
              refreshing={!refreshing}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handlePullToRefresh}/>}
              onScrollBeginDrag={() => {
                hasScrolledRef.current = true;
              }}
              onEndReachedThreshold={0.7}
              onEndReached={handleLoadMore}
            />
          )}
        </>
      )}

    </View>
      <ShowMessageModal
        messageModalVisible={fetchingKeys.size > 0}
        showMessage="Fetching data..."
        isLoading
      />
      {messageModalVisible && (
        <ShowMessageModal
          handleMessageModal={() => {
            setMessageModalVisible(false);
            setShowMessage('');
          }}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
          primaryButtonIcon={CheckRing}
        />
      )}
      {workOrdersTourId && (
        <Walkthrough
          tourId={workOrdersTourId}
          steps={EQUIPMENT_WORK_ORDERS_WALKTHROUGH_STEPS}
          ready={!loading}
          enabled={walkthroughActive}
        />
      )}
            </>
  );
};

export default EquipmentWorkFlows;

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
