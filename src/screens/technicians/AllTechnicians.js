import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import Loader from '../../utils/Loader';

import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import Colors from '../../utils/Colors';
import Search from '../workorder/search/Search';
import {getTechnicianAync} from '../../services/TechnicianService';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';

const EMAIL_ICON = require('../../assets/Images/Backimg.png');
const CHAT_USER = require('../../assets/Images/UserCircle.png');

const AllTechnicians = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [loading, setLoading] = React.useState(false);
  const [technicianList, setTechnicianList] = React.useState([]);
  const [searchText, setSearchText] = React.useState('');
  const [filteredTechnicianList, setFilteredTechnicianList] = React.useState(
    [],
  );

  // const getTechniciansList = React.useCallback(async () => {
  //   setLoading(true);
  //   try {
  //     const network = await InternetConnectionCheck();
  //     const res = await getTechnicianAync();
  //     network ? setTechnicianList(res.data) : setTechnicianList(res);
  //   } catch (error) {}
  //   setLoading(false);
  // }, []);
  const getTechniciansList = React.useCallback(async () => {
    setLoading(true);
    try {
      const network = await InternetConnectionCheck();
      let res = await getTechnicianAync();

      // Extract the data from the response if needed
      if (res.data) {
        res = res.data;
      }

      // Sort the technicians alphabetically by name
      const sortedTechnicians = res.sort((a, b) =>
        a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
      );

      // Set the technician list based on network status
      network ? setTechnicianList(sortedTechnicians) : setTechnicianList(res);
    } catch (error) {
      console.error('Error fetching technicians:', error);
      // Handle error fetching technicians
    } finally {
      setLoading(false);
    }
  }, [setLoading, setTechnicianList]);

  let orientation = HandleModeChange();

  React.useEffect(() => {
    getTechniciansList();
  }, [getTechniciansList]);

  const handleCustomerPress = item => {
    console.log(item, 'line89898');
    route.params.getTechFromStorage(item);
    navigation.goBack();
  };

  const filterTechnicians = text => {
    setSearchText(text);
    const filteredList = technicianList.filter(item =>
      item.name.toLowerCase().includes(text.toLowerCase()),
    );
    setFilteredTechnicianList(filteredList);
  };

  return (
    <SafeAreaView style={styles.safeView}>
      <View>
        <View style={styles.secondView(orientation)}>
          <View style={styles.iconView}>
            <TouchableOpacity
              onPress={() => {
                navigation.goBack();
              }}>
              <Image
                source={EMAIL_ICON}
                style={{
                  height: increaseIconSize(IconSizes.LARGE, iconSize),
                  width: increaseIconSize(IconSizes.LARGE, iconSize),
                  marginTop: 3,
                }}
              />
            </TouchableOpacity>
          </View>
          <View style={styles.addcust(orientation)}>
            <Text style={styles.addcustText(fontSize)}>Add Technician</Text>
          </View>
        </View>
        <View
          style={{
            width: '100%',
            height: 2,
            backgroundColor: Colors.blue7,
            // marginVertical: 5,
          }}
        />
        {/* <View style={styles.borderLine} /> */}
        <View style={WoDetailsStyles.searchTop}>
          <Search
            onChangeText={filterTechnicians}
            placeholder={Strings.SEARCHCUSTOMER}
            placeholderTextColor={Colors.detailsSearch}
            width={'95%'}
            height={SearchDimensions.HEIGHT}
            backgroundColor={Colors.searchbgColor}
            inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
            borderBottomWidth={2}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
            iconColor={Colors.iconColor}
          />
        </View>
        <ScrollView>
          {loading ? (
            <View>
              <WorkOrderSkeleton />
            </View>
          ) : searchText.length > 0 && filteredTechnicianList.length === 0 ? (
            <View style={styles.noResultsContainer}>
              <Text style={styles.noResultsText(fontSize)}>
                No Results Found
              </Text>
            </View>
          ) : (
            (searchText.length > 0
              ? filteredTechnicianList
              : technicianList
            ).map(
              item =>
                item.name && (
                  <View key={item.field_id} style={styles.main}>
                    <TouchableOpacity onPress={() => handleCustomerPress(item)}>
                      <View style={styles.second}>
                        <View style={styles.imageText}>
                          <View>
                            <Image
                              source={CHAT_USER}
                              style={styles.imageline(iconSize)}
                            />
                          </View>
                          <Text style={styles.nameText(fontSize)}>
                            {item?.name}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  </View>
                ),
            )
          )}
          <View style={{marginBottom: 100}}></View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default AllTechnicians;

const styles = StyleSheet.create({
  safeView: {flex: 1},
  secondView: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    width: orientation === Varaitions.LANDSCAPE ? WINDOWHEIGHT : WINDOWWIDTH,
    paddingHorizontal: 10,
    paddingVertical: 4,
  }),
  iconView: {width: (WINDOWWIDTH * 5) / 100},
  addcust: orientation => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 95) / 100
        : (WINDOWWIDTH * 90) / 100,
    marginTop: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  }),
  addcustText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
  borderLine: {borderWidth: 0.7, borderColor: Colors.black},
  main: {
    paddingHorizontal: 13,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 10,
  },
  second: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
  imageText: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  nameText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    paddingHorizontal: 10,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
  imageline: iconSize => ({
    width: increaseIconSize(40, iconSize),
    height: increaseIconSize(40, iconSize),
  }),
  loaderView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  noResultsText: fontSize => ({
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  }),
  noResultsContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
});
