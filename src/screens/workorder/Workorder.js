import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Alert, SafeAreaView} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Search from './search/Search';
import {
  downloadAttachmentsAsync,
  refreshWorkOrdersAsync,
  workorderListAsync,
} from '../../services/AuthService';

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
  // const [selectDateModalVisible, setSelectDateModalVisible] =
  //   React.useState(false);
  const [isRefreshing, setisRefreshing] = React.useState(false);
  const workOrderState = WorkOrderUseContext();
  // const [start, setStart] = React.useState(
  //   moment().subtract(7, DAYS).format(FilterDate),
  // );
  // const [end, setEnd] = React.useState(moment().format(FilterDate));
  const isFirstLoad = useRef(true);

  // const handleSelectedDates = (startDate, endDate) => {
  //   filterWorkOrdersByDateRange(startDate, endDate);
  //   setSelectDateModalVisible(false);
  // };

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
    deleteNoteOffline("81ff508124498938612025131155");
    DeleteOfflineCreatedWorkflow();
    
  }, [route]);

 const DeleteOfflineCreatedWorkflow = async(workflow_id,sono) =>{
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM Transactions WHERE server_sync = 0 AND table_name = 'work_order_workflow'`,
          [],
          async (_, { rows }) => {
            const data = await rows.raw();
            console.log(data, "data99999999tkkkkk"); // Use data as needed
            
            for (let transData of data) {
              let requestUrl = transData?.request_uri;
              let clientId = transData?.client_id;
              let transaction_data;
  
              console.log(transData, "data99999999tkkkkk"); // Use data as needed
  
              if (transData?.transaction_data) {
                let json;
                try {
                  json = JSON.parse(transData?.transaction_data);
                } catch (error) {
                  console.error("Failed to parse transaction_data:", error);
                  continue; // Skip this iteration
                }
  
  
  
                if ( json?.data?.workorder_id === sono) {
                  let UpdatedData = json?.data?.workflows.filter((item,index)=>{
                    item.workflow_id !== workflow_id;
                  });
    console.log(UpdatedData,"mmmmmuuuuu999t")
                  transaction_data = JSON.stringify();
  
                  // await updatedTransactionListForDependentEndPoint(
                  //   requestUrl,
                  //   clientId,
                  //   transaction_data,
                  // );
                } else {
                  console.log("work_order_workflow_step_id is undefined");
                  continue; // Skip this iteration
                }
              } else {
                console.log('transaction_data not found');
              }
            }
  
            resolve(data); // Resolve the Promise with the data if needed
          },
          (_, error) => {
            console.error("SQL Execution Error:", error);
            reject(error);
          }
        );
      });
    });
  }

  const deleteNoteOffline = async noteId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM Transactions WHERE server_sync = 0 `,
          [],
          async (_, {rows}) => {
            const data = await rows.raw();
            console.log('deleteNoteOffline09090900',data);

            const updatePromises = []; // Store promises for updates
            for (let transData of data) {
              if(transData?.table?.table_name){

              }
              if (transData?.client_id === noteId && !transData?.request_uri?.includes(noteId) ) {
                console.log('called09090900',transData);
                await DeleteTransaction(transData?.client_id);
                await DeleteNotesFromDb(noteId);
              } else if (transData?.request_uri?.includes(noteId)){
                console.log('called09090900Add',transData);
                await DeleteTransaction(transData?.client_id);
                await DeleteNotesFromDb(noteId);
              } else {
                continue;
              }
            }

            try {
              // Wait for all update operations to complete
              await Promise.all(updatePromises);
              resolve(data);
            } catch (error) {
              reject(error);
            }
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  };

  const DeleteNotesFromDb = noteId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM note WHERE note_id = ?', // SQL query to delete a note by its ID
          [noteId], // Replace the placeholder with the actual noteId
          async (innertx, results) => {
            if (results && results.rowsAffected > 0) {
              resolve(true); // Successfully deleted
            } else {
              resolve(false); // No rows were deleted (note might not exist)
            }
          },
          error => {
            reject(error); // Reject the promise if there is an error
          }
        );
      });
    });
  };


  const DeleteTransaction = (clientId) => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `DELETE FROM Transactions
           WHERE server_sync = 0 
             AND client_id = ?`,
          [clientId], // Pass the clientId as a parameter
          (tx, result) => {
            console.log('Rows affected:', result.rowsAffected);
            resolve(result.rowsAffected); // Resolve the promise with the number of rows affected
          },
          (tx, error) => {
            console.error('Error deleting records:', error.message);
            reject(error); // Reject the promise with the error
          }
        );
      });
    });
  };
  
  

  const selectUUID = () => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          // 'SELECT * FROM technician ',
          // 'SELECT * FROM work_order ',
          // 'SELECT * FROM note ',
          'SELECT * FROM Transactions',
          // 'SELECT * FROM workflow_step WHERE workflow_id = ?',
          // 'SELECT * FROM work_order_workflow',
          // 'SELECT * FROM work_order_workflow WHERE exchangeId = 0 AND workflow_id = ?',
          // 'SELECT * FROM work_order_workflow_step',
          // 'SELECT * FROM attachment',
          // 'SELECT * FROM equipment',
          // 'SELECT * FROM tag',
        // `SELECT workflow_step_id, step_type FROM workflow_step WHERE workflow_id = ?`,
        // `SELECT * FROM workflow_step  WHERE workflow_id = ?`,
          [],
          (_, {rows}) => {
            const data = rows.raw();
            console.log(data,'lllliiiiiyyy999t');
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
    // const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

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
  // const handleWOFilter = () => {
  //   woNumFilter === false ? sortList(Strings.ASC) : sortList(Strings.DESC);
  // };

  // const hideDatePicker = () => {
  //   setSelectDateModalVisible(!selectDateModalVisible);
  // };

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
        console.log(parseData, 'line873387');
        const item = parseData;

        const respr = await insertOrReplaceBulkObjects(item.data);
        console.log(respr, 'lineasdasda');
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

  // const onRefresh = async (startDate, endDate) => {
  //   setisRefreshing(true);
  //   isFirstLoad.current = true;
  //   filterWorkOrdersByDateRange(startDate, endDate);
  //   // const techId = await getUserFromStorageAsync(Strings.TECH_ID);
  //   // // const Wores = await fetchWoList(techId);

  //   setisRefreshing(false);

  //   try {
  //     const LoginDate = await getUserFromStorageAsync(Strings.FORMATTEDLOGINDATE);
  //     const TechId = await getUserFromStorageAsync(Strings.TECH_ID);
  //     console.log(LoginDate, 'Login Date:', TechId);

  //     isFirstLoad.current = true;

  //     const refreshWores = await refreshWorkOrdersAsync(TechId, LoginDate);
  //     console.log(refreshWores, 'Refreshed Work Orders');

  //     const newLoginDate = getUTCDate();
  //     console.log(newLoginDate, 'Updated Login Date');
  //     await saveUserInLocalStorageAsync(newLoginDate, Strings.FORMATTEDLOGINDATE);

  //     // Filter work orders to include only those with a date after the current login date
  //     // const filteredWores = refreshWores.filter((wo) => {
  //     //   const workOrderDate = new Date(wo.date); // Replace 'date' with the correct field name from your data
  //     //   const currentLoginDate = new Date(LoginDate);
  //     //   return workOrderDate > currentLoginDate;
  //     // });

  //     // console.log(filteredWores, 'Filtered Work Orders');

  //     await insertOrReplaceBulkObjects(filteredWores);

  //     const Wores = await fetchWoList(TechId, newLoginDate);

  //     if (Array.isArray(Wores.WorkOrderList) && Wores.WorkOrderList.length > 0) {
  //       setWorkOrderList(Wores.WorkOrderList);
  //       await saveUserInLocalStorageAsync(1, 'DownloadCount');
  //     } else {
  //       setWorkOrderList([]);
  //     }

  //     // Update the filter data
  //     setWoListforFilter(Wores);
  //   } catch (error) {
  //     console.error('Error during refresh:', error);
  //   } finally {
  //     setisRefreshing(false);
  //   }
  // };

  const onRefresh = async (startDate, endDate) => {
    setisRefreshing(true);
    try {
      const LoginDate = await getUserFromStorageAsync(
        Strings.FORMATTEDLOGINDATE,
      );

      const newLoginDate = getUTCDate();
      const TechId = await getUserFromStorageAsync(Strings.TECH_ID);

      // if (LoginDate !== newLoginDate) {
      // isFirstLoad.current = true;
      // const refreshWores = await refreshWorkOrdersAsync(TechId, newLoginDate);

      // await saveUserInLocalStorageAsync(
      //   newLoginDate,
      //   Strings.FORMATTEDLOGINDATE,
      // );
      // await insertOrReplaceBulkObjects(refreshWores);

      const Wores = await fetchWoList(TechId, newLoginDate);

      if (
        Array.isArray(Wores.WorkOrderList) &&
        Wores.WorkOrderList.length > 0
      ) {
        setWorkOrderList(Wores.WorkOrderList);
        await saveUserInLocalStorageAsync(1, 'DownloadCount');
      } else {
        setWorkOrderList([]);
      }

      // Update the filter data
      setWoListforFilter(Wores);
    } catch (error) {
      // else {
      //   // Alert.alert(LoginDate);
      //   isFirstLoad.current = true;
      //   const refreshWores = await refreshWorkOrdersAsync(TechId, LoginDate);

      //   await saveUserInLocalStorageAsync(
      //     LoginDate,
      //     Strings.FORMATTEDLOGINDATE,
      //   );
      //   await insertOrReplaceBulkObjects(refreshWores);
      //   const Wores = await fetchWoList(TechId, LoginDate);
      //   if (
      //     Array.isArray(Wores.WorkOrderList) &&
      //     Wores.WorkOrderList.length > 0
      //   ) {
      //     setWorkOrderList(Wores.WorkOrderList);
      //     await saveUserInLocalStorageAsync(1, 'DownloadCount');
      //   } else {
      //     setWorkOrderList([]);
      //   }

      //   // Update the filter data
      //   setWoListforFilter(Wores);
      // }
      // }
      console.error('Error during refresh:', error);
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
