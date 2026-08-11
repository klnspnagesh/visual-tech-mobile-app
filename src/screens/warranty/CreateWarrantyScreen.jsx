import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import ArrowIcon from '../../assets/Images/arrow.svg';
import SaveIcon from '../../assets/Images/save.svg';
import PersonsIcon from '../../assets/Images/Persons.svg';
import EquipmentIcon from '../../assets/Images/equipment.svg';
import EqptInfoIcon from '../../assets/Images/EqptInfo.svg';
import LocationIcon from '../../assets/Images/location.svg';
import CalendarIcon from '../../assets/Images/calendarFilled.svg';
import LockIcon from '../../assets/Images/lock_main.svg';
import AddIcon from '../../assets/Images/AddIcon.svg';
import Colors from '../../utils/Colors';
import { FontsFamily, FontsValues } from '../../utils/Values';
import { dynamic_screen_header_test_ids } from '../../utils/AutomationTestId';
import CustomTextInputField from '../../components/CustomTextInputField';
import CustomSearchDropdown from '../../components/CustomSearchDropdown';
import { getCustomerIdByWOId, getCustDeatils } from '../../sqlDatabase/LocalDbComponents/DbCustomer';

const CLAIM_TYPE_OPTIONS = [
  { id: '1', name: 'Labor' },
  { id: '2', name: 'Parts' },
  { id: '3', name: 'Labor & Parts' },
  { id: '4', name: 'Travel' },
  { id: '5', name: 'Other' },
];

const CHARGE_TYPE_OPTIONS = [
  { id: '1', name: 'Warranty' },
  { id: '2', name: 'Billable' },
  { id: '3', name: 'Non-Billable' },
  { id: '4', name: 'Internal' },
];

const YES_NO_OPTIONS = [
  { id: '1', name: 'Yes' },
  { id: '2', name: 'No' },
];

