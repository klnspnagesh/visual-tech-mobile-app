import React from 'react';
import {View, TouchableOpacity, SafeAreaView, Image, Text} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FontsFamily,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import {getStatusColor} from '../../../utils/StatusColors';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../../services/WorkOrderService';
import Search from './Search';
import {TagSearchStyles} from './TagSearchStyles';
import CustomText from '../../../components/atoms/CustomText';
const FilterMain = '../../../assets/Images/FilterIcon.png';
const BackArrow = '../../../assets/Images/BackArrow.png';

const TagSearch = ({route, navigation}) => {
  const {jobStatus, sono, custNo, action, isSearch} = route?.params;
  const [prevStatus, setPrevStatus] = React.useState(jobStatus);
  const [search, setSearch] = React.useState('');
  const getColor = () => (action ? Colors.gray10 : getStatusColor(prevStatus));

  React.useEffect(() => {
    if (!action) {
      (async () => {
        const res = await getWorkorderDetailsasync(
          sono,
          await getUserFromStorageAsync(Strings.EMPID),
          custNo,
        );
        setPrevStatus(res?.WorkOrderDetails?.status);
      })();
      setSearch('');
    }
  }, [action, sono, custNo]);

  const searchFilterFunction = text => {
    setSearch(text);
  };
  return (
    <SafeAreaView style={TagSearchStyles.mainView}>
      <View style={TagSearchStyles.subView}>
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

        <View style={TagSearchStyles.searchView}>
          <Search
            onChangeText={text => searchFilterFunction(text)}
            value={search}
            width={SearchDimensions.WIDTH}
            height={SearchDimensions.HEIGHT}
            backgroundColor={Colors.searchbgColor}
            placeholder={Strings.SEARCH}
            inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
            borderBottomWidth={5}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
            isSearch={isSearch}
          />
        </View>
        <View
          style={{
            justifyContent: JustifyContentProps.CONTENTCENTER,
            alignItems: alignProps.ITEMSCENTER,
          }}>
          <CustomText
            txtStyle={TagSearchStyles.tagSearchMsg}
            text={Strings.TAGSEARCHEMPTYMSG}
          />
        </View>
      </View>
    </SafeAreaView>
  );
};

export default TagSearch;
