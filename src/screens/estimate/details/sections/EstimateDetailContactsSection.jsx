import React, {useCallback, useState} from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {FormSection} from '../../../../components/form';
import {saveEstimateContactAsync} from '../../../../services/EstimateService';
import {storeServerEstimate} from '../../data/estimateLocalData';
import {refreshEstimateChildren, useEstimateChildren} from '../../data/estimateChildren';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {CUSTOMERCONTACTS} from '../../../../utils/constants';
import {useRolePermission} from '../../../../utils/rolePermissions';
import {estimate_details_test_ids} from '../../../../utils/AutomationTestId';
import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import {SearchDimensions} from '../../../../utils/Values';
import Search from '../../../workorder/search/Search';
import textStyles from '../estimateDetails.styles';
import EstimateContactCard, {getContactName} from './EstimateContactCard';
import PersonsIcon from '../../../../assets/Images/PersonsMain.svg';
import PlusIcon from '../../../../assets/Images/PlusMain.svg';

const HIT_SLOP = {top: 8, bottom: 8, left: 8, right: 8};

const matches = (contact, query) =>
  [getContactName(contact), contact?.telephone, contact?.email]
    .filter(Boolean)
    .some(value => String(value).toLowerCase().includes(query));

/**
 * Figma "Contacts Frame": the estimate's primary contact only, from the estimate
 * cache (data/estimateChildren - fetchEstimatePrimaryContact): estimate.contact_id,
 * or the customer's primary contact when the estimate has none.
 *
 * "+" (estimates.details.contacts.create) and tapping the card
 * (estimates.details.contacts.edit) open the work order Customer Contacts page
 * to pick or create a contact; the pick is saved as the estimate's contact.
 */
const EstimateDetailContactsSection = ({row, navigation}) => {
  const customerId = row?.customer_id;
  const canCreate = useRolePermission('estimates.details.contacts.create');
  const canEdit = useRolePermission('estimates.details.contacts.edit');
  const {primaryContact} = useEstimateChildren(row?.estimate_id);
  const primaryContactId = primaryContact?.contact_id ?? null;
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const trimmedQuery = query.trim().toLowerCase();
  const visible = primaryContact && (!trimmedQuery || matches(primaryContact, trimmedQuery));

  const onContactPicked = useCallback(
    async contact => {
      if (!contact?.contact_id || String(contact.contact_id) === String(row?.contact_id)) {
        refreshEstimateChildren(row?.estimate_id); // e.g. the contact was edited there
        return;
      }
      setSaving(true);
      try {
        const result = await saveEstimateContactAsync(row, contact.contact_id);
        if (!result.success) {
          Alert.alert('Contact not saved', result.message);
          return;
        }
        if (result.data) {
          await storeServerEstimate(result.data);
        }
      } catch (error) {
        console.error('Error saving the estimate contact:', error);
      } finally {
        setSaving(false);
      }
    },
    [row],
  );

  const openContacts = useCallback(
    () =>
      SubNavigation({
        to: CUSTOMERCONTACTS,
        navigation,
        params: {
          customerIdforContact: customerId,
          primaryContactId,
          // the "create work order" hand-back: returns the pick, writes nothing itself
          getContactFromStorage: onContactPicked,
        },
      }),
    [navigation, customerId, primaryContactId, onContactPicked],
  );

  return (
    <FormSection
      title={`Contacts (${primaryContact ? 1 : 0})`}
      Icon={PersonsIcon}
      testID={estimate_details_test_ids.contacts_section}
      rightAccessory={
        canCreate && customerId ? (
          <Pressable
            testID={estimate_details_test_ids.contacts_add}
            accessible={true}
            accessibilityLabel={estimate_details_test_ids.contacts_add}
            accessibilityRole="button"
            hitSlop={HIT_SLOP}
            disabled={saving}
            onPress={openContacts}>
            <PlusIcon width={theme.iconSize.base} height={theme.iconSize.base} />
          </Pressable>
        ) : null
      }>
      <View style={styles.search}>
        <Search
          value={query}
          onChangeText={setQuery}
          placeholder={Strings.ContactsSearch}
          automationTestId={estimate_details_test_ids.contacts_search}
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
        />
      </View>

      {visible ? (
        <>
          <Text style={textStyles.sectionalBold}>Primary Contact</Text>
          <Pressable
            testID={estimate_details_test_ids.contacts_primary_card}
            accessible={true}
            accessibilityLabel={estimate_details_test_ids.contacts_primary_card}
            disabled={!canEdit || saving}
            onPress={openContacts}>
            <EstimateContactCard contact={primaryContact} />
          </Pressable>
        </>
      ) : (
        <Text style={textStyles.sectionalBold}>
          {primaryContact ? 'No matching contact' : 'No primary contact'}
        </Text>
      )}
    </FormSection>
  );
};

export default React.memo(EstimateDetailContactsSection);

const styles = StyleSheet.create({
  // No fixed height or Android font padding, so the text centres in the box.
  searchInputStyle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  search: {
    marginTop: 6,
  },
});
