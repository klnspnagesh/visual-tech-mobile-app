import React, {useCallback, useEffect, useRef, useState} from 'react';
import {SafeAreaView, BackHandler, Alert} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import Filters from '../workorder/filters/Filters';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Search from './search/Search';
import {
  downloadAttachmentsAsync,
  getMultiplePdfs,
  workorderListAsync,
} from '../../services/AuthService';
import StatusOptionModal from '../workorder/modals/statusoptionmodal/StatusOptionModal';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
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
import NetInfo from '@react-native-community/netinfo';
import SelectDateModal from './workorder/modals/SelectDateModal';
import {CreateEquipPage_values, DAYS, FilterDate} from '../../utils/constants';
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

const Workorder = ({navigation, route}) => {
  const {resetState} = useTabData();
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

  const [processedTransactions, setProcessedTransactions] = useState(new Set());
  const [start, setStart] = React.useState(
    moment().subtract(7, DAYS).format(FilterDate),
  );
  const [end, setEnd] = React.useState(moment().format(FilterDate));
  const isFirstLoad = useRef(true);

  const handleSelectedDates = (startDate, endDate) => {
    filterWorkOrdersByDateRange(startDate, endDate);
    setSelectDateModalVisible(false);
  };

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

  const selectUUID = () => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          // 'SELECT * FROM technician ',
          // 'SELECT * FROM note ',
          'SELECT * FROM Transactions',
          [],
          (_, {rows}) => {
            const data = rows.raw();
            console.log(data,"llllllllkkjkhjhg9999t")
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

        const parseData = JSON.parse(res);

        const item = parseData;

        const respr = await insertOrReplaceBulkObjects(item.data);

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
        // const multiplePDFsData = getMultiplePdfs(); // Adjust API call if

        // If multiple PDF files are returned, process them
        // if (multiplePDFsData && multiplePDFsData.length > 0) {
        //     for (let i = 0; i < multiplePDFsData.length; i++) {
        //         const pdfItem = multiplePDFsData[i];
        //         await downloadPDF(pdfItem);  // Assuming downloadPDF handles PDF file downloads
        //     }
        // }
      }
      const techId = await getUserFromStorageAsync(Strings.TECH_ID);
      const Wores = await fetchWoList(techId);

      setWorkOrderList(Wores.WorkOrderList);
      if (Wores.WorkOrderList.length > 0) {
        await saveUserInLocalStorageAsync(1, 'DownloadCount');
      }
      setWoListforFilter(Wores);
    } catch (error) {
    } finally {
      setLoading(false);
      isFirstLoad.current = false;
    }
  });

  const processDownLoadAttachments = async inputList => {
    for (const input of inputList) {
      try {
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

  const onRefresh = async (startDate, endDate) => {
    setisRefreshing(true);
    isFirstLoad.current = true;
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
        isFocused={isFocused}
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
