import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Pressable,
  Alert,
  Modal,
} from 'react-native';
import Search from '../../search/Search';
import { useFontSize } from '../../../../components/FontSizeContext';
import Strings from '../../../../utils/Strings';
import EmptyListView from '../../../../components/molecules/EmptyListView';
import Colors from '../../../../utils/Colors';
import {theme, useThemeColors} from '../../../../theme';
import {
  FlexProps,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
} from '../../../../utils/Values';
import CreateContactModal from './CreateContactModal';
import { canPickAsWorkOrderContact, getContactList, saveLocalContactList, toContactIds } from '../../../../services/CreateWoService';
import AddIcon from '../../../../assets/Images/plus.svg';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import { getSponsorCountry} from '../../../../services/LocalStorage';
import parsePhoneNumberFromString from 'libphonenumber-js';
import { toNationalDisplay } from '../../../../utils/phoneFormat';
import { ContactDisplayFields, getCountryCodeFromName } from '../../../../utils/constants';
import { getEquipmentsAndCustomersOnSearch, getExactContactItemFromSearch, updateCustomerPrimaryContact, updateWoPrimaryContact } from '../../../../services/CustomerService';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { updateCustomerContactId, updateWorkOrderContactId } from '../../../../sqlDatabase/LocalDbComponents/DbContactSave';
import { MathTruncHandler, MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import ContactCard from './CustomCreateUIComponents/ContactCard';
import { ActivityIndicator } from 'react-native-paper';
import { scale } from '../../../../utils/Responsive';
import NetInfo from '@react-native-community/netinfo';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { useNodeText } from '../../../../Hooks/usePageNames';
import { getCustDeatils } from '../../../../sqlDatabase/LocalDbComponents/DbCustomer';
import insertOrReplaceBulkObjects from '../../../../sqlDatabase/DownloadWoData';
import { useLoginDetailsStore } from '../../../../store/globalStore';

const SEARCH_DEBOUNCE_DELAY = 1100;

const CustomerContacts = ({ route, navigation, CustomerContacts}) => {
  const { fontSize } = useFontSize();
  const themeColors = useThemeColors();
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
  // Title follows the sponsor's name for the same contacts node, else "Contact List".
  const nt = useNodeText();
  const contactListTitle = nt(
    isCustomerContactsFlow ? 'customers.details.contacts' : 'workOrders.details.contacts',
    'Contact List',
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [filteredData, setFilteredData] = useState([]);
  const [createContactModal, setCreateContactModal] = useState(false);
  const [customerAllContactsList, setcustomerAllContactsList] = useState([]);
  const allContactsRef = useRef([]);
  allContactsRef.current = customerAllContactsList;
  const [editContactModal, setEditContactModal] = useState(false);
  const [editData, setEditData] = useState();
  const [primaryContactLoading, setPrimaryContactLoading] = useState(false);
  const [resolvingApiContact, setResolvingApiContact] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const isConnected = useIsConnected();
  const searchDebounceRef = useRef(null);
  const erpSearch = useLoginDetailsStore(state => state.erp_search);

  const onlyWorkOrderContacts = !!route?.params?.onlyWorkOrderContacts;

  const filterContacts = (list, query) => {
    if (!query) {
      return [...list].sort((a, b) =>
        a?.name?.toLowerCase().localeCompare(b?.name?.toLowerCase()),
      );
    }
    const lowerQuery = query.toLowerCase();
    const filtered = list.filter(item => {
      const nameMatch = item?.name?.toLowerCase().includes(lowerQuery);
      const phoneMatch = item?.telephone?.toLowerCase?.().includes(lowerQuery);
      const emailMatch = item?.email?.toLowerCase?.().includes(lowerQuery);
      return nameMatch || phoneMatch || emailMatch;
    });

    return [...filtered].sort((a, b) =>
      a?.name?.toLowerCase().localeCompare(b?.name?.toLowerCase()),
    );
  };

  const searchContactsOnline = async text => {
    try {
      setIsSearching(true);
      const custDetails = await getCustDeatils(route?.params?.customerIdforContact);
      if (!custDetails?.interface_number) {
        Alert.alert('Interface number not exists');
        fetchFormattedPhone(filterContacts(customerAllContactsList, text));
        return;
      }
      const res = await getEquipmentsAndCustomersOnSearch(
        text,
        custDetails?.interface_number,
        'contact',
      );
      fetchFormattedPhone(
        res?.data?.contacts?.length > 0
          ? res.data.contacts
          : filterContacts(customerAllContactsList, text),
      );
    } catch (error) {
      fetchFormattedPhone(filterContacts(customerAllContactsList, text));
    } finally {
      setIsSearching(false);
    }
  };

  const searchFilterFunction = text => {
    setSearchQuery(text);

    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

    if (!text || !isConnected || !erpSearch || onlyWorkOrderContacts) {
      fetchFormattedPhone(filterContacts(customerAllContactsList, text));
      return;
    }

    searchDebounceRef.current = setTimeout(() => {
      searchContactsOnline(text);
    }, SEARCH_DEBOUNCE_DELAY);
  };

  const searchSubmitFunction = () => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

    if (!searchQuery || !isConnected || !erpSearch || onlyWorkOrderContacts) {
      fetchFormattedPhone(filterContacts(customerAllContactsList, searchQuery));
      return;
    }

    searchContactsOnline(searchQuery);
  };

const fetchFormattedPhone = async (contactList) => {
  if (!Array.isArray(contactList)) return;

  try {
    // Resolved once, not per contact.
    const sponsorCountry = await getSponsorCountry();
    const region = getCountryCodeFromName(sponsorCountry?.country);

    setFilteredData(
      contactList.map(item => {
        const telephone = item?.telephone;
        // A missing/blank number is normal, and parsePhoneNumberFromString
        // throws a TypeError on anything that isn't a string.
        if (typeof telephone !== 'string' || !telephone.trim()) return item;

        const parsedNumber = parsePhoneNumberFromString(telephone, region);
        return {
          ...item,
          formattedPhone: parsedNumber?.isValid()
            ? toNationalDisplay(parsedNumber)
            : telephone,
        };
      }),
    );
  } catch (error) {
    // Show the contacts unformatted rather than leaving the list stale.
    console.error('Error formatting contact phone numbers:', error);
    setFilteredData(contactList);
  }
};

  const getCustomerContactsList = React.useCallback(async () => {
    try {
      const allContacts = await getContactList(route?.params?.customerIdforContact);
      // OLD: flagged contacts only, so a contact created on the phone never showed:
      // const res = onlyWorkOrderContacts ? allContacts.filter(isWorkOrderContact) : allContacts;
      const res = onlyWorkOrderContacts ? allContacts.filter(canPickAsWorkOrderContact) : allContacts;
      const storeContactsById = useWorkOrderListStore.getState().contactsById;
      const merged = res.map(contact => {
        const storeContact = storeContactsById[contact.contact_id];
        return {
          ...contact,
          picture: storeContact?.picture || contact.picture,
        };
      });
      const reversed = merged.reverse();
      setcustomerAllContactsList(reversed);
      fetchFormattedPhone(filterContacts(reversed, ''));
    } catch (error) { }
  }, [route?.params?.customerIdforContact, onlyWorkOrderContacts]);

  useEffect(() => {
    getCustomerContactsList();
  }, [getCustomerContactsList, createContactModal]);

  const setNewContact = (item) => {
  const latestList = allContactsRef.current;
  const index = latestList.findIndex(
    (contact) => String(contact.contact_id) === String(item.contact_id)
  );
  const existingContact = index !== -1 ? latestList[index] : {};
  const savedContact = {
    ...existingContact,
    ...item,
    name: item?.name || `${item?.first_name || ''} ${item?.last_name || ''}`.trim(),
    picture: item?.picture || existingContact?.picture,
  };
  const updatedList = index !== -1
    ? latestList.map((contact, i) => (i === index ? savedContact : contact))
    : [savedContact, ...latestList];
  allContactsRef.current = updatedList;
  setcustomerAllContactsList(updatedList);
  fetchFormattedPhone(filterContacts(updatedList, searchQuery));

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

  const isContactFromApiSearch = contactItem => !contactItem?.contact_id;

  const resolveContactFromApiSearch = async contactItem => {
    if (!isContactFromApiSearch(contactItem)) return contactItem;

    const entireContactObject = await getExactContactItemFromSearch(contactItem);
    await insertOrReplaceBulkObjects({
      objects: entireContactObject,
      tableName: 'contact',
    });
    return entireContactObject;
  };

  const handleContactPress = async (selectedItem) => {
    const isFromApiSearch = isContactFromApiSearch(selectedItem);
    try {
      if (isFromApiSearch) setResolvingApiContact(true);
      selectedItem = await resolveContactFromApiSearch(selectedItem);
      const isConnected = await NetInfo.fetch().then(state => state.isConnected);
      setPrimaryContactLoading(true);
      setEditContactModal(false);
      setCreateContactModal(false);
      // update contact for the work order from workorder details
      if (route?.params?.newPrimaryContact != null) {
        const woContactList = toContactIds([selectedItem]);
        const responseData = await updateWoPrimaryContact(
          route?.params?.woNo,
          selectedItem.contact_id,
          isConnected,
          woContactList,
        );
        await saveLocalContactList(woContactList, null, MathTruncStringHandler(route?.params?.woNo));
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
    } finally {
      if (isFromApiSearch) setResolvingApiContact(false);
    }
  };

    const handleEditDetails = data => {
    setEditData(data);
  };

 

  const handleContactImagePress = async (item) => {
    if (!canEditContact) return;
    item = await resolveContactFromApiSearch(item);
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

  const headericonSizeValue = 28;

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
          <Text
            style={styles.addcustText(fontSize)}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            {contactListTitle}
          </Text>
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
          onChangeText={searchFilterFunction}
          onSubmitEditing={searchSubmitFunction}
          value={searchQuery}
          placeholder={Strings.SEARCHCONTACT}
          width={'98%'}
          height={SearchDimensions.HEIGHT2}
          inputStyle={styles.searchInputStyle}
          borderBottomWidth={4}
          borderWidth={1}
          borderBottomColor={Colors.gray4}
          borderColor={Colors.gray4}
          isIconVisible={true}
          iconColor={themeColors.bodyText}
        />
      </View>
      <FlatList
        data={filteredData?.filter(item => ContactDisplayFields.some(key => item?.[key]?.trim()))}
        renderItem={renderItem}
        keyExtractor={(item, index) => String(item?.contact_id ?? item?.uuid_id ?? index)}
        pointerEvents={isSearching ? 'none' : 'auto'}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={() => (
          <EmptyListView message={Strings.NO_CONTACTS_FOUND} />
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

      <Modal transparent visible={resolvingApiContact} animationType="fade">
      </Modal>
    </View>
  );
};

export default CustomerContacts;

const styles = StyleSheet.create({
  // No fixed height or Android font padding, so the text centres in the box.
  searchInputStyle: {
    fontFamily: theme.fontFamily.medium,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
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
    flexShrink: 1,
    marginTop: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  addcustText: fontSize => ({
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.bold,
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
  transparentOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
});
