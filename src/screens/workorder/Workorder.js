import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import Search from './search/Search';
import {
  getCustOriginalEquip,
  initialworkorderListAsync,
  workorderListAsync,
  addDeviceDetailsfun,
  getModifiedWoByDate,
  getFilteredWoByDatesAsync,
  fetchRolePermissionsAsync,
} from '../../services/AuthService';
import {
  ProcessTechDataApi,
  getTechDataApi,
  processWoAttachmentApi,
  getHighestAssignment,
  getLocalAssignmentDetails,
} from '../../services/WorkOrderService';
import {
  formattedDateHandler,
  syncAttachmentsForCustomers,
} from '../../services/AttachmentServices';

import { getLoginTimeStampStorageAsync } from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';

import {theme} from '../../theme';
import {



  SearchDimensions,
  getPersistentDeviceId,


} from '../../utils/Values';

import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import insertOrReplaceBulkObjects, { insertOrReplaceCrticalData } from '../../sqlDatabase/DownloadWoData';
import { waitForCriticalWrites } from '../../sqlDatabase/DbWriteQueue';
import {fetchOpenWoList, fetchWoList, fetchEquipmentDetails, fetchDetails} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { getWorkflowStepsWithAttachments } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import { getStepInstructionAttachments } from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import useWorkflowDataStore from '../workflow/WorkflowStore/stores/WorkflowDataStore';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import DeviceInfo from 'react-native-device-info';
import {Alert, FlatList, Platform, Pressable, StatusBar, StyleSheet, View} from 'react-native';
import { getTagsNotesRecentViewsByReferenceId } from '../../services/CustomerService';
import { MathTruncHandler, MathTruncStringHandler } from '../../components/MathTruncHandler';
import { getUnsyncTransactions } from '../../services/DbInteractor';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { work_order_test_ids } from '../../utils/AutomationTestId';
import { notesTagsTypes, PREFERENCES } from '../../utils/constants';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { localdbTimeSheet } from '../../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import { getEquipmentIdsFromWorkOrders } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderEquipment';
import { useWorkOrderListStore } from './Store/WorkOrderListStore';
import WoResetHost from './workorder/WoResetHost';
import { getFormattedDate } from './workorder/workOrderUtils/WorkOrderUtils';
import useWorkOrderDetailsStore from '../workorderdetails/WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';
import { setRolePermissions, useLoginDetailsStore } from '../../store/globalStore';

import LunchWoCard from './workorder/LunchWoCard';
import WoCard from './workorder/WoCard/WoCard';
import CustomerModal from './modals/customermodal/CustomerModal';
import CustomText from '../../components/atoms/CustomText';
import { scale } from '../../utils/Responsive';
import CalendarIcon from '../../assets/Images/calendarFilled.svg';
import FilterIcon from '../../assets/Images/Filter.svg';
import WoFilterModal from './modals/wofiltermodal/WoFilterModal';
import WoCalendarModal from './modals/calendarmodal/WoCalendarModal';
import EquipmentWoCard from '../equipment/workflows/EquipmentWoCard';

const getDownloadKey = (item) => `${item?.interface_number}-${item?.assignment_id ?? 'na'}`;

