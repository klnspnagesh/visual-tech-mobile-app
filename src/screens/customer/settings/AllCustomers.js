import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  Alert,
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
import {useFontSize} from '../../../components/FontSizeContext';
import {saveUserInLocalStorageAsync} from '../../../services/LocalStorage';
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';
import OverlayLoader from '../../../utils/OverlayLoader';

const EMAIL_ICON = require('../../../assets/Images/Backimg.png');
const CHAT_USER = require('../../../assets/Images/UserCircle.png');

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
      setCustomerList(res);
      setFilteredCustomerList(res);
    } catch (error) {
      console.error('Error fetching customers:', error);
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    getCustomersList();
  }, [getCustomersList]);

  const handleSearchChange = text => {
    setSearchTerm(text);
    const filteredAndSorted = customerList
      .filter(item => item?.name?.toLowerCase().includes(text.toLowerCase()))
      .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));

    setFilteredCustomerList(filteredAndSorted);
  };

  const goBackFun = () => {
    navigation.goBack();
  };

  const handleCustomerPress = React.useCallback(
    async item => {
      setLoading(true);
      try {
        // const primaryById = await getCustomerPrimaryContactbyId(
        //   item.customer_id,
        // );

        // const primaryContactData = primaryById?.data || [];

        // const contactIdToMatch = primaryContactData[0]?.contact_id || null;
        // const contactsArray = primaryContactData[0]?.contact || [];

        // let contactToSave = null;

        // // Check for matching contact
        // if (contactIdToMatch && contactsArray.length > 0) {
        //   const isMatch = contactsArray.find(
        //     contact => contact?.contact_id === contactIdToMatch,
        //   );

        //   contactToSave = isMatch?.contact_id || null;
        // }


        const primaryById = await getCustomerPrimaryContactbyId(
          item.customer_id,
        );
        console.log(primaryById, 'lineaksjdh');
        const primaryContactData = primaryById[0].contact_id || [];
        console.log(primaryContactData, 'aksjdgjhasg');
        const contactIdToMatch = primaryContactData ? primaryContactData : null;
        console.log(contactIdToMatch, 'kajsdhjh');
        const contactsArray = primaryContactData ? primaryContactData : null;
        console.log(contactsArray, 'lineaksdgh');
        let contactToSave = null;
        contactToSave = contactsArray;
        
        await Promise.all([
          saveUserInLocalStorageAsync(item?.customer_id, 'CUST_ID'),
          saveUserInLocalStorageAsync(contactToSave, 'CONTACT_ID'),
        ]);

        route.params.getUserFromStorage(item);
        navigation.goBack();
      } catch (error) {
        console.error('Error handling customer press:', error);
        Alert.alert('An error occurred while processing your request.');
      } finally {
        setLoading(false);
      }
    },
    [route.params, navigation],
  );

  return (
    <SafeAreaView style={styles.safeView}>
      <View>
        <View style={styles.secondView}>
          <TouchableOpacity onPress={goBackFun}>
            <View style={styles.iconView}>
              <Image source={EMAIL_ICON} style={styles.emailsIcon(iconSize)} />
            </View>
          </TouchableOpacity>
          <View style={styles.addcust}>
            <Text style={styles.addcustText(fontSize)}>Add Customer</Text>
          </View>
        </View>

        <View style={styles.blueLine} />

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

        <ScrollView style={styles.mTop}>
          {loading && (
            <View>
              <OverlayLoader />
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
            filteredCustomerList
              ?.sort((a, b) => a?.name.localeCompare(b?.name))
              ?.map(item => (
                <View key={item?.field_id} style={styles.main}>
                  <TouchableOpacity
                    onPress={() => handleCustomerPress(item)}
                    delayPressIn={0}
                    delayPressOut={0}>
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
              ))}
          <View style={styles.bottomSpace}></View>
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
    paddingHorizontal: 5,
  },
  iconView: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emailsIcon: iconSize => ({
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    marginTop: 4,
  }),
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
  bottomSpace: {marginBottom: 100},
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
  blueLine: {
    width: WINDOWHEIGHT,
    height: 2,
    backgroundColor: Colors.blue7,
  },
  mTop: {marginTop: 10},
  noResultsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: Colors.black,
    marginTop: 10,
  }),
});
