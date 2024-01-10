import React, {useCallback, useEffect, useState} from 'react';
import {SafeAreaView, TouchableOpacity, View, Text, Image} from 'react-native';
import Workorderstyles from '../workorder/WorkorderStyles';
import WorkorderList from '../workorder/WorkorderList';
import Search from './Search';
import {workorderListAsync} from '../../../services/AuthService';
import StatusOptionModal from '../modals/statusoptionmodal/StatusOptionModal';
import Loader from '../../../utils/Loader';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {FontsFamily, SearchDimensions} from '../../../utils/Values';
import {useIsFocused} from '@react-navigation/native';
import {TagSearchStyles} from './TagSearchStyles';
import {getStatusColor} from '../../../utils/StatusColors';
import CustomText from '../../../components/atoms/CustomText';
const FilterMain = '../../../assets/Images/FilterIcon.png';
const BackArrow = '../../../assets/Images/BackArrow.png';

const TagSearch = ({navigation, route}) => {
  const {jobStatus, action, isSearch} = route?.params;
  const [prevStatus, setPrevStatus] = React.useState(jobStatus);
  const getColor = () => (action ? Colors.gray10 : getStatusColor(prevStatus));

  const [workOrderList, setWorkOrderList] = useState([]);
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [statusModal, setStausModal] = useState(false);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = useState('');
  const isFocused = useIsFocused();

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...woListforFilter].filter(item =>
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
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await workorderListAsync(user);
    setWorkOrderList(res.WorkOrderList);
    setWoListforFilter(res.WorkOrderList);
    setLoading(false);
  }, []);

  useEffect(() => {
    setSearch('');
    setPrevStatus(prevStatus);
    getWorkOrdersList();
  }, [getWorkOrdersList, isFocused, prevStatus]);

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
      <View style={TagSearchStyles.searchHeaderView}>
        <View style={TagSearchStyles.imgView}>
          <TouchableOpacity
            onPress={() => {
              navigation.goBack();
            }}>
            <Image source={require(BackArrow)} style={TagSearchStyles.img} />
          </TouchableOpacity>

          <Text style={TagSearchStyles.text}>{Strings.TAGSEARCH}</Text>
          <View style={[TagSearchStyles.imgView2]}>
            <View>
              <TouchableOpacity>
                <Image
                  style={TagSearchStyles.img2}
                  source={require(FilterMain)}
                  color={Colors.shadow}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={[TagSearchStyles.line, {borderBottomColor: getColor()}]} />
      </View>
      <Search
        onChangeText={text => searchFilterFunction(text)}
        placeholder={'Enter Search'}
        value={search}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.searchbgColor}
        inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
        borderBottomWidth={2}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
        isSearch={'GLOBAL_SEARCH'}
      />
      {search ? (
        loading === false ? (
          <WorkorderList
            workorderList={workOrderList}
            params={route.params}
            navigation={navigation}
          />
        ) : (
          <Loader />
        )
      ) : (
        <View style={TagSearchStyles.searchIsEmptyView}>
          <CustomText
            txtStyle={TagSearchStyles.tagSearchMsg}
            text={Strings.TAGSEARCHEMPTYMSG}
          />
        </View>
      )}
      <StatusOptionModal
        Visible={statusModal}
        closeModal={() => setStausModal(false)}
        handleWOListByStatus={handleWOListByStatus}
      />
    </SafeAreaView>
  );
};

export default TagSearch;
