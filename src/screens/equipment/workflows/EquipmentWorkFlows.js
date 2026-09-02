import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Alert,
  TouchableHighlight,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Modal,
} from 'react-native';
import {WorkFlowStyles} from '../../workflow/WorkFlowStyles';
import Colors from '../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  SearchDimensions,
  increaseFontSize,
} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import {
  EquipmentWorkFlows_Values,
  Status,
  TOP_TABS_NAVIGATION,
  WINDOWHEIGHT,
} from '../../../utils/constants';
import Loader from '../../../utils/Loader';
import {checkStepRules} from '../../workflow/CheckStepRules';
import {
  getTechDataApi,
  ProcessTechDataApi,
  processWoAttachmentApi,
  wostatusasync,
  // checkRecordExists,
  getHighestAssignment,
  fetchLocalWorkOrderAndAssignment,
} from '../../../services/WorkOrderService';
import {EventRegister} from 'react-native-event-listeners';
import db from '../../../sqlDatabase/SqliteMainDb';
import moment from 'moment';
import Search from '../../workorder/search/Search';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../../components/atoms/useIsConnected';
import {MathTruncHandler, MathTruncStringHandler} from '../../../components/MathTruncHandler';
import {getEquipInterfaceNumber, getWorkordersByEquipment} from '../../../services/EquipmentServices';
import {useFontSize} from '../../../components/FontSizeContext';
import {scale} from '../../../utils/Responsive';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {useWorkOrderListStore} from '../../workorder/Store/WorkOrderListStore';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { fetchDetails } from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { getEquipmentDataOnSearch } from '../../../services/GlobalSearchServices';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
import WoAssignmentsRow from '../../../components/WoAssignmentsRow';
import ShowMessageModal from '../../workflow/WorkFlowModals/ShowMessageModal';
import CheckRing from '../../../assets/Images/CheckRing.svg';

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

