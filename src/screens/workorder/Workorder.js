import React, { useCallback, useEffect, useRef, useState } from 'react';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Search from './search/Search';
import {
  getRefAllMedia,
  getCustOriginalEquip,
  getUpdatedWorkOrdersData,
  initialworkorderListAsync,
  workorderListAsync,
  addDeviceDetailsfun,
  getModifiedWoByDate,
} from '../../services/AuthService';
import {
  getMediaOriginalImg,
  getWoAttachmentLinks,
  getWoOriginalImages,
  getWoThumbnails,
  originalWoDownLoadAttachments,
} from '../../services/AttachServices';

import {
  getLoginTimeStampStorageAsync,
  getUserFromStorageAsync,
  saveLoginTimeStampAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import moment from 'moment';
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
import {fetchOpenWoList, fetchWoList, fetchEquipmentDetails} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {insertAttachment, insertAttachmentLink} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import { EventRegister } from 'react-native-event-listeners';
import DeviceInfo from 'react-native-device-info';
import {FlatList, Platform, StatusBar,StyleSheet,View,useWindowDimensions} from 'react-native';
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
import { useLoginDetailsStore } from '../../store/globalStore';
import { isVideo } from './workorder/workOrderUtils/WorkOrderUtils';
import LunchWoCard from './workorder/LunchWoCard';
import WoCard from './workorder/WoCard/WoCard';
import CustomerModal from './modals/customermodal/CustomerModal';
import CustomText from '../../components/atoms/CustomText';
import { scale } from '../../utils/Responsive';

const Workorder = ({navigation, route}) => {
  const {fontSize, iconSize} = useFontSize();
  const allWoAssignAndWoIds = useWorkOrderListStore((state) => state.allWoAssignAndWoIds);
  const { workOrdersById, transformWorkOrders, batchUpsertEquipmentsForWo, resetAllWorkOrdersFromStore,} = useWorkOrderListStore.getState();
  const { isInitialLogin ,handleSetInitialLogin} = UseAppContext();
    
  const network = InternetConnectionCheck();
  const isFirstLoad = useRef(true);


  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isRefreshing, setisRefreshing] = useState(false);
  const [selectedWO, setSelectedWO] = useState(null);
  const [modalType, setModalType] = useState(null);
  


  const openModal = useCallback((type, workOrder) => {
    setSelectedWO(workOrder);
    setModalType(type);
  }, []);

  const closeModal = useCallback(() => {
    setSelectedWO(null);
    setModalType(null);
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

  const formattedDateHandler = async () => {

    const formattedLoginDate = moment()
      .local()
      .format('YYYY-MM-DD HH:mm:ssZ');
    await saveLoginTimeStampAsync(
      formattedLoginDate,
      Strings.FORMATTEDLOGINDATE,
    );
  }

const processEquipmentAttachments = async (equipmentList, workorderId) => {
  if (!equipmentList?.length) return;

  await Promise.all(
    equipmentList.map(async item => {
      const equipment_id = MathTruncStringHandler(item?.equipment_id);

      try {
        const [Woattachments, originalImagesOfWo, WoAttachmentLinks] =
          await Promise.all([
            getWoThumbnails(equipment_id),
            getWoOriginalImages(equipment_id),
            getWoAttachmentLinks(equipment_id),
          ]);

        const updatedAttachments = (Woattachments?.data || []).map(att => {
          const originalImage = (originalImagesOfWo?.data || []).find(
            img => img.attachment_id === att.attachment_id,
          );

          if (!originalImage) return att;

          return {
            ...att,
            content: originalImage?.content,
            work_order_id: 0,
          };
        });


        // insert links
        if (Array.isArray(WoAttachmentLinks?.data)) {
          await Promise.all(
            WoAttachmentLinks.data.map(link => insertAttachmentLink(link)),
          );
        }

        // download originals
        await originalWoDownLoadAttachments(updatedAttachments, equipment_id);

      } catch (err) {
        console.error('equipment error:', equipment_id, err);
      }
    }),
  );

};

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
    EventRegister.emit('LASTWORKORDER', true);

    try {
      // fire and forget
      (async () => {
        try {
          /* -------- initial sync -------- */
          if (!isInitialLogin) {
            const res = await workorderListAsync();
            if (res?.data) {
              await insertOrReplaceBulkObjects(res.data);
            }
          }

          /* -------- non‑critical workorder stuff -------- */
          const woIds = Array.from(
            new Set(resList?.data?.map(o => o?.id).filter(Boolean) || [])
          );

          for (const workorderId of woIds) {
            try {
              const equipmentList = await getEquipmentIdsFromWorkOrders([workorderId]);
              processEquipmentAttachments(equipmentList, workorderId);
            } catch { }
          }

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
          EventRegister.emit('LASTWORKORDER', false);
        }
      })();
    } catch { }
  };


  const fetchMediaapi = async res => {
    const Id = res[0].Customer.id;
    try {
      const Woattachments = await getRefAllMedia(Id);
      const CustomerAttachmentLinks = await getWoAttachmentLinks(Id);
      if (!Woattachments?.attachments) {
        return;
      }

      const updatedAttachments = await Promise.all(
        Woattachments.attachments.map(async attachment => {
          if( isVideo(attachment?.file_type)){
             return {
            ...attachment,
            file_type: attachment?.file_type || 'video/mp4',  // ← ensure file_type exists
          };
          }
              else{
          const originalImagesOfWo = await getMediaOriginalImg(
            attachment?.attachment_id,
          );
          if (!originalImagesOfWo?.data) {
            return attachment;
          }

          return {
            ...attachment,
            content: originalImagesOfWo?.data?.content || attachment?.content,
            filename: originalImagesOfWo?.data?.filename || attachment.file_name,
          };
        };
        }),
      );
      if (Array.isArray(CustomerAttachmentLinks?.data)) {
        for (const attachLink of CustomerAttachmentLinks.data) {
          await insertAttachmentLink(attachLink);
        }
      }
      await originalWoDownLoadAttachments(updatedAttachments);
    } catch (bgError) {
      console.error(bgError,'bgError in fetchMediaapi');
    }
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
      await insertOrReplaceBulkObjects(res);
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
            <Search
              onChangeText={searchFilterFunction}
              placeholder={Strings.SEARCH}
              value={search}
              borderWidth={1}
              borderColor={Colors.gray4}
              elevation={5}
              width={SearchDimensions.WIDTH100}
              height={SearchDimensions.HEIGHT}
              backgroundColor={Colors.white}
              inputStyle={styles.searchInputStyle}
              borderBottomWidth={4}
              borderBottomColor={Colors.shadowColor}
              isIconVisible={true}
              automationTestId={work_order_test_ids.work_order_list_search_input}
            />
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
              listHeaderStyle:{marginTop: 6,marginHorizontal:scale(6), }
});
