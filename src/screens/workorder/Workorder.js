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

const Workorder = ({navigation, route}) => {
  const [workOrderList, setWorkOrderList] = useState([]);
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [woNumFilter, setWoNumFilter] = useState(false);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [statusModal, setStausModal] = useState(false);
  const [loading, setLoading] = React.useState(true);

  const getWorkOrdersList = useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync('EmpID');
    const res = await workorderListAsync(user);
    console.log(res);
    setWorkOrderList(res.WorkOrderList);
    setWoListforFilter(res.WorkOrderList);
    setLoading(false);
  }, []);

  useEffect(() => {
    getWorkOrdersList();
  }, [getWorkOrdersList]);

  const acendingOrderSort = () => {
    const sortedWList = [...workOrderList].sort(function (a, b) {
      setWoNumFilter(true);
      return a.id - b.id;
    });
    setWorkOrderList(sortedWList);
  };

  const decendingOrderSort = () => {
    const sortedWlist = [...workOrderList].sort(function (a, b) {
      setWoNumFilter(false);
      return b.id - a.id;
    });
    setWorkOrderList(sortedWlist);
  };

  const handleWOFilter = () => {
    if (woNumFilter === false) {
      acendingOrderSort();
    } else {
      decendingOrderSort();
    }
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
        IconWidth={20}
        IconHeight={20}
        headerText={Strings.workOrders}
        headerStyle={Workorderstyles.headerStyle}
        textColor={Colors.shadow}
        textSize={20}
      />
      <Filters
        handleWOnumberfilter={handleWOFilter}
        handleWODatefilter={hideDatePicker}
        handleStatusFilter={hadleStatus}
      />
      <Search value={''} width={'95%'} height={42} />
      {loading === false ? (
        <WorkorderList
          workorderList={workOrderList}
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
