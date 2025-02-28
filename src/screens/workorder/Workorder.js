import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Alert, Platform, SafeAreaView} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Search from './search/Search';
import {
  addDeviceDetailsfun,
  downloadAttachmentsAsync,
  generateTokenAsync,
  initialworkorderListAsync,
  refreshWorkOrdersAsync,
  WolistdownloadAttachmentsAsync,
  workorderListAsync,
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
import NetInfo from '@react-native-community/netinfo';

// import { DAYS, FilterDate} from '../../utils/constants';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import {fetchWoList} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import {insertAttachment} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import db from '../../sqlDatabase/SqliteMainDb';
import {uploadTransactions} from '../../services/TransactionUploader';
import {WorkOrderUseContext} from './workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import BackgroundFetch from 'react-native-background-fetch';
import {configureBackgroundFetch} from '../../services/BackGroundService';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import LocationService from '../../services/LocationService';
import DeviceInfo from 'react-native-device-info';
import {BottomTabValues} from '../../utils/constants';
// import {firebase} from '@react-native-firebase/messaging';

const Workorder = ({navigation, route}) => {
  const {resetState} = useTabData();
  const {fontSize, iconSize} = useFontSize();
  const [selectedStatus, setSelectedStatus] = useState([]);
  const [internetConnection, setinternetConnection] = React.useState(true);
  const [workOrderList, setWorkOrderList] = useState([]);
  const [woListforFilter, setWoListforFilter] = useState([]);

  const [woNumFilter, setWoNumFilter] = useState(false);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = useState('');
  const isFocused = useIsFocused();
  const [isRefreshing, setisRefreshing] = React.useState(false);
  const workOrderState = WorkOrderUseContext();
  const isFirstLoad = useRef(true);

  const backgroundFetchHeadlessTask = async event => {
    if (event.taskId) {
      await uploadTransactions();
      BackgroundFetch.finish(event.taskId);
    }
  };

  BackgroundFetch.registerHeadlessTask(backgroundFetchHeadlessTask);
  configureBackgroundFetch();

  useEffect(() => {
    selectUUID();
   
  }, [route]);

 
 

  const selectUUID = async() => {
    const name = await getUserFromStorageAsync(BottomTabValues.DeviceId);
    console.log(name,"deviceId999t")
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          // 'SELECT * FROM Transactions',
          // 'SELECT * FROM work_order_workflow',
          'SELECT * FROM note',
          // 'SELECT * FROM equipment',
          // 'SELECT * FROM recent_view',
          // 'SELECT * FROM attachment',
          [],
          (_, {rows}) => {
            const data = rows.raw();
            console.log(data,'mian999t');
            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  };

  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...woListforFilter.WorkOrderList].filter(
          item =>
            item?.interfacenumber
              ?.toString()
              .toLowerCase()
              .includes(lowercaseText) ||
            item?.description?.toLowerCase().includes(lowercaseText) ||
            item?.tags?.some(tag =>
              tag.name?.toLowerCase().includes(lowercaseText),
            ),
        )
      : woListforFilter.WorkOrderList;
    setWorkOrderList(searchResults);
    setSearch(text);
  };

  const getWorkOrdersList = useCallback(async () => {
    const currentVersion = DeviceInfo.getVersion(); // Get current app version
    console.log(currentVersion, 'currentVersion');
    setLoading(true);

    filterWorkOrdersByDateRange();
  }, [filterWorkOrdersByDateRange]);

  useFocusEffect(
    React.useCallback(() => {
      setSearch('');
      getWorkOrdersList();
      resetState();
    }, [getWorkOrdersList]),
  );

  const sortList = typeofSort => {
    const sortedWList = [...workOrderList].sort(function (a, b) {
      setWoNumFilter(!woNumFilter);
      return typeofSort === Strings.ASC ? a.id - b.id : b.id - a.id;
    });
    setWorkOrderList(sortedWList);
  };

  const yourBackgroundTask = async item => {
    try {
      const res = await workorderListAsync(item);
      // const parseData = JSON.parse(res);
      await insertOrReplaceBulkObjects(res?.data);

      // if (item.length > 0) {
      //   await saveUserInLocalStorageAsync(1, 'DownloadCount');
      // }
      //await fetchAndStoreDeviceDetails(item);
    } catch (error) {}
  };

  const startBackgroundTask = async () => {
    // await yourBackgroundTask(item);
    const res = await workorderListAsync();

    const timestamp = Date.now();

    const formattedLoginDate = moment(timestamp)
      .utc() // Convert to UTC
      .format('YYYY-MM-DD HH:mm:ssZ'); // Format in UTC

    await saveUserInLocalStorageAsync(
      formattedLoginDate,
      Strings.FORMATTEDLOGINDATE,
    );
    // const parseData = res;
    await insertOrReplaceBulkObjects(res?.data);
    await saveUserInLocalStorageAsync(1, 'DownloadCount');
    await saveLoginTimeStampAsync(
      formattedLoginDate,
      Strings.FORMATTEDLOGINDATE,
    );
  };

  const fetchAndStoreDeviceDetails = async workorder => {
    console.log(workorder,"fetchAndStoreDeviceDetails999t")
    try {
      let fcmToken = '';
      if (Platform.OS === 'ios') {
        fcmToken = await firebase.messaging().getToken();
      }

      const location = await LocationService.getCurrentLocation();
      const deviceName = await DeviceInfo.getDeviceName();
      const deviceToken = await getUserFromStorageAsync(
        BottomTabValues.DeviceId,
      );

      const inpObj = {
        name: deviceName,
        device_id: deviceToken,
        device_detail_id: 0,
        work_order_ids: workorder,
        longitude: location?.longitude,
        latitude: location?.latitude,
      };

      console.log(inpObj,"beforeaddDeviceDetailsfun")

      const devicedetails = await addDeviceDetailsfun(inpObj);
    } catch (error) {
      console.error('Error fetching and storing device details:', error);
    }
  };

  const filterWorkOrdersByDateRange = useCallback(async () => {
    setLoading(true);
    try {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const downloadcount = await getUserFromStorageAsync('DownloadCount');
      const network = await InternetConnectionCheck();
      if (network && (downloadcount < 1 || downloadcount === undefined)) {
        const res = await initialworkorderListAsync();
        await saveUserInLocalStorageAsync(1, 'DownloadCount');

        // const parseData = JSON.parse(res);
        // const item = parseData;
        let workorder = [];
        res?.data.map(async workOrder => {
          workorder.push(workOrder?.id);
        });

        setWorkOrderList(res?.data);
        setLoading(false);
        startBackgroundTask(workorder);
        console.log(workorder,"startBackgroundTaskpara999t")
      await fetchAndStoreDeviceDetails(workorder);

      } else {
        const techId = await getUserFromStorageAsync(Strings.TECH_ID);
        const Wores = await fetchWoList(techId);
        setWorkOrderList(Wores.WorkOrderList);
        if (Wores?.WorkOrderList?.length > 0) {
          await saveUserInLocalStorageAsync(1, 'DownloadCount');
        }
        setWoListforFilter(Wores);
      }
    } catch (error) {
    } finally {
      setLoading(false);
      isFirstLoad.current = false;
    }
  });

  // const processDownLoadAttachments = async inputList => {
  //   for (const input of inputList) {
  //     try {
  //       const attachments = await downloadAttachmentsAsync(input);
  //       // const conpanyId = await getUserFromStorageAsync('companyId');

  //       for (const attachment of attachments) {
  //         for (const operation of attachment) {
  //           const localfileattachmentsthumbnail =
  //             await storeLocalDeviceAttachments(
  //               operation.filename,
  //               operation.thumbnail_content,
  //             );
  //           const localfileattachmentsoriginal =
  //             await storeLocalDeviceAttachments(
  //               'original_' + operation.filename,
  //               operation.content,
  //             );

  //           const attachmentsUpload = await insertAttachment(
  //             operation,
  //             localfileattachmentsthumbnail,
  //             localfileattachmentsoriginal,
  //           );
  //         }
  //       }
  //     } catch (error) {
  //       console.error(
  //         'downloadAttachmentsAsync::res',
  //         'Error downloading attachment:',
  //         error,
  //       );
  //     }
  //   }
  // };

  const originalWoDownLoadAttachments = async inputList => {
    for (const input of inputList) {
      try {
        // const attachments = await downloadAttachmentsAsync(input);
        // const conpanyId = await getUserFromStorageAsync('companyId');

        for (const attachment of attachments) {
          for (const operation of attachment) {
            const localfileattachmentsthumbnail =
              await storeLocalDeviceAttachments(
                operation.filename,
                operation.thumbnail_content,
              );
            const localfileattachmentsoriginal =
              await storeLocalDeviceAttachments(
                'original_' + operation.filename,
                operation.content,
              );

            const attachmentsUpload = await insertAttachment(
              operation,
              localfileattachmentsthumbnail,
              localfileattachmentsoriginal,
            );
          }
        }
      } catch (error) {
        console.error(
          'downloadAttachmentsAsync::res',
          'Error downloading attachment:',
          error,
        );
      }
    }
  };

  const getUTCDate = () => {
    const now = new Date();
    const utcDate = now.toISOString();
    const formattedDate = utcDate.replace('T', ' ').split('.')[0] + '+00:00';

    return formattedDate;
  };

  const getWorkOrderIdsByTechnicianCode = async technicianCode => {
    const sql = `SELECT work_order_id FROM assignment WHERE technician_code = ?`;

    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            sql,
            [technicianCode], // Passing the technician code as a parameter
            (tx, result) => {
              const workOrderIds = [];
              for (let i = 0; i < result.rows.length; i++) {
                workOrderIds.push(result.rows.item(i).work_order_id);
              }
              resolve(workOrderIds); // Resolving the workorder_ids array
            },
            (tx, error) => {
              console.error('Error executing SQL:', error);
              reject(error); // Rejecting if there's an error
            },
          );
        });
      } catch (error) {
        console.error('Error fetching data from database:', error);
        reject(error); // Rejecting if there's an exception
      }
    });
  };

  const onRefresh = async (startDate, endDate) => {
    setisRefreshing(true);
    try {
      const LoginDate = await getUserFromStorageAsync(
        Strings.FORMATTEDLOGINDATE,
      );
      // Alert.alert('entered');
      const newLoginDate = getUTCDate();
      const TechId = await getUserFromStorageAsync(Strings.TECH_ID);

      isFirstLoad.current = true;
      const res = await initialworkorderListAsync();
      await saveUserInLocalStorageAsync(1, 'DownloadCount');

      // const parseData = JSON.parse(res);
      // const item = parseData;
      let totaLworkorder = [];
      res?.data.map(workOrder => {
        totaLworkorder.push(workOrder?.id);
      });
      let updatedWorkorders = [];
      // Assuming `technicianCode` is already defined
      await getWorkOrderIdsByTechnicianCode(TechId)
        .then(workOrderIds => {
          // Remove common workorder_ids from totaLworkorder
          updatedWorkorders = totaLworkorder.filter(
            id => !workOrderIds.includes(id),
          );

          // updatedWorkorders will now contain the workorder_ids excluding those present in workOrderIds
        })
        .catch(error => {
          console.error('Error:', error);
        });

      setWorkOrderList(res?.data);
      setLoading(false);
      // startBackgroundTask(updatedWorkorders);
      updatedWorkorders.map(async workOrder => {
        await yourBackgroundTask(Number(workOrder));
      });

      // if (
      //   Array.isArray(Wores.WorkOrderList) &&
      //   Wores.WorkOrderList.length > 0
      // ) {
      //   setWorkOrderList(Wores.WorkOrderList);
      //   await saveUserInLocalStorageAsync(1, 'DownloadCount');
      // } else {
      //   setWorkOrderList([]);
      // }

      // // Update the filter data
      // setWoListforFilter(Wores);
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
      {/* <Filters
        handleWOnumberfilter={handleWOFilter}
        handleWODatefilter={hideDatePicker}
        handleStatusFilter={hadleStatus}
      /> */}
      <Search
        onChangeText={text => searchFilterFunction(text)}
        placeholder={Strings.SEARCH}
        value={search}
        width={SearchDimensions.WIDTH98}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.searchbgColor}
        inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
        borderBottomWidth={2}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
      />
      {!loading || !isFirstLoad.current ? (
        // {!loading ? (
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