const EquipmentWorkFlows = ({
  route,
  navigation,
  handleWoStatusFun,
}) => {
  const {saveFlagForTabRender} = useTabData();
  const isConnected = useIsConnected();
  const {fontSize} = useFontSize();
  const abortApiCall = useRef(false)
  const hasScrolledRef = useRef(false)
  const searchDebounceRef = useRef(null)
  const preSearchStateRef = useRef(null)
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const addAssignmentWithDetails = useWorkOrderListStore.getState().addAssignmentWithDetails;

  const sono = EquipmentWorkFlows_Values.Static_SONO;
  const [workflows, setworkflows] = useState([]);
  const [workflowsFilter, setworkflowsFilter] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [custListPageNo, setCustListPageNo] = useState(1);
  const [specificEquipmentI, setSpecificEquipment] = useState(null);
  const [fetchingKeys, setFetchingKeys] = useState(() => new Set());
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
    if (isConnected) {
      const eqptResponse = await getEquipmentDataOnSearch(MathTruncHandler(equipId));
      const specificEquipment = eqptResponse?.data
      setSpecificEquipment(specificEquipment)
      const res = await getWorkordersByEquipment(
       {value: specificEquipment?.interface_number,pageNo: 1,}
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
    setLoading(false);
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
        value: specificEquipmentI?.interface_number,
        searchTerm: text,
      });
      setworkflows(res?.data?.length > 0 ? res.data : []);
      // A search hit returns its full match set in one shot — no pagination.
      abortApiCall.current = true;
    } catch (error) {
      console.error('searchOnlineWorkflows error', error);
    }
  }, [specificEquipmentI]);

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
      const stored = wo?.interfacenumber ?? wo?.interface_number;
      return String(stored) === String(interfaceNumber);
    });
  }, []);

  const onlineWorkOrderPress = async (item) => {
    const assignments = Array.isArray(item?.assignments) ? item.assignments : [];
    if (!assignments.length) {
      setShowMessage('No assignment found for this work order.');
      setMessageModalVisible(true);
      return;
    }
    setFetchingKeys(prev => new Set(prev).add(item.interface_number));
    try {
      // 1. GetTechData below depends on this having finished server-side — must await.
      for (const assignment of assignments) {
        await ProcessTechDataApi({
          TechCode: assignment?.technician_code,
          TechDate: "Today",
          SponsorId: loggedInSponsor,
          WorkOrderNo: item?.interface_number,
          rowid: assignment?.assignment_id,
          Operation: "2",
        })
      }

      // 2. Attachments processing result isn't used here — let it run in the background.
      await processWoAttachmentApi(item?.interface_number).catch(error => console.error('processWoAttachmentApi error', error));

      const firstAssignment = assignments[0];
      const listAsyncdata = await getTechDataApi(item?.interface_number, firstAssignment?.technician_code, firstAssignment?.sdate)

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
        saveFlagForTabRender(true);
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
    saveFlagForTabRender(true);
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

  const handleCardPress = useCallback(
    async (item) => {
      if (isConnected) {
        await onlineWorkOrderPress(item);
        return;
      }

      const match = findStoreMatch(item.interface_number);
      const assignmentId = match ? match[0] : undefined;
      const woId = match ? match[1]?.id : undefined;

      saveFlagForTabRender(true);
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
    [navigation, route, saveFlagForTabRender, findStoreMatch, isConnected],
  );

  const formatAddress = item =>
    [item.address, item.city, item.state, item.country, item.zip_code]
      .filter(Boolean)
      .join(', ');

    const handleOnRefresh = async (isFromRefresh) => {
      if(isConnected) {
          isFromRefresh && setRefreshing(true);
          try {
            const res = await getWorkordersByEquipment({value:specificEquipmentI?.interface_number, pageNo: isFromRefresh ? 1 : custListPageNo})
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

  return (
    <>
    <View style={WorkFlowStyles.mainView}>
      {loading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <FlatList
          data={isConnected ? normalizedWorkflows : workflows}
          keyExtractor={item => item?.interface_number?.toString()}
          contentContainerStyle={{flexGrow: 1, marginTop: 5}}
          ListHeaderComponent={
            workflowsFilter?.length > 0 ? (
              <Search
                onChangeText={text => searchFilterFunction(text)}
                placeholder={Strings.SEARCH}
                value={search}
                width={SearchDimensions.WIDTH}
                height={SearchDimensions.HEIGHT}
                borderWidth={1}
                borderColor={Colors.gray4}
                inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
                borderBottomWidth={3}
                borderBottomColor={Colors.shadowColor}
                isIconVisible={true}
              />
            ) : null
          }
          renderItem={({item}) => {
            const isFetching = fetchingKeys.has(item.interface_number);
            return (
            <View style={Workorderstyles.listPageMainView}>
              <TouchableHighlight
                testID={equipment_test_ids.equipment_workflow_card(item?.interface_number)}
                accessible={true}
                accessibilityLabel={equipment_test_ids.equipment_workflow_card(item?.interface_number)}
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
                        #{item.interface_number}
                      </Text>
                    </View>
                  </View>

                  {/* Customer + Status — WoCardAddress */}
                  <View style={Workorderstyles.woCustNameandstatusView}>
                    {item.customer?.name ? (
                      <Text
                        numberOfLines={2}
                        style={Workorderstyles.customerText(fontSize)}>
                        {item.customer.name}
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
                  {item.work_order_date ? (
                    <View style={Workorderstyles.statusMainView}>
                      <View style={styles.dateInnerRow}>
                        <Text style={Workorderstyles.reqDate(fontSize)}>
                          {moment(item.work_order_date).format('h:mm A')}
                        </Text>
                        <Text style={Workorderstyles.reqONDate(fontSize)}>
                          on
                        </Text>
                        <Text style={Workorderstyles.reqDate(fontSize)}>
                          {moment(item.work_order_date).format('MM/DD/YY')}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {/* Description — WoCardStatsRow */}
                  {item.description ? (
                    <View style={[Workorderstyles.descriptionView, styles.descriptionBottom]}>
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
            <View style={WorkFlowStyles.noWorkFlowsView}>
              <View style={{marginTop: (WINDOWHEIGHT * 40) / 100}}>
                <Text>No Work Orders</Text>
              </View>
            </View>
          }
          refreshing={!refreshing}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{
                abortApiCall.current = false
                handleOnRefresh(true)
              }}/>}
              onScrollBeginDrag={() => {
                hasScrolledRef.current = true;
              }}
              onEndReachedThreshold={0.7}
              onEndReached={()=>{
                  if(hasScrolledRef.current && !abortApiCall.current && custListPageNo > 1 && isConnected) {
                    handleOnRefresh(false)
                  }
              }}
        />
      )}

   
    </View>
      <Modal
        visible={fetchingKeys.size > 0}
        transparent
        statusBarTranslucent
        onRequestClose={() => {}}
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
            </>
  );
};

export default EquipmentWorkFlows;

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
  statusLoader: {
    position: 'absolute',
    top: 26,
    right: 0,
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
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  modalCard: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#cfcfcf',
    width: scale(220),
    paddingVertical: scale(24),
    paddingHorizontal: scale(16),
    borderRadius: 8,
  },
  modalText: fontSize => ({
    marginTop: scale(12),
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.black,
  }),
});
