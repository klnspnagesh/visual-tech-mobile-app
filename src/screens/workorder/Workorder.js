import React, { useCallback, useEffect, useRef, useState } from 'react';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Search from './search/Search';
import {
  getMediaOriginalImg,
  getRefAllMedia,
  getCustOriginalEquip,
  getUpdatedWorkOrdersData,
  initialworkorderListAsync,
  originalWoDownLoadAttachments,
  workorderListAsync,
  addDeviceDetailsfun,
  getModifiedWoByDate,
  getWoThumbnails,
  getWoOriginalImages,
  getWoAttachmentLinks,
} from '../../services/AuthService';

import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import {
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
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import {fetchOpenWoList, fetchWoList} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {insertAttachment, insertAttachmentLink} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import db from '../../sqlDatabase/SqliteMainDb';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { EventRegister } from 'react-native-event-listeners';
import { useWebSocket } from '../WebSocket/WebSocketContext';
import DeviceInfo from 'react-native-device-info';
import {Platform, StatusBar,View,useWindowDimensions} from 'react-native';
import { getTagsNotesRecentViewsByReferenceId } from '../../services/CustomerService';
import { MathTruncHandler, MathTruncStringHandler } from '../../components/MathTruncHandler';
import { getUnsyncTransactions } from '../../services/DbInteractor';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { WorkOrderTestIds } from '../../utils/AutomationTestId';
import useWorkflowDataStore from '../workflow/WorkflowStore/stores/WorkflowDataStore';
import { notesTagsTypes, PREFERENCES } from '../../utils/constants';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { localdbTimeSheet } from '../../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import { useLoginDetailsStore } from '../../store/globalStore';
import { getEquipmentIdsFromWorkOrders } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderEquipment';
import { isVideo } from './workorder/workOrderUtils/WorkOrderUtils';

const Workorder = ({navigation, route}) => {
  const { resetState, setShowHideFields} = useTabData();
  const clearZustData = useWorkflowDataStore.getState().clearZustData;
  const {fontSize, iconSize} = useFontSize();
  const { resetFlagForSocketRender, getFlagForSocketRender} = useWebSocket();

  const [selectedStatus, setSelectedStatus] = useState([]);

  const [workOrderList, setWorkOrderList] = useState([]);
  const [woListforFilter, setWoListforFilter] = useState([]);

  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = useState('');
  const isFocused = useIsFocused();
  const [isRefreshing, setisRefreshing] = React.useState(false);
  const isFirstLoad = useRef(true);
  const state = UseAppContext();
  const { isInitialLogin ,handleSetInitialLogin} = state;



  useEffect(() => {
    if (!isFocused) return;
        clearZustData()
    resetState();
    getWorkOrdersList();
  }, [getWorkOrdersList, isFocused]);


  useEffect(() => {
      const {fetchFlag, workOrderData} = getFlagForSocketRender();
    if (fetchFlag) {
      setSocketUpdate(fetchFlag, workOrderData);
    }
  }, [ setSocketUpdate, getFlagForSocketRender]);


    const getWorkoOrderPreferences = async () => {
    const response = await getDynamicPreferences(PREFERENCES.WorkOrder);
    const parsed = JSON.parse(response[0].work_order_preferences);
    const filteredParse = parsed?.filter(item => !item?.additional);
    setShowHideFields(filteredParse);
  };


   
const searchFilterFunction = (text = '') => {
  const searchText = text.trim().toLowerCase();
 
  
  // ✅ Always use original list as source
  const sourceList =
    woListforFilter?.WorkOrderList ?? woListforFilter ?? [];
 
  // 🔄 Reset when search is cleared
  if (!searchText) {
    setWorkOrderList(sourceList);
    setSearch(text);
    return;
  }
  const searchResults = sourceList.filter(item => {
    
    if (!item) return false;
 
    const address = item?.woAdress || {};
 
    // Collect all searchable values
    const valuesToSearch = [
      item?.interfacenumber,
      item?.id,
      item?.description,
      item?.name,
      item?.Customer?.name,
      address.street_1,
      address?.city || item?.city,
      address?.state || item?.state,
      address?.country || item?.country,
      address?.zip || item?.zip_code,
      
    ];
 
    // Check normal fields
    const fieldMatch = valuesToSearch.some(value =>
      value?.toString().toLowerCase().includes(searchText)
    );
    // Check tags
    const tagMatch = item?.tags?.some(tag =>
      tag?.name?.toLowerCase().includes(searchText)
    );
 
    return fieldMatch || tagMatch;
  });
  setWorkOrderList(searchResults);
  setSearch(text);
};
 
  const getWorkOrdersList = useCallback(async () => {
    // Call immediately
    filterWorkOrdersByDateRange();
    getWorkoOrderPreferences();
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

const formattedDateHandler = async() => {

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
            work_order_id: Number(workorderId),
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
        console.log('equipment error:', equipment_id, err);
      }
    }),
  );

};

  const startBackgroundTask = async (workorders, resList) => {
    EventRegister.emit('LASTWORKORDER', true);
    try {
      if(!isInitialLogin){
        const res = await workorderListAsync();
        if (!res?.data)
          throw new Error('workorderListAsync returned no data?>>>>');

        await insertOrReplaceBulkObjects(res?.data);
      }
      handleSetInitialLogin(false)

      // const assignmentData = res?.data?.find(
      //   item => item?.tableName === 'assignment',
      // );

      const woIds = [
        ...new Set(
          resList?.data
            ?.map(obj => obj?.id)
            .filter(Boolean),
        ),
      ];

      const deviceName = Platform.OS === 'ios' ? DeviceInfo.getModel() : await DeviceInfo.getDeviceName();
      const formattedName = deviceName.replace(/\s+/g, '');
      const deviceId = Platform.OS === 'ios' ? await getPersistentDeviceId() : await DeviceInfo.getUniqueId();

      const deviceInput = {
        name: Platform.OS === 'ios' ? formattedName : deviceName || 'UnknownDevice',
        device_id: deviceId,
        device_detail_id: 0,
        longitude: 0,
        latitude: 0,
        created_date: getFormattedDate(),
        work_order_ids: woIds,
      };

      if (woIds?.length > 0) {
        try {
          addDeviceDetailsfun(deviceInput);
        } catch (e) {
        }
      }

      const lastWorkorder = workorders?.[workorders.length - 1];
      if (lastWorkorder) {
        await saveUserInLocalStorageAsync(lastWorkorder, 'LastWorkorder');
      }

      await saveUserInLocalStorageAsync(1, 'DownloadCount');
      formattedDateHandler()

      if (Array.isArray(resList?.data) && resList.data.length > 0) {
        const uniqueCustomers = deduplicateByCustomerId(resList.data);
        for (const customer of uniqueCustomers) {
          try {
            const custData = await getCustOriginalEquip([customer]);
            await insertOrReplaceBulkObjects(custData);
            const tagNoteMemoryData =
              await getTagsNotesRecentViewsByReferenceId(
                MathTruncHandler(customer?.Customer?.id),
              );
            const tagData = {
              objects: tagNoteMemoryData?.tags,
              tableName: 'tag',
            };
            const notesData = {
              objects: tagNoteMemoryData?.notes,
              tableName: 'note',
            };
            const memoryBoardData = {
              objects: tagNoteMemoryData?.recent_views,
              tableName: 'recent_view',
            };
            tagNoteMemoryData?.tags?.length > 0 &&
              (await insertOrReplaceBulkObjects(tagData));
            tagNoteMemoryData?.notes?.length > 0 &&
              (await insertOrReplaceBulkObjects(notesData));
            tagNoteMemoryData?.recent_views?.length > 0 &&
              (await insertOrReplaceBulkObjects(memoryBoardData));
            await fetchMediaapi([customer]);
          } catch (e) {
          }
        }
      }
     const workOrderIds = (resList?.data || []).map(i => i.id);

await Promise.all(
  workOrderIds.map(async workorderId => {
    const equipmentList = await getEquipmentIdsFromWorkOrders([workorderId]);

    await processEquipmentAttachments(equipmentList, workorderId);
  }),
);
    } catch (error) {
    } finally {
      EventRegister.emit('LASTWORKORDER', false); // ✅ Emit here ONLY after everything is done
    }
  };

  // Helpers
  const safeGetDeviceName = async () => {
    try {
      return await DeviceInfo.getDeviceName();
    } catch (e) {
      return null;
    }
  };

  const safeGetDeviceId = async () => {
    try {
      return await DeviceInfo.getDeviceId();
    } catch (e) {
      return 'unknown';
    }
  };

  const getFormattedDate = () => {
    const now = new Date();
    const pad = n => n.toString().padStart(2, '0');
    const year = now.getFullYear();
    const month = pad(now.getMonth() + 1); // Months are 0-based
    const day = pad(now.getDate());

    return `${year}-${month}-${day}`;
  };

  const deduplicateByCustomerId = data => {
    return data.filter(
      (item, index, self) =>
        self.findIndex(obj => obj.Customer?.id === item.Customer?.id) === index,
    );
  };
  const normalizeTime = time => {
    if (!time) return '00:00:00Z';
    // already has timezone
    if (time.includes('Z') || time.includes('+')) {
      return time.replace('+00', 'Z');
    }
    // HH:mm → HH:mm:00Z
    if (/^\d{2}:\d{2}$/.test(time)) {
      return `${time}:00Z`;
    }
    // HH:mm:ss → HH:mm:ssZ
    if (/^\d{2}:\d{2}:\d{2}$/.test(time)) {
      return `${time}Z`;
    }
    return time;
  };

  const sortByDateOnly = (a, b) => {
    const techA = a?.Technician?.[0];
    const techB = b?.Technician?.[0];

    if (!techA || !techB) return 0;

    const timeA = normalizeTime(techA.scheduled_time);
    const timeB = normalizeTime(techB.scheduled_time);

    return (
      new Date(`${techA.scheduled}T${timeA}`) -
      new Date(`${techB.scheduled}T${timeB}`)
    );
  };

  const sortByDateAndId = (a, b) => {
    const dateDiff = sortByDateOnly(a, b);
    if (dateDiff !== 0) return dateDiff;

    return Number(a?.id) - Number(b?.id);
  };

  const filterWorkOrdersByDateRange = useCallback(async () => {
    try {
      const downloadcount = await getUserFromStorageAsync('DownloadCount');
      const network = await InternetConnectionCheck();
      if (network && (downloadcount < 1 || downloadcount === undefined)) {
        setLoading(true);
        let res = await initialworkorderListAsync()
        const sortedArray = res?.data.sort((a, b) => {
          // normalize the scheduled_time
          const techA = a?.Technician;
          const techB = b?.Technician;
          const timeA = normalizeTime(techA.scheduled_time);
          const timeB = normalizeTime(techB.scheduled_time);
          const dateA = new Date(`${techA?.scheduled}T${timeA}`);
          const dateB = new Date(`${techB?.scheduled}T${timeB}`);
          const dateDiff = dateA - dateB;
          if (dateDiff !== 0) {
            return dateDiff; // ascending
          }
          const id1 = Number(a?.id)
          const id2 = Number(b?.id)
          return id1 - id2;
        });
        const workorder = [];
        sortedArray.map(async workOrder => {
          workOrder.attachments_count > 0 && workorder.push(workOrder?.id);
          localdbTimeSheet(workOrder.id);
        });
        setWorkOrderList(sortedArray);
        setWoListforFilter(sortedArray);
        setLoading(false);
        startBackgroundTask(workorder, res);
      } else {
        const techId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
        const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
        const Wores = await fetchOpenWoList(techId, loggedInSponsor);
        const sortedArray = [...Wores.WorkOrderList].sort(
          network ? sortByDateAndId : sortByDateOnly
        );
        setWorkOrderList(sortedArray);
        setWoListforFilter(sortedArray);
        if (Wores?.WorkOrderList?.length > 0) {
          await saveUserInLocalStorageAsync(1, 'DownloadCount');
        }
        // setWoListforFilter(Wores);
      }
    } catch (error) {
    } finally {
      setLoading(false);
      isFirstLoad.current = false;
    }
  }, []);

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

  const setSocketUpdate = useCallback(
  async (fetchFlag, workOrderData) => {
    if (!fetchFlag) return;
    
    if (Array.isArray(workOrderData) && workOrderData.length > 0) {
      const entry = workOrderData[0];
      const table = Array.isArray(entry) ? entry[0]?.tableName : entry?.tableName;
      const operation = Array.isArray(entry) ? entry[0]?.operation : entry?.operation;
      const obj = Array.isArray(entry) ? entry[0]?.objects?.[0] : entry?.objects?.[0];
      const needsFetch =
        table === 'work_order' || table === 'assignment' ||
        (table === 'work_order_workflow' && operation === 'INSERT') ||
        table === 'work_order_equipment' ||
        (table === 'recent_view' && obj?.reference_type === notesTagsTypes.work_order) ||
        table === 'attachment' || table === 'tag' && obj?.reference_type === notesTagsTypes.work_order;
      if (needsFetch) {
        try {
          await getWorkOrdersList();
        } finally {
          resetFlagForSocketRender();
        }
      }
      return;
    }

    if (
      typeof workOrderData === 'object' &&
      (workOrderData?.tableName === 'work_order_workflow' || workOrderData?.tableName === 'recent_view' || workOrderData?.tableName === 'tag' || workOrderData?.tableName === 'attachment') &&
      workOrderData?.operation === 'DELETE'
    ) {
      try {
        await getWorkOrdersList();
      } finally {
        resetFlagForSocketRender();
      }
    }
  },
  [resetFlagForSocketRender, getWorkOrdersList]
);

  const fetchImagesapi = async woId => {
      try {
        const Woattachments = await getWoThumbnails(woId);
        const originalImagesOfWo = await getWoOriginalImages(woId);
        let updatedAttachments;
      
          updatedAttachments = Woattachments?.data?.map(attachment => {
            const originalImage = originalImagesOfWo.data.find(
              img => img.attachment_id === attachment.attachment_id,
            );
            return originalImage
              ? {
                  ...attachment,
                  content: originalImage.content,
                  work_order_id: Number(woId),
                }
              : attachment;
          });
        
        originalWoDownLoadAttachments(updatedAttachments, woId);
      
      } catch (bgError) {
      }
}


  const onRefresh = async () => {
    setisRefreshing(true);
    try {
      const TechId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
      const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
      isFirstLoad.current = true;

      await Promise.all(
        workOrderList?.map(async (item) => {
          const res = await getModifiedWoByDate(item?.id);
          await insertOrReplaceBulkObjects(res);
          await fetchImagesapi(item?.id)
        }) || []
      );
      await saveUserInLocalStorageAsync(1, 'DownloadCount');
      const Wores = await fetchWoList(TechId, loggedInSponsor);
      const sortedArray = [...Wores?.WorkOrderList]?.sort((a, b) => {
        const techA = a?.Technician[0];
        const techB = b?.Technician[0];
        const timeA = normalizeTime(techA.scheduled_time);
        const timeB = normalizeTime(techB.scheduled_time);
        const dateA = new Date(`${techA.scheduled}T${timeA}`);
        const dateB = new Date(`${techB.scheduled}T${timeB}`);

        const dateDiff = dateA - dateB;
        if (dateDiff !== 0) {
          return dateDiff;
        }
        return Number(a?.id) - Number(b?.id);
      });
      setWorkOrderList(sortedArray);
      setWoListforFilter(sortedArray);
    } catch (error) {
    } finally {
      setisRefreshing(false);
          setTimeout(()=>{
            formattedDateHandler()
          },5000)
    }
  };

  const getAssaignmentViaOpen = useCallback(async (item) => {
    try {
      const network = await InternetConnectionCheck();
       const techId =  useLoginDetailsStore.getState()?.[Strings.TECH_ID]
        const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
        const Wores = item ? await fetchOpenWoList(techId) : await fetchWoList(techId, loggedInSponsor);
        const sortedArray = [...Wores.WorkOrderList].sort(
          network ? sortByDateAndId : sortByDateOnly
        );
        setWorkOrderList(sortedArray);
        setWoListforFilter(sortedArray);
    } catch(error){
      console.error('Error in getAssaignmentViaOpen:', error);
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
          isFocused={isFocused}
          woListLenth={workOrderList?.length}
          getAssaignmentViaOpen={getAssaignmentViaOpen}
        />
        {woListforFilter?.length > 0 && (
          <View style={{marginTop: 6,marginHorizontal:12}}>
            <Search
              onChangeText={text => searchFilterFunction(text)}
              placeholder={Strings.SEARCH}
              value={search}
              borderWidth={1}
              borderColor={Colors.gray4}
              elevation={5}
              width={SearchDimensions.WIDTH100}
              height={SearchDimensions.HEIGHT}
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
              automationTestId={WorkOrderTestIds.WolListSearchInput}
            />
          </View>
        )}
        {!loading || !isFirstLoad.current ? (
          <WorkorderList
            workorderList={workOrderList}
            params={route.params}
            navigation={navigation}
            selectedStatus={selectedStatus}
            isRefreshing={isRefreshing}
            onRefresh={onRefresh}
          />
        ) : (
          <WorkOrderSkeleton />
        )}
      </View>
    </View>
  );
};

export default Workorder;
