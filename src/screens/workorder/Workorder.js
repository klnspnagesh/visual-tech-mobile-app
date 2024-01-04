import React, {useCallback, useEffect, useState} from 'react';
import {SafeAreaView} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import Filters from '../workorder/filters/Filters';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Search from './search/Search';
import {workorderListAsync} from '../../services/AuthService';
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
  const [start, setStart] = React.useState(moment().format(FilterDate));
  const [end, setEnd] = React.useState(moment().format(FilterDate));

  const handleSelectedDates = (startDate, endDate) => {
    filterWorkOrdersByDateRange(startDate, endDate);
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
    tx.executeSql('SELECT * FROM work_order', [], (_, resultSet) => {
      const rows = resultSet.rows;
      const data = [];
      for (let i = 0; i < rows.length; i++) {
        data.push(rows.item(i));
      }
      setWorkOrderList(data);
      setWoListforFilter(data);
      setLoading(false);
    });
  };
  const getWorkOrdersList = useCallback(async () => {
    setLoading(true);
    if (internetConnection) {
      // if (
      //   start === moment().format(FilterDate) &&
      //   end === moment().format(FilterDate)
      // ) {
      // const user = await getUserFromStorageAsync(Strings.EMPID);
      const EWDateL = await getUserFromStorageAsync('EWDate');
      const LSDateL = await getUserFromStorageAsync('LSDate');
      filterWorkOrdersByDateRange(
        EWDateL ? EWDateL : start,
        LSDateL ? LSDateL : end,
      );
      // const res = await workorderListAsync(
      //   user,
      //   LSDateL ? LSDateL : end,
      //   EWDateL ? EWDateL : start,
      // );
      // const sorted = res.WorkOrderList?.sort((a, b) => b?.id - a?.id);
      // setWorkOrderList(sorted);
      // setWoListforFilter(sorted);
      // setLoading(false);
      await removeUserFromStorageAsync('preAuthTracker');
      // } else {
      //   filterWorkOrdersByDateRange(start, end);
      //   setLoading(false);
      // }
    } else {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const res = await workorderListAsync(user, end, start);
      console.log(res, 'line2345666');
      setWorkOrderList(res.WorkOrderList);
      setLoading(false);
    }
  }, [end, filterWorkOrdersByDateRange, internetConnection, start]);

  useEffect(() => {
    setSearch('');
    getWorkOrdersList();
  }, [getWorkOrdersList, isFocused]);

  const sortList = typeofSort => {
    const sortedWList = [...workOrderList].sort(function (a, b) {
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

  const hadleStatus = () => {
    setStausModal(true);
  };

  const handleWOListByStatus = async status => {
    setWOStatusList(status, () => {
      filterWorkOrdersByDateRange(start, end);
    });
    let workOrderArr = [];
    const user = await getUserFromStorageAsync(Strings.EMPID);

    if (status.length > 0) {
      if (start && end) {
        const res = await workorderListAsync(user, end, start);
        console.log(res, 'line288');
        workOrderArr = res.WorkOrderList;
      } else {
        workOrderArr = [...workOrderList];
      }
      const WoListByStatus = workOrderArr.filter(item =>
        status.includes(item.status),
      );
      setWorkOrderList(WoListByStatus);
    } else {
      setWorkOrderList(woListforFilter);
    }
  };

  const filterWorkOrdersByDateRange = useCallback(
    async (startDate, endDate) => {
      console.log('entered second');
      if (startDate === null && endDate === null) {
        getWorkOrdersList();
      } else {
        setStart(startDate);
        setEnd(endDate);
        setLoading(true);
        const user = await getUserFromStorageAsync(Strings.EMPID);
        const res = await workorderListAsync(user, endDate, startDate);
        console.log(res, 'line257');
        const sorted = res.WorkOrderList?.sort((a, b) => b?.id - a?.id);
        if (wOStatusList.length > 0) {
          const WoListByStatus = res.WorkOrderList.filter(item =>
            wOStatusList.includes(item.status),
          );
          setWorkOrderList(WoListByStatus);
        } else {
          setWorkOrderList(sorted);
        }
        setWoListforFilter(sorted);
        setLoading(false);
      }
    },

    [getWorkOrdersList, wOStatusList],
  );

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
