import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Animated,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Icon from 'react-native-vector-icons/Ionicons';
import ArrowIcon from '../../assets/Images/arrow.svg';
import SaveIcon from '../../assets/Images/save.svg';
import PersonsIcon from '../../assets/Images/Persons.svg';
import EquipmentIcon from '../../assets/Images/equipment.svg';
import EqptInfoIcon from '../../assets/Images/EqptInfo.svg';
import LocationIcon from '../../assets/Images/location.svg';
import CalendarIcon from '../../assets/Images/calendarFilled.svg';
import LockIcon from '../../assets/Images/lock_main.svg';
import AddIcon from '../../assets/Images/AddIcon.svg';
import RegistryIcon from '../../assets/Images/CartFilled.svg';
import Colors from '../../utils/Colors';
import { FontsFamily, FontsValues } from '../../utils/Values';
import { dynamic_screen_header_test_ids } from '../../utils/AutomationTestId';
import CustomTextInputField from '../../components/CustomTextInputField';
import CustomSearchDropdown from '../../components/CustomSearchDropdown';
import { getCustomerIdByWOId, getCustDeatils } from '../../sqlDatabase/LocalDbComponents/DbCustomer';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { getRegistryDataAync } from '../../services/PartsService';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { createWarrantyClaim } from '../../services/WarrantyService';
import PartsCatalogCard from '../Parts/PartsCatalogCard';
import { SubNavigation } from '../../navigation/SubNavigation';
import { PARTSDETAILS } from '../../utils/constants';
import { ADDEQUIPMENT, CREATE_WARRANTY, WARRANTYINFO } from '../../utils/constants';

const CLAIM_TYPE_OPTIONS = [
  { id: '1', name: 'Labor' },
  { id: '2', name: 'Parts' },
  { id: '3', name: 'Labor & Parts' },
];


const YES_NO_OPTIONS = [
  { id: '1', name: 'Yes' },
  { id: '2', name: 'No' },
];

export const SectionHeader = ({ Icon, title, showAdd, onAddPress, expanded, onToggle }) => (
  <Pressable
    onPress={onToggle}
    style={({ pressed }) => [styles.sectionHeader, pressed && styles.pressed]}
  >
    <View style={styles.sectionHeaderLeft}>
      <Icon width={24} height={24} />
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

export const CUSTOMER_FIELDS = [
  { key: 'customerName', label: 'Customer Name', required: true, editable: false },
  { key: 'customerPhone', label: 'Customer Phone', required: true, keyboardType: 'phone-pad', editable: false },
  { key: 'customerEmail', label: 'Customer Email', keyboardType: 'email-address', editable: false },
  {
    key: 'address', label: 'Address', required: true, editable: false,
    rightIconRequire: true, LogoComponent: () => <LocationIcon width={20} height={20} />,
  },
];

export const WARRANTY_TYPES = {
  WELBILT: 'welbilt',
  HOSHIZAKI: 'hoshizaki',
  GLOBAL: 'global',
};

const WELBILT_INFO_FIELDS = [
  { key: 'serialNumber', label: 'Serial Number', required: true },
  { key: 'modelNumber', label: 'Model Number', required: true },
  { key: 'claimType', label: 'Claim Type', required: true, type: 'dropdown', data: CLAIM_TYPE_OPTIONS },
  { key: 'chargeType', label: 'Charge Type', required: true, type: 'dropdown', data: CLAIM_TYPE_OPTIONS },
  { key: 'installDate', label: 'Install Date', required: true, placeholder: 'Input Date', type: 'date' },
  { key: 'purchaseDate', label: 'Purchase Date', required: true, placeholder: 'Input Date', type: 'date' },
  { key: 'authorizationNumber', label: 'Authorization Number', required: true },
  { key: 'failureDate', label: 'Failure Date', required: true, placeholder: 'Input Date', type: 'date' },
  { key: 'repairCompleted', label: 'Repair Completed', required: true },
  { key: 'invoiceDate', label: 'Invoice Date', required: true, placeholder: 'Input Date', type: 'date' },
  { key: 'phoneNumber', label: 'Phone Number', required: true },
  { key: 'email', label: 'Email', required: true },
  { key: 'invoiceNumber', label: 'Invoice Number', required: true },
  { key: 'storeNumber', label: 'Store Number', required: true },
  { key: 'serviceCallCompleted', label: 'Option', required: true, type: 'dropdown', data: YES_NO_OPTIONS },
    { key: 'serviceIncidentSummary', label: 'Service Incident Summary', required: true },
     { key: 'referenceInformation', label: 'Reference Information', required: true },
      { key: 'submitToPortal', label: 'Submit To Portal', required: true, type: 'dropdown', data: YES_NO_OPTIONS },
];

// TODO: fill in Hoshizaki-specific fields
const HOSHIZAKI_INFO_FIELDS = [
  { key: 'serialNumber', label: 'Serial Number', required: true },
  { key: 'modelNumber', label: 'Model Number', required: true },
  { key: 'Distributor/Vendor', label: 'Distributor/Vendor', required: true },
  { key: 'failureDate', label: 'Failure Date', required: true, placeholder: 'Input Date', type: 'date' },
  { key: 'RequiredDate', label: 'Required Date', required: true, placeholder: 'Input Date', type: 'date' },
  { key: 'SignatureObtained', label: 'Signature Obtained', required: true, placeholder: 'Input Date', type: 'date' },
  { key: 'Remedy', label: 'Remedy', required: true },
   { key: 'Problem', label: 'Problem', required: true },
   { key: 'submitToPortal', label: 'Submit To Portal', required: true, type: 'dropdown', data: YES_NO_OPTIONS },
];

// TODO: fill in Global Warranty-specific fields
const GLOBAL_INFO_FIELDS = [
];

export const getInfoFields = warrantyName => {
  switch (String(warrantyName || '').trim().toLowerCase()) {
    case WARRANTY_TYPES.HOSHIZAKI:
      return HOSHIZAKI_INFO_FIELDS;
    case WARRANTY_TYPES.GLOBAL:
      return GLOBAL_INFO_FIELDS;
    case WARRANTY_TYPES.WELBILT:
    default:
      return WELBILT_INFO_FIELDS;
  }
};

export const CONTACT_FIELDS = [
  { key: 'contactName', label: 'Contact Name', editable: false },
  { key: 'contactPhone', label: 'Contact Phone', keyboardType: 'phone-pad', editable: false },
  { key: 'contactEmail', label: 'Contact Email', keyboardType: 'email-address', editable: false },
];

const formatResultLabel = key =>
  String(key)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, c => c.toUpperCase());

