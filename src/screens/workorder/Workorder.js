import React, {useCallback, useEffect, useRef, useState} from 'react';
import {SafeAreaView} from 'react-native';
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
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';

import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import {fetchWoList} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';

import db from '../../sqlDatabase/SqliteMainDb';
import {uploadTransactions} from '../../services/TransactionUploader';

import BackgroundFetch from 'react-native-background-fetch';
import {configureBackgroundFetch} from '../../services/BackGroundService';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import {EventRegister} from 'react-native-event-listeners';
import {useWebSocket} from '../WebSocket/WebSocketContext';
import DeviceInfo from 'react-native-device-info';
import {Platform} from 'react-native';

const Workorder = ({navigation, route}) => {
  const {resetState} = useTabData();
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

  const backgroundFetchHeadlessTask = async event => {
    if (event.taskId) {
      // await uploadTransactions();
      // BackgroundFetch.finish(event.taskId);
    }
  };

  // BackgroundFetch.registerHeadlessTask(backgroundFetchHeadlessTask);
  // configureBackgroundFetch();
  // uploadTransactions();

  useEffect(() => {
    selectUUID();
    generateRandomString();
    generateUuid();
  }, [route]);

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
    let combined = (id + timestamp).replace(/-/g, '');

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
          'SELECT * FROM Transactions',
          // 'SELECT * FROM work_order',
          // 'SELECT * FROM uuid',
          // 'SELECT * FROM work_order_workflow',
          // 'SELECT * FROM work_order_workflow_step WHERE work_order_workflow_id = ?',
          // 'SELECT * FROM work_order_workflow_step WHERE work_order_workflow_step_id = ?',
          // 'SELECT * FROM work_order_workflow_step',
          // 'SELECT * FROM workflow_step',
          // 'SELECT * FROM note',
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
              .includes(lowercaseText) ||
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

  const getWorkOrdersList = useCallback(async () => {
    setLoading(true);

    filterWorkOrdersByDateRange();
  }, [filterWorkOrdersByDateRange]);

  useFocusEffect(
    React.useCallback(() => {
      setSearch('');
      getWorkOrdersList();
      resetState();
      const {fetchFlag, workOrderData} = getFlagForSocketRender();
      setSocketUpdate(fetchFlag, workOrderData);
    }, [getWorkOrdersList, getFlagForSocketRender]),
  );

  const startBackgroundTask = async (workorders, resList) => {
    EventRegister.emit('LASTWORKORDER', true);

    try {
      const res = await workorderListAsync();
      if (!res?.data)
        throw new Error('workorderListAsync returned no data?>>>>');

      await insertOrReplaceBulkObjects(res?.data);
      console.log('Workorder list inserted successfully>>>>>');

      const assignmentData = res?.data?.find(
        item => item?.tableName === 'assignment',
      );
      // const woIds =
      //   assignmentData?.objects?.map(obj => obj?.work_order_id) || [];

      const woIds = [
        ...new Set(
          assignmentData?.objects
            ?.map(obj => obj?.work_order_id)
            .filter(Boolean),
        ),
      ];

      const deviceName = await safeGetDeviceName();
      const deviceId = await safeGetDeviceId();

      const deviceInput = {
        name: deviceName || 'Unknown Device',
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
          console.warn('Failed to save device details:>>>>', e.message);
        }
      }

      const lastWorkorder = workorders?.[workorders.length - 1];
      if (lastWorkorder) {
        await saveUserInLocalStorageAsync(lastWorkorder, 'LastWorkorder');
      }

      const formattedLoginDate = moment()
        .local()
        .format('YYYY-MM-DD HH:mm:ssZ');
      await saveUserInLocalStorageAsync(1, 'DownloadCount');
      await saveLoginTimeStampAsync(
        formattedLoginDate,
        Strings.FORMATTEDLOGINDATE,
      );

      if (Array.isArray(resList?.data) && resList.data.length > 0) {
        const uniqueCustomers = deduplicateByCustomerId(resList.data);
        for (const customer of uniqueCustomers) {
          try {
            const custData = await getCustOriginalEquip([customer]);
            await insertOrReplaceBulkObjects(custData);
            await fetchMediaapi([customer]);
          } catch (e) {
            console.warn(
              'Customer data fetch failed for:',
              customer?.Customer?.id,
              e.message,
            );
          }
        }
      }
      console.log('Background task finished >>>>> ✅');
    } catch (error) {
      console.error('Background task error >>>>>>>>>>', error);
    }
  };

  // Helpers
  const safeGetDeviceName = async () => {
    try {
      return await DeviceInfo.getDeviceName();
    } catch (e) {
      console.warn('Device name fetch failed:', e.message);
      return null;
    }
  };

  const safeGetDeviceId = async () => {
    try {
      return await DeviceInfo.getDeviceId();
    } catch (e) {
      console.warn('Device ID fetch failed:', e.message);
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

  // const startBackgroundTask = async (workorders, resList) => {
  //   console.log(workorders, resList, 'test>>>>>>');
  //   try {
  //     EventRegister.emit('LASTWORKORDER', true);
  //     const res = await workorderListAsync();

  //     await insertOrReplaceBulkObjects(res?.data);

  //     const assignmentData = res?.data?.find(
  //       item => item?.tableName === 'assignment',
  //     );

  //     const getWorkOrderIds = assignment => {
  //       if (assignment?.objects?.length) {
  //         const workOrderIds = assignment?.objects?.map(
  //           obj => obj?.work_order_id,
  //         );
  //         return workOrderIds;
  //       }
  //       return [];
  //     };

  //     const woIds = getWorkOrderIds(assignmentData);
  //     const deviceId = DeviceInfo.getDeviceId();
  //     const deviceName = await DeviceInfo.getDeviceName();

  //     const getFormattedDate = () => {
  //       const now = new Date();
  //       const pad = n => n.toString().padStart(2, '0');
  //       const year = now.getFullYear();
  //       const month = pad(now.getMonth() + 1); // Months are 0-based
  //       const day = pad(now.getDate());

  //       return `${year}-${month}-${day}`;
  //     };
  //     console.log(getFormattedDate(), 'getFormattedDate>>>>>>');

  //     const deviceInpobj = {
  //       name: deviceName,
  //       device_id: deviceId,
  //       device_detail_id: 0,
  //       longitude: 0,
  //       latitude: 0,
  //       work_order_ids: woIds,
  //     };
  //     if (woIds?.length > 0) {
  //       const deviceRes = await addDeviceDetailsfun(deviceInpobj);
  //       console.log(deviceRes, 'deviceRes>>>>>>>');
  //     }
  //     const lastWorkorder = workorders[workorders?.length - 1];
  //     await saveUserInLocalStorageAsync(lastWorkorder, 'LastWorkorder');

  //     const timestamp = Date.now();
  //     const formattedLoginDate = moment(timestamp)
  //       .local()
  //       .format('YYYY-MM-DD HH:mm:ssZ');

  //     // 5. Save login & download count
  //     await saveUserInLocalStorageAsync(1, 'DownloadCount');
  //     await saveLoginTimeStampAsync(
  //       formattedLoginDate,
  //       Strings.FORMATTEDLOGINDATE,
  //     );

  //     // 6. Download customer equipment/media info if available
  //     if (resList?.data?.length) {
  //       const uniqueCustomerData = resList.data.filter(
  //         (item, index, self) =>
  //           self.findIndex(obj => obj.Customer?.id === item.Customer?.id) ===
  //           index,
  //       );

  //       for (const customerItem of uniqueCustomerData) {
  //         const custData = await getCustOriginalEquip([customerItem]);
  //         await insertOrReplaceBulkObjects(custData);
  //         await fetchMediaapi([customerItem]);
  //       }
  //     }
  //   } catch (error) {
  //     console.error('Background task error >>>>>>>>>>', error);
  //   }
  // };

  const filterWorkOrdersByDateRange = useCallback(async () => {
    setLoading(true);
    try {
      const downloadcount = await getUserFromStorageAsync('DownloadCount');
      const network = await InternetConnectionCheck();
      if (network && (downloadcount < 1 || downloadcount === undefined)) {
        const res = await initialworkorderListAsync();
        const workorder = [];
        res?.data.map(async workOrder => {
          workorder.push(workOrder?.id);
        });

        setWorkOrderList(res?.data);
        setWoListforFilter(res?.data);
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
        console.warn('No attachments found for work order:', Id);
        return;
      }

      const updatedAttachments = await Promise.all(
        Woattachments.attachments.map(async attachment => {
          const originalImagesOfWo = await getMediaOriginalImg(
            attachment?.attachment_id,
          );

          if (!originalImagesOfWo?.data) {
            console.warn(
              'Missing data in originalImagesOfWo:',
              originalImagesOfWo,
            );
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
      console.error('Error in fetchMediaapi:', bgError);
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
            // console.log(Woresponce, 'Woresponce>>>>');
            // setWorkOrderList(previous => [...previous, newNotes]);
          } catch (error) {
            console.error('Error fetching data:', error);
          } finally {
            resetFlagForSocketRender(); // Reset the flag after data fetch
          }
        }
      }
    },
    [workOrderList],
  );

  const onRefresh = async () => {
    setisRefreshing(true);
    try {
      const TechId = await getUserFromStorageAsync(Strings.TECH_ID);
      const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
      isFirstLoad.current = true;
      const res = await getUpdatedWorkOrdersData();
      await insertOrReplaceBulkObjects(res?.data);
      await saveUserInLocalStorageAsync(1, 'DownloadCount');
      const Wores = await fetchWoList(TechId, loggedInSponsor);
      setWorkOrderList(Wores?.WorkOrderList);
      setWoListforFilter(Wores?.WorkOrderList);
    } catch (error) {
    } finally {
      setisRefreshing(false);
    }
  };

  return (
    <SafeAreaView style={Workorderstyles.mainView}>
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
        <Search
          onChangeText={text => searchFilterFunction(text)}
          placeholder={Strings.SEARCH}
          value={search}
          borderWidth={1}
          borderColor={Colors.gray4}
          elevation={5}
          width={SearchDimensions.WIDTH98}
          height={SearchDimensions.HEIGHT}
          backgroundColor={Colors.white}
          inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
          borderBottomWidth={4}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
        />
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
    </SafeAreaView>
  );
};

export default Workorder;
