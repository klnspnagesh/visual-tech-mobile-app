import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {SafeAreaView} from 'react-native-safe-area-context';
import Navigation from '../../navigation/Navigation';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {getCustomersAync} from '../../services/CustomerService';
import {useFontSize} from '../../components/FontSizeContext';
// import {Image} from 'react-native-compressor';

const EMAIL_ICON = require('../../assets/Images/BackArrow.png');
const CHAT_USER = require('../../assets/Images/ChatUser.png');
const ADD_USER = require('../../assets/Images/AddContact.png');

const CustomerContact = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [loading, setLoading] = React.useState(false);
  const [customerList, setCustomerList] = React.useState([]);
  const [filteredCustomerList, setFilteredCustomerList] = React.useState([]);

  const getCustomersList = React.useCallback(async () => {
    setLoading(true);
    try {
      const network = await InternetConnectionCheck();
      const res = await getCustomersAync();
      network ? setCustomerList(res.data) : setCustomerList(res);
      network
        ? setFilteredCustomerList(res.data)
        : setFilteredCustomerList(res); // Initialize filtered list with all customers
    } catch (error) {}
    setLoading(false);
  }, []);

  const handleCustomerPress = async contact => {
    route.params.getContactFromStorage(contact);
    navigation.goBack();
  };

  React.useEffect(() => {
    getCustomersList();
  }, [getCustomersList]);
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
            <Text style={styles.addcustText(fontSize)}>
              Please select from below
            </Text>
          </View>
          <TouchableOpacity>
            <View style={styles.iconView}>
              <Image source={ADD_USER} />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.borderLine} />
        <View style={WoDetailsStyles.searchTop}>
          {/* <Search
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
        /> */}
        </View>
        <ScrollView>
          {!loading && filteredCustomerList?.length === 0 && (
            <View style={styles.noResultsContainer}>
              <Text style={styles.noResultsText(fontSize)}>
                No results found
              </Text>
            </View>
          )}

          {!loading &&
            filteredCustomerList?.map(
              item =>
                item?.name && (
                  <View style={styles.main}>
                    <TouchableOpacity
                      onPress={() => handleCustomerPress(item?.telephone)}>
                      <View style={styles.second}>
                        <View style={styles.imageText}>
                          <View>
                            <Image
                              source={CHAT_USER}
                              style={styles.imageline(iconSize)}
                            />
                          </View>
                          <Text style={styles.nameText(fontSize)}>
                            {item?.telephone}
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
export default CustomerContact;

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
});
