//customer workorders
import React, {useCallback, useState} from 'react';
import {View, SafeAreaView} from 'react-native';
import Colors from '../../../utils/Colors';
import Strings from '../../../utils/Strings';
import {FontsFamily, SearchDimensions} from '../../../utils/Values';
import Search from '../../workorder/search/Search';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {HandleModeChange} from '../../../utils/OrientationChange';
import Filters from '../../workorder/filters/Filters';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import moment from 'moment';
import {FilterDate} from '../../../utils/constants';
import NetInfo from '@react-native-community/netinfo';
import WorkorderList from '../../workorder/workorder/WorkorderList';
import Loader from '../../../utils/Loader';
import SelectDateModal from '../../workorder/workorder/modals/SelectDateModal';
import StatusOptionModal from '../../workorder/modals/statusoptionmodal/StatusOptionModal';
import {getCustomerInfoAsync} from '../../../services/WorkOrderService';

const CustSettings = ({route, navigation, data}) => {
  const [setinternetConnection] = React.useState(true);
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [wOStatusList, setWOStatusList] = useState([]);
  const [woNumFilter, setWoNumFilter] = useState(false);
  const [statusModal, setStausModal] = useState(false);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = useState('');
  // const isFocused = useIsFocused();
  const [selectDateModalVisible, setSelectDateModalVisible] =
    React.useState(false);
  const [start, setStart] = React.useState(moment().format(FilterDate));
  const [end, setEnd] = React.useState(moment().format(FilterDate));
  const [customerWorkOrders, setcustomerWorkOrders] = React.useState('');
  // const [setInfo] = React.useState('');
  // const [contact, setContact] = React.useState('');
  const [startIndex, setStartIndex] = useState(0);
  const [endIndex, setEndIndex] = useState(3);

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
    setcustomerWorkOrders(searchResults);
    setSearch(text);
  };

  const getCustomerWorkOrdersList = React.useCallback(async () => {
    setLoading(true);
    // setInfo(data);
    // setContact(data?.contact);
    setcustomerWorkOrders(data?.previous_workorders_cust);
    setWoListforFilter(data?.previous_workorders_cust);
    setLoading(false);
  }, [data]);

  // const getWorkOrdersList = useCallback(async () => {
  //   setLoading(true);
  //   if (internetConnection) {
  //     const EWDateL = await getUserFromStorageAsync('EWDate');
  //     const LSDateL = await getUserFromStorageAsync('LSDate');
  //     filterWorkOrdersByDateRange(
  //       EWDateL ? EWDateL : start,
  //       LSDateL ? LSDateL : end,
  //     );
  //     await removeUserFromStorageAsync('preAuthTracker');
  //   } else {
  //     const user = await getUserFromStorageAsync(Strings.EMPID);
  //     const res = await workorderListAsync(user, end, start);
  //     setWorkOrderList(res.WorkOrderList);
  //     setLoading(false);
  //   }
  // }, [end, filterWorkOrdersByDateRange, internetConnection, start]);

  React.useEffect(() => {
    setSearch('');
    getCustomerWorkOrdersList();
  }, [getCustomerWorkOrdersList]);

  const sortList = typeofSort => {
    const sortedWList = [...customerWorkOrders].sort(function (a, b) {
      setWoNumFilter(!woNumFilter);
      return typeofSort === 'asc' ? a.id - b.id : b.id - a.id;
    });
    setcustomerWorkOrders(sortedWList);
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
    let custworkOrderArr = [];
    const user = await getUserFromStorageAsync(Strings.EMPID);
    if (status.length > 0) {
      if (start && end) {
        const res = await getCustomerInfoAsync(
          route?.params?.custNo,
          user,
          startIndex,
          endIndex,
        );
        custworkOrderArr = res.customerWorkOrders;
      } else {
        custworkOrderArr = [...customerWorkOrders];
      }
      const WoListByStatus = custworkOrderArr.filter(item =>
        status.includes(item.status),
      );
      setcustomerWorkOrders(WoListByStatus);
    } else {
      setcustomerWorkOrders(woListforFilter);
    }
  };

  const filterWorkOrdersByDateRange = useCallback(
    async (startDate, endDate) => {
      if (startDate === null && endDate === null) {
        getCustomerWorkOrdersList();
      } else {
        setStart(startDate);
        setEnd(endDate);
        setLoading(true);
        const user = await getUserFromStorageAsync(Strings.EMPID);
        const res = await getCustomerInfoAsync(
          route?.params?.custNo,
          user,
          startIndex,
          endIndex,
        );
        const sorted = res.customerWorkOrders?.sort((a, b) => b?.id - a?.id);
        if (wOStatusList.length > 0) {
          const WoListByStatus = res.customerWorkOrders.filter(item =>
            wOStatusList.includes(item.status),
          );
          setcustomerWorkOrders(WoListByStatus);
        } else {
          setcustomerWorkOrders(sorted);
        }
        setWoListforFilter(sorted);
        setLoading(false);
      }
    },

    [
      endIndex,
      getCustomerWorkOrdersList,
      route?.params?.custNo,
      startIndex,
      wOStatusList,
    ],
  );

  const paginationListFun = () => {
    setStartIndex(startIndex + 3);
    setEndIndex(endIndex + 3);
  };

  let orientation = HandleModeChange();
  return (
    <SafeAreaView style={Workorderstyles.mainView}>
      <Filters
        handleWOnumberfilter={handleWOFilter}
        handleWODatefilter={hideDatePicker}
        handleStatusFilter={hadleStatus}
      />
      <Search
        onChangeText={text => searchFilterFunction(text)}
        placeholder={'Search'}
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
        <View style={{flex: 1}}>
          <WorkorderList
            workorderList={customerWorkOrders}
            params={route.params}
            navigation={navigation}
            loadMoreData={paginationListFun}
          />
          {/* //commented code is required */}
          {/* <TouchableOpacity
            style={{
              position: 'absolute',
              bottom: 20,
              right: 20,
              backgroundColor: 'blue',
              padding: 10,
              borderRadius: 25,
            }}
            onPress={() => {
              // Scroll to the top or implement your logic
            }}>
            <Image
              source={require('../../../assets/Images/ChatBackIcon.png')}
              style={{
                width: 20,
                height: 20,
                transform: [{rotate: '270deg'}],
                tintColor: 'white',
              }}
            />
          </TouchableOpacity> */}
        </View>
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

export default CustSettings;
