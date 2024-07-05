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
} from '../../../../utils/Values';
import CreateContactModal from './CreateContactModal';
import {getContactList} from '../../../../services/CreateWoService';
import {WINDOWWIDTH} from '../../../../utils/constants';

const CONTACT_USER = require('../../../../assets/Images/UserCircle.png');
const CALL_USER = require('../../../../assets/Images/Callimg.png');
const CHAT_DETAILS = require('../../../../assets/Images/Chatbubbleimg.png');
const EMAIL_ICON = require('../../../../assets/Images/Backimg.png');
const ADD_MAIN = require('../../../../assets/Images/Addimg.png');

const CustomerContacts = ({route, navigation}) => {
  const contextData = WorkOrderUseContext();
  const {fontSize, iconSize} = useFontSize();
  const [data, setData] = useState(contextData?.data);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredData, setFilteredData] = useState([]);
  const [createContactModal, setCreateContactModal] = useState(false);
  // const [cidNo, setCIdNo] = React.useState(null);
  // const [conData, setConData] = useState([]);
  // const [customerContactsList, setcustomerContactsList] = useState('');
  const [customerAllContactsList, setcustomerAllContactsList] = useState([]);

  // useEffect(() => {
  //   setData(contextData?.data);
  //   setFilteredData(contextData?.data);
  // }, [contextData, navigation]);

  useEffect(() => {
    let sortedData = [];

    if (searchQuery.trim() === '') {
      // If search query is empty, sort all customerAllContactsList
      sortedData = [...customerAllContactsList].sort((a, b) =>
        a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
      );
    } else {
      // If search query is not empty, filter and then sort the filtered data
      const filtered = customerAllContactsList.filter(
        item =>
          item.name &&
          item.name.toLowerCase().includes(searchQuery.toLowerCase()),
      );
      sortedData = [...filtered].sort((a, b) =>
        a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
      );
    }

    setFilteredData(sortedData);
  }, [searchQuery, customerAllContactsList]);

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


  const renderItem = ({item}) => {

    return (
     <>
     {route?.params?.custinfoParam ?
       <View
       style={{
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignItems: alignProps.ITEMSCENTER,
      }}
       >
       {/* onPress={handleContactPress} */}
       <View
         style={{
           flex: 1,
           padding: 5,
           borderWidth: 1,
           borderColor: 'black',
           borderRadius: 4,
           marginTop: 7,
           marginBottom: 2,
           width: (WINDOWWIDTH * 96) / 100,
         }}>
         <View style={{flexDirection: 'row'}}>
           <View
             style={{
               flex: 1,
               flexDirection: 'row',
               justifyContent: 'space-between',
             }}>
             <View style={{flexDirection: 'row'}}>
               <View>
                 <Image source={CONTACT_USER} style={{height: 25, width: 25}} />
               </View>
               <View
                 style={{
                   marginLeft: 3,
                   height: 40,
                 }}>
                 <Text style={CreateWoUiStyles.contactMainText}>
                   {item.name}
                 </Text>
                 <Text style={CreateWoUiStyles.contactSubText}>
                   {item.telephone}
                 </Text>
                 <Text style={CreateWoUiStyles.contactSubText}>
                   {item.email}
                 </Text>
               </View>
             </View>
           </View>
           <View
             style={{
               flexDirection: 'row',
               marginTop: 3,
             }}>
             <Image
               source={CALL_USER}
               style={{height: 20, width: 20, marginRight: 10}}
             />
             <Image
               source={CHAT_DETAILS}
               style={{height: 20, width: 20, marginRight: 4}}
             />
           </View>
         </View>
       </View>
     </View>

     :

     <TouchableOpacity
      onPress={() => handleContactPress(item)}
      style={{
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignItems: alignProps.ITEMSCENTER,
      }}>
      {/* onPress={handleContactPress} */}
      <View
        style={{
          flex: 1,
          padding: 5,

          // padding: 5,
          borderWidth: 1,
          borderColor: 'black',
          borderRadius: 4,
          marginTop: 7,
          marginBottom: 2,
          width: (WINDOWWIDTH * 96) / 100,
        }}>
        <View style={{flexDirection: 'row'}}>
          <View
            style={{
              flex: 1,
              flexDirection: 'row',
              justifyContent: 'space-between',
            }}>
            <View style={{flexDirection: 'row'}}>
              <View>
                <Image
                  source={CONTACT_USER}
                  style={styles.contactUser(iconSize)}
                />
              </View>
              <View
                style={{
                  marginLeft: 3,
                  // height: 40,
                }}>
                <Text style={CreateWoUiStyles.contactMainText(fontSize)}>
                  {item.name}
                </Text>
                <Text style={CreateWoUiStyles.contactSubText(fontSize)}>
                  {item.telephone}
                </Text>
                <Text style={CreateWoUiStyles.contactSubText(fontSize)}>
                  {item.email}
                </Text>
              </View>
            </View>
          </View>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              // marginTop: 3,
            }}>
            <Image source={CALL_USER} style={styles.callUserImage(iconSize)} />
            <Image
              source={CHAT_DETAILS}
              style={styles.chatDetailsImage(iconSize)}
            />
          </View>
        </View>
      </View>
    </TouchableOpacity>

    }
     </>
    )
  };

  return (
    <SafeAreaView style={{flex: 1}}>
      <View style={styles.secondView}>
        <TouchableOpacity
          style={styles.iconView}
          onPress={() => {
            navigation.goBack();
          }}>
          <Image source={EMAIL_ICON} style={styles.backIcon(iconSize)} />
        </TouchableOpacity>

        <View style={styles.addcust}>
          <Text style={styles.addcustText(fontSize)}>Contact List</Text>
        </View>

        <TouchableOpacity
          style={styles.iconView}
          onPress={() => {
            setCreateContactModal(!createContactModal);
          }}>
          <Image source={ADD_MAIN} style={styles.addBtn(iconSize)} />
        </TouchableOpacity>
      </View>

      <View style={styles.blueLine} />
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
  chatDetailsImage: iconSize => ({
    height: increaseIconSize(IconSizes.SEMILARGE, iconSize),
    width: increaseIconSize(IconSizes.SEMILARGE, iconSize),
    marginRight: 4,
  }),
  callUserImage: iconSize => ({
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    marginRight: 10,
    marginTop: 3,
  }),
  contactUser: iconSize => ({
    height: increaseIconSize(IconSizes.LITTLELARGE, iconSize),
    width: increaseIconSize(IconSizes.LITTLELARGE, iconSize),
  }),
  secondView: {
    display: 'flex',
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingVertical: 4,
  },
  iconView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },

  addcust: {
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
  noResultsContainer: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  blueLine: {
    width: WINDOWWIDTH,
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 2,
  },
  backIcon: iconSize => ({
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    marginTop: 3,
  }),
  addBtn: iconSize => ({
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    marginTop: 3,
    marginRight: 5,
  }),
});
