import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Animated,
  Alert,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Icon from 'react-native-vector-icons/Ionicons';
import ArrowIcon from '../../assets/Images/arrow.svg';
import PersonsIcon from '../../assets/Images/Persons.svg';
import EquipmentIcon from '../../assets/Images/equipment.svg';
import EqptInfoIcon from '../../assets/Images/EqptInfo.svg';
import CalendarIcon from '../../assets/Images/calendarFilled.svg';
import LockIcon from '../../assets/Images/lock_main.svg';
import AddIcon from '../../assets/Images/AddIcon.svg';
import RegistryIcon from '../../assets/Images/CartFilled.svg';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import { dynamic_screen_header_test_ids, create_warranty_screen_test_ids } from '../../utils/AutomationTestId';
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
import { getRolePermission } from '../../utils/rolePermissions';
import {
  CUSTOMER_FIELDS,
  WARRANTY_TYPES,
  getInfoFields,
  CONTACT_FIELDS,
} from './WarrantyFields';

export const SectionHeader = ({ Icon, title, showAdd, onAddPress, expanded, onToggle }) => (
  <Pressable
    onPress={onToggle}
    style={({ pressed }) => [styles.sectionHeader, pressed && styles.pressed]}
    testID={create_warranty_screen_test_ids.section_header(title)}
    accessible={true}
    accessibilityLabel={create_warranty_screen_test_ids.section_header(title)}
  >
    <View style={styles.sectionHeaderLeft}>
      <Icon width={theme.iconSize.base} height={theme.iconSize.base} />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    <View style={styles.sectionHeaderRight}>
      {showAdd && (
        <Pressable
          onPress={e => { e.stopPropagation?.(); onAddPress(); }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={({ pressed }) => pressed && styles.pressed}
          testID={create_warranty_screen_test_ids.section_header_add_button(title)}
          accessible={true}
          accessibilityLabel={create_warranty_screen_test_ids.section_header_add_button(title)}
        >
          <AddIcon width={theme.iconSize.px22} height={theme.iconSize.px22} />
        </Pressable>
      )}

    </View>
  </Pressable>
);

const CreateWarrantyScreen = ({ route, navigation }) => {
  const { sono, assignmentId, warrantyName } = route?.params ?? {};
  // TEMP: forcing Global to preview its field set — revert to warrantyNameParam when done testing.
  // const warrantyName = WARRANTY_TYPES.GLOBAL;

  const canViewWarranty = getRolePermission('warranty.view');
  const canSaveWarranty = getRolePermission('warranty.details.actions.save');
  const canAddWarrantyCustomer = getRolePermission('warranty.details.customer.add');
  const canAddWarrantyEquipment = getRolePermission('warranty.details.equipment.add');
  const canRemoveWarrantyEquipment = getRolePermission('warranty.details.equipment.remove');
  const canEditWarrantyInfo = getRolePermission('warranty.details.warrantyInfo.edit');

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
            phoneNumber: prev.phoneNumber || customer.telephone || '',
            email: prev.email || customer.email || '',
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

  useEffect(() => {
    if (!canViewWarranty) {
      navigation.goBack();
    }
  }, [canViewWarranty]);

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
    if (!canRemoveWarrantyEquipment) return;
    setSelectedEquipment(null);
    setFormValues(prev => ({
      ...prev,
      serialNumber: '',
      modelNumber: '',
      installDate: '',
    }));
  };

  const HandleAddEquipment = () => {
    if (!canAddWarrantyEquipment) return;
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

  const buildClaimLines = () => registryParts.map(part => ({
    type: 'part',
    partNumber: part.part_number != null ? String(part.part_number) : '',
    description: part.description || '',
    qty: Number(part.line_item_count ?? 0),
    requestedRate: Number(part.net_price ?? part.unit_price ?? 0),
  }));

  const buildHoshizakiClaimPayload = () => ({
    submit: formValues.submitToPortal === 'Yes',
    details: {
      serialMaster: formValues.serialNumber || '',
      modelNumber: formValues.modelNumber || '',
      distributorVendorNumber: formValues['Distributor/Vendor'] || '',
      failDate: formValues.failureDate || '',
      dateRepaired: formValues.RequiredDate || '',
      customerPhone: customerRaw.phone || formValues.customerPhone || '',
      signatureObtained: formValues.SignatureObtained || '',
      customerName: customerRaw.name || formValues.customerName || '',
      address1: customerRaw.address1 || '',
      city: customerRaw.city || '',
      state: customerRaw.state || '',
      zip: customerRaw.zip || '',
      problem: formValues.Problem || '',
      remedy: formValues.Remedy || '',
    },
    parts: buildClaimLines(),
  });

  const buildWelbiltClaimPayload = () => {
    const ownerName = customerRaw.name || formValues.customerName || '';
    const [ownerFirstName, ...ownerLastNameParts] = ownerName.trim().split(/\s+/).filter(Boolean);

    return {
      submit: formValues.submitToPortal === 'Yes',
      serialNumber: formValues.serialNumber || '',
      claimType: formValues.claimType || '',
      chargeType: formValues.chargeType || '',
      installDate: formValues.installDate || '',
      purchaseDate: formValues.purchaseDate || '',
      authorizationNumber: formValues.authorizationNumber || '',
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
        storeNumber: formValues.storeNumber || '',
        email: formValues.email || '',
        referenceInformation: formValues.referenceInformation || '',
        didYourCompanyComplete: formValues.serviceCallCompleted !== 'No',
      },
      lines: buildClaimLines(),
    };
  };

  const buildWarrantyClaimPayload = () => (
    String(warrantyName || '').trim().toLowerCase() === WARRANTY_TYPES.HOSHIZAKI
      ? buildHoshizakiClaimPayload()
      : buildWelbiltClaimPayload()
  );

  const navigateToWarrantyInfo = result => {
    navigation.navigate(WARRANTYINFO, {
      warrantyName,
      formValues,
      selectedEquipment,
      registryParts,
      partslogo,
      claimResult: result,
      sono,
      custNo: customerId,
      customerName: formValues?.customerName,
      interfacenumber,
      assignmentId: route?.params?.assignmentId ?? 0,
      customerDesc: workOrdersById[assignmentId]?.description,
      WoData: workOrdersById[assignmentId],
    });
  };

  const navigatedToWarrantyInfoRef = useRef(false);

  const handlePostClaims = async () => {
    if (submittingClaim || !canSaveWarranty) return;

    const missing = getMissingRequiredFields();
    if (missing.length > 0) {
      Alert.alert('Missing Required Fields', missing.join(', '));
      return;
    }

    navigatedToWarrantyInfoRef.current = false;
    setSubmittingClaim(true);
    try {
      const payload = buildWarrantyClaimPayload();
      const response = await createWarrantyClaim(payload, warrantyName, {
        onSubmitted: pendingResult => {
          navigatedToWarrantyInfoRef.current = true;
          navigateToWarrantyInfo(pendingResult);
        },
      });
      if (!navigatedToWarrantyInfoRef.current) {
        navigateToWarrantyInfo(response);
      }
    } catch (error) {
    } finally {
      setSubmittingClaim(false);
    }
  };

  if (!canViewWarranty) {
    return null;
  }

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
          <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
        </Pressable>
        <Text style={styles.headerTitle}>{warrantyName ?   `${warrantyName} warranty` : 'Create Warranty'}</Text>
        <View style={styles.headerSpacer} />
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
            showAdd={canAddWarrantyCustomer}
            onAddPress={() => {
              if (!canAddWarrantyCustomer) return;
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
            showAdd={canAddWarrantyEquipment}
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
                {canRemoveWarrantyEquipment && (
                  <Pressable style={styles.equipCardRemove} onPress={handleRemoveEquipment}>
                    <Icon name="trash" size={theme.iconSize.px22} color={Colors.black2} />
                  </Pressable>
                )}
              </View>
            ) : (
              <View style={styles.equipmentEmptyCard}>
                <LockIcon width={theme.iconSize.huge} height={theme.iconSize.huge} />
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
                isDisabled={!canEditWarrantyInfo}
              />
            ) : field.type === 'date' ? (
              <Pressable
                key={field.key}
                onPress={() => {
                  if (!canEditWarrantyInfo) return;
                  setActiveDateField(field.key);
                  setDatePickerVisible(true);
                }}
              >
                <CustomTextInputField
                  label={field.label}
                  required={field.required}
                  placeholder={field.placeholder ?? 'Select Date'}
                  value={formValues[field.key] ?? ''}
                  onChangeText={() => {}}
                  multiline={false}
                  editable={false}
                  rightIconRequire
                  LogoComponent={() => <CalendarIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />}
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
                editable={canEditWarrantyInfo}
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
                <LockIcon width={theme.iconSize.huge} height={theme.iconSize.huge} />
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

      {canSaveWarranty && (
        <Animated.View style={[styles.footer, { transform: [{ translateX: footerSlide }] }]}>
          <Pressable
            onPress={handlePostClaims}
            disabled={submittingClaim}
            style={({ pressed }) => [
              styles.postClaimsButton,
              (pressed || submittingClaim) && styles.postClaimsButtonPressed,
            ]}
            testID={create_warranty_screen_test_ids.post_claims_button}
            accessible={true}
            accessibilityLabel={create_warranty_screen_test_ids.post_claims_button}
          >
            <Text style={styles.postClaimsButtonText}>POST/claims</Text>
          </Pressable>
        </Animated.View>
      )}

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
  headerSpacer: {
    width: 38,
  },
  pressed: {
    opacity: 0.5,
  },
  headerTitle: {
    flex: 1,
    fontSize: theme.fontSize.xl,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    letterSpacing: 0.5,
    textAlign: 'center',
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
    fontSize: theme.fontSize.px17,
    fontFamily: theme.fontFamily.bold,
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
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    textAlign: 'center',
    marginTop: 12,
  },
  equipmentEmptySubtitle: {
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.regular,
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
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  equipCardDetail: {
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.regular,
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
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: theme.fontSize.base,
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
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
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
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: 0.5,
  },
  claimResultBadge: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  claimResultBadgeText: {
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.bold,
    color: Colors.white,
    textTransform: 'capitalize',
  },
});
