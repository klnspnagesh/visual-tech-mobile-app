import React, { memo, useLayoutEffect, useRef, useCallback, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import {
    Collapse,
    CollapseHeader,
    CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import PersonsIcon from '../../../../assets/Images/Persons.svg';
import useWorkOrderDetailsStore from '../WoDetailStore/useWorkOrderDetailsStore';
import { WoDetailsStyles } from '../../WoDetailsStyles';
import { alignProps, equipmentDeleteProp, FlexProps, IconSizes, increaseIconSize, JustifyContentProps } from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { useFontSize } from '../../../../components/FontSizeContext';
import Navigation from '../../../../navigation/Navigation';
import { BOTTOM_TAB_NAVIGATION, ContactDisplayFields, notesTagsTypes, ORIGINALWOMASTERFIELDS, Varaitions, WINDOWWIDTH } from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';

import ContactCard from '../../../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import ContactDeleteModal from '../../modals/ContactDeleteModal';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { customerContactDelete, customerContactDeleteInLocalDb } from '../../../../services/CustomerService';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import { getContactList } from '../../../../services/CreateWoService';

const DetailContactsSection = memo(({sono, navigation, custNo, assignmentId}) => {
    const { fontSize, iconSize } = useFontSize();
    const {
            // woDetails,
            // contactDisplayObj,
            setcontactDisplayObj,
            // additionalContacts,
            // setAdditionalContacts,
          } = useTabData();
    const [additionalContacts, setAdditionalContacts] = useState([]);
    const iconSizeValue = increaseIconSize(20, iconSize);
    const [contactDeleteItem, setContactDeleteItem] = useState({});
    const [contactDeleteModal, setContactDeleteModal] = useState(false);
    const [contactDelete, setContactDelete] = useState(false);
    const [editContactModal, setEditContactModal] = useState(false);
    const [editContactData, setEditContactData] = useState({});
    const [messageModalVisible, setMessageModalVisible] = useState(false);
    const [showMessage, setShowMessage] = useState('');
    const collapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
    const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);

    const contactsById = useWorkOrderListStore((state) => state.contactsById[state.assignments[assignmentId]?.contactId]) || {};
    const upsertContactById = useWorkOrderListStore((state) => state.upsertContactById);
    const deleteContactById = useWorkOrderListStore((state) => state.deleteContactById);

    const addContactHandler = () => {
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
        handleContactEdit(contactsById)
    }

    const deleteContactHandler = () => {
        itemToBeDeleted(contactsById, true)
    }



    const CONTACT_SIZE = { avatar: 30 };

    const RenderContactItem = React.memo(({ item }) => {
        const handleEdit = () => handleContactEdit(item);
        const handleDelete = () => itemToBeDeleted(item, false);

        return (
            <View style={{ paddingHorizontal: 4 }}>
                <ContactCard
                    item={item}
                    size={CONTACT_SIZE} // memoized constant
                    // communicationEnable={communicationEnable}
                    onPressEdit={handleEdit}
                    onLongPressDelete={handleDelete}
                    navigation={navigation}
                    disabled={false}
                />
            </View>
        );
    });


    const itemToBeDeleted = (item, primaryContact) => {
        setContactDeleteItem({
            item: item,
            isPrimary: primaryContact,
        })
        openContactDeleteModal();
    };

    const handleContactEdit = (item) => {
        setEditContactModal(!editContactModal);
        setEditContactData(item);
    };

    const openContactDeleteModal = () => {
        setContactDeleteModal(true);
    }

    const closeContactDeleteModal = () => {
        setContactDeleteModal(false);
        setContactDeleteItem({});
    }

    const handleDeleteCustomerContact = async () => {
        setContactDelete(true);
        const deleteResponse = await customerContactDelete(
            contactDeleteItem?.item?.customer_id,
            contactDeleteItem?.item?.contact_id,
        );
                if (!deleteResponse?.success) {
            setContactDeleteModal(false);
            setContactDelete(true);
            setMessageModalVisible(true);
            setShowMessage(deleteResponse?.reason);
            return;
        }
        await customerContactDeleteInLocalDb(
            contactDeleteItem?.item?.customer_id,
            contactDeleteItem?.item?.contact_id,
        );
        if (contactDeleteItem?.isPrimary) {
            deleteContactById(contactDeleteItem?.item?.contact_id, sono);
        } else {
            setAdditionalContacts(prev =>
                prev?.filter(item => item.contact_id != contactDeleteItem?.item?.contact_id)
            );
        }
        setContactDelete(true);
        setContactDeleteModal(false);
    }

    useLayoutEffect(() => {
        handleAdditionalContactsData();
    }, [contactsById?.contact_id]);

      const handleAdditionalContactsData = async () => {
            const contacts = await getContactList(custNo);
            setAdditionalContacts(
             contacts?.filter(contact => contact?.contact_id != contactsById?.contact_id)
            ) 
      }
    

    return (
        <>
                  <Collapse
                isExpanded={!collapseStates.contacts}
                onToggle={() => toggleCollapse('contacts')}>
            <CollapseHeader>
              <Pressable
                            onPress={() => toggleCollapse('contacts')}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <View style={styles.customerDetails(iconSize)}>
                      <PersonsIcon
                        height={iconSizeValue}
                        width={iconSizeValue}
                      />
                    </View>

                    <View>
                      <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                        {Strings.CONTACTS}
                      </Text>
                    </View>
                  </View>

                    <Pressable
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 5 }}
                      onPress={addContactHandler}>
                      <View style={WoDetailsStyles.eqptViewlatest}>
                        <Icon
                          name={Strings.ADDPLUS}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          color={Colors.shadow}
                          style={WoDetailsStyles.iconView}
                        />
                      </View>
                    </Pressable>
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
                  <View style={{paddingHorizontal: 4}}>
                  <ContactCard
                    item={contactsById}
                    size={{avatar: 30,icon: 22}}
                    // communicationEnable={communicationEnable}
                    onPressEdit={editContactHandler}
                    onLongPressDelete={deleteContactHandler}
                    navigation={navigation}
                    disabled={false}
                  />
                  </View>
                ) : (
                  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: 'black' }}>
                      No primary contact available 
                    </Text>
                  </View>
                )}

                <Text style={[WoDetailsStyles.subHeaderTextStyle(fontSize),{marginTop: 5}]}>
                  {`Additional Contacts(${additionalContacts?.length})`}:
                </Text>
                {additionalContacts?.length > 0 ? (
                  additionalContacts?.filter(item =>
                    ContactDisplayFields.some(key => item?.[key]?.trim()))
                .slice(0, 3)
                .map(item => (
                    <RenderContactItem 
                    key={item.contact_id}
                      item={item}
                    />
                ))
            ) : (
              <View style={styles.noContactsView}>
                <Text style={{ textAlign: 'center' }}>No Contacts found</Text>
              </View>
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
        </>
    );
});

export default DetailContactsSection;

const styles = StyleSheet.create({

    customerDetails: iconSize => ({
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignItems: alignProps.ITEMSCENTER,
        marginLeft: 8,
        resizeMode: 'contain',
    }),
    noContactsView: {}
});