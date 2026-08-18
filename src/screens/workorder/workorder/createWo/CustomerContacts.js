import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Pressable,
} from 'react-native';
import Search from '../../search/Search';
import { useFontSize } from '../../../../components/FontSizeContext';
import Strings from '../../../../utils/Strings';
import Colors from '../../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import CreateContactModal from './CreateContactModal';
import { getContactList } from '../../../../services/CreateWoService';
import AddIcon from '../../../../assets/Images/plus.svg';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import { getSponsorCountry} from '../../../../services/LocalStorage';
import parsePhoneNumberFromString, { isValidPhoneNumber } from 'libphonenumber-js';
import { ContactDisplayFields, getCountryCodeFromName } from '../../../../utils/constants';
import { updateCustomerPrimaryContact, updateWoPrimaryContact } from '../../../../services/CustomerService';
import { updateCustomerContactId, updateWorkOrderContactId } from '../../../../sqlDatabase/LocalDbComponents/DbContactSave';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import ContactCard from './CustomCreateUIComponents/ContactCard';
import { ActivityIndicator } from 'react-native-paper';
import { scale } from '../../../../utils/Responsive';
import NetInfo from '@react-native-community/netinfo';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { getRolePermission } from '../../../../utils/rolePermissions';

const CustomerContacts = ({ route, navigation, CustomerContacts}) => {
  const { fontSize, iconSize } = useFontSize();
  // Reached from Customer Info / Customer Edit when handleCustPrimaryContact is passed;
  // reached from the Work Order create/details flow otherwise - branch to the matching
  // permission tree either way.
  const isCustomerContactsFlow = !!route?.params?.handleCustPrimaryContact;
  const canCreateContact = isCustomerContactsFlow
    ? getRolePermission('customers.details.contacts.create')
    : getRolePermission('workOrders.details.contacts.create');
  const canEditContact = isCustomerContactsFlow
    ? getRolePermission('customers.details.contacts.edit')
    : getRolePermission('workOrders.details.contacts.edit');

  const [searchQuery, setSearchQuery] = useState('');
  const [filteredData, setFilteredData] = useState([]);
  const [createContactModal, setCreateContactModal] = useState(false);
  const [customerAllContactsList, setcustomerAllContactsList] = useState([]);
  const [editContactModal, setEditContactModal] = useState(false);
  const [editData, setEditData] = useState();
  const [primaryContactLoading, setPrimaryContactLoading] = useState(false);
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
      const storeContactsById = useWorkOrderListStore.getState().contactsById;
      const merged = res.map(contact => {
        const storeContact = storeContactsById[contact.contact_id];
        return {
          ...contact,
          picture: storeContact?.picture || contact.picture,
        };
      });
      setcustomerAllContactsList(merged.reverse());
    } catch (error) { }
  }, [route?.params?.customerIdforContact]);

  useEffect(() => {
    getCustomerContactsList();
  }, [getCustomerContactsList, createContactModal]);



  const setNewContact = (item) => {
  setcustomerAllContactsList((contactList) => {
    const index = contactList.findIndex(
      (contact) => String(contact.contact_id) === String(item.contact_id)
    );

    if (index !== -1) {
      const updatedList = [...contactList];
      updatedList[index] = item;
      return updatedList;
    }
    return [item, ...contactList];
  });

  const primaryContactId = route?.params?.primaryContactId;
  const onPrimaryContactUpdated = route?.params?.onPrimaryContactUpdated;
  if (
    primaryContactId &&
    onPrimaryContactUpdated &&
    String(item.contact_id) === String(primaryContactId)
  ) {
    onPrimaryContactUpdated(item);
  }
};


  const handleContactPress = async (selectedItem) => {
    console.log(selectedItem,'selectedItem')
    try {
      const isConnected = await NetInfo.fetch().then(state => state.isConnected);
      setPrimaryContactLoading(true);
      setEditContactModal(false);
      setCreateContactModal(false);
      // update contact for the work order from workorder details
      if (route?.params?.newPrimaryContact != null) {
        const responseData = await updateWoPrimaryContact(route?.params?.woNo, selectedItem.contact_id, isConnected);
        const dbResponse = await updateWorkOrderContactId(
          MathTruncStringHandler(route?.params?.woNo),
          MathTruncStringHandler(responseData?.data?.contact_id || selectedItem.contact_id)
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
          await updateCustomerPrimaryContact(inputObj, isConnected);
          await updateCustomerContactId(
            MathTruncHandler(selectedItem.customer_id),
            MathTruncHandler(selectedItem.contact_id),
          );
        }
        route?.params?.handleCustPrimaryContact(selectedItem);
      }
      setPrimaryContactLoading(false);
      navigation.goBack();
    } catch (error) {
      console.error('Error handling contact press:', error);
    }
  };

    const handleEditDetails = data => {
    setEditData(data);
  };


 

  const handleContactImagePress = (item) => {
    if (!canEditContact) return;
    setEditContactModal(
      !editContactModal,
    );
    handleEditDetails(item);
  };

  const renderItem = ({ item }) => {
    return (
        <ContactCard
          item={item}
          size={{ avatar: 30, icon: 22, }}
          onPressEdit={() => canEditContact && handleContactPress(item)}
          onContactImagePress={() => handleContactImagePress(item)}
          navigation={navigation}
          disabled={!canEditContact}
        />
    );
  };


  const headericonSizeValue = increaseIconSize(28, iconSize);

  return (
    <View style={{ flex: 1,backgroundColor:'white' }}>
      <View style={styles.secondView}>
        <Pressable
          testID={work_order_test_ids.customer_contacts_back}
          accessible={true}
          accessibilityLabel={work_order_test_ids.customer_contacts_back}
          style={styles.iconView}
             hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          onPress={() => {
            navigation.goBack();
          }}>
          <ArrowIcon width={headericonSizeValue} height={headericonSizeValue} />
        </Pressable>

        <View style={styles.addcust}>
          <Text style={styles.addcustText(fontSize)}>Contact List</Text>
        </View>

        {primaryContactLoading ?
        (
          <View style={styles.preogressIndicator}>
          <ActivityIndicator size="small" color={Colors.blue7} />
          </View>
        )
        : canCreateContact ? (
          <Pressable
            testID={work_order_test_ids.customer_contacts_add}
            accessible={true}
            accessibilityLabel={work_order_test_ids.customer_contacts_add}
            hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
            style={styles.iconView}
            onPress={() => {
              setCreateContactModal(!createContactModal);
            }}>
            <AddIcon width={headericonSizeValue} height={headericonSizeValue} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.blueLine} />
      <View style={{ marginTop: scale(4) }}>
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
        data={filteredData?.filter(item => ContactDisplayFields.some(key => item?.[key]?.trim()))}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        ListEmptyComponent={() => (
          <View
            style={styles.noContactsView}>
            <Text style={{ textAlign: 'center' }}>No Contacts found</Text>
          </View>
        )}
      />

    { (createContactModal || editContactModal) && <CreateContactModal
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
         handlenewPrimaryContact={createContactModal ? route?.params?.newPrimaryContact : null}
         woNo={route?.params?.woNo}
         setPrimaryContact={createContactModal ? handleContactPress : null}
         isCustomerFlow={isCustomerContactsFlow}
      />}
      <View style={{ marginTop: 10 }}></View>
    </View>
  );
};

export default CustomerContacts;

const styles = StyleSheet.create({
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
  preogressIndicator: {
    width: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
