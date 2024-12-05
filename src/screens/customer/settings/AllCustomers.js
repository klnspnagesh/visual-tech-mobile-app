// Import React and other required libraries
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  increaseFontSize,
  FontsFamily,
  FontsValues,
  FlexProps,
  alignProps,
  JustifyContentProps,
  SearchDimensions,
  increaseIconSize,
  IconSizes,
} from '../../../utils/Values';
import {
  getCustomerPrimaryContactbyId,
  getCustomersAsync,
} from '../../../services/CustomerService';
import Strings from '../../../utils/Strings';
import Search from '../../workorder/search/Search';
import {WoDetailsStyles} from '../../workorderdetails/WoDetailsStyles';
import Colors from '../../../utils/Colors';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import {useFontSize} from '../../../components/FontSizeContext';
import {saveUserInLocalStorageAsync} from '../../../services/LocalStorage';
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';
import {StatusOptionModalStyle} from '../../workorder/modals/statusoptionmodal/StatusOptionModalStyle';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';

// Define the icons
const EMAIL_ICON = require('../../../assets/Images/Backimg.png');
const CHAT_USER = require('../../../assets/Images/UserCircle.png');

// Define the component
const AllCustomers = ({route, navigation}) => {
  // State variables
  const {fontSize, iconSize} = useFontSize();
  const [loading, setLoading] = React.useState(false);
  const [customerList, setCustomerList] = React.useState([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [filteredCustomerList, setFilteredCustomerList] = React.useState([]);

  // Fetch customer list
  const getCustomersList = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCustomersAsync();
      setCustomerList(res); // Set the customer list
      setFilteredCustomerList(res); // Initialize filtered list with all customers
    } catch (error) {
      console.error('Error fetching customers:', error);
    }
    setLoading(false);
  }, []);

  // Effect to fetch customers on component mount
  React.useEffect(() => {
    getCustomersList();
  }, [getCustomersList]);

  React.useEffect(() => {
    // Filter and sort customerList based on searchTerm
    const filteredAndSorted = customerList
      .filter(item =>
        item?.name?.toLowerCase().includes(searchTerm.toLowerCase()),
      )
      .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));

    setFilteredCustomerList(filteredAndSorted);
  }, [customerList, searchTerm]);

  // // Filter customer list based on search term
  // React.useEffect(() => {
  //   const filteredList = customerList.filter(item =>
  //     item?.name?.toLowerCase().includes(searchTerm.toLowerCase()),
  //   );
  //   setFilteredCustomerList(filteredList);
  // }, [customerList, searchTerm]);

  // Handle search input change
  const handleSearchChange = text => {
    setSearchTerm(text);
  };
  // const handleCustomerPress = async item => {
  //   if (loading) return; // Prevent multiple executions
  //   setLoading(true);
  //   try {
  //     const primaryById = await getCustomerPrimaryContactbyId(item.customer_id);

  //     const contactIdToMatch = primaryById?.data?.[0]?.contact_id;
  //     const contactsArray = primaryById?.data?.[0]?.contact;

  //     if (contactIdToMatch !== null && contactsArray?.length > 0) {
  //       const isMatch = contactsArray.find(
  //         contact => contact.contact_id === contactIdToMatch,
  //       );

  //       await Promise.all([
  //         saveUserInLocalStorageAsync(item?.customer_id, 'CUST_ID'),
  //         saveUserInLocalStorageAsync(isMatch.contact_id, 'CONTACT_ID'),
  //       ]);

  //       route.params.getUserFromStorage(item);
  //       navigation.goBack();
  //     } else {
  //       navigation.goBack();
  //       setTimeout(() => {
  //         Alert.alert('Currently no contacts available for this customer.');
  //       }, 500);
  //     }
  //   } catch (error) {
  //     console.error('Error fetching customer contact:', error);
  //     Alert.alert('An error occurred while processing. Please try again.');
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  // Handle customer press
  // const handleCustomerPress = async item => {
  //   console.log(item, 'lineakjsdh');
  //   const primaryById = await getCustomerPrimaryContactbyId(item.customer_id);
  //   console.log(primaryById, 'aksjdhkajsg');
  //   // const contactIdToMatch = primaryById.data[0].contact_id;
  //   const contactIdToMatch = primaryById?.data[0]?.contact_id || null;
  //   const contactsArray = primaryById.data[0].contact;

  //   // if (contactIdToMatch !== null && contactsArray.length > 0) {
  //   const isMatch = contactsArray.find(
  //     contact => contact?.contact_id === contactIdToMatch && contact,
  //   );
  //   await Promise.all([
  //     saveUserInLocalStorageAsync(item?.customer_id, 'CUST_ID'),
  //     saveUserInLocalStorageAsync(isMatch.contact_id, 'CONTACT_ID'),
  //   ]);
  //   route.params.getUserFromStorage(item);
  //   navigation.goBack();
  //   // } else {
  //   //   Alert.alert('Presently no contacts available for this customer.');
  //   // }
  // };

  const handleCustomerPress = async item => {
    try {
      const primaryById = await getCustomerPrimaryContactbyId(item.customer_id);

      const contactIdToMatch = primaryById?.data[0]?.contact_id || null; // Handle null cases
      const contactsArray = primaryById?.data[0]?.contact || [];

      let contactToSave = null;

      if (contactIdToMatch && contactsArray.length > 0) {
        const isMatch = contactsArray.find(
          contact => contact?.contact_id === contactIdToMatch,
        );
        contactToSave = isMatch?.contact_id || null; // Handle case where match is not found
      }

      // Save in local storage
      await Promise.all([
        saveUserInLocalStorageAsync(item?.customer_id, 'CUST_ID'),
        saveUserInLocalStorageAsync(contactToSave, 'CONTACT_ID'),
      ]);

      // Pass data to route params and navigate back
      route.params.getUserFromStorage(item);
      navigation.goBack();
    } catch (error) {
      console.error('Error handling customer press:', error);
      Alert.alert('An error occurred while processing your request.');
    }
  };

  // const handleCustomerPress = async item => {
  //   saveUserInLocalStorageAsync(item?.customer_id, 'CUST_ID');
  //   route.params.getUserFromStorage(item);
  //   navigation.goBack();
  // };

  // Render component
  return (
    <SafeAreaView style={styles.safeView}>
      <View>
        {/* Header */}
        <View style={styles.secondView}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <View style={styles.iconView}>
              <Image
                source={EMAIL_ICON}
                style={{
                  height: increaseIconSize(IconSizes.LARGE, iconSize),
                  width: increaseIconSize(IconSizes.LARGE, iconSize),
                  marginTop: 4,
                }}
              />
            </View>
          </TouchableOpacity>
          <View style={styles.addcust}>
            <Text style={styles.addcustText(fontSize)}>Add Customer</Text>
          </View>
        </View>
        {/* Separator */}
        <View
          style={{
            width: WINDOWHEIGHT,
            height: 2,
            backgroundColor: Colors.blue7,
          }}
        />
        {/* Search input */}
        <View style={WoDetailsStyles.searchTop}>
          <Search
            onChangeText={handleSearchChange}
            placeholder={Strings.SEARCHCUSTOMER}
            placeholderTextColor={Colors.detailsSearch}
            width={'98%'}
            height={SearchDimensions.HEIGHT}
            backgroundColor={Colors.searchbgColor}
            inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
            borderBottomWidth={2}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
            iconColor={Colors.iconColor}
          />
        </View>
        {/* Customer list */}
        <ScrollView style={{marginTop: 10}}>
          {loading && (
            <View>
              <WorkOrderSkeleton />
            </View>
          )}
          {!loading && filteredCustomerList?.length === 0 && (
            <View style={styles.noResultsContainer}>
              <Text style={styles.noResultsText(fontSize)}>
                No results found
              </Text>
            </View>
          )}
          {!loading &&
            filteredCustomerList?.map(item => (
              <View key={item?.field_id} style={styles.main}>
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
                    {/* <TouchableOpacity>
                      <View
                        style={{
                          justifyContent: 'center',
                          alignItems: 'center',
                          marginTop: 3,
                        }}>
                        <Icon
                          name={'trash'}
                          size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                          color={Colors.grey35}
                          style={StatusOptionModalStyle.statusIcon}
                        />
                      </View>
                    </TouchableOpacity> */}
                  </View>
                </TouchableOpacity>
              </View>
            ))}
          <View style={{marginBottom: 100}}></View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default AllCustomers;

// Styles
const styles = StyleSheet.create({
  safeView: {flex: 1},
  secondView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingVertical: 4,
    paddingHorizontal: 5,
  },
  iconView: {
    justifyContent: 'center',
    alignItems: 'center',
  },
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
  main: {
    flex: 1,

    paddingHorizontal: 10,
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
    width: (WINDOWWIDTH * 80) / 100,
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
  noResultsContainer: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  noResultsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: Colors.black,
    marginTop: 10,
  }),
});
