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
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import moment from 'moment';
import {FontsValues, IconSizes, SearchDimensions} from '../../utils/Values';

const Workorder = ({navigation, route}) => {
  const [workOrderList, setWorkOrderList] = useState([]);
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [woNumFilter, setWoNumFilter] = useState(false);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [statusModal, setStausModal] = useState(false);
  const [loading, setLoading] = React.useState(true);

  const [duplicatedWoList, setDuplicatedWoList] = React.useState([]);
  const [search, setSearch] = useState('');

  const searchFilterFunction = text => {
    if (text) {
      const searchResults = workOrderList.filter(item => {
        return item?.id?.toString().toLowerCase().includes(text?.toLowerCase());
      });
      setDuplicatedWoList(text ? searchResults : workOrderList);
    }
    setSearch(text);
  };

  const getWorkOrdersList = useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await workorderListAsync(user);
    console.log(res);
    setWorkOrderList(res.WorkOrderList);
    setWoListforFilter(res.WorkOrderList);
    (async () => {
      try {
        setDuplicatedWoList(res.WorkOrderList);
      } catch (error) {}
    })();
    setLoading(false);
  }, []);

  useEffect(() => {
    setSearch('');
    getWorkOrdersList();
  }, [getWorkOrdersList]);
  const sortList = typeofSort => {
    const sortedWList = [...duplicatedWoList].sort(function (a, b) {
      setWoNumFilter(true);
      return typeofSort === 'asc' ? a.id - b.id : b.id - a.id;
    });
    setDuplicatedWoList(sortedWList);
  };
  const handleWOFilter = () => {
    woNumFilter === false ? sortList('asc') : sortList('desc');
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(!isDatePickerVisible);
  };

  const handleConfirm = date => {
    console.warn(
      'A date has been picked: ',
      moment(date).format('YYYY-MM-DD[T]HH:mm:ss'),
    );
    const sortWOByDate = woListforFilter.filter(
      item =>
        moment(item.request_date).format('YYYY-MM-DD') ===
          moment(date).format('YYYY-MM-DD') && item,
    );
    console.log(sortWOByDate);
    setWorkOrderList(sortWOByDate);
    hideDatePicker();
  };

  const hadleStatus = () => {
    setStausModal(true);
  };

  const handleWOListByStatus = status => {
    if (status.length > 0) {
      const WoListByStatus = woListforFilter.filter(item =>
        status.includes(item.status),
      );
      console.log(WoListByStatus);
      setWorkOrderList(WoListByStatus);
    } else {
      setWorkOrderList(woListforFilter);
    }
  };

  return (
    <SafeAreaView style={Workorderstyles.mainView}>
      <Header
        IconWidth={IconSizes.SMALL}
        IconHeight={IconSizes.SMALL}
        headerText={Strings.workOrders}
        headerStyle={Workorderstyles.headerStyle}
        textColor={Colors.shadow}
        textSize={FontsValues.SEMILARGE}
      />
      <Filters
        handleWOnumberfilter={handleWOFilter}
        handleWODatefilter={hideDatePicker}
        handleStatusFilter={hadleStatus}
      />
      <Search
        onChangeText={text => searchFilterFunction(text)}
        value={search}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
      />
      {loading === false ? (
        <WorkorderList
          workorderList={duplicatedWoList}
          params={route.params}
          navigation={navigation}
        />
      ) : (
        <Loader />
      )}
      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode={Strings.date}
        onCancel={hideDatePicker}
        onConfirm={handleConfirm}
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
