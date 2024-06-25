import React, {useCallback, useEffect, useState} from 'react';
import {SafeAreaView, BackHandler, Alert} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import Filters from '../workorder/filters/Filters';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Search from './search/Search';
import {
  downloadAttachmentsAsync,
  workorderListAsync,
} from '../../services/AuthService';
import StatusOptionModal from '../workorder/modals/statusoptionmodal/StatusOptionModal';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
// import Loader from '../../utils/Loader';
import {
  getUserFromStorageAsync,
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
// import {useIsFocused} from '@react-navigation/native';
import NetInfo from '@react-native-community/netinfo';
import SelectDateModal from './workorder/modals/SelectDateModal';
import {
  CreateEquipPage_values,
  DAYS,
  FilterDate,
  TransactionTable_Values,
  equipement_type,
  manufacture_type,
} from '../../utils/constants';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import {fetchWoList} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import {insertAttachment} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import db from '../../sqlDatabase/SqliteMainDb';
import { uploadTransactions } from '../../services/TransactionUploader';
import { configureBackgroundFetch } from '../../services/BackGroundService';
import BackgroundFetch from 'react-native-background-fetch';
import { WorkOrderUseContext } from './workorder/createWo/CreateWorkOrderContext/WorkOrderContext';



const Workorder = ({navigation, route}) => {
  const {fontSize, iconSize} = useFontSize();
  const [selectedStatus, setSelectedStatus] = useState([]);
  const [internetConnection, setinternetConnection] = React.useState(true);
  const [workOrderList, setWorkOrderList] = useState([]);
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [wOStatusList, setWOStatusList] = useState([]);
  const [woNumFilter, setWoNumFilter] = useState(false);
  const [statusModal, setStausModal] = useState(false);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = useState('');
  const isFocused = useIsFocused();
  const [selectDateModalVisible, setSelectDateModalVisible] =
    React.useState(false);
  const [isRefreshing, setisRefreshing] = React.useState(false);
  const workOrderState = WorkOrderUseContext();
  const {handleSyncComplete,handleSyncInProgress} = workOrderState;
  const [processedTransactions, setProcessedTransactions] = useState(new Set());
  const [start, setStart] = React.useState(
    moment().subtract(7, DAYS).format(FilterDate),
  );
  const [end, setEnd] = React.useState(moment().format(FilterDate));

  const handleSelectedDates = (startDate, endDate) => {
    filterWorkOrdersByDateRange(startDate, endDate);
    setSelectDateModalVisible(false);
  };
 
console.log(handleSyncComplete,handleSyncInProgress,'handle999t');

  // Register the headless task
const backgroundFetchHeadlessTask = async (event) => {
  console.log('[BackgroundFetch HeadlessTask] event:', event);
  if (event.taskId) {
    await uploadTransactions(handleSyncComplete);
    BackgroundFetch.finish(event.taskId); // Finish the background task
  }
};

BackgroundFetch.registerHeadlessTask(backgroundFetchHeadlessTask);

// Configure and start background fetch on app startup
configureBackgroundFetch();


const getTransactions = () => {
  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        'SELECT * FROM equipment',
        [],
        (_tx, results) => {
          const transactions = [];
          for (let i = 0; i < results.rows.length; i++) {
            transactions.push(results.rows.item(i));
          }
          console.log(transactions,'eqp999t');
          resolve(transactions);
        },
        (error) => {
          reject(error);
        }
      );
    });
  });
};

