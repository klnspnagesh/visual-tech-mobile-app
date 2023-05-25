import React, {useState} from 'react';
import {SafeAreaView} from 'react-native';
import Header from '../../components/molecules/Header';
import {FontsValues, IconSizes, SearchDimensions} from '../../utils/Values';
import Strings from '../../utils/Strings';
import {CommunicationsStyles} from './CommunicationStyles';
import Colors from '../../utils/Colors';
import Filters from '../workorder/filters/Filters';
import Search from '../workorder/search/Search';
import Loader from '../../utils/Loader';
import StatusOptionModal from '../workorder/modals/statusoptionmodal/StatusOptionModal';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

const Communication = () => {
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  return (
    <SafeAreaView style={CommunicationsStyles.mainView}>
      <Header
        IconWidth={IconSizes.SMALL}
        IconHeight={IconSizes.SMALL}
        headerText={Strings.communication}
        headerStyle={CommunicationsStyles.headerStyle}
        textColor={Colors.shadow}
        textSize={FontsValues.SEMILARGE}
      />
      <Filters
      // handleWOnumberfilter={handleWOFilter}
      // handleWODatefilter={hideDatePicker}
      // handleStatusFilter={hadleStatus}
      />
      <Search
        onChangeText={text => searchFilterFunction(text)}
        value={search}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
      />
      {/* {loading === false ? (
        <WorkorderList
          workorderList={duplicatedWoList}
          params={route.params}
          navigation={navigation}
        />
      ) : (
        <Loader />
      )} */}
      {/* <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode={Strings.date}
        onCancel={hideDatePicker}
        onConfirm={handleConfirm}
      /> */}
      {/* <StatusOptionModal
        Visible={statusModal}
        closeModal={() => setStausModal(false)}
        handleWOListByStatus={handleWOListByStatus}
      /> */}
    </SafeAreaView>
  );
};
export default Communication;
