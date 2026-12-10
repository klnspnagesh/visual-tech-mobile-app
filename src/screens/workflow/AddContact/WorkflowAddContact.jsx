import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, FlatList, ScrollView, Pressable, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import parsePhoneNumberFromString from 'libphonenumber-js';
import { toNationalDisplay } from '../../../utils/phoneFormat';
import Search from '../../workorder/search/Search';
import ContactCard from '../../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import CreateContactModal from '../../workorder/workorder/createWo/CreateContactModal';
import EmptyListView from '../../../components/molecules/EmptyListView';
import { ScaleLimit, HEADER_SCALE_LIMIT } from '../../../theme/ScaleLimit';
import { theme, useThemeColors } from '../../../theme';
import Colors from '../../../utils/Colors';
import Strings from '../../../utils/Strings';
import { ContactDisplayFields, getCountryCodeFromName } from '../../../utils/constants';
import { workflows_test_ids } from '../../../utils/AutomationTestId';
import { getRolePermission } from '../../../utils/rolePermissions';
import { getContactList } from '../../../services/CreateWoService';
import { getSponsorCountry } from '../../../services/LocalStorage';
import { getCustomerIdByWOId } from '../../../sqlDatabase/LocalDbComponents/DbCustomer';
import useWorkflowDataStore from '../WorkflowStore/stores/WorkflowDataStore';
import { attachContactToStep, detachContactFromStep } from '../components/utils/workflowContactUtils';
import { scale } from '../../../utils/Responsive';
import BackIcon from '../../../assets/Images/arrow.svg';
import UserPlusIcon from '../../../assets/Images/UserPlus.svg';

const HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 };
const CARD_SIZE = { avatar: 30, icon: 22 };
const EMPTY_CONTACTS = [];

const getContactName = contact =>
  contact?.name?.trim() ||
  `${contact?.first_name ?? ''} ${contact?.last_name ?? ''}`.trim();

const contactKey = contact => String(contact?.contact_id ?? contact?.uuid_id ?? '');