getTransactions();




  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...woListforFilter.WorkOrderList].filter(
          item =>
            item?.id?.toString().toLowerCase().includes(lowercaseText) ||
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
    setLoading(true);
    const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
    console.log(sponsor_id, 'sponsor_idsponsor_id');
    filterWorkOrdersByDateRange();
  }, [filterWorkOrdersByDateRange]);

  useFocusEffect(
    React.useCallback(() => {
      setSearch('');
      getWorkOrdersList();
    }, [getWorkOrdersList]),
  );

  const sortList = typeofSort => {
    const sortedWList = [...workOrderList].sort(function (a, b) {
      setWoNumFilter(!woNumFilter);
      return typeofSort === Strings.ASC ? a.id - b.id : b.id - a.id;
    });
    setWorkOrderList(sortedWList);
  };
  const handleWOFilter = () => {
    woNumFilter === false ? sortList(Strings.ASC) : sortList(Strings.DESC);
  };

  const hideDatePicker = () => {
    setSelectDateModalVisible(!selectDateModalVisible);
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const filterWorkOrdersByDateRange = useCallback(async () => {
    setLoading(true);
    try {
      const user = await getUserFromStorageAsync(Strings.EMPID);

      const downloadcount = await getUserFromStorageAsync('DownloadCount');
      const network = await InternetConnectionCheck();

      if (network && (downloadcount < 1 || downloadcount === undefined)) {
        const res = await workorderListAsync();
        await insertOrReplaceBulkObjects(res.data);

        const date = new Date();
        const formattedToDate = moment(date, 'MM-DD-YYYY').format('MM-DD-YYYY');
        const formattedFromDate = moment(date, 'MM-DD-YYYY').format(
          'MM-DD-YYYY',
        );

        const attachmentsInfo = [
          // { techId: user,wono: 0, fromDate: formattedToDate, toDate: formattedFromDate },
          {
            techId: user,
            wono: 0,
            fromDate: formattedToDate,
            toDate: formattedFromDate,
          },
          // Add more attachment info as needed
        ];
        await processDownLoadAttachments(attachmentsInfo);
      }
      const techId = await getUserFromStorageAsync(Strings.TECH_ID);
      const Wores = await fetchWoList(techId);
      console.log(
        equipement_type,
        manufacture_type,
        'equipement_typemanufacture_type',
      );
      setWorkOrderList(Wores.WorkOrderList);
      if (Wores.WorkOrderList.length > 0) {
        await saveUserInLocalStorageAsync(1, 'DownloadCount');
      }
      setWoListforFilter(Wores);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  });

  const processDownLoadAttachments = async inputList => {
    // Example usage: Add tasks to the global queue
    for (const input of inputList) {
      try {
        // Download attachment
        const attachments = await downloadAttachmentsAsync(input);
        const conpanyId = await getUserFromStorageAsync('companyId');

        for (const attachment of attachments) {
          for (const operation of attachment) {
            // Perform operations on each attachment
            // For example:
            // const result = await performOperation(operation, attachment);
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
          // Write the file to external storage, if not already exists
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
  // React.useEffect(() => {
  //   (async () => {
  //     try {
  //       let getSelectedStatus = await getUserFromStorageAsync(
  //         Strings.SET_SELECTED_STATUS,
  //       );
  //       setSelectedStatus(getSelectedStatus);
  //     } catch (error) {}
  //   })();
  // }, [isFocused]);

  const onRefresh = async (startDate, endDate) => {
    setisRefreshing(true);
    filterWorkOrdersByDateRange(startDate, endDate);
    // const techId = await getUserFromStorageAsync(Strings.TECH_ID);
    // // const Wores = await fetchWoList(techId);

    setisRefreshing(false);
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
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.searchbgColor}
        inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
        borderBottomWidth={2}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
      />
      {loading === false ? (
        <WorkorderList
          workorderList={workOrderList}
          params={route.params}
          navigation={navigation}
          selectedStatus={selectedStatus}
          isRefreshing={isRefreshing}
          onRefresh={onRefresh}
        />
      ) : (
        // <Loader/>
        <WorkOrderSkeleton />
      )}
      {/* <SelectDateModal
        props={() => setSelectDateModalVisible(false)}
        props3={selectDateModalVisible}
        handleSelectedDates={handleSelectedDates}
        filterWorkOrdersByDateRange={filterWorkOrdersByDateRange}
      />
      <StatusOptionModal
        Visible={statusModal}
        closeModal={() => setStausModal(false)}
        handleWOListByStatus={handleWOListByStatus}
        isFocused={isFocused}
      /> */}
    </SafeAreaView>
  );
};

export default Workorder;
