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
  JustifyContentProps,
  SearchDimensions,
  alignProps,
  increaseFontSize,
} from '../../../utils/Values';
import {
  getCustomersAsync,
  getCustomersOnlineAsync,
} from '../../../services/CustomerService';
import Strings from '../../../utils/Strings';
import Search from '../../workorder/search/Search';
import {WoDetailsStyles} from '../../workorderdetails/WoDetailsStyles';
import Colors from '../../../utils/Colors';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import {useFontSize} from '../../../components/FontSizeContext';
import {saveUserInLocalStorageAsync} from '../../../services/LocalStorage';

const EMAIL_ICON = require('../../../assets/Images/BackArrow.png');
const CHAT_USER = require('../../../assets/Images/ChatUser.png');

const AllCustomers = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [loading, setLoading] = React.useState(false);
  const [customerList, setCustomerList] = React.useState([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [filteredCustomerList, setFilteredCustomerList] = React.useState([]);

  const getCustomersList = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCustomersAsync();

      // network ? setCustomerList(res.data) : setCustomerList(res);
      // setCustomerList(res);
      setFilteredCustomerList(res);
      // network
      //   ? setFilteredCustomerList(res.data[0].objects)
      //   : setFilteredCustomerList(res); // Initialize filtered list with all customers
    } catch (error) {}
    setLoading(false);
  }, []);

  React.useEffect(() => {
    getCustomersList();
  }, [getCustomersList]);

  // Function to filter customer list based on search term
  const filterCustomerList = () => {
    const filteredList = customerList.filter(item =>
      item?.name?.toLowerCase().includes(searchTerm.toLowerCase()),
    );
    setFilteredCustomerList(filteredList);
  };

  const handleSearchChange = text => {
    setSearchTerm(text);
    filterCustomerList();
  };

  const handleCustomerPress = async item => {
    saveUserInLocalStorageAsync(item?.customer_id, 'CUST_ID');
    route.params.getUserFromStorage(item);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safeView}>
      <View>
        <View style={styles.secondView}>
          <TouchableOpacity
            onPress={() => {
              navigation.goBack();
            }}>
            <View style={styles.iconView}>
              <Image source={EMAIL_ICON} />
            </View>
          </TouchableOpacity>
          <View style={styles.addcust}>
            <Text style={styles.addcustText(fontSize)}>Add Customer</Text>
          </View>
        </View>

        <View style={styles.borderLine} />
        <View style={WoDetailsStyles.searchTop}>
          <Search
            onChangeText={handleSearchChange}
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
          {!loading && filteredCustomerList?.length === 0 && (
            <View style={styles.noResultsContainer}>
              <Text style={styles.noResultsText}>No results found</Text>
            </View>
          )}

          {!loading &&
            filteredCustomerList?.map(
              item =>
                item?.name && (
                  <View key={item?.field_id} style={styles.main}>
                    <TouchableOpacity onPress={() => handleCustomerPress(item)}>
                      <View style={styles.second}>
                        <View style={styles.imageText}>
                          <View>
                            <Image
                              source={CHAT_USER}
                              style={styles.imageline}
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
            )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default AllCustomers;

const styles = StyleSheet.create({
  safeView: {flex: 1},
  secondView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingVertical: 4,
  },
  iconView: {padding: 5},
  addcust: {
    flex: 1,
    marginTop: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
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
  imageline: {width: 40, height: 40},
  loaderView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  noResultsContainer: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
});
