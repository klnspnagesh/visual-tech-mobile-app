import React, {useCallback, useEffect, useState} from 'react';
import {SafeAreaView, BackHandler} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import Filters from '../workorder/filters/Filters';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Search from './search/Search';
import {workorderListAsync} from '../../services/AuthService';
import StatusOptionModal from '../workorder/modals/statusoptionmodal/StatusOptionModal';
import Loader from '../../utils/Loader';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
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
import {useIsFocused} from '@react-navigation/native';
import NetInfo from '@react-native-community/netinfo';
import SelectDateModal from './workorder/modals/SelectDateModal';
import {CreateEquipPage_values, DAYS, FilterDate} from '../../utils/constants';
import {useFontSize} from '../../components/FontSizeContext';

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

  const [start, setStart] = React.useState(
    moment().subtract(7, DAYS).format(FilterDate),
  );
  const [end, setEnd] = React.useState(moment().format(FilterDate));

  const handleSelectedDates = (startDate, endDate) => {
    filterWorkOrdersByDateRange(startDate, endDate);
    setSelectDateModalVisible(false);
  };

  React.useEffect(() => {
    const backAction = () => {
      return true;
    };
    const backHandler = BackHandler.addEventListener(
      CreateEquipPage_values.hardwareBackPress,
      backAction,
    );
    return () => backHandler.remove();
  }, []);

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

  const getWorkOrdersList = useCallback(async () => {
    setLoading(true);
    if (internetConnection) {
      const EWDateL = await getUserFromStorageAsync(Strings.EWWWDATE);
      const LSDateL = await getUserFromStorageAsync(Strings.LASTDATE);
      filterWorkOrdersByDateRange(
        EWDateL ? EWDateL : start,
        LSDateL ? LSDateL : end,
      );
      // await removeUserFromStorageAsync('preAuthTracker');
    } else {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const res = await workorderListAsync(user, end, start);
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

  const hadleStatus = () => {
    setStausModal(true);
  };

  const handleWOListByStatus = async status => {
    setSelectedStatus(status);
    setWOStatusList(status, () => {
      filterWorkOrdersByDateRange(start, end);
    });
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
      setWorkOrderList(WoListByStatus);
    } else {
      setWorkOrderList(woListforFilter);
    }
  };

  const filterWorkOrdersByDateRange = useCallback(
    async (startDate, endDate) => {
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
        } else {
          setWorkOrderList(sorted);
        }
        setWoListforFilter(sorted);
        setLoading(false);
      }
    },

    [getWorkOrdersList, wOStatusList],
  );

  React.useEffect(() => {
    (async () => {
      try {
        let getSelectedStatus = await getUserFromStorageAsync(
          Strings.SET_SELECTED_STATUS,
        );
        setSelectedStatus(getSelectedStatus);
      } catch (error) {}
    })();
  }, [isFocused]);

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
          selectedStatus={selectedStatus}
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
        isFocused={isFocused}
      />
    </SafeAreaView>
  );
};

export default Workorder;
