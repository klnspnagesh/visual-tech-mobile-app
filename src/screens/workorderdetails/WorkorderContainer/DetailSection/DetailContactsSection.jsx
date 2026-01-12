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
import { mapsNavigation } from '../../../../config/Environment';
import Workorderstyles from '../../../workorder/workorder/WorkorderStyles';
import { WorkOrderTestIds } from '../../../../utils/AutomationTestId';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { deleteWoAssignment } from '../../../../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import ContactCard from '../../../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import ContactDeleteModal from '../../modals/ContactDeleteModal';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';

const DetailContactsSection = memo((sono, navigation, custNo) => {
    const { fontSize, iconSize } = useFontSize();
    const {
            serviceOrderNotes,
            setServiceOrderNotes,
            woDetails,
            setWoDetails,
            WoData,
            setWoData,
            WoTechinicians,
            setWoTechinicians,
            workOrderList,
            setWorkOrderList,
            getFlagForTabRender,
            resetFlagForTabRender,
            additionalFieldsRes,
            setAdditionalFieldsRes,
            // contactDisplayObj,
            setcontactDisplayObj,
            statusData,
            additionalContacts,
            setAdditionalContacts,
            woScheduledDate,
            setwoScheduledDate,
            workodrDetailsTags,
            setworkodrDetailsTags,
            selectedItem,
            setSelectedItem,
            showHideFields,
            setShowHideFields
          } = useTabData();
    const iconSizeValue = increaseIconSize(20, iconSize);
    const [contactDeleteItem, setContactDeleteItem] = useState({});
    const [contactDeleteModal, setContactDeleteModal] = useState(false);
    const [contactDelete, setContactDelete] = useState(false);
    const [editContactModal, setEditContactModal] = useState(false);
    const [editContactData, setEditContactData] = useState({});
    const [messageModalVisible, setMessageModalVisible] = useState(false);
    const [showMessage, setShowMessage] = useState('');
    // const workOrder = useWorkOrderDetailsStore(state => state.workOrder);
    const collapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
    const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);
    // const additionalContacts = useWorkOrderDetailsStore(state => state.additionalContacts);
    // const woScheduledDate = useWorkOrderDetailsStore(state => state.woScheduledDate);
    // const woTechnicians = useWorkOrderDetailsStore(state => state.woTechnicians);
    // const setWoTechnicians = useWorkOrderDetailsStore(state => state.setWoTechnicians);
    // const woDetails = workOrder?.WorkOrderDetails || {};
    const contactDisplayObj = woDetails?.contact || {};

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
            setcontactDisplayObj(prev => ({
                ...prev,
                contact_id: primary?.contact_id,
                first_name: primary?.first_name || fullName[0],
                last_name: primary?.last_name || fullName[1],
                telephone: primary?.telephone,
                email: primary?.email,
                note: primary?.note,
                picture: primary?.picture,
                name: primary?.name,
            }));
        }
    }, [contactDisplayObj]);

    const editContactHandler = () => {
        handleContactEdit(contactDisplayObj)
    }

    const deleteContactHandler = () => {
        itemToBeDeleted(contactDisplayObj, true)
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
            setcontactDisplayObj({});
        } else {
            setAdditionalContacts(prev =>
                prev?.filter(item => item.contact_id != contactDeleteItem?.item?.contact_id)
            );
        }
        setContactDelete(true);
        setContactDeleteModal(false);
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
            
                                <TouchableOpacity
                                  onPress={addContactHandler}>
                                  <View style={WoDetailsStyles.eqptViewlatest}>
                                    <Icon
                                      name={Strings.ADDPLUS}
                                      size={increaseIconSize(IconSizes.LARGE, iconSize)}
                                      color={Colors.shadow}
                                      style={WoDetailsStyles.iconView}
                                    />
                                  </View>
                                </TouchableOpacity>
                              {/* )} */}
                            </View>
                          </Pressable>
                        </CollapseHeader>
                          <CollapseBody>
                            <Text style={WoDetailsStyles.subHeaderTextStyle(fontSize)}>
                              Primary Contact:
                            </Text>
                            {contactDisplayObj && Object.keys(contactDisplayObj).length > 0 &&
                            (ContactDisplayFields.some(key => contactDisplayObj?.[key]?.trim())) ? (
                              <View style={{paddingHorizontal: 4}}>
                              <ContactCard
                                item={contactDisplayObj}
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
                deleteText={'Are you sure you want to delete the contact?'}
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