import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import CreateWoUiStyles from './CreateWoUiStyles';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';
import {SafeAreaView} from 'react-native-safe-area-context';
import Search from '../../search/Search';
import {useFontSize} from '../../../../components/FontSizeContext';
import Strings from '../../../../utils/Strings';
import {WoDetailsStyles} from '../../../workorderdetails/WoDetailsStyles';
import Colors from '../../../../utils/Colors';
import {FontsFamily, SearchDimensions} from '../../../../utils/Values';
import CreateContactModal from './CreateContactModal';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {getContactList} from '../../../../services/CreateWoService';

const CONTACT_USER = require('../../../../assets/Images/ChatUser.png');
const CALL_USER = require('../../../../assets/Images/Call.png');
const CHAT_DETAILS = require('../../../../assets/Images/chatdetails.png');
const EMAIL_ICON = require('../../../../assets/Images/BackArrow.png');
const ADD_MAIN = require('../../../../assets/Images/AddMain.png');

const CustomerContacts = ({route, navigation}) => {
  const contextData = WorkOrderUseContext();
  const {fontSize, iconSize} = useFontSize();
  const [data, setData] = useState(contextData?.data);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredData, setFilteredData] = useState([]);
  const [createContactModal, setCreateContactModal] = useState(false);
  const [cidNo, setCIdNo] = React.useState(null);
  const [conData, setConData] = useState([]);
  const [customerContactsList, setcustomerContactsList] = useState('');
  const [customerAllContactsList, setcustomerAllContactsList] = useState([]);

  // useEffect(() => {
  //   setData(contextData?.data);
  //   setFilteredData(contextData?.data);
  // }, [contextData, navigation]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredData(customerAllContactsList);
    } else {
      setFilteredData(
        customerAllContactsList.filter(
          item =>
            item.name &&
            item.name.toLowerCase().includes(searchQuery.toLowerCase()),
        ),
      );
    }
  }, [searchQuery, data, customerAllContactsList]);

  const getCustomerContactsList = React.useCallback(async () => {
    try {
      const res = await getContactList(route?.params?.customerIdforContact);
      const reverse = res.reverse();
      setcustomerAllContactsList(reverse);
      // network ? setCustomerList(res.data) : setCustomerList(res);
      // setCustomerList(res);
      // setFilteredCustomerList(res.data[0].objects);
      // network
      //   ? setFilteredCustomerList(res.data[0].objects)
      //   : setFilteredCustomerList(res); // Initialize filtered list with all customers
    } catch (error) {}
    // setLoading(false);
  }, [route?.params?.customerIdforContact]);

  React.useEffect(() => {
    getCustomerContactsList();
  }, [getCustomerContactsList, createContactModal]);

  const setNewContact = item => {
    // setLoading(true);
    setcustomerAllContactsList(contactList => [item, ...contactList]);
    // setLoading(false);
  };

  // React.useEffect(() => {
  //   const fetchData = async () => {
  //     try {
  //       const cusID = await getUserFromStorageAsync('CUST_ID');
  //       if (cusID !== null) {
  //         const contactData = await getContactList(cusID);

  //         if (contactData) {
  //           setConData(contactData);
  //           setFilteredData(contactData);
  //         }
  //         setCIdNo(cusID);
  //       }
  //     } catch (error) {

  //     }
  //   };
  //   fetchData();
  // }, []);

  const handleContactPress = selectedItem => {
    route?.params?.getContactFromStorage(selectedItem);
    navigation.goBack();
    // route.params.getUserFromStorage(item);
    // navigation.goBack();
    // Pass the selected item to the parent component
    // onItemSelected(selectedItem);
  };

  const renderItem = ({item}) => (
    <TouchableOpacity onPress={() => handleContactPress(item)}>
      {/* onPress={handleContactPress} */}
      <View style={CreateWoUiStyles.custNameView}>
        <View style={CreateWoUiStyles.custNameSubView}>
          <View style={CreateWoUiStyles.custSubView}>
            <View>
              <Image
                source={CONTACT_USER}
                style={CreateWoUiStyles.contactUserView}
              />
            </View>
            <View style={CreateWoUiStyles.contaxtMainView}>
              <Text style={CreateWoUiStyles.contactMainText}>{item.name}</Text>
              <Text style={CreateWoUiStyles.contactSubText}>
                {item.telephone}
              </Text>
              <Text style={CreateWoUiStyles.contactSubText}>{item.email}</Text>
            </View>
          </View>
          <View style={CreateWoUiStyles.contactComView}>
            <Image source={CALL_USER} style={CreateWoUiStyles.usrImg} />
            <Image
              source={CHAT_DETAILS}
              style={CreateWoUiStyles.chatViewsecond}
            />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={{flex: 1}}>
      <View style={styles.secondView}>
        <TouchableOpacity
          style={styles.iconView}
          onPress={() => {
            navigation.goBack();
          }}>
          <Image source={EMAIL_ICON} />
        </TouchableOpacity>

        <View style={styles.addcust}>
          <Text style={styles.addcustText(fontSize)}>Contact List</Text>
        </View>

        <TouchableOpacity
          style={styles.iconView}
          onPress={() => {
            setCreateContactModal(!createContactModal);
          }}>
          <Image source={ADD_MAIN} />
        </TouchableOpacity>
      </View>

      <View style={styles.borderLine} />
      <View style={WoDetailsStyles.searchTop}>
        <Search
          onChangeText={setSearchQuery}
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

      <FlatList
        data={filteredData}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        ListEmptyComponent={() => (
          <View style={styles.noResultsContainer}>
            <Text>No results found</Text>
          </View>
        )}
      />

      <CreateContactModal
        handleModalContact={() => setCreateContactModal(false)}
        handleModal={createContactModal}
        cidNo={route?.params?.customerIdforContact}
        setNewContact={setNewContact}
      />
    </SafeAreaView>
  );
};

export default CustomerContacts;

const styles = StyleSheet.create({
  secondView: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 5,
  },
  iconView: {padding: 0},

  addcust: {
    marginTop: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addcustText: fontSize => ({
    fontSize: 18,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: 'black',
  }),
  borderLine: {borderWidth: 0.7, borderColor: 'black'},
  noResultsContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