const Workorder = ({navigation}) => {
  const {fontSize} = useFontSize();
  const allWoAssignAndWoIds = useWorkOrderListStore((state) => state.allWoAssignAndWoIds);
  const { workOrdersById, transformWorkOrders, resetAllWorkOrdersFromStore } = useWorkOrderListStore.getState();
  const { isInitialLogin ,handleSetInitialLogin} = UseAppContext();
    
  const network = InternetConnectionCheck();
  const isFirstLoad = useRef(true);


  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isRefreshing, setisRefreshing] = useState(false);
  const [selectedWO, setSelectedWO] = useState(null);
  const [modalType, setModalType] = useState(null);
  const [datePickerStatus, setDatePickerStatus] = useState(false);
  const [selectedDates, setSelectedDates] = useState([]);
  const [dateFilteredResults, setDateFilteredResults] = useState(null);
  const [downloadingKeys, setDownloadingKeys] = useState(new Set());


  const openModal = useCallback((type, workOrder) => {
    setSelectedWO(workOrder);
    setModalType(type);
  }, []);

  const closeModal = useCallback(() => {
    setSelectedWO(null);
    setModalType(null);
  }, []);

  const onCalendarPress = useCallback(() => {
    setDatePickerStatus(true);
  }, []);

  const handleDatePickerModal = useCallback(() => {
    setDatePickerStatus(prev => !prev);
  }, []);


  const handleDatesApply = useCallback(async (dates) => {
    setSelectedDates(dates);
    if (!dates?.length) {
      setDateFilteredResults(null);
      setDatePickerStatus(false);
      return;
    }
    try {
      setLoading(true);
      const res = await getFilteredWoByDatesAsync(dates);
      setDateFilteredResults(res?.data || []);
    } catch (error) {
      console.log('getFilteredWoByDatesAsync - error:', error);
      Alert.alert('Error', 'Failed to fetch work orders for the selected dates.');
      setDateFilteredResults([]);
    } finally {
      setLoading(false);
      setDatePickerStatus(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [network]);


  const handleDownloadWorkOrder = useCallback(async (item) => {
    const woNo = item?.interface_number;

    const downloadKey = getDownloadKey(item);
    if (!network) {
      Alert.alert('Error', 'Please connect to the internet to download this work order.');
      return;
    }
    if (!item?.assignment_id) {
      Alert.alert('', 'No assignment found for this work order.');
      return;
    }

    setDownloadingKeys(prev => new Set(prev).add(downloadKey));
    try {
      const localAssignment = await getLocalAssignmentDetails(item.assignment_id);

      let workOrderId = localAssignment?.work_order_id;
      let customerId = localAssignment?.customer_id ?? item?.customer_id;
      let interfaceNumber = localAssignment?.interface_number ?? woNo;
      if (!localAssignment) {
        const workFlowRes = await workorderListAsync(woNo ?? '');
        if (!workFlowRes?.data?.length) {
          Alert.alert('', 'Something went wrong.');
          return;
        }

        await insertOrReplaceBulkObjects(workFlowRes?.data);

        const workOrderObjects = workFlowRes.data.find(({tableName}) => tableName === 'work_order')?.objects;
        if (!workOrderObjects?.[0]) {
          Alert.alert('', 'No assignment found for this work order.');
          return;
        }

        workOrderId = workOrderObjects[0]?.work_order_id;
        customerId = workOrderObjects[0]?.customer_id;
        interfaceNumber = workOrderObjects[0]?.interface_number;
      }

      const navWoData = await fetchDetails(
        workOrderId,
        customerId,
        interfaceNumber,
        item?.status,
        item.assignment_id,
        null,
      );
      const assignmentKey = MathTruncStringHandler(
        navWoData?.assignmentId ?? item.assignment_id,
      );
      useWorkOrderListStore.getState().setHasAdHocDownloads(true);
      const alreadyInStore = !!useWorkOrderListStore.getState().assignments[assignmentKey];
      if (!alreadyInStore) {
        await useWorkOrderListStore.getState().addAssignmentWithDetails(navWoData);
      }
    } catch (error) {
      console.log('[Workorder] handleDownloadWorkOrder error:', error);
      Alert.alert('Error', 'Failed to download this work order.');
    } finally {
      setDownloadingKeys(prev => {
        const next = new Set(prev);
        next.delete(downloadKey);
        return next;
      });
    }
  }, [network]);

  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const onFilterPress = useCallback(() => {
    setFilterModalVisible(true);
  }, []);

  const handleFilterApply = useCallback((filters) => {
    // TODO: wire up work order filtering with the selected filters
  }, []);


  useEffect(() => {
    filterWorkOrdersByDateRange();
    return () => {    
      // resetAllWorkOrdersFromStore();
    }
  }, []);


    const getWorkoOrderPreferences = async () => {
      const setShowHideFields = useWorkOrderDetailsStore.getState().setShowHideFields;
    const response = await getDynamicPreferences(PREFERENCES.WorkOrder);
    const parsed = JSON.parse(response[0].work_order_preferences);
    const filteredParse = parsed?.filter(item => !item?.additional);
    setShowHideFields(filteredParse);
  };


   
const searchFilterFunction = (text = '') => {
  const searchText = text.trim().toLowerCase();
  // 🔄 Reset when search is cleared
  if (!searchText) {
     transformWorkOrders({
    network,
    filterFn: () => true,
  });
    setSearch(text);
    return;
  }
  setSearch(text);
  const searchResults = Object.values(workOrdersById)?.filter(item => {
    if (!item) return false;

    const address = item?.woAdress || {};

    const valuesToSearch = [
      item?.interfacenumber || item?.interface_number,
      item?.id,
      item?.description,
      item?.name,
      item?.Customer?.name,
      address?.street_1,
      address?.city || item?.city,
      address?.state || item?.state,
      address?.country || item?.country,
      address?.zip || item?.zip_code,
    ];

    const fieldMatch = valuesToSearch.some(value =>
      value?.toString().toLowerCase().includes(searchText)
    );

    const tagMatch = item?.tags?.some(tag =>
      tag?.name?.toLowerCase().includes(searchText)
    );

    return fieldMatch || tagMatch;
  });
  transformWorkOrders({
  network,
  filterFn: ({ assignmentId }) => {
    return searchResults.some(result => Number(result.assignmentId) === Number(assignmentId));
  },
});
};

const filterWorkOrdersByDateRange = useCallback(async () => {
  let res;
  let woIds = [];
  try {
    setLoading(true);
    // Login queues the work order insert as a blocking write; hydrating the
    // store before it commits is what left this list empty after a login.
    // Background sync is not waited for.
    await waitForCriticalWrites();
    await fetchOpenWoList();

    if (isInitialLogin) {
      res = await initialworkorderListAsync();
      woIds = Array.from(
        new Set(res?.data?.map(o => o?.id).filter(Boolean) || [])
      );
      await Promise.all(woIds.map(id => localdbTimeSheet(id)));

    }

    getWorkoOrderPreferences();

  } finally {
    setLoading(false);
    isFirstLoad.current = false;
  }

  // Only on first login: defer heavy API sync + DB writes until after UI is interactive
  if (isInitialLogin) {
    setTimeout(() => {
      runCriticalBackgroundTasks(res, woIds);
      startBackgroundTask(res);
    }, 0);
  }
  handleSetInitialLogin(false);
}, [isInitialLogin]);

 
  const runCriticalBackgroundTasks = async (resList, woIds) => {
    const batchUpsertEquipmentsForWo = useWorkOrderListStore.getState().batchUpsertEquipmentsForWo;

    /* -------- customer critical part -------- */
    const uniqueCustomers = await deduplicateByCustomerId(resList?.data || []);

    await Promise.all(uniqueCustomers.map(async (customer) => {
      const customerId = customer?.Customer?.id;
      if (!customerId) return;

      const custData = await getCustOriginalEquip([customer]);
      if (Array.isArray(custData) && custData.length > 0) {
        for (const tableData of custData) {
          if (tableData?.tableName && tableData?.objects?.length) {
            await insertOrReplaceCrticalData(tableData.tableName, tableData.objects);
          }
        }

      }
       fetchMediaapi([customer]);
    }));

    await Promise.all(woIds.map(async (workorderId) => {
      try {
        const equipments = await fetchEquipmentDetails(workorderId);
        if (equipments?.length) {
          await batchUpsertEquipmentsForWo(equipments, workorderId);
        }
      } catch { }
    }));
  };

  const startBackgroundTask = async (resList) => {
   

    try {
      // fire and forget
      (async () => {
        try {
          /* -------- initial sync -------- */
          // Always fetch — syncAttachmentsForCustomers pulls work-order-step-level
          // attachments (e.g. signatures), which have no other cold-start sync path.
          // insertOrReplaceBulkObjects is skipped on initial login since that data
          // was already populated via initialworkorderListAsync above.
          const res = await workorderListAsync();

          if (res?.data) {
            if (!isInitialLogin) {
              await insertOrReplaceBulkObjects(res.data);
            }
            await syncAttachmentsForCustomers(res.data);
          }

          /* -------- non‑critical workorder stuff -------- */
          const woIds = Array.from(
            new Set(resList?.data?.map(o => o?.id).filter(Boolean) || [])
          );

          // Attachments are now synced after login via syncAllAttachmentsAfterLogin
          // No need for individual API calls per equipment/step

          try {
            const stepList = await getWorkflowStepsWithAttachments();
            // Patch Zustand store so StepInstruction renders without needing re-login
            const { stepsById, updateStep } = useWorkflowDataStore.getState();
            await Promise.all(
              Object.entries(stepsById ?? {}).map(async ([workorderStepId, step]) => {
                try {
                  const attachments = await getStepInstructionAttachments(step?.workflow_step_id);
                  if (attachments?.length > 0) {
                    updateStep(workorderStepId, { step_instruction_list: attachments });
                  }
                } catch {}
              })
            );
          } catch { }

          /* -------- device info -------- */
          const deviceName =
            Platform.OS === 'ios'
              ? DeviceInfo.getModel()
              : await DeviceInfo.getDeviceName();

          const deviceId =
            Platform.OS === 'ios'
              ? await getPersistentDeviceId()
              : await DeviceInfo.getUniqueId();

          if (woIds.length) {
            addDeviceDetailsfun({
              name:
                Platform.OS === 'ios'
                  ? deviceName.replace(/\s+/g, '')
                  : deviceName || 'UnknownDevice',
              device_id: deviceId,
              device_detail_id: 0,
              longitude: 0,
              latitude: 0,
              created_date: getFormattedDate(),
              work_order_ids: woIds,
            });
          }

          formattedDateHandler();

          /* -------- non‑critical customer data -------- */
          const uniqueCustomers = await deduplicateByCustomerId(resList?.data || []);

          for (const customer of uniqueCustomers) {
            try {
              const refId = MathTruncHandler(customer?.Customer?.id);
              const tagNoteMemoryData =
                await getTagsNotesRecentViewsByReferenceId(refId);

              const bulkInserts = [
                { tableName: 'tag', objects: tagNoteMemoryData?.tags },
                { tableName: 'note', objects: tagNoteMemoryData?.notes },
                { tableName: 'recent_view', objects: tagNoteMemoryData?.recent_views },
              ];

              for (const item of bulkInserts) {
                if (item.objects?.length) {
                  insertOrReplaceBulkObjects(item);
                }
              }
            } catch { }
          }
        } finally {
        }
      })();
    } catch { }
  };


  const fetchMediaapi = async res => {
    // Attachments are now synced after login via syncAllAttachmentsAfterLogin
    // No need for individual API calls per customer
  };





  const deduplicateByCustomerId = async (data) => {
    return data.filter(
      (item, index, self) =>
        self.findIndex(obj => obj.Customer?.id === item.Customer?.id) === index,
    );
  };



  const refreshRolePermissions = async () => {
    try {
      const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID];
      const rolePerms = await fetchRolePermissionsAsync(userId);
      setRolePermissions(rolePerms);
    } catch (error) {
      console.error('Error in refreshRolePermissions:', error);
    }
  };

  const onRefresh = async () => {
    setisRefreshing(true);
    try {
      isFirstLoad.current = true;
      const TechncianDate = await getLoginTimeStampStorageAsync(
        Strings.FORMATTEDLOGINDATE,
      );
      const res = await getModifiedWoByDate(0, TechncianDate);
      await insertOrReplaceBulkObjects(res?.data);
      refreshRolePermissions();
      // await Promise.all(
      //   allWoAssignAndWoIds?.map(async (item) => {

      //     const res = await getModifiedWoByDate(item?.woId);
      //     await insertOrReplaceBulkObjects(res);
      //     // await fetchImagesapi(item?.id)
      //   }) || []
      // );
      // const Wores = await fetchWoList(TechId, loggedInSponsor);
      await getAssaignmentViaOpen(true);
    } catch (error) {
    } finally {
      setisRefreshing(false);
          setTimeout(()=>{
            formattedDateHandler()
          },5000)
      setisRefreshing(false);
    }
  };

  const getAssaignmentViaOpen = useCallback(async (flag) => {
    try {

      isFirstLoad.current = true;
      setLoading(true);
      getWorkoOrderPreferences();
      resetAllWorkOrdersFromStore();

      setDateFilteredResults(null);
      setSelectedDates([]);

      // const network = await InternetConnectionCheck();
       const techId = await useLoginDetailsStore.getState()?.[Strings.TECH_ID];
        useWorkOrderListStore.getState().setAssignmentFilterMode(flag ? 'open' : 'all');
        flag ? await fetchOpenWoList(techId) : await fetchWoList(techId);
       setLoading(false);
    } catch(error){
      console.error('Error in getAssaignmentViaOpen:', error);
    } finally {
      setLoading(false);
      isFirstLoad.current = false;
    }
  }, []);


  const isDateFiltered = dateFilteredResults !== null;


  const findWorkOrderAssignmentMatch = (interfaceNumber, assignmentId) =>
    Object.entries(workOrdersById).find(([storeAssignmentId, wo]) => {
      const stored = wo?.interfacenumber ?? wo?.interface_number;
      if (String(stored) !== String(interfaceNumber)) return false;
      if (assignmentId == null) return true;
      return (
        String(storeAssignmentId) === String(assignmentId) ||
        String(wo?.assignmentId) === String(assignmentId)
      );
    });


  const buildAssignmentWorkOrder = (wo, assignment) => ({
    ...wo,
    status: assignment?.assign_status ?? wo?.status,
    scheduled: assignment?.sdate ?? wo?.work_order_date,
    scheduled_time: assignment?.stime,
    assignment_id: assignment?.assignment_id,
    technician_code: assignment?.technician_code,
  });


  const flattenedDateFilteredResults = useMemo(() => {
    if (!isDateFiltered) return null;
    const flattened = [];
    for (const wo of dateFilteredResults) {
      const assignments = wo?.assignments?.length ? wo.assignments : [null];
      assignments.forEach((assignment, idx) => {
        const key = `wo-${wo?.interface_number}-${assignment?.assignment_id ?? idx}`;
        const match = findWorkOrderAssignmentMatch(wo?.interface_number, assignment?.assignment_id);
        if (match) {
          flattened.push({ matched: true, assignmentId: match[0], key });
          return;
        }
        flattened.push({
          matched: false,
          workOrder: buildAssignmentWorkOrder(wo, assignment),
          key,
        });
      });
    }
    return flattened;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDateFiltered, dateFilteredResults, workOrdersById]);

  const listData = isDateFiltered ? flattenedDateFilteredResults : allWoAssignAndWoIds;

  return (
    <View style={Workorderstyles.mainView}>
      <View style={Workorderstyles.mainView}>
        <Header
          IconWidth={theme.iconSize.px23}
          IconHeight={theme.iconSize.px23}
          headerText={Strings.WORKORDERS}
          headerStyle={Workorderstyles.headerStyle}
          textColor={Colors.shadow}
          textSize={theme.fontSize.xl}
          navigation={navigation}
          woListLenth={allWoAssignAndWoIds?.length}
          getAssaignmentViaOpen={getAssaignmentViaOpen}
        />
        {!loading || !isFirstLoad.current ? (
          <>

            <View style={styles.container}>
  <FlatList
    data={listData}
    keyExtractor={(item) =>
      isDateFiltered ? item?.key : item?.assignmentId?.toString()
    }
    initialNumToRender={5}
    refreshing={isRefreshing}
    onRefresh={onRefresh}
    keyboardShouldPersistTaps="always"
    contentContainerStyle={styles.contanerContainer}
    ListHeaderComponent={<View style={styles.listHeaderStyle}>
        {/* {(allWoAssignAndWoIds?.length > 0 || search.length > 0) && (
          <View style={{marginTop: 6, paddingHorizontal: scale(6)}}> */}
            <View style={styles.searchRow}>
              <Search
                onChangeText={searchFilterFunction}
                placeholder={Strings.SEARCH}
                value={search}
                borderWidth={1}
                borderColor={Colors.gray4}
                elevation={5}
                height={SearchDimensions.HEIGHT}
                backgroundColor={Colors.white}
                inputStyle={styles.searchInputStyle}
                containerStyle={styles.searchFlex}
                borderBottomWidth={4}
                borderBottomColor={Colors.shadowColor}
                isIconVisible={true}
                automationTestId={work_order_test_ids.work_order_list_search_input}
              />
              <Pressable
                testID={work_order_test_ids.work_order_list_calendar_button}
                accessible={true}
                accessibilityLabel={work_order_test_ids.work_order_list_calendar_button}
                style={styles.headerIconButton}
                hitSlop={8}
                onPress={onCalendarPress}>
                <CalendarIcon width={24} height={24} />
              </Pressable>
              <Pressable
                testID={work_order_test_ids.work_order_list_filter_button}
                accessible={true}
                accessibilityLabel={work_order_test_ids.work_order_list_filter_button}
                style={styles.headerIconButton}
                hitSlop={8}
                onPress={onFilterPress}>
                <FilterIcon width={20} height={20} color={Colors.black3} />
              </Pressable>
            </View>
          </View>}
          // ListHeaderComponentStyle={{borderWidth:1}}
    renderItem={({ item }) => {
      if (isDateFiltered) {
        if (!item.matched) {
          const wo = item.workOrder;
          return (
            <EquipmentWoCard
              item={wo}
              fontSize={fontSize}
              isFetching={downloadingKeys.has(getDownloadKey(wo))}
              isDownloading={downloadingKeys.has(getDownloadKey(wo))}
              onPress={handleDownloadWorkOrder}
              onDownloadPress={handleDownloadWorkOrder}
            />
          );
        }
        item = {assignmentId: item.assignmentId};
      }

      const { assignmentId } = item;
      const isTaskLunch = workOrdersById?.[assignmentId]?.isTaskLunch;
      if (isTaskLunch) {
        return <LunchWoCard assignmentId={assignmentId} navigation={navigation} />;
      }
      return (
        <WoCard
          assignmentId={assignmentId}
          navigation={navigation}
          openModal={openModal}
          isTaskLunch={isTaskLunch}
        />
      );
    }}
    ListEmptyComponent={
      <View style={styles.emptyContainer}>
      <CustomText
        txtStyle={Workorderstyles.noWoTxt(fontSize)}
        text={Strings.THEREARENOWOTODISPLAY}
        />
        </View>
    }
  />

      {modalType === "CUSTOMER" && selectedWO && (
        <CustomerModal
          custModalVisible={true}
          customerItem={selectedWO}
          closeCustomerModal={closeModal}
        />
      )}

      {datePickerStatus && (
        <WoCalendarModal
          visible={datePickerStatus}
          initialDates={selectedDates}
          onApply={handleDatesApply}
          onClose={() => handleDatePickerModal()}
        />
      )}

      {filterModalVisible && (
        <WoFilterModal
          visible={filterModalVisible}
          onClose={() => setFilterModalVisible(false)}
          onApply={handleFilterApply}
        />
      )}

      {/* {modalType === "SHARE" && selectedWO && (
        <SharingOptionsModal
          visible={true}
          close={closeModal}
          url={selectedWO}
        />
      )} */}
</View>
            <WoResetHost />
          </>
        ) : (
          <WorkOrderSkeleton />
        )}
      </View>
    </View>
  );
};

export default Workorder;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  searchInputStyle: {
                fontFamily: theme.fontFamily.medium,
                fontSize: theme.fontSize.md,
                height: 42,
                marginTop: 2,
              },
  listHeaderStyle:{marginTop: 6,marginHorizontal:scale(6), },
  emptyContainer:{flex:1, justifyContent:"center", alignItems:"center"},
  contanerContainer:{flexGrow:1},
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  searchFlex: {
    flex: 1,
    width: undefined,
    alignSelf: 'auto',
    marginRight: scale(6),
  },
  headerIconButton: {
    marginLeft: scale(4),
    paddingHorizontal: scale(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
