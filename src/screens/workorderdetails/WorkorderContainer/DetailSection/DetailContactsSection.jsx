import React, { memo, useLayoutEffect, useEffect, useCallback, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
    Collapse,
    CollapseHeader,
    CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import PersonsIcon from '../../../../assets/Images/Persons.svg';
import AddIconSvg from '../../../../assets/Images/AddIcon.svg';
import useWorkOrderDetailsStore from '../WoDetailStore/useWorkOrderDetailsStore';
import { WoDetailsStyles } from '../../WoDetailsStyles';
import {theme} from '../../../../theme';
import { alignProps, equipmentDeleteProp, FlexProps, JustifyContentProps, SearchDimensions } from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { useFontSize } from '../../../../components/FontSizeContext';
import Navigation from '../../../../navigation/Navigation';
import { BOTTOM_TAB_NAVIGATION, ContactDisplayFields, notesTagsTypes, ORIGINALWOMASTERFIELDS, Varaitions, WINDOWWIDTH } from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';
import EmptyListView from '../../../../components/molecules/EmptyListView';

import ContactCard from '../../../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import ContactDeleteModal from '../../modals/ContactDeleteModal';
import ShowMessageModal from '../../../workflow/WorkFlowModals/ShowMessageModal';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { customerContactDelete, customerContactDeleteInLocalDb, refreshWorkOrderContacts } from '../../../../services/CustomerService';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { getContactList } from '../../../../services/CreateWoService';
import { scale } from '../../../../utils/Responsive';
import { TextInput } from 'react-native-paper';
import Search from '../../../workorder/search/Search';
import useInputFocusScroll from '../../../../Hooks/useInputFocusScroll';
import { getRolePermission } from '../../../../utils/rolePermissions';

const DetailContactsSection = memo(({sono, navigation, custNo, assignmentId, onInputFocus}) => {
const { containerRef: searchContainerRef, handleFocus } = useInputFocusScroll(onInputFocus);
  const { fontSize } = useFontSize();
  const canViewWoContacts = getRolePermission('workOrders.details.contacts.view');
  const canCreateWoContacts = getRolePermission('workOrders.details.contacts.create');
  const canEditWoContacts = getRolePermission('workOrders.details.contacts.edit');
  const canDeleteWoContacts = getRolePermission('workOrders.details.contacts.delete');
  const [additionalContacts, setAdditionalContacts] = useState([]);
  const iconSizeValue = 24;
  const [contactDeleteItem, setContactDeleteItem] = useState({});
  const [contactDeleteModal, setContactDeleteModal] = useState(false);
  const [contactDelete, setContactDelete] = useState(false);
  const [editContactModal, setEditContactModal] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const collapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
  const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);

  const contactsById = useWorkOrderListStore((state) => state.contactsById[state.assignments[assignmentId]?.contactId]) || {};
  const upsertContactById = useWorkOrderListStore((state) => state.upsertContactById);
  const deleteContactById = useWorkOrderListStore((state) => state.deleteContactById);
  const contactsSyncVersion = useWorkOrderListStore((state) => state.contactsSyncVersion);
  const [search, setSearch] = useState('');
  const [filteredContacts, setFilteredContacts] = useState([]);
  const addContactHandler = () => {
    if (!canCreateWoContacts) return;
    SubNavigation({
      to: 'CustomerContacts',
      navigation: navigation,
      customerIdforContact: custNo,
      params: {
        // getContactFromStorage,
        customerIdforContact: custNo,
        newPrimaryContact: handleNewPrimaryContact,
        woNo: sono
      },
    });
  }

  const handleNewPrimaryContact = useCallback(async (contactItem) => {
    if (contactItem?.success) {
      const primary = contactItem?.data || {};
      const fullName = primary?.name?.split(' ')
      upsertContactById({
        contact_id: primary?.contact_id,
        first_name: primary?.first_name || fullName[0],
        last_name: primary?.last_name || fullName[1],
        telephone: primary?.telephone,
        email: primary?.email,
        note: primary?.note,
        picture: primary?.picture,
        name: primary?.name,
      }, sono);
    }
  }, [contactsById]);

  const editContactHandler = () => {
    if (!canEditWoContacts) return;
    handleContactEdit(contactsById)
  }

  const deleteContactHandler = () => {
    if (!canDeleteWoContacts) return;
    itemToBeDeleted(contactsById, true)
  }

  const CONTACT_SIZE = { avatar: 30 };

  const itemToBeDeleted = (item, primaryContact) => {
    setContactDeleteItem({
      item: item,
      isPrimary: primaryContact,
    })
    openContactDeleteModal();
  };

  const handleContactEdit = (item) => {
    setEditContactModal(!editContactModal);
  };

  const openContactDeleteModal = () => {
    setContactDeleteModal(true);
  }

  const closeContactDeleteModal = () => {
    setContactDeleteModal(false);
    setContactDeleteItem({});
  }

  const closeShowMessageModalhandler = () => {
    setMessageModalVisible(false);
    setShowMessage('');
  }

  const handleDeleteCustomerContact = async () => {
    if (!canDeleteWoContacts) return;
    try {
      setContactDelete(true);
      const deleteResponse = await customerContactDelete(
        contactDeleteItem?.item?.customer_id,
        contactDeleteItem?.item?.contact_id,
      );
      if (!deleteResponse?.success) {
        setContactDeleteModal(false);
        setContactDelete(false);
        setShowMessage(deleteResponse?.reason || 'Failed to delete contact.');
        setMessageModalVisible(true);
        return;
      }
      await customerContactDeleteInLocalDb(
        contactDeleteItem?.item?.customer_id,
        contactDeleteItem?.item?.contact_id,
      );
      if (contactDeleteItem?.isPrimary) {
        deleteContactById(contactDeleteItem?.item?.contact_id, custNo);
      } else {
        setAdditionalContacts(prev =>
          prev?.filter(item => item.contact_id != contactDeleteItem?.item?.contact_id)
        );
      }
      setContactDelete(false);
      setContactDeleteModal(false);
    } catch (e) {
      console.warn(e)
    } finally {
      setContactDelete(false);
      setContactDeleteModal(false);
    }
  }

    useLayoutEffect(() => {
        handleAdditionalContactsData();
    }, [contactsById?.contact_id, contactsSyncVersion]);

  const isFirstFocusRef = useRef(true);
  const loadAdditionalContactsRef = useRef(null);
  useFocusEffect(
    useCallback(() => {
      if (isFirstFocusRef.current) {
        isFirstFocusRef.current = false;
        return;
      }
      loadAdditionalContactsRef.current?.();
    }, []),
  );

  useEffect(() => {
    refreshWorkOrderContacts(sono, custNo);
  }, [sono, custNo]);

  useEffect(() => {
    if (search.length > 0) {
      handleFocus();
    }
  }, [filteredContacts?.length]);

 const handleAdditionalContactsData = async () => {
  const contacts = await getContactList(custNo);

  const filtered = contacts?.filter(
    contact => contact?.contact_id != contactsById?.contact_id
  );

  const getName = main => (`${main?.first_name || ''} ${main?.last_name || ''}`).trim().toLowerCase() || (main?.name || '').toLowerCase();
  const sorted = (filtered || []).slice().sort((a, b) => getName(a).localeCompare(getName(b)));

  setAdditionalContacts(sorted);
  setFilteredContacts(sorted);
};
  loadAdditionalContactsRef.current = handleAdditionalContactsData;
  
const searchFilterFunction = (text) => {
  setSearch(text);

  if (text) {
    const newData = additionalContacts.filter(item => {
      const itemName = `${item?.first_name || ''} ${item?.last_name || ''} ${item?.name || ''} ${item?.telephone || ''} ${item?.email || ''} ${item?.note}`.toLowerCase();
      const searchText = text.toLowerCase();
      return itemName.includes(searchText);
    });

    setFilteredContacts(newData);
  } else {
    setFilteredContacts(additionalContacts);
  }
};

    if (!canViewWoContacts) {
      return null;
    }

    return (
      <>
        <Collapse
          key={`contacts-${collapseStates[Strings.WODETAILSCONTACTS]}`}
          isExpanded={!collapseStates[Strings.WODETAILSCONTACTS]}
          onToggle={() => toggleCollapse(Strings.WODETAILSCONTACTS)}>
          <CollapseHeader>
            <Pressable
              testID={work_order_test_ids.work_order_details_contacts_toggle}
              accessible={true}
              accessibilityLabel={work_order_test_ids.work_order_details_contacts_toggle}
              onPress={() => toggleCollapse(Strings.WODETAILSCONTACTS)}
              style={WoDetailsStyles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.iconTxtView}>
                    <Pressable
                      testID={work_order_test_ids.work_order_details_contacts_icon}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.work_order_details_contacts_icon}
                      onPress={addContactHandler}
                      style={WoDetailsStyles.mainSub}>
                    <PersonsIcon
                      height={iconSizeValue}
                      width={iconSizeValue}
                    />
                  </Pressable>

                  <View style={{ flexShrink: 1 }}>
                    <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                      {Strings.CONTACTS}
                    </Text>
                  </View>
                </View>

                {canCreateWoContacts && (
                <Pressable
                  testID={work_order_test_ids.work_order_details_add_contact}
                  accessible={true}
                  accessibilityLabel={work_order_test_ids.work_order_details_add_contact}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 5 }}
                  onPress={addContactHandler}
                  style={WoDetailsStyles.touchWrapper}>
                  <View style={WoDetailsStyles.eqptViewlatest}>
                    <AddIconSvg
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </View>
                </Pressable>
                )}
                {/* )} */}
              </View>
            </Pressable>
          </CollapseHeader>
          <CollapseBody>
            <Text style={WoDetailsStyles.subHeaderTextStyle(fontSize)}>
              Primary Contact:
            </Text>
            {contactsById && Object.keys(contactsById).length > 0 &&
              (ContactDisplayFields.some(key => contactsById?.[key]?.trim())) ? (
              <>
                <ContactCard
                  item={contactsById}
                  size={{ avatar: 30, icon: 22 }}
                  // communicationEnable={communicationEnable}
                  onPressEdit={editContactHandler}
                  onLongPressDelete={deleteContactHandler}
                  navigation={navigation}
                  disabled={false}
                />
              </>
            ) : (
              <EmptyListView message={Strings.NO_PRIMARY_CONTACT} />
            )}

            <Text style={[WoDetailsStyles.subHeaderTextStyle(fontSize), { marginTop: 5 }]}>
              {`Additional Contacts(${additionalContacts?.length})`}:
            </Text>
             {(additionalContacts?.length >= 5 || search.length !== 0) &&
              <View
  style={{ marginTop: 6 }}
  ref={searchContainerRef}
  onTouchStart={handleFocus}
>
        <Search
          onChangeText={text => searchFilterFunction(text)}
          placeholder={Strings.ContactsSearch}
          value={search}
          borderWidth={1}
          borderColor={Colors.gray4}
          elevation={5}
          width={SearchDimensions.WIDTH98}
          height={SearchDimensions.HEIGHT2}
          backgroundColor={Colors.white}
          inputStyle={styles.searchInputStyle}
          borderBottomWidth={4}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
          onFocus={handleFocus}
        />
      </View>
}
            {filteredContacts?.length > 0 ? (
             filteredContacts?.filter(item =>
  ContactDisplayFields.some(key => item?.[key]?.trim())
)
      .map(item => (
        <ContactCard
          key={item.contact_id}
          item={item}
          size={CONTACT_SIZE}
          onPressEdit={() => canEditWoContacts && handleContactEdit(item)}
          onLongPressDelete={() => canDeleteWoContacts && itemToBeDeleted(item, false)}
          navigation={navigation}
          disabled={!canEditWoContacts}
        />
      ))
            ) : (
              <EmptyListView message={Strings.NO_CONTACTS} />
            )}

          </CollapseBody>
        </Collapse>

        {contactDeleteModal && (<ContactDeleteModal
          isDeleteModal={contactDeleteModal}
          closeModal={closeContactDeleteModal}
          handleDeleteItem={handleDeleteCustomerContact}
          deleteText={Strings.CONTACT_DELETE_QUESTION}
          deleteProgress={contactDelete}
          deleteButtonText={Strings.DELETE}
          deleteProgressButtonText={Strings.DELETING}
        />)}
        {messageModalVisible && (<ShowMessageModal
          handleMessageModal={closeShowMessageModalhandler}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />)}
      </>
    );
});

export default DetailContactsSection;

const styles = StyleSheet.create({
  // No fixed height or Android font padding, so the text centres in the box.
  searchInputStyle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },

    customerDetails: iconSize => ({
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignItems: alignProps.ITEMSCENTER,
        // marginLeft: 8,
        paddingHorizontal: scale(2),
        resizeMode: 'contain',
    }),
    noContactsView: {}
});