// Opened from the "Add Contact" button of a Create Contact workflow step.
// Tapping a card in Contacts list ties it to the step and goes back; the trash
// icon on an Added Contacts card unties it. The header's add icon opens
// CreateContactModal; the contact it saves is tied to the step the same way.
const WorkflowAddContact = ({ navigation, route }) => {
  const themeColors = useThemeColors();
  const sono = route?.params?.sono;
  const woWfId = route?.params?.work_order_workflow_id;
  const workorderStepId = route?.params?.workorder_step_id;
  const assignmentId = route?.params?.assignmentId;
  const canAddContact = getRolePermission('workOrders.details.contacts.create');

  const addedContacts = useWorkflowDataStore(
    state => state.stepsById[workorderStepId]?.contacts || EMPTY_CONTACTS,
  );
  const [allContacts, setAllContacts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [customerId, setCustomerId] = useState(null);
  const [createContactVisible, setCreateContactVisible] = useState(false);
  // The ref blocks a second tap straight away; the state drives the header loader.
  const attachingRef = useRef(false);
  const [attaching, setAttaching] = useState(false);

  useEffect(() => {
    if (!sono) return;
    let cancelled = false;
    (async () => {
      try {
        const woCustomerId = await getCustomerIdByWOId(sono);
        if (!woCustomerId) return;
        if (!cancelled) setCustomerId(woCustomerId);
        const contacts = await getContactList(woCustomerId);
        const sponsorCountry = await getSponsorCountry();
        const region = getCountryCodeFromName(sponsorCountry?.country);
        const formatted = (contacts || [])
          .filter(contact => ContactDisplayFields.some(key => contact?.[key]?.trim?.()))
          .map(contact => {
            const telephone = contact?.telephone;
            if (typeof telephone !== 'string' || !telephone.trim()) return contact;
            const parsed = parsePhoneNumberFromString(telephone, region);
            return { ...contact, formattedPhone: parsed?.isValid() ? toNationalDisplay(parsed) : telephone };
          })
          .sort((a, b) => getContactName(a).toLowerCase().localeCompare(getContactName(b).toLowerCase()));
        if (!cancelled) setAllContacts(formatted);
      } catch (error) {
        // The list stays empty.
      }
    })();
    return () => { cancelled = true; };
  }, [sono]);

  // The contact already on the step is shown above, not in the list.
  const filteredContacts = useMemo(() => {
    const addedIds = new Set(addedContacts.map(contactKey));
    const query = searchQuery.trim().toLowerCase();
    return allContacts.filter(contact => {
      if (addedIds.has(contactKey(contact))) return false;
      if (!query) return true;
      return (
        getContactName(contact).toLowerCase().includes(query) ||
        contact?.telephone?.toLowerCase?.().includes(query) ||
        contact?.email?.toLowerCase?.().includes(query)
      );
    });
  }, [allContacts, addedContacts, searchQuery]);

  const handleAttachContact = useCallback(async contact => {
    if (!canAddContact || attachingRef.current) return;
    attachingRef.current = true;
    setAttaching(true);
    try {
      await attachContactToStep({ sono, woWfId, workorderStepId, contact, assignmentId });
      navigation.goBack();
    } catch (error) {
      // Stays on the screen so the contact can be picked again.
    } finally {
      attachingRef.current = false;
      setAttaching(false);
    }
  }, [canAddContact, sono, woWfId, workorderStepId, assignmentId, navigation]);

  const handleDetachContact = useCallback(async contact => {
    try {
      await detachContactFromStep({ sono, woWfId, workorderStepId, contact, assignmentId });
    } catch (error) {
      // Stays on the screen so the removal can be retried.
    }
  }, [sono, woWfId, workorderStepId, assignmentId]);

  // CreateContactModal has already created the contact (server, or queued
  // offline) and saved it locally; it closes itself after this returns.
  // contact_id stays 0 when the server rejected it - nothing to tie then.
  const handleContactCreated = useCallback(contact => {
    if (!contact?.contact_id) {
      Alert.alert('Contact not saved', 'The contact could not be created, so it was not added to the step.');
      return;
    }
    // Listed too, so it can be picked again if tying it to the step fails.
    setAllContacts(prev => [
      contact,
      ...prev.filter(it => contactKey(it) !== contactKey(contact)),
    ]);
    handleAttachContact(contact);
  }, [handleAttachContact]);

  const renderListItem = ({ item }) => (
    <ContactCard
      item={item}
      size={CARD_SIZE}
      onPressEdit={() => handleAttachContact(item)}
      navigation={navigation}
      disabled={!canAddContact}
      hideCommunicationIcons
    />
  );

  return (
    <View style={styles.container}>
      <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
        <View style={styles.header}>
          <View style={styles.headerSide}>
            <Pressable
              testID={workflows_test_ids.workflow_add_contact_close}
              accessible={true}
              accessibilityLabel={workflows_test_ids.workflow_add_contact_close}
              hitSlop={HIT_SLOP}
              onPress={() => navigation.goBack()}>
              <BackIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
            </Pressable>
          </View>
          <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
            {Strings.WF_ADD_CONTACT}
          </Text>
          <View style={[styles.headerSide, styles.headerRight]}>
            {attaching ? (
              <View style={styles.headerLoader}>
                <ActivityIndicator size="small" color={Colors.blue7} style={styles.headerLoaderSpinner} />
              </View>
            ) : canAddContact && (
              <Pressable
                testID={workflows_test_ids.workflow_add_contact_new}
                accessible={true}
                accessibilityLabel={workflows_test_ids.workflow_add_contact_new}
                hitSlop={HIT_SLOP}
                disabled={!customerId}
                onPress={() => setCreateContactVisible(true)}>
                <UserPlusIcon width={theme.iconSize.base} height={theme.iconSize.base} />
              </Pressable>
            )}
          </View>
        </View>
      </ScaleLimit>
      <View style={styles.headerLine} />

      {/* Added Contacts: a step holds one contact, so this sizes to it. */}
      <View style={styles.addedSection}>
        <Text style={styles.sectionTitle}>{Strings.WF_ADDED_CONTACTS}</Text>
        {addedContacts.length === 0 ? (
          <Text style={styles.emptyText}>{Strings.WF_NO_CONTACTS_ADDED}</Text>
        ) : (
          // ContactCard's inner view is flex: 1, which collapses to zero height
          // in a plain View here; a ScrollView sizes it to its content, as the
          // other screens that host it do.
          <ScrollView scrollEnabled={false} style={styles.addedCardHost}>
            {addedContacts.map(contact => (
              <ContactCard
                key={contactKey(contact)}
                item={contact}
                size={CARD_SIZE}
                onPressDelete={() => handleDetachContact(contact)}
                navigation={navigation}
                hideCommunicationIcons
              />
            ))}
          </ScrollView>
        )}
      </View>

      {/* Contacts list */}
      <View style={styles.listSection}>
        <Text style={styles.sectionTitle}>{Strings.WF_CONTACTS_LIST}</Text>
        <Search
          automationTestId={workflows_test_ids.workflow_add_contact_search}
          onChangeText={setSearchQuery}
          value={searchQuery}
          placeholder={Strings.SEARCHCONTACT}
          width={'100%'}
          inputStyle={styles.searchInput}
          borderWidth={1}
          borderBottomWidth={1}
          borderColor={Colors.gray4}
          borderBottomColor={Colors.gray4}
          isIconVisible={true}
          iconColor={themeColors.bodyText}
        />
        <FlatList
          data={filteredContacts}
          renderItem={renderListItem}
          keyExtractor={(item, index) => contactKey(item) || String(index)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={<EmptyListView message={Strings.NO_CONTACTS_FOUND} />}
        />
      </View>

      {/* No setPrimaryContact / handlenewPrimaryContact: a contact made here
          is tied to the step, not made the work order's primary contact. */}
      {createContactVisible && (
        <CreateContactModal
          handleModal={createContactVisible}
          handleModalContact={() => setCreateContactVisible(false)}
          cidNo={customerId}
          setNewContact={handleContactCreated}
          editContactModal={false}
          navigation={navigation}
          isCustomerFlow={false}
        />
      )}
    </View>
  );
};

export default WorkflowAddContact;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: scale(10),
  },
  // Equal side columns keep the title centred.
  headerSide: {
    minWidth: '20%',
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerRight: {
    justifyContent: 'flex-end',
    gap: scale(14),
  },
  // Sized like the add icon it replaces, so the title doesn't shift.
  headerLoader: {
    minWidth: theme.iconSize.base,
    minHeight: theme.iconSize.base,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // A little bigger than "small": iOS only takes small/large, so scale it.
  headerLoaderSpinner: {
    transform: [{ scale: 1.3 }],
  },
  headerTitle: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    textAlign: 'center',
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  },
  headerLine: {
    width: '100%',
    height: 1,
    backgroundColor: Colors.gray4,
  },
  // Same as AddEquipment's "Current Equipments:" / "Customer Equipments:" headings.
  sectionTitle: {
    color: Colors.blue7,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.black,
    textDecorationLine: 'underline',
    letterSpacing: 0.5,
    marginTop: scale(8),
    marginBottom: scale(4),
  },
  addedSection: {
    paddingHorizontal: scale(10),
    paddingBottom: scale(4),
  },
  addedCardHost: {
    flexGrow: 0,
  },
  listSection: {
    flex: 1,
    paddingHorizontal: scale(10),
  },
  listContent: {
    paddingTop: scale(6),
    paddingBottom: scale(12),
  },
  searchInput: {
    fontFamily: theme.fontFamily.medium,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  emptyText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray3,
    paddingVertical: scale(6),
    textAlign: 'center',
  },
});
