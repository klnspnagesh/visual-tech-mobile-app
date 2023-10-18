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
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  SearchDimensions,
} from '../../utils/Values';
import {FilterDate} from '../../utils/constants';
import {useIsFocused} from '@react-navigation/native';

const Workorder = ({navigation, route}) => {
  const [workOrderList, setWorkOrderList] = useState([]);
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [woNumFilter, setWoNumFilter] = useState(false);
  const [statusModal, setStausModal] = useState(false);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = useState('');
  const isFocused = useIsFocused();
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...woListforFilter].filter(
          item =>
            item?.id?.toString().toLowerCase().includes(lowercaseText) ||
            item?.description?.toLowerCase().includes(lowercaseText) ||
            item?.tags?.some(tag =>
              tag.name?.toLowerCase().includes(lowercaseText),
            ) ||
            item?.Customer?.id
              ?.toString()
              .toLowerCase()
              .includes(lowercaseText) ||
            item?.Customer?.name?.toLowerCase().includes(lowercaseText),
        )
      : woListforFilter;
    setWorkOrderList(searchResults);
    setSearch(text);
  };

  const getWorkOrdersList = useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await workorderListAsync(user);
    console.log(res.WorkOrderList, 'res.WorkOrderList');
    setWorkOrderList(res.WorkOrderList);
    setWoListforFilter(res.WorkOrderList);
    setLoading(false);
  }, []);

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
    setDatePickerVisibility(!isDatePickerVisible);
  };

  const hadleStatus = () => {
    setStausModal(true);
  };

  const handleConfirm = date => {
    const sortWOByDate = [...woListforFilter].filter(
      item =>
        moment(item.request_date).format(FilterDate) ===
          moment(date).format(FilterDate) && item,
    );
    setWorkOrderList(sortWOByDate);
    hideDatePicker();
  };

  const handleWOListByStatus = status => {
    if (status.length > 0) {
      const WoListByStatus = [...woListforFilter].filter(item =>
        status.includes(item.status),
      );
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
        headerText={Strings.WORKORDERS}
        headerStyle={Workorderstyles.headerStyle}
        textColor={Colors.shadow}
        textSize={FontsValues.SEMILARGE}
        navigation={navigation}
        isSearch={'GLOBAL_SEARCH'}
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
      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode={Strings.DATE}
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