const getStatusColor = status => {
  switch (String(status || '').toLowerCase()) {
    case 'completed':
    case 'success':
      return Colors.green;
    case 'failed':
    case 'error':
      return Colors.red;
    default:
      return Colors.gray6;
  }
};

export const ClaimResultCard = ({ result }) => {
  if (!result || typeof result !== 'object') return null;
  const entries = Object.entries(result).filter(([, value]) => typeof value !== 'object');
  if (entries.length === 0) return null;

  const statusColor = getStatusColor(result.status);

  return (
    <View style={[styles.claimResultCard, { borderColor: statusColor }]}>
      <Text style={styles.claimResultTitle}>Claim Status</Text>
      {entries.map(([key, value]) => (
        <View key={key} style={styles.claimResultRow}>
          <Text style={styles.claimResultLabel}>{formatResultLabel(key)}</Text>
          {key === 'status' ? (
            <View style={[styles.claimResultBadge, { backgroundColor: statusColor }]}>
              <Text style={styles.claimResultBadgeText}>{String(value)}</Text>
            </View>
          ) : (
            <Text style={styles.claimResultValue} numberOfLines={1}>
              {String(value)}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
};

const CreateWarrantyScreen = ({ route, navigation }) => {
  const { sono, assignmentId, warrantyName } = route?.params ?? {};
  // TEMP: forcing Hoshizaki to preview its field set — revert to warrantyNameParam when done testing.
  // const warrantyName = WARRANTY_TYPES.HOSHIZAKI;

  const infoFields = React.useMemo(() => getInfoFields(warrantyName), [warrantyName]);

  const assignments = useWorkOrderListStore(state => state.assignments);
  const contactsById = useWorkOrderListStore(state => state.contactsById);
  const workOrdersById = useWorkOrderListStore(state => state.workOrdersById);
  const interfacenumber = workOrdersById[assignmentId]?.interfacenumber;
  const workComment = workOrdersById[assignmentId]?.work_comment;
  const billComment = workOrdersById[assignmentId]?.bill_comment;

  const primaryContact = React.useMemo(() => {
    const assignment = Object.values(assignments).find(a => String(a.woId) === String(sono));
    return assignment?.contactId ? (contactsById[assignment.contactId] ?? {}) : {};
  }, [assignments, contactsById, sono]);

  const linkedEquipment = route?.params?.linkedEquipment?.equipment_id
    ? route.params.linkedEquipment
    : null;

  const [formValues, setFormValues] = useState(() => (
    linkedEquipment ? {
      serialNumber: linkedEquipment.serial_number || '',
      modelNumber: linkedEquipment.model_number || '',
      installDate: linkedEquipment.install_date || '',
    } : {}
  ));
  const [customerId, setCustomerId] = useState(null);
  const [customerRaw, setCustomerRaw] = useState({});
  const [selectedEquipment, setSelectedEquipment] = useState(linkedEquipment || {});
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [activeDateField, setActiveDateField] = useState(null);
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const [customerExpanded, setCustomerExpanded] = useState(true);
  const [equipmentExpanded, setEquipmentExpanded] = useState(true);
  const [infoExpanded, setInfoExpanded] = useState(true);
  const [partsExpanded, setPartsExpanded] = useState(true);
  const [registryParts, setRegistryParts] = useState([]);
  const [partslogo, setPartslogo] = useState(null);

  const footerSlide = useRef(new Animated.Value(300)).current;
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      Animated.timing(footerSlide, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }).start();
      (async () => {
        const logo = await getUserFromStorageAsync('companyLogo');
        setPartslogo(logo ? { uri: `file://${logo}` } : require('../../assets/Images/nlogo.png'));
      })();
    }

    if (workComment || billComment) {
      setFormValues(prev => ({
        ...prev,
        ...(workComment ? { serviceIncidentSummary: workComment } : {}),
        ...(billComment ? { referenceInformation: billComment } : {}),
      }));
    }

    if (sono) {
      (async () => {
        try {
          const customer_id = await getCustomerIdByWOId(sono);
          if (!customer_id) return;
          const customer = await getCustDeatils(customer_id);
          if (!customer) return;
          setCustomerId(customer_id);
          const addrParts = [customer.address, customer.city, customer.state, customer.zip_code].filter(Boolean);
          setFormValues(prev => ({
            ...prev,
            customerName: customer.name || '',
            customerPhone: customer.telephone || '',
            customerEmail: customer.email || '',
            address: addrParts.join(', '),
          }));
          setCustomerRaw({
            name: customer.name || '',
            phone: customer.telephone || '',
            email: customer.email || '',
            address1: customer.address || '',
            city: customer.city || '',
            state: customer.state || '',
            zip: customer.zip_code || '',
          });
        } catch (_) {}
      })();
    }

    if (interfacenumber) {
      (async () => {
        try {
          const data = await getRegistryDataAync(interfacenumber);
          if (Array.isArray(data)) setRegistryParts(data);
        } catch (_) {}
      })();
    }
  }, [sono, interfacenumber, workComment, billComment]);

  const handleChange = (key, value) => setFormValues(prev => ({ ...prev, [key]: value }));

  const handleEquipSelection = equipment => {
    setSelectedEquipment(equipment);
    setFormValues(prev => ({
      ...prev,
      serialNumber: equipment?.serial_number || '',
      modelNumber: equipment?.model_number || '',
      installDate: equipment?.install_date || prev.installDate,
    }));
  };

  const handleRemoveEquipment = () => {
    setSelectedEquipment(null);
    setFormValues(prev => ({
      ...prev,
      serialNumber: '',
      modelNumber: '',
      installDate: '',
    }));
  };

  const HandleAddEquipment = () => {
    SubNavigation({
      to: ADDEQUIPMENT,
      navigation: navigation,
      params: {
        sono: sono,
        custNo: customerId,
        customerName: formValues?.customerName,
        work_order_workflow_id: 0,
        workorder_step_id: 0,
        pageName: CREATE_WARRANTY,
        type: 'Add',
        assignmentId: route?.params?.assignmentId ?? 0,
        handleEquipSelectionInAddWorkflow: handleEquipSelection,
      },
    });
  };

  const handleDateConfirm = date => {
    const d = new Date(date);
    const formatted = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (activeDateField) handleChange(activeDateField, formatted);
    setDatePickerVisible(false);
    setActiveDateField(null);
  };

  const getMissingRequiredFields = () => {
    const missing = [];
    CUSTOMER_FIELDS.forEach(field => {
      if (field.required && !formValues[field.key]) missing.push(field.label);
    });
    infoFields.forEach(field => {
      if (field.required && !formValues[field.key]) missing.push(field.label);
    });
    return missing;
  };

  const buildWarrantyClaimPayload = () => {
    const ownerName = customerRaw.name || formValues.customerName || '';
    const [ownerFirstName, ...ownerLastNameParts] = ownerName.trim().split(/\s+/).filter(Boolean);

    return {
      submit: false,
      serialNumber: formValues.serialNumber || '',
      claimType: formValues.claimType || '',
      chargeType: formValues.chargeType || '',
      installDate: formValues.installDate || '',
      purchaseDate: formValues.purchaseDate || '',
      owner: {
        company: '',
        firstName: ownerFirstName || '',
        lastName: ownerLastNameParts.join(' ') || '',
        ownerEmail: customerRaw.email || formValues.customerEmail || '',
        ownerPhone: customerRaw.phone || formValues.customerPhone || '',
        address1: customerRaw.address1 || '',
        city: customerRaw.city || '',
        state: customerRaw.state || '',
        zip: customerRaw.zip || '',
        equipmentSameAsOwner: true,
      },
      equipmentLocation: {},
      serviceDetails: {
        serviceIncidentSummary: formValues.serviceIncidentSummary || '',
        currency: 'USD',
        failureDate: formValues.failureDate || '',
        repairCompleted: formValues.repairCompleted || '',
      },
      submitter: {
        invoiceNumber: formValues.invoiceNumber || '',
        invoiceDate: formValues.invoiceDate || '',
        phone: formValues.phoneNumber || '',
        email: formValues.email || '',
        referenceInformation: formValues.referenceInformation || '',
        didYourCompanyComplete: formValues.serviceCallCompleted === 'Yes',
      },
      lines: [],
    };
  };

  const navigateToWarrantyInfo = result => {
    navigation.navigate(WARRANTYINFO, {
      warrantyName,
      formValues,
      selectedEquipment,
      registryParts,
      partslogo,
      claimResult: result,
    });
  };

  const handlePostClaims = async () => {
    if (submittingClaim) return;

    const missing = getMissingRequiredFields();
    if (missing.length > 0) {
      console.log('handlePostClaims missing required fields:', missing);
      Alert.alert('Missing Required Fields', missing.join(', '));
      return;
    }

    setSubmittingClaim(true);
    try {
      const payload = buildWarrantyClaimPayload();
      console.log('handlePostClaims warrantyName:', warrantyName);
      console.log('handlePostClaims payload:', payload);
      const response = await createWarrantyClaim(payload, warrantyName);
      console.log('handlePostClaims createWarrantyClaim response:', response);
      navigateToWarrantyInfo(response);
    } catch (error) {
      console.log('handlePostClaims error:', error?.message, error?.data);
      Alert.alert('Error', error?.message || 'Failed to submit warranty claim.');
    } finally {
      setSubmittingClaim(false);
    }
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
        <Text style={styles.headerTitle}>{warrantyName ?   `${warrantyName} warranty` : 'Create Warranty'}</Text>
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
                  setCustomerId(customer.customer_id);
                  setFormValues(prev => ({
                    ...prev,
                    customerName: customer.name || '',
                    customerPhone: customer.telephone || '',
                    customerEmail: customer.email || '',
                    address: addrParts.join(', '),
                  }));
                  setCustomerRaw({
                    name: customer.name || '',
                    phone: customer.telephone || '',
                    email: customer.email || '',
                    address1: customer.address || '',
                    city: customer.city || '',
                    state: customer.state || '',
                    zip: customer.zip_code || '',
                  });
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
          {customerExpanded && CONTACT_FIELDS.map(field => (
            <CustomTextInputField
              key={field.key}
              label={field.label}
              placeholder="—"
              value={
                field.key === 'contactName'
                  ? (primaryContact.name || `${primaryContact.first_name ?? ''} ${primaryContact.last_name ?? ''}`.trim()) || ''
                  : field.key === 'contactPhone'
                  ? primaryContact.telephone ?? ''
                  : primaryContact.email ?? ''
              }
              onChangeText={() => {}}
              keyboardType={field.keyboardType}
              multiline={false}
              editable={false}
            />
          ))}
        </View>

        {/* Equipment Section */}
        <View style={styles.section}>
          <SectionHeader
            Icon={EquipmentIcon}
            title="Equipment"
            showAdd
            onAddPress={HandleAddEquipment}
            expanded={equipmentExpanded}
            onToggle={() => setEquipmentExpanded(v => !v)}
          />
          {equipmentExpanded && (
            Object.keys(selectedEquipment || {}).length > 0 ? (
              <View style={styles.equipCardContainer}>
                <View style={styles.equipCardInfo}>
                  <Text style={styles.equipCardTitle}>
                    {selectedEquipment?.equipment_type}
                    {selectedEquipment?.manufacturer_code
                      ? ` / ${selectedEquipment.manufacturer_code}`
                      : ''}
                  </Text>
                  {selectedEquipment?.model_number ? (
                    <Text style={styles.equipCardDetail}>
                      Model: {selectedEquipment.model_number}
                    </Text>
                  ) : null}
                  {selectedEquipment?.serial_number ? (
                    <Text style={styles.equipCardDetail}>
                      Serial No: {selectedEquipment.serial_number}
                    </Text>
                  ) : null}
                </View>
                <Pressable style={styles.equipCardRemove} onPress={handleRemoveEquipment}>
                  <Icon name="trash" size={22} color={Colors.black2} />
                </Pressable>
              </View>
            ) : (
              <View style={styles.equipmentEmptyCard}>
                <LockIcon width={48} height={48} />
                <Text style={styles.equipmentEmptyTitle}>
                  Add equipment to enter warranty details
                </Text>
                <Text style={styles.equipmentEmptySubtitle}>
                  Serial Number and vendor auto-fill from the linked equipment.
                </Text>
              </View>
            )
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
          {infoExpanded && infoFields.map(field =>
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
            ) : field.type === 'date' ? (
              <Pressable
                key={field.key}
                onPress={() => { setActiveDateField(field.key); setDatePickerVisible(true); }}
              >
                <CustomTextInputField
                  label={field.label}
                  required={field.required}
                  placeholder={field.placeholder ?? 'Input Date'}
                  value={formValues[field.key] ?? ''}
                  onChangeText={() => {}}
                  multiline={false}
                  editable={false}
                  rightIconRequire
                  LogoComponent={() => <CalendarIcon width={20} height={20} />}
                />
              </Pressable>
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
        {/* Parts Registry Section */}
        <View style={styles.section}>
          <SectionHeader
            Icon={RegistryIcon}
            title="Registry"
            showAdd={false}
            expanded={partsExpanded}
            onToggle={() => setPartsExpanded(v => !v)}
          />
          {partsExpanded && (
            registryParts.length === 0 ? (
              <View style={styles.equipmentEmptyCard}>
                <LockIcon width={48} height={48} />
                <Text style={styles.equipmentEmptyTitle}>No parts in registry</Text>
                <Text style={styles.equipmentEmptySubtitle}>
                  Parts added to the registry will appear here.
                </Text>
              </View>
            ) : (
              registryParts.map(part => (
                <PartsCatalogCard
                  key={String(part.line_item_id)}
                  product={part}
                  value={part.line_item_count}
                  partslogo={partslogo}
                  screenName="Registry"
                  handleAddPress={() => {}}
                  handleDecrement={() => {}}
                  handleIncrement={() => {}}
                  handleManualChange={() => {}}
                  onDeletePress={() => {}}
                  navigateToPartsDetails={part => SubNavigation({ to: PARTSDETAILS, params: { ...part, partslogo }, navigation })}
                  handleBarcodeScan={() => {}}
                  onToggleSerialParts={() => {}}
                  disbleToggleSerialParts
                  readOnly
                  editingPartNumber={null}
                  setEditingPartNumber={() => {}}
                  serialData={part.data ?? []}
                  isSerialOpen={false}
                  partSerialChecksApiData={{}}
                  onSerialCheck={() => {}}
                  onEditCost={() => {}}
                  section={part}
                  sectionId={part.line_item_id}
                />
              ))
            )
          )}
        </View>
      </KeyboardAwareScrollView>

      <Animated.View style={[styles.footer, { transform: [{ translateX: footerSlide }] }]}>
        <Pressable
          onPress={handlePostClaims}
          disabled={submittingClaim}
          style={({ pressed }) => [
            styles.postClaimsButton,
            (pressed || submittingClaim) && styles.postClaimsButtonPressed,
          ]}
        >
          {submittingClaim ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <Text style={styles.postClaimsButtonText}>POST/claims</Text>
          )}
        </Pressable>
      </Animated.View>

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

export const styles = StyleSheet.create({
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
    fontSize: FontsValues.SMALLMEDIUM,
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
  equipCardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    marginBottom: 4,
    overflow: 'hidden',
  },
  equipCardInfo: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  equipCardTitle: {
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
  },
  equipCardDetail: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.gray6,
    marginTop: 2,
  },
  equipCardRemove: {
    paddingHorizontal: 12,
    paddingVertical: 10,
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
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.white,
  },
  postClaimsButton: {
    backgroundColor: Colors.blue7,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postClaimsButtonPressed: {
    opacity: 0.75,
  },
  postClaimsButtonText: {
    color: Colors.white,
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 0.5,
  },
  claimResultCard: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  claimResultTitle: {
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
    marginBottom: 6,
  },
  claimResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  claimResultLabel: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.gray6,
    marginRight: 12,
  },
  claimResultValue: {
    flex: 1,
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    textAlign: 'right',
  },
  claimResultBadge: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  claimResultBadgeText: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.white,
    textTransform: 'capitalize',
  },
});
