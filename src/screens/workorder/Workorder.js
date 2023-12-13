import React, {useCallback, useEffect, useState} from 'react';
import {SafeAreaView} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import Filters from '../workorder/filters/Filters';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Search from './search/Search';
import {workorderListAsync} from '../../services/AuthService';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import StatusOptionModal from '../workorder/modals/statusoptionmodal/StatusOptionModal';
import Loader from '../../utils/Loader';
import {
  getUserFromStorageAsync,
  removeUserFromStorageAsync,
} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import moment from 'moment';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  SearchDimensions,
} from '../../utils/Values';
import {useIsFocused} from '@react-navigation/native';
import NetInfo from '@react-native-community/netinfo';
import {WorkOrderscriptList} from '../../sqlDatabase/WoListScript.json';
import db from '../../sqlDatabase/SqliteMainDb';
import {workorder} from '../../utils/tags.tsx';
import {YEARMONTHDATE} from '../../utils/Values';
import SelectDateModal from './workorder/modals/SelectDateModal';
import {FilterDate} from '../../utils/constants';

const Workorder = ({navigation, route}) => {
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
  const [start, setStart] = React.useState(null);
  const [end, setEnd] = React.useState(null);

  const handleSelectedDates = (start, end) => {
    filterWorkOrdersByDateRange(start, end);
    setSelectDateModalVisible(false);
  };

  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...woListforFilter].filter(
          item =>
            item?.id?.toString().toLowerCase().includes(lowercaseText) ||
            item?.description?.toLowerCase().includes(lowercaseText) ||
            item?.tags?.some(tag =>
              tag.name?.toLowerCase().includes(lowercaseText),
            ),
        )
      : woListforFilter;
    setWorkOrderList(searchResults);
    setSearch(text);
  };

  const displayRecords = tx => {
    console.log('displayRecords');
    tx.executeSql('SELECT * FROM work_order', [], (_, resultSet) => {
      const rows = resultSet.rows;
      const data = [];
      console.log(resultSet, 'line67');
      for (let i = 0; i < rows.length; i++) {
        data.push(rows.item(i));
      }
      setWorkOrderList(data);
      setWoListforFilter(data);
      setLoading(false);
    });
  };

  const insertWorkorderlistFn = React.useCallback(tx => {
    console.log(WorkOrderscriptList[0].id, 'nagesh');
    WorkOrderscriptList.map(item => {
      try {
        tx.executeSql(
          'INSERT INTO work_order(wrk_ord_nbr,customer_nbr,customer_name,email_address,description,address,address2,city,state,zip,date_enter,telephone,wrk_status,local_id,server_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
          [
            item.id,
            item.Customer.id,
            item.Customer.name,
            item.Customer.email,
            item.description,
            item.Customer.address.street_1,
            item.Customer.address.street_2,
            item.Customer.address.city,
            item.Customer.address.state,
            item.Customer.address.zip,
            item.request_date,
            item.Customer.phone,
            item.status,
            0,
            0,
          ],
          (tx, results) => {
            console.log(results.rowsAffected, 'vin');
            if (results.rowsAffected > 0) {
              console.log('Data insertion into work_order succeeded');
              item.attachments.map(attachment => {
                tx.executeSql(
                  'INSERT INTO attachment(id,type,filename, file_type, workorder_id, customer_id, company_id, technician_id,equipment_id,thumbnail,workorder_step_id,workorder_workflow_id,local_id,server_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?);',
                  [
                    attachment.id,
                    attachment.attachment_type,
                    attachment.attachment_name,
                    attachment.file_type,
                    attachment.workorder_id,
                    attachment.customer_id,
                    attachment.company_id,
                    attachment.technician_id,
                    attachment.equipment_id,
                    attachment.thumbnail,
                    attachment.wostepid,
                    attachment.woworkflowid,
                    0,
                    0,
                  ],
                  (tx, results) => {
                    console.log(
                      results,
                      'attachment data inserted successfully',
                    );
                    if (results.rowsAffected > 0) {
                      console.log('Data insertion into attachment succeeded');
                    } else {
                      console.log('Data insertion into attachment failed');
                    }
                  },
                  (tx, error) => {
                    console.log('Error inserting attachment data', error);
                  },
                );
              });

              // Insert into 'tag' table for each tag
              item.tags.map(it => {
                tx.executeSql(
                  'INSERT INTO tag(id,work_order_id,workflow_id,tag_data,color,equipment_id,workorder_workflow_id,workorder_step_id,local_id,server_id) VALUES (?,?,?,?,?,?,?,?,?,?);',
                  [it.id, 0, 0, it.name, it.color, 0, 0, 0, 0, 0],
                  (tx, results) => {
                    console.log(results, 'tag data inserted successfully');
                    if (results.rowsAffected > 0) {
                      console.log('Data insertion into tags succeeded');
                    } else {
                      console.log('Data insertion into tags failed');
                    }
                  },
                  (tx, error) => {
                    console.log('Error inserting tag data', error);
                  },
                );
              });
            } else {
              console.log('Data insertion into work_order failed');
            }
          },
          error => {
            console.log('Error inserting work_order', error);
          },
        );
      } catch (error) {
        console.log(error);
      }
      displayRecords(tx);
    });
  }, []);

  const getWorkOrdersList = useCallback(async () => {
    setLoading(true);
    if (internetConnection) {
      setLoading(true);
      let FDate = moment().format(FilterDate);
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const res = await workorderListAsync(user,FDate,FDate);
      const sorted = res.WorkOrderList?.sort((a, b) => b?.id - a?.id);
      console.log(sorted, 'workOrderArr');

      setWorkOrderList(sorted);
      setWoListforFilter(sorted);
      setLoading(false);
      setLoading(false);
      await removeUserFromStorageAsync('preAuthTracker');
    } else {
      db.transaction(tx => {
        insertWorkorderlistFn(tx);
      });
    }
  }, [insertWorkorderlistFn, internetConnection]);

  useEffect(() => {
    setSearch('');
    getWorkOrdersList();
  }, [getWorkOrdersList, isFocused]);

  const sortList = typeofSort => {
    const sortedWList = [...woListforFilter].sort(function (a, b) {
      setWoNumFilter(!woNumFilter);
      return typeofSort === 'asc' ? a.id - b.id : b.id - a.id;
    });
    setWorkOrderList(sortedWList);
  };
  const handleWOFilter = () => {
    woNumFilter === false ? sortList('asc') : sortList('desc');
  };

  const hideDatePicker = () => {
    setSelectDateModalVisible(!selectDateModalVisible);
  };

  const handleConfirm = date => {
    const sortWOByDate = workOrderList.filter(
      item =>
        moment(item.request_date).format(YEARMONTHDATE.WODateFilter) ===
          moment(date).format(YEARMONTHDATE.WODateFilter) && item,
    );
    setWorkOrderList(sortWOByDate);
    hideDatePicker();
  };

  const hadleStatus = () => {
    setStausModal(true);
  };

  const handleWOListByStatus = async status => {
    setWOStatusList(status);
    let workOrderArr = [];
    const user = await getUserFromStorageAsync(Strings.EMPID);

    if (status.length > 0) {
      if (start && end) {
        const res = await workorderListAsync(user, end, start);
        workOrderArr = res.WorkOrderList;
      } else {
        workOrderArr = [...workOrderList];
      }
      const WoListByStatus = workOrderArr.filter(item =>
        status.includes(item.status),
      );
      console.log(WoListByStatus, 'workOrderArr');

      setWorkOrderList(WoListByStatus);
    } else {
      setWorkOrderList(woListforFilter);
    }
  };

  const filterWorkOrdersByDateRange = async (startDate, endDate) => {
    console.log("filterWorkOrdersByDateRange startDate>>",startDate,"endDate",endDate);
    if (startDate === null && endDate === null) {
      getWorkOrdersList();
    } else {
      setStart(startDate);
      setEnd(endDate);
      setLoading(true);
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const res = await workorderListAsync(user, endDate, startDate);
      const sorted = res.WorkOrderList?.sort((a, b) => b?.id - a?.id);
      if (wOStatusList.length > 0) {
        const WoListByStatus = res.WorkOrderList.filter(item =>
          wOStatusList.includes(item.status),
        );
        setWorkOrderList(WoListByStatus);
        console.log(WoListByStatus, 'WoListByStatus');
      } else {
        setWorkOrderList(sorted);
        console.log(sorted, 'WoListByStatus');
      }
      setWoListforFilter(sorted);
      setLoading(false);
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={Workorderstyles.mainView}>
      <Header
        IconWidth={IconSizes.SMALL}
        IconHeight={IconSizes.SMALL}
        headerText={Strings.WORKORDERS}
        headerStyle={Workorderstyles.headerStyle}
        textColor={Colors.shadow}
        textSize={FontsValues.SEMILARGE}
        navigation={navigation}
        loading={loading}
      />
      <Filters
        handleWOnumberfilter={handleWOFilter}
        handleWODatefilter={hideDatePicker}
        handleStatusFilter={hadleStatus}
      />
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
        />
      ) : (
        <Loader />
      )}
      <SelectDateModal
        props={() => setSelectDateModalVisible(false)}
        props3={selectDateModalVisible}
        handleSelectedDates={handleSelectedDates}
        filterWorkOrdersByDateRange={filterWorkOrdersByDateRange}
      />
      <StatusOptionModal
        Visible={statusModal}
        closeModal={() => setStausModal(false)}
        handleWOListByStatus={handleWOListByStatus}
      />
    </SafeAreaView>
  );
};

export default Workorder;
