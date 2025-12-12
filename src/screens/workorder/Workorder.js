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
import {fetchWoList} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {insertAttachment} from '../../sqlDatabase/LocalDbComponents/DbAttachments';

import db from '../../sqlDatabase/SqliteMainDb';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { EventRegister } from 'react-native-event-listeners';
import { useWebSocket } from '../WebSocket/WebSocketContext';
import DeviceInfo from 'react-native-device-info';
import {Platform, StatusBar,View,useWindowDimensions} from 'react-native';
import { getTagsNotesRecentViewsByReferenceId } from '../../services/CustomerService';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import useIsConnected from '../../components/atoms/useIsConnected';
import { getUnsyncTransactions } from '../../services/DbInteractor';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { WorkOrderTestIds } from '../../utils/AutomationTestId';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { PREFERENCES } from '../../utils/constants';

const Workorder = ({navigation, route}) => {
  const {resetState,setShowHideFields} = useTabData();
  const {width} = useWindowDimensions();
  const {fontSize, iconSize} = useFontSize();
  const {getFlagForSocketRender, resetFlagForSocketRender} = useWebSocket();

  const [selectedStatus, setSelectedStatus] = useState([]);

  const [workOrderList, setWorkOrderList] = useState([]);
  const [woListforFilter, setWoListforFilter] = useState([]);

  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = useState('');
  const isFocused = useIsFocused();
  const [isRefreshing, setisRefreshing] = React.useState(false);
  const isFirstLoad = useRef(true);
  const isConnected = useIsConnected();
  const state = UseAppContext();
  const { isInitialLogin ,handleSetInitialLogin} = state;

  useEffect(() => {
    selectUUID();
    generateRandomString();
    generateUuid();
  }, [route]);

  const getWorkoOrderPreferences = async () => {
    const response = await getDynamicPreferences(PREFERENCES.WorkOrder);
    const parsed = JSON.parse(response[0].work_order_preferences);
    const filteredParse = parsed?.filter(item => !item?.additional);
    setShowHideFields(filteredParse);
  };

  const generateUuid = async () => {
    let id = await DeviceInfo.getUniqueId();
    if (Platform.OS === 'ios') {
      id = id.replace(/-/g, '');
    }

    const now = new Date();
    const parts = [
      now.getDate().toString().padStart(2, '0'),
      (now.getMonth() + 1).toString().padStart(2, '0'),
      now.getFullYear().toString().slice(-2),
      now.getHours().toString().padStart(2, '0'),
      now.getMinutes().toString().padStart(2, '0'),
      now.getSeconds().toString().padStart(2, '0'),
      now.getMilliseconds().toString().padStart(3, '0'),
    ];

    const timestamp = parts.join('');
    let combined = (timestamp + id).replace(/-/g, '');

    // Ensure exactly 32 characters
    if (combined.length > 32) {
      combined = combined.slice(0, 32);
    } else if (combined.length < 32) {
      const randomDigit = Math.floor(Math.random() * 10);
      combined = combined.padEnd(32, `${randomDigit}`);
    }
    return combined;
  };

  const generateRandomString = () => {
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const selectUUID = async () => {
    return new Promise((resolve, reject) => {
      const handleSuccess = (_, {rows}) => resolve(rows.raw());
      const handleError = (_, error) =>
        reject(new Error(error.message || 'Database query failed'));

      db.transaction(tx => {
        tx.executeSql(
          // 'SELECT * FROM Transactions',
          // 'SELECT * FROM uuid',
          // 'SELECT * FROM work_order',
          // 'SELECT * FROM uuid',
          // 'SELECT * FROM work_order_workflow',
          // 'SELECT * FROM work_Flows',
          // 'SELECT * FROM workflow_step_choice',
          // 'SELECT * FROM workflow_step WHERE workflow_id = ?',
          // 'SELECT * FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
          // 'SELECT * FROM work_order_workflow_step ',
          // 'SELECT * FROM work_order_workflow_step WHERE work_order_workflow_step_id = ?',
          // 'SELECT * FROM work_order_workflow_step',
          // 'SELECT * FROM workflow_step WHERE workflow_id = ? AND id=?',
          'SELECT * FROM note',
          // 'SELECT * FROM tag',
          // 'SELECT * FROM equipment',
          // 'SELECT * FROM recent_view',
          // 'SELECT * FROM attachment',
          // 'SELECT * FROM assignment',
          // 'SELECT * FROM work_order_equipment',
          // 'SELECT * FROM equipment_type',
          [],
          (_, {rows}) => {
            const data = rows.raw();

            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  };

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [
        ...(workOrderList?.WorkOrderList
          ? workOrderList?.WorkOrderList
          : workOrderList),
      ].filter(
        item =>
          item?.interfacenumber
            ?.toString()
            .toLowerCase()
            .includes(lowercaseText)  || item?.id?.toString().toLowerCase()
            .includes(lowercaseText)||
          item?.description?.toLowerCase().includes(lowercaseText) ||
          item?.name?.toString().toLowerCase().includes(lowercaseText) ||
          item?.tags?.some(tag =>
            tag.name?.toLowerCase().includes(lowercaseText),
          ),
      )
      : woListforFilter?.WorkOrderList
        ? woListforFilter.WorkOrderList
        : woListforFilter;
    setWorkOrderList(searchResults);
    setSearch(text);
  };

  const getWorkOrdersList = async () => {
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
  };

  useFocusEffect(
    React.useCallback(() => {
      setSearch('');
      getWorkOrdersList();
      resetState();
      const {fetchFlag, workOrderData} = getFlagForSocketRender();
      setSocketUpdate(fetchFlag, workOrderData);
    }, [getFlagForSocketRender, isConnected]),
  );
const formattedDateHandler = async() => {

  const formattedLoginDate = moment()
  .local()
  .format('YYYY-MM-DD HH:mm:ssZ');                      
  await saveLoginTimeStampAsync(
                          formattedLoginDate,
                          Strings.FORMATTEDLOGINDATE,
                        );
                      }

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
          const deviceRes = await addDeviceDetailsfun(deviceInput);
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

  const filterWorkOrdersByDateRange = useCallback(async () => {
    setLoading(true);
    try {
      const downloadcount = await getUserFromStorageAsync('DownloadCount');
      const network = await InternetConnectionCheck();
      if (network && (downloadcount < 1 || downloadcount === undefined)) {
        let res = await initialworkorderListAsync();
        const sortedArray = res?.data.sort((a, b) => {
          // normalize the scheduled_time
          const timeA = a.Technician.scheduled_time.replace("+00", "Z");
          const timeB = b.Technician.scheduled_time.replace("+00", "Z");
          const dateA = new Date(`${a.Technician.scheduled}T${timeA}`);
          const dateB = new Date(`${b.Technician.scheduled}T${timeB}`);
          return dateA - dateB; // ascending
        });
        const workorder = [];
        sortedArray.map(async workOrder => {
          workOrder.attachments_count > 0 && workorder.push(workOrder?.id);
        });
        setWorkOrderList(sortedArray);
        setWoListforFilter(sortedArray);
        setLoading(false);
        startBackgroundTask(workorder, res);
      } else {
        const techId = await getUserFromStorageAsync(Strings.TECH_ID);
        const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
        const Wores = await fetchWoList(techId, loggedInSponsor);
        setWorkOrderList(Wores.WorkOrderList);
        setWoListforFilter(Wores.WorkOrderList);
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
  });

  const fetchMediaapi = async res => {
    const Id = res[0].Customer.id;
    try {
      const Woattachments = await getRefAllMedia(Id);
      if (!Woattachments?.attachments) {
        return;
      }

      const updatedAttachments = await Promise.all(
        Woattachments.attachments.map(async attachment => {
          const originalImagesOfWo = await getMediaOriginalImg(
            attachment?.attachment_id,
          );

          if (!originalImagesOfWo?.data) {
            return attachment;
          }

          return {
            ...attachment,
            content: originalImagesOfWo.data.content || attachment.content,
            filename: originalImagesOfWo.data.filename || attachment.file_name,
          };
        }),
      );

      await originalWoDownLoadAttachments(updatedAttachments);
    } catch (bgError) {
    }
  };

  const setSocketUpdate = React.useCallback(
    async (fetchFlag, workOrderData) => {
      if (Array.isArray(workOrderData) && workOrderData.length > 0) {
        const [firstEntry] = workOrderData;
        if (
          (firstEntry?.operation === 'INSERT' &&
            firstEntry?.tableName === 'work_order') ||
          (firstEntry?.operation === 'UPDATE' &&
            firstEntry?.tableName === 'work_order') ||
          fetchFlag
        ) {
          try {
            const TechId = await getUserFromStorageAsync(Strings.TECH_ID);
            // const res = await getUpdatedWorkOrdersData();
            await insertOrReplaceBulkObjects(workOrderData);
            const Wores = await fetchWoList(TechId);

            setWorkOrderList(Wores?.WorkOrderList || []);
            setWoListforFilter(Wores?.WorkOrderList || []);
            // const Woresponce = await fetchDetails(
            //   EMP_ID,
            //   workOrderData[0]?.work_order_id,
            //   newNotes?.customer_id,
            // );
            // setWorkOrderList(previous => [...previous, newNotes]);
          } catch (error) {
          } finally {
            resetFlagForSocketRender(); // Reset the flag after data fetch
          }
        }
      }
    },
    [workOrderList],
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
      const TechId = await getUserFromStorageAsync(Strings.TECH_ID);
      const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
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
      setWorkOrderList([...Wores?.WorkOrderList]);
      setWoListforFilter([...Wores?.WorkOrderList]);
    } catch (error) {
    } finally {
      setisRefreshing(false);
          setTimeout(()=>{
            formattedDateHandler()
          },5000)
    }
  };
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
