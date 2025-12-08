import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  Linking,
} from 'react-native';
import CreateWoUiStyles from './CreateWoUiStyles';

import { SafeAreaView } from 'react-native-safe-area-context';
import Search from '../../search/Search';
import { useFontSize } from '../../../../components/FontSizeContext';
import Strings from '../../../../utils/Strings';
import Colors from '../../../../utils/Colors';
import { Avatar } from 'react-native-paper';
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
import { getContactList } from '../../../../services/CreateWoService';
import { getImageUri } from '../workOrderUtils/WorkOrderUtils';
import AddIcon from '../../../../assets/Images/plus.svg';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import PhoneIcon from '../../../../assets/Images/phone.svg';
import { getSponsorCountry } from '../../../../services/LocalStorage';
import parsePhoneNumberFromString, { isValidPhoneNumber } from 'libphonenumber-js';
import { getCountryCodeFromName } from '../../../../utils/constants';
import { updateCustomerPrimaryContact, updateWoPrimaryContact } from '../../../../services/CustomerService';
import { updateCustomerContactId, updateWorkOrderContactId } from '../../../../sqlDatabase/LocalDbComponents/DbContactSave';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';

const CONTACT_USER = require('../../../../assets/Images/UserCircle.png');

const CustomerContacts = ({ route, navigation, CustomerContacts}) => {
  const { fontSize, iconSize } = useFontSize();

  const [searchQuery, setSearchQuery] = useState('');
  const [filteredData, setFilteredData] = useState([]);
  const [createContactModal, setCreateContactModal] = useState(false);
  const [customerAllContactsList, setcustomerAllContactsList] = useState([]);
  const [editContactModal, setEditContactModal] = useState(false);
  const [editData, setEditData] = useState();
  useEffect(() => {
  let sortedData = [];
  if (searchQuery.trim() === '') {
    sortedData = [...customerAllContactsList].sort((a, b) =>
      a?.name?.toLowerCase().localeCompare(b?.name?.toLowerCase()),
    );
  } else {
    const lowerQuery = searchQuery.toLowerCase();
    const filtered = customerAllContactsList.filter(item => {
      const nameMatch = item?.name?.toLowerCase().includes(lowerQuery);
      const phoneMatch = item?.telephone?.toLowerCase?.().includes(lowerQuery);
      const emailMatch = item?.email?.toLowerCase?.().includes(lowerQuery);
      return nameMatch || phoneMatch || emailMatch;
    });

    sortedData = [...filtered].sort((a, b) =>
      a?.name?.toLowerCase().localeCompare(b?.name?.toLowerCase())
    );
  }

  fetchFormattedPhone(sortedData);
}, [searchQuery, customerAllContactsList]);


const fetchFormattedPhone = async (contactList) => {
try {
  const sponsorCountry = await getSponsorCountry();

  const updatedContacts = await Promise.all(
    contactList.map(async (item) => {
    try {
      if (!item) {
        console.warn('Skipping invalid contact item:', item);
        return item; 
      }
      const parsedNumber = parsePhoneNumberFromString(
        item?.telephone,
        getCountryCodeFromName(sponsorCountry?.country) || 'US'
      );
      const formattedPhone =
        parsedNumber && isValidPhoneNumber(parsedNumber.number)
          ? parsedNumber.formatNational()
          : item?.telephone;

      return {
        ...item,
        formattedPhone,
      };
    } catch (error) {
      console.error('Error formatting phone number for item:', item, error);
      return item; 
    }
    })
  );

  setFilteredData(updatedContacts);
} catch (error) {
  console.error('Error fetching formatted phone numbers:', error);
}
};



  const getCustomerContactsList = React.useCallback(async () => {
    try {
      const res = await getContactList(route?.params?.customerIdforContact);
      const reverse = res.reverse();
      setcustomerAllContactsList(reverse);
    } catch (error) { }
  }, [route?.params?.customerIdforContact]);

  useEffect(() => {
    getCustomerContactsList();
  }, [getCustomerContactsList, createContactModal]);



  const setNewContact = (item) => {
  setcustomerAllContactsList((contactList) => {
    const index = contactList.findIndex(
      (contact) => contact.contact_id === item.contact_id
    );

    if (index !== -1) {
      // Update existing contact
      const updatedList = [...contactList];
      updatedList[index] = item;
      return updatedList;
    }
    // Add new contact
    return [item, ...contactList];
  });
};


  const handleContactPress = async (selectedItem) => {
    try {
      // update contact for the work order from workorder details
      if (route?.params?.newPrimaryContact != null) {
        const responseData = await updateWoPrimaryContact(route?.params?.woNo,selectedItem.contact_id);

        const dbResponse = await updateWorkOrderContactId(
          MathTruncHandler(route?.params?.woNo),
          MathTruncHandler(responseData?.data.contact_id)
        );
        route?.params?.newPrimaryContact(dbResponse);
      }

      // update contact for the work order from create workorder ui
      if (route?.params?.getContactFromStorage != null) {
        route?.params?.getContactFromStorage(selectedItem);
      }

      // update contact for the customer from customer edit screen
      if (route?.params?.handleCustPrimaryContact != null) {
        if (route?.params?.screen == 'custInfo') {
          const inputObj = {
            customer_id: selectedItem.customer_id,
            contact_id: selectedItem.contact_id,
          }
          await updateCustomerPrimaryContact(inputObj);
          await updateCustomerContactId(
            MathTruncHandler(selectedItem.customer_id),
            MathTruncHandler(selectedItem.contact_id),
          );
        }
        route?.params?.handleCustPrimaryContact(selectedItem);
      }
      navigation.goBack();
    } catch (error) {
      console.error('Error handling contact press:', error);
    }
  };

    const handleEditDetails = data => {
    setEditData(data);
  };


  const getAvatarInitials = (item) => {
  if (!item) return '';

  // Determine the display name
  const displayName = item?.name?.trim()
    ? item.name.trim()
    : `${item?.first_name ?? ''} ${item?.last_name ?? ''}`.trim();

  if (!displayName) return '';

  // Split name into parts
  const nameArray = displayName.toUpperCase().split(/\s+/);

  if (nameArray.length > 1) {
    // Take first letter of first two words
    return `${nameArray[0][0]}${nameArray[1][0]}`;
  } else {
    // Take first two letters of single word
    return nameArray[0].substring(0, 2);
  }
};


  const renderItem = ({ item }) => {
    const processedPicture = item?.picture
      ? getImageUri(item?.picture)
      : CONTACT_USER;
const makeDialNumber = (rawPhone, callingCode) => {
  if (!rawPhone) return null;

  const cleaned = rawPhone.replace(/\D/g, ""); // remove spaces, -, ()
  return `+${callingCode}${cleaned}`; // e.g., +18474432001
};

const dialNumberWithCountryCode = async (rawPhone) => {
  try {
    const sponsorCountry = await getSponsorCountry();
    const callingCode = sponsorCountry?.callingCode || "";

    if (!rawPhone) return;

    const cleaned = rawPhone.replace(/\D/g, "");
    const fullNumber = `+${callingCode}${cleaned}`;

    Linking.openURL(`tel:${fullNumber}`);
  } catch (error) {
    Linking.openURL(`tel:${rawPhone}`);
  }
};

    return (
      <TouchableOpacity
        onPress={() => !route.params.custinfoParam && handleContactPress(item)}
        disabled={!!route.params.custinfoParam}
        style={styles.iconView}>
        <View
          style={styles.mainView}>
          <View style={styles.mainSubView}>
            <View
              style={styles.contactView}>
              <View style={{ flexDirection: 'row' }}>
                <TouchableOpacity onPress={() => {
                  setEditContactModal(
                    !editContactModal,
                  );
                  handleEditDetails(item);
                }}>
                <View>
                  {item?.picture && item?.picture !== 'null' ?  (
                    <Image
                      source={{
                        uri: processedPicture,
                      }}
                      style={styles.contactUserPic(iconSize)}
                    />
                  ) : (
                    <View style={styles.avatarMainView}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{ height: 40, width: 40, justifyContent: 'center', alignItems: 'center' }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Avatar.Text
                                  size={30}
                                  label={getAvatarInitials(item)}
                                  style={styles.avatar}
                                  labelStyle={{
                                    color: Colors.black
                                  }}
                                />
                              </View>
                            </View>
                      </View>
                    </View>)}
                </View>
                </TouchableOpacity>
                <View style={{ marginLeft: 3}}>
                  <Text style={CreateWoUiStyles.contactMainText(fontSize)}>
                    {item?.name
                      ? item?.name
                      : `${item.first_name} ${item.last_name}`}
                  </Text>
                  {item?.telephone && (
                    <Text style={CreateWoUiStyles.contactSubText(fontSize)}>
                      {item?.formattedPhone}
                    </Text>
                  )}
                  {item?.email && (
                    <Text style={{fontSize:13,fontFamily:FontsFamily.SOFIAPRO,marginTop:2}}>
                      {item.email}
                    </Text>
                  )}
                </View>
              </View>
               
            </View>
            
            
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'center',
                marginTop:5,
                 alignItems: 'center',
              }}>

              <TouchableOpacity onPress={() => dialNumberWithCountryCode(item?.telephone)}>
                <PhoneIcon
                  width={iconSizeValue}
                  height={iconSizeValue}
                  style={{ marginRight: 12 }}
                />
              </TouchableOpacity>

              {/* <ChatIcon width={iconSizeValue} height={iconSizeValue} /> */}
            </View>
          </View>
          <View style={{ width: '90%',marginLeft:47 }}>
            {item?.note && (
              <Text style={{ fontSize: 13, fontFamily: FontsFamily.SOFIAPRO, marginTop: 2 }}>
                {item.note}
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const iconSizeValue = increaseIconSize(22, iconSize);
  const headericonSizeValue = increaseIconSize(28, iconSize);

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={styles.secondView}>
        <TouchableOpacity
          style={styles.iconView}
          onPress={() => {
            navigation.goBack();
          }}>
          <ArrowIcon width={headericonSizeValue} height={headericonSizeValue} />
        </TouchableOpacity>

        <View style={styles.addcust}>
          <Text style={styles.addcustText(fontSize)}>Contact List</Text>
        </View>

        <TouchableOpacity
          style={styles.iconView}
          onPress={() => {
            setCreateContactModal(!createContactModal);
          }}>
          <AddIcon width={headericonSizeValue} height={headericonSizeValue} />
        </TouchableOpacity>
      </View>

      <View style={styles.blueLine} />
      <View style={{ marginTop: 4 }}>
        <Search
          onChangeText={setSearchQuery}
          placeholder={Strings.SEARCHCONTACT}
          width={'98%'}
          height={SearchDimensions.HEIGHT}
          inputStyle={{ fontFamily: FontsFamily.SOFIAPROMEDIUM,paddingVertical:0 }}
          borderBottomWidth={4}
          borderWidth={1}
          borderBottomColor={Colors.gray4}
          borderColor={Colors.gray4}
          isIconVisible={true}
          iconColor={Colors.iconColor}
        />
      </View>
      <FlatList
        data={filteredData?.filter(item => item?.name || item?.first_name)}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        ListEmptyComponent={() => (
          <View
            style={styles.noContactsView}>
            <Text style={{ textAlign: 'center' }}>No Contacts found</Text>
          </View>
        )}
      />

      <CreateContactModal
         handleModalContact={() => {
            setCreateContactModal(false);
            setEditContactModal(false);
        }}
        handleModal={createContactModal || editContactModal}
        cidNo={route?.params?.customerIdforContact}
         setNewContact={setNewContact}
         editContactModal={editContactModal}
         editData={editData} 
         navigation={navigation}
         handlenewPrimaryContact={route?.params?.newPrimaryContact}
         woNo={route?.params?.woNo}
      />
      <View style={{ marginTop: 10 }}></View>
    </SafeAreaView>
  );
};

export default CustomerContacts;

const styles = StyleSheet.create({
  contactUserPic: iconSize => ({
    height: 30,
    width: 30,
    borderRadius: 20,
    marginRight: 8,
    marginTop:4
  }),
  secondView: {
    display: 'flex',
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingVertical: 4,
    paddingHorizontal: 5,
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

  blueLine: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 2,
  },
  noContactsView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  avatar: {
    backgroundColor: Colors.tochableColor,// customize color
    height: 30, width: 30
  },
  mainView: {
    flex: 1,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 4,
    marginTop: 7,
    width: '98%',
  },
  mainSubView: { flexDirection: 'row', paddingHorizontal: 3 },
  contactView: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  avatarMainView:{ height: 40, width: 40, justifyContent: 'center', alignItems: 'center' }
});