const SectionHeader = ({ Icon, title, showAdd, onAddPress, expanded, onToggle }) => (
  <Pressable
    onPress={onToggle}
    style={({ pressed }) => [styles.sectionHeader, pressed && styles.pressed]}
  >
    <View style={styles.sectionHeaderLeft}>
      <Icon width={22} height={22} />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    <View style={styles.sectionHeaderRight}>
      {showAdd && (
        <Pressable
          onPress={e => { e.stopPropagation?.(); onAddPress(); }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <AddIcon width={22} height={22} />
        </Pressable>
      )}
    
    </View>
  </Pressable>
);

const CUSTOMER_FIELDS = [
  { key: 'customerName', label: 'Customer Name', required: true, editable: false },
  { key: 'customerPhone', label: 'Customer Phone', required: true, keyboardType: 'phone-pad', editable: false },
  { key: 'customerEmail', label: 'Customer Email', keyboardType: 'email-address', editable: false },
  {
    key: 'address', label: 'Address', required: true, editable: false,
    rightIconRequire: true, LogoComponent: () => <LocationIcon width={20} height={20} />,
  },
];

const INFO_FIELDS = [
  { key: 'serialNumber', label: 'Serial Number', required: true },
  { key: 'modelNumber', label: 'Model Number', required: true },
  { key: 'claimType', label: 'Claim Type', required: true, type: 'dropdown', data: CLAIM_TYPE_OPTIONS },
  { key: 'chargeType', label: 'Charge Type', required: true, type: 'dropdown', data: CHARGE_TYPE_OPTIONS },
  { key: 'installDate', label: 'Install Date', required: true, placeholder: 'Input Date' },
  { key: 'purchaseDate', label: 'Purchase Date', required: true, placeholder: 'Input Date' },
  { key: 'authorizationNumber', label: 'Authorization Number', required: true },
  { key: 'failureDate', label: 'Failure Date', required: true, placeholder: 'Input Date' },
  { key: 'repairCompleted', label: 'Repair Completed', required: true },
  { key: 'invoiceDate', label: 'Invoice Date', required: true },
  { key: 'phoneNumber', label: 'Phone Number', required: true },
  { key: 'email', label: 'Email', required: true },
  { key: 'invoiceNumber', label: 'Invoice Number', required: true },
  { key: 'storeNumber', label: 'Store Number', required: true },
  { key: 'serviceCallCompleted', label: 'Option', required: true, type: 'dropdown', data: YES_NO_OPTIONS },
    { key: 'serviceIncidentSummary', label: 'Service Incident Summary', required: true },
     { key: 'referenceInformation', label: 'Reference Information', required: true },
      { key: 'submitToPortal', label: 'Submit To Portal', required: true, type: 'dropdown', data: YES_NO_OPTIONS },
];

const CreateWarrantyScreen = ({ route, navigation }) => {
  const { sono } = route?.params ?? {};

  const [formValues, setFormValues] = useState({});
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [datePickerVisible, setDatePickerVisible] = useState(false);

  const [customerExpanded, setCustomerExpanded] = useState(true);
  const [equipmentExpanded, setEquipmentExpanded] = useState(true);
  const [infoExpanded, setInfoExpanded] = useState(true);

  const handleChange = (key, value) => setFormValues(prev => ({ ...prev, [key]: value }));

  useEffect(() => {
    if (!sono) return;
    (async () => {
      try {
        const customer_id = await getCustomerIdByWOId(sono);
        if (!customer_id) return;
        const customer = await getCustDeatils(customer_id);
        if (!customer) return;
        const addrParts = [customer.address, customer.city, customer.state, customer.zip_code].filter(Boolean);
        setFormValues(prev => ({
          ...prev,
          customerName: customer.name || '',
          customerPhone: customer.telephone || '',
          customerEmail: customer.email || '',
          address: addrParts.join(', '),
        }));
      } catch (_) {}
    })();
  }, [sono]);

  const handleDateConfirm = date => {
    const d = new Date(date);
    const formatted = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    handleChange('failureDate', formatted);
    setDatePickerVisible(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          testID={dynamic_screen_header_test_ids.back_button}
          accessible={true}
          accessibilityLabel={dynamic_screen_header_test_ids.back_button}
        >
          <ArrowIcon width={28} height={28} />
        </Pressable>
        <Text style={styles.headerTitle}>Create Warranty</Text>
        <Pressable
          onPress={() => {}}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}
        >
          <SaveIcon width={28} height={28} />
        </Pressable>
      </View>

      <KeyboardAwareScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Customer Section */}
        <View style={styles.section}>
          <SectionHeader
            Icon={PersonsIcon}
            title="Customer"
            showAdd
            onAddPress={() => {
              navigation.navigate('AllCustomers', {
                getUserFromStorage: customer => {
                  const addrParts = [customer.address, customer.city, customer.state, customer.zip_code].filter(Boolean);
                  setFormValues(prev => ({
                    ...prev,
                    customerName: customer.name || '',
                    customerPhone: customer.telephone || '',
                    customerEmail: customer.email || '',
                    address: addrParts.join(', '),
                  }));
                },
              });
            }}
            expanded={customerExpanded}
            onToggle={() => setCustomerExpanded(v => !v)}
          />
          {customerExpanded && CUSTOMER_FIELDS.map(field => (
            <CustomTextInputField
              key={field.key}
              label={field.label}
              required={field.required}
              placeholder={field.placeholder ?? 'Input Value'}
              value={formValues[field.key] ?? ''}
              onChangeText={val => handleChange(field.key, val)}
              keyboardType={field.keyboardType}
              multiline={false}
              editable={field.editable}
              rightIconRequire={field.rightIconRequire}
              LogoComponent={field.LogoComponent}
            />
          ))}
        </View>

        {/* Equipment Section */}
        <View style={styles.section}>
          <SectionHeader
            Icon={EquipmentIcon}
            title="Equipment"
            showAdd
            onAddPress={() => {}}
            expanded={equipmentExpanded}
            onToggle={() => setEquipmentExpanded(v => !v)}
          />
          {equipmentExpanded && (
            <View style={styles.equipmentEmptyCard}>
              <LockIcon width={48} height={48} />
              <Text style={styles.equipmentEmptyTitle}>
                Add equipment to enter warranty details
              </Text>
              <Text style={styles.equipmentEmptySubtitle}>
                Serial Number and vendor auto-fill from the linked equipment.
              </Text>
            </View>
          )}
        </View>

        {/* Info Section */}
        <View style={styles.section}>
          <SectionHeader
            Icon={EqptInfoIcon}
            title="Info"
            showAdd={false}
            expanded={infoExpanded}
            onToggle={() => setInfoExpanded(v => !v)}
          />
          {infoExpanded && INFO_FIELDS.map(field =>
            field.type === 'dropdown' ? (
              <CustomSearchDropdown
                key={field.key}
                data={field.data}
                dropDownLabel={field.label}
                isRequired={field.required}
                placeholder={`Select ${field.label}`}
                dropdownNameLabel="name"
                dropdownIdLabel="id"
                value={formValues[field.key] ?? ''}
                onItemSelect={item => handleChange(field.key, item.name ?? '')}
                onDropDownActive={id => setActiveDropdownId(id)}
                activeDropdownId={activeDropdownId}
                setActiveDropdownId={setActiveDropdownId}
                isLabelRequired
              />
            ) : (
              <CustomTextInputField
                key={field.key}
                label={field.label}
                required={field.required}
                placeholder={field.placeholder ?? 'Input Value'}
                value={formValues[field.key] ?? ''}
                onChangeText={val => handleChange(field.key, val)}
                multiline={false}
              />
            )
          )}
        </View>
      </KeyboardAwareScrollView>

      <DateTimePickerModal
        isVisible={datePickerVisible}
        mode="date"
        onConfirm={handleDateConfirm}
        onCancel={() => setDatePickerVisible(false)}
      />
    </View>
  );
};

export default CreateWarrantyScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
    backgroundColor: Colors.white,
  },
  backButton: {
    padding: 5,
    marginLeft: 5,
  },
  saveButton: {
    padding: 5,
    marginRight: 5,
  },
  pressed: {
    opacity: 0.5,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    letterSpacing: 0.5,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  section: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chevron: {
    marginLeft: 4,
  },
  sectionTitle: {
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
    marginLeft: 8,
  },
  equipmentEmptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    marginBottom: 4,
  },
  equipmentEmptyTitle: {
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    textAlign: 'center',
    marginTop: 12,
  },
  equipmentEmptySubtitle: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.gray6,
    textAlign: 'center',
    marginTop: 4,
  },
  dateFieldWrapper: {
    marginTop: 2,
  },
  labelText: {
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: FontsValues.SEMIMEDIUM,
    marginVertical: 4,
  },
  requiredStar: {
    color: Colors.red,
  },
  datePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    minHeight: 40,
  },
  dateText: {
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.black,
  },
  datePlaceholder: {
    color: Colors.black,
  },
});
