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
import {FontsValues,IconSizes,SearchDimensions} from  '../../utils/Values';
const Workorder = ({navigation, route}) => {
  const [workOrderList, setWorkOrderList] = useState([]);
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
      text
        ? setDuplicatedWoList(searchResults)
        : setDuplicatedWoList(workOrderList);
      setSearch(text);
    }
  };

  const handleSearch = async () => {
    (async () => {
      try {
        const user = await getUserFromStorageAsync(Strings.EMPID);
        const res = await workorderListAsync(user);
        setDuplicatedWoList(res.WorkOrderList);
      } catch (error) {}
    })();
  };

  const getWorkOrdersList = useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await workorderListAsync(user);
    setWorkOrderList(res.WorkOrderList);
    setLoading(false);
  }, []);

  useEffect(() => {
    handleSearch();
    setSearch('');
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
    setDatePickerVisibility(false);
  };

  const handleWODatefilter = () => {
    setDatePickerVisibility(true);
  };

  const hadleStatus = () => {
    setStausModal(true);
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
        handleWODatefilter={handleWODatefilter}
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
      />
      <StatusOptionModal
        Visible={statusModal}
        closeModal={() => setStausModal(false)}
      />
    </SafeAreaView>
  );
};

export default Workorder;
