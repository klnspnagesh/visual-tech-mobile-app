import React, { useCallback, useEffect, useRef, useState } from 'react';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import Search from './search/Search';
import {
  getCustOriginalEquip,
  initialworkorderListAsync,
  workorderListAsync,
  addDeviceDetailsfun,
  getModifiedWoByDate,
} from '../../services/AuthService';
import {
  formattedDateHandler,
  syncAttachmentsForCustomers,
} from '../../services/AttachmentServices';

import { getLoginTimeStampStorageAsync } from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';

import {
  FontsFamily,
  FontsValues,
  IconSizes,
  SearchDimensions,
  getPersistentDeviceId,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';

import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import insertOrReplaceBulkObjects, { insertOrReplaceCrticalData } from '../../sqlDatabase/DownloadWoData';
import { waitForCriticalWrites } from '../../sqlDatabase/DbWriteQueue';
import {fetchOpenWoList, fetchWoList, fetchEquipmentDetails} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { getWorkflowStepsWithAttachments } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import { getStepInstructionAttachments } from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import useWorkflowDataStore from '../workflow/WorkflowStore/stores/WorkflowDataStore';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import DeviceInfo from 'react-native-device-info';
import {FlatList, Platform, Pressable, StatusBar, StyleSheet, View} from 'react-native';
import { getTagsNotesRecentViewsByReferenceId } from '../../services/CustomerService';
import { MathTruncHandler } from '../../components/MathTruncHandler';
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
import { useLoginDetailsStore } from '../../store/globalStore';

import LunchWoCard from './workorder/LunchWoCard';
import WoCard from './workorder/WoCard/WoCard';
import CustomerModal from './modals/customermodal/CustomerModal';
import CustomText from '../../components/atoms/CustomText';
import { scale } from '../../utils/Responsive';
import CalendarIcon from '../../assets/Images/calendarFilled.svg';
import FilterIcon from '../../assets/Images/Filter.svg';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { HandleModeChange } from '../../utils/OrientationChange';
import { Varaitions } from '../../utils/constants';
import WoFilterModal from './modals/wofiltermodal/WoFilterModal';

const Workorder = ({navigation, route}) => {
  const {fontSize, iconSize} = useFontSize();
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
  const [selectedDate, setSelectedDate] = useState(new Date());

  const orientation = HandleModeChange();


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

  const handleDateConfirm = useCallback((date) => {
    setSelectedDate(date);
    setDatePickerStatus(false);
  }, []);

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
      woIds.map(async (workorderId) => {
      await localdbTimeSheet(workorderId);
    })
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

 
  const getWorkOrdersList = useCallback(async () => {
    // Call immediately
    filterWorkOrdersByDateRange();
    // getWorkoOrderPreferences();
    const unsyncedTrans = await getUnsyncTransactions();
    if (unsyncedTrans?.length <= 0) return;
    // Then set interval
    let counter = 0;
    let timer = setInterval(async () => {
      counter++;
      filterWorkOrdersByDateRange();
      const transactions = await getUnsyncTransactions();
      if (transactions?.length <= 0 || counter >= 5) {
        clearInterval(timer);
      }
    }, 10000);
  }, [ filterWorkOrdersByDateRange]);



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



  const onRefresh = async () => {
    setisRefreshing(true);
    try {
      isFirstLoad.current = true;
      const TechncianDate = await getLoginTimeStampStorageAsync(
        Strings.FORMATTEDLOGINDATE,
      );
      const res = await getModifiedWoByDate(0, TechncianDate);
      await insertOrReplaceBulkObjects(res?.data);
      // await Promise.all(
      //   allWoAssignAndWoIds?.map(async (item) => {

      //     const res = await getModifiedWoByDate(item?.woId);
      //     await insertOrReplaceBulkObjects(res);
      //     // await fetchImagesapi(item?.id)
      //   }) || []
      // );
      // const Wores = await fetchWoList(TechId, loggedInSponsor);
      await getAssaignmentViaOpen(true);
      // const sortedArray = [...Wores?.WorkOrderList]?.sort((a, b) => {
      //   const techA = a?.Technician[0];
      //   const techB = b?.Technician[0];
      //   const timeA = normalizeTime(techA.scheduled_time);
      //   const timeB = normalizeTime(techB.scheduled_time);

      //   const dateA = new Date(`${techA.scheduled}T${timeA}`);
      //   const dateB = new Date(`${techB.scheduled}T${timeB}`);

      //   const dateDiff = dateA - dateB;
      //   if (dateDiff !== 0) {
      //     return dateDiff;
      //   }
      //   return Number(a?.id) - Number(b?.id);
      // });
      // setWorkOrderList(sortedArray);
      // setWoListforFilter(sortedArray);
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


  return (
    <View style={Workorderstyles.mainView}>
      <StatusBar
        barStyle="dark-content"
        translucent={true}
        backgroundColor={Colors.blue7}
      />
      <View style={Workorderstyles.mainView}>
        <Header
          IconWidth={increaseIconSize(IconSizes.SEMILARGE, iconSize)}
          IconHeight={increaseIconSize(IconSizes.SEMILARGE, iconSize)}
          headerText={Strings.WORKORDERS}
          headerStyle={Workorderstyles.headerStyle}
          textColor={Colors.shadow}
          textSize={increaseFontSize(FontsValues.SEMILARGE, fontSize)}
          navigation={navigation}
          loading={loading}
          workOder={true}
          woListLenth={allWoAssignAndWoIds?.length}
          getAssaignmentViaOpen={getAssaignmentViaOpen}
        />
        {!loading || !isFirstLoad.current ? (
          <>

            <View style={styles.container}>
  <FlatList
    data={allWoAssignAndWoIds}
    keyExtractor={(item) => item?.assignmentId?.toString()}
    initialNumToRender={5}
    refreshing={isRefreshing}
    onRefresh={onRefresh}
    keyboardShouldPersistTaps="always"
    contentContainerStyle={{flexGrow:1}}
    ListHeaderComponent={<View style={[styles.listHeaderStyle,{display:Object.values(workOrdersById)?.length > 0 ? "flex" : "none"}]}>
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
                <CalendarIcon width={20} height={20} />
              </Pressable>
              {/* <Pressable
                testID={work_order_test_ids.work_order_list_filter_button}
                accessible={true}
                accessibilityLabel={work_order_test_ids.work_order_list_filter_button}
                style={styles.headerIconButton}
                hitSlop={8}
                onPress={onFilterPress}>
                <FilterIcon width={20} height={20} color={Colors.black3} />
              </Pressable> */}
            </View>
          </View>}
          // ListHeaderComponentStyle={{borderWidth:1}}
    renderItem={({ item: { assignmentId } }) => {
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
      <View style={{flex:1, justifyContent:"center", alignItems:"center"}}>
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
        <DateTimePickerModal
          isVisible={datePickerStatus}
          mode={Strings.DATEE}
          modalPropsIOS={styles.modalPropsIOS}
          backdropStyleIOS={styles.backdropStyleIOS}
          pickerStyleIOS={styles.pickerStyleIOS}
          pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
          pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
          onConfirm={handleDateConfirm}
          date={selectedDate}
          onCancel={() => handleDatePickerModal()}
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
  container: {flex: 1,backgroundColor:'white'},
  searchInputStyle: {
                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                fontSize: 15,
                height: 42,
                marginTop: 2,
              },
              listHeaderStyle:{marginTop: 6,marginHorizontal:scale(6), },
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
  pickerComponentStyleIOS: (orientation) => ({
    height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
  }),
  pickerContainerStyleIOS: (orientation) => ({
    flexDirection: orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
    justifyContent: 'center',
    marginTop: Platform.OS === 'ios' && orientation === Varaitions.LANDSCAPE && '10%',
  }),
  pickerStyleIOS: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdropStyleIOS: {width: 'auto'},
  modalPropsIOS: {
    supportedOrientations: ['portrait', 'landscape'],
  },
});
