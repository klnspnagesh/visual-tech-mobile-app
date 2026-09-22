import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ActivityIndicator,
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
import LaborIcon from '../../assets/Images/Technician.svg';
import SaveIcon from '../../assets/Images/save.svg';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import { dynamic_screen_header_test_ids, create_warranty_screen_test_ids } from '../../utils/AutomationTestId';
import CustomTextInputField from '../../components/CustomTextInputField';
import CustomSearchDropdown from '../../components/CustomSearchDropdown';
import { getCustomerIdByWOId, getCustDeatils } from '../../sqlDatabase/LocalDbComponents/DbCustomer';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { getRegistryDataAync } from '../../services/PartsService';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { createWarrantyClaim, addAndUpdateWarranty, getWarrantyAccounts, getWarrantyTypes } from '../../services/WarrantyService';
import { useLoginDetailsStore } from '../../store/globalStore';
import { getTimeSheetServiceBySponser } from '../../services/StatusChangeService';
import { getManfAndEquipTypesFromDb } from '../../services/EquipmentServices';
import PartsCatalogCard from '../Parts/PartsCatalogCard';
import { SubNavigation } from '../../navigation/SubNavigation';
import { PARTSDETAILS, PARTSSCREEN } from '../../utils/constants';
import { ADDEQUIPMENT, CREATE_WARRANTY, WARRANTYINFO } from '../../utils/constants';
import { getRolePermission } from '../../utils/rolePermissions';
import WorkOrderErrorModal from '../workorder/workorder/modals/WorkOrderErrorModal';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import Strings from '../../utils/Strings';
import {
  CUSTOMER_FIELDS,
  WARRANTY_TYPES,
  getInfoFields,
  CONTACT_FIELDS,
} from './WarrantyFields';
import { buildWarrantyClaimPayload as buildWarrantyClaimPayloadForForm } from './WarrantyPayloads';
import AddWarrantyLaborModal from './AddWarrantyLaborModal';

export const SectionHeader = ({ Icon, title, showAdd, onAddPress, expanded, onToggle, disabled }) => (
  <Pressable
    onPress={onToggle}
    disabled={disabled}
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
          disabled={disabled}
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
  const { sono, assignmentId, warrantyName, workorder_step_id, work_order_workflow_id } = route?.params ?? {};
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
  const [laborExpanded, setLaborExpanded] = useState(true);
  const [laborModalVisible, setLaborModalVisible] = useState(false);
  const [registryParts, setRegistryParts] = useState([]);
  const [registryOpenSerialParts, setRegistryOpenSerialParts] = useState({});
  const [partslogo, setPartslogo] = useState(null);
  const [manufacturerOptions, setManufacturerOptions] = useState([]);
  const [accountOptions, setAccountOptions] = useState([]);
  const [warrantyTypeOptions, setWarrantyTypeOptions] = useState([]);
  const [loadingManufacturerData, setLoadingManufacturerData] = useState(false);
  const [laborLines, setLaborLines] = useState([]);
  const [highlightedFields, setHighlightedFields] = useState([]);
  const [modalErrors, setModalErrors] = useState([]);
  const [errorModal, setErrorModal] = useState(false);
  const [claimSubmittedModal, setClaimSubmittedModal] = useState(false);
  const pendingClaimResultRef = useRef(null);

  const initializedRef = useRef(false);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      (async () => {
        const logo = await getUserFromStorageAsync('companyLogo');
        setPartslogo(logo ? { uri: `file://${logo}` } : require('../../assets/Images/nlogo.png'));
      })();

      if (infoFields.some(field => field.key === 'manufactureCode')) {
        (async () => {
          const { manufacturers } = await getManfAndEquipTypesFromDb();
          setManufacturerOptions(
            (manufacturers || []).map(m => ({ id: String(m.manufacturer_id), name: m.manufacturer_code }))
          );
        })();
      }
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

    if (sono && String(warrantyName || '').trim().toLowerCase().includes(WARRANTY_TYPES.GLOBAL)) {
      (async () => {
        try {
          const data = await getTimeSheetServiceBySponser(sono);
          const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
          setLaborLines(list);
        } catch (_) {}
      })();
    }
  }, [sono, interfacenumber, workComment, billComment, warrantyName]);

  useEffect(() => {
    if (!canViewWarranty) {
      navigation.goBack();
    }
  }, [canViewWarranty]);

  const handleChange = (key, value) => {
    setFormValues(prev => ({ ...prev, [key]: value }));
    if (value) {
      setHighlightedFields(prev => prev.filter(k => k !== key));
    }
  };

  const warrantyVendor = String(warrantyName || '').trim().toLowerCase().replace(/\s+/g, '');

  const handleManufacturerSelect = async item => {
    handleChange('manufactureCode', item.name ?? '');
    handleChange('AccountNumber', '');
    handleChange('warrantyType', '');
    setAccountOptions([]);
    setWarrantyTypeOptions([]);
    setLoadingManufacturerData(true);
    await Promise.all([
      (async () => {
        try {
          const accounts = await getWarrantyAccounts(warrantyVendor, item.name);
          setAccountOptions(
            accounts.map(acc => ({ id: acc.loginName || acc.accountNumber, name: acc.accountNumber }))
          );
        } catch (_) {}
      })(),
      (async () => {
        try {
          const types = await getWarrantyTypes(warrantyVendor, item.name);
          const mapped = types.map(t => ({ id: t.WarrantyCode, name: t.WarrantyCode, description: t.WarrantyDesc, raw: t }));
          console.log('[CreateWarrantyScreen] warrantyTypeOptions:', JSON.stringify(mapped));
          setWarrantyTypeOptions(mapped);
        } catch (error) {
          console.log('[CreateWarrantyScreen] getWarrantyTypes error:', error?.status, error?.message, JSON.stringify(error?.data));
        }
      })(),
    ]);
    setLoadingManufacturerData(false);
  };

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

  const handleRemoveRegistryPart = lineItemId => {
    setRegistryParts(prev => prev.filter(part => part.line_item_id !== lineItemId));
  };

  const handleRemoveLaborLine = timesheetId => {
    setLaborLines(prev => prev.filter(line => line.work_order_timesheet_id !== timesheetId));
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
      if (field.required && !formValues[field.key]) missing.push(field);
    });
    infoFields.forEach(field => {
      if (field.required && !formValues[field.key]) missing.push(field);
    });
    return missing;
  };

  const HandleCloseErrorModal = () => setErrorModal(false);

  const buildWarrantyClaimPayload = () => buildWarrantyClaimPayloadForForm({
    warrantyName,
    formValues,
    customerRaw,
    registryParts,
    laborLines,
    primaryContact,
    interfacenumber,
    sono,
    selectedWarrantyType: warrantyTypeOptions.find(o => o.name === formValues.warrantyType)?.raw,
  });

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

  const handlePostClaims = async () => {
    if (submittingClaim || !canSaveWarranty) return;

    const missing = getMissingRequiredFields();
    if (missing.length > 0) {
      setModalErrors(missing.map(field => field.label));
      setHighlightedFields(missing.map(field => field.key));
      setErrorModal(true);
      return;
    }

    setSubmittingClaim(true);
    try {
      const payload = buildWarrantyClaimPayload();
      console.log('[WarrantyClaim] submitting claim payload:', JSON.stringify(payload));
      const response = await createWarrantyClaim(payload, warrantyName);
      console.log('[WarrantyClaim] submit response:', JSON.stringify(response));

      try {
        const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID] ?? 0;
        await addAndUpdateWarranty({
          warranty_id: 0,
          serial_number: formValues.serialNumber || '',
          manufacturer_code: formValues.manufactureCode || '',
          model_number: formValues.modelNumber || '',
          claim_id: response?.jobId ? String(response.jobId) : '',
          is_submitted: formValues.submitToPortal === 'Yes',
          pdf_url: '',
          warranty_details: payload,
          sponsor_id: useLoginDetailsStore.getState()?.[Strings.SPONSOR] ?? 0,
          created_by: userId,
          modified_by: userId,
        });
      } catch (saveError) {
        console.log('[WarrantyClaim] AddAndUpdateWarranty error:', saveError?.message);
      }

      if (response?.jobId && String(response?.status).toLowerCase() === 'pending') {
        pendingClaimResultRef.current = response;
        setClaimSubmittedModal(true);
      } else {
        navigateToWarrantyInfo(response);
      }
    } catch (error) {
      console.log('[WarrantyClaim] submit error:', error?.message);
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleClaimSubmittedOk = () => {
    setClaimSubmittedModal(false);
    navigateToWarrantyInfo(pendingClaimResultRef.current);
    pendingClaimResultRef.current = null;
  };

  if (!canViewWarranty) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: activeDropdownId ? 'rgba(0,0,0,.2)' : Colors.white },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          disabled={Boolean(activeDropdownId)}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          testID={dynamic_screen_header_test_ids.back_button}
          accessible={true}
          accessibilityLabel={dynamic_screen_header_test_ids.back_button}
        >
          <ArrowIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {warrantyName
            ? /warranty/i.test(warrantyName)
              ? warrantyName
              : `${warrantyName} warranty`
            : 'Create Warranty'}
        </Text>
        {canSaveWarranty ? (
          <Pressable
            onPress={handlePostClaims}
            disabled={submittingClaim || Boolean(activeDropdownId)}
            hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            testID={create_warranty_screen_test_ids.post_claims_button}
            accessible={true}
            accessibilityLabel={create_warranty_screen_test_ids.post_claims_button}
          >
            {submittingClaim ? (
              <ActivityIndicator size="small" color={Colors.blue7} />
            ) : (
              <SaveIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
            )}
          </Pressable>
        ) : (
          <View style={styles.headerSpacer} />
        )}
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
            disabled={Boolean(activeDropdownId)}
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
              editable={field.editable && !activeDropdownId}
              rightIconRequire={field.rightIconRequire}
              LogoComponent={field.LogoComponent}
              errorBorder={highlightedFields.includes(field.key)}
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
            disabled={Boolean(activeDropdownId)}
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
                  <Pressable
                    style={styles.equipCardRemove}
                    onPress={handleRemoveEquipment}
                    disabled={Boolean(activeDropdownId)}
                  >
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
            disabled={Boolean(activeDropdownId)}
          />
          {infoExpanded && infoFields.map(field =>
            field.type === 'dropdown' ? (
              <CustomSearchDropdown
                key={field.key}
                data={
                  field.key === 'manufactureCode' ? manufacturerOptions :
                  field.key === 'AccountNumber' ? accountOptions :
                  field.key === 'warrantyType' ? warrantyTypeOptions :
                  field.data
                }
                dropDownLabel={field.label}
                isRequired={field.required}
                placeholder={
                  (field.key === 'AccountNumber' || field.key === 'warrantyType') && loadingManufacturerData
                    ? 'Loading...'
                    : `Select ${field.label}`
                }
                dropdownNameLabel="name"
                dropdownIdLabel="id"
                dropDownDescription={field.key === 'warrantyType' ? 'description' : undefined}
                value={formValues[field.key] ?? ''}
                onItemSelect={
                  field.key === 'manufactureCode'
                    ? handleManufacturerSelect
                    : item => handleChange(field.key, item.name ?? '')
                }
                onDropDownActive={id => setActiveDropdownId(id)}
                activeDropdownId={activeDropdownId}
                setActiveDropdownId={setActiveDropdownId}
                isLabelRequired
                isHighlight={highlightedFields.includes(field.key)}
                isDisabled={
                  !canEditWarrantyInfo ||
                  ((field.key === 'AccountNumber' || field.key === 'warrantyType') &&
                    (!formValues.manufactureCode || loadingManufacturerData))
                }
              />
            ) : field.type === 'date' ? (
              <Pressable
                key={field.key}
                onPress={() => {
                  if (!canEditWarrantyInfo) return;
                  setActiveDateField(field.key);
                  setDatePickerVisible(true);
                }}
                disabled={Boolean(activeDropdownId)}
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
                  errorBorder={highlightedFields.includes(field.key)}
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
                editable={canEditWarrantyInfo && !activeDropdownId}
                errorBorder={highlightedFields.includes(field.key)}
              />
            )
          )}
        </View>
        {/* Parts Registry Section */}
        <View style={styles.section}>
          <SectionHeader
            Icon={RegistryIcon}
            title="Registry"
            showAdd={true}
            onAddPress={() => SubNavigation({
              to: PARTSSCREEN,
              navigation,
              params: {
                sono,
                custNo: customerId,
                customerName: formValues?.customerName,
                onLocalSave: items => setRegistryParts(prev => [...prev, ...items]),
              },
            })}
            expanded={partsExpanded}
            onToggle={() => setPartsExpanded(v => !v)}
            disabled={Boolean(activeDropdownId)}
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
                <View key={String(part.line_item_id)} style={styles.dimWrapper}>
                <PartsCatalogCard
                  product={part}
                  value={part.line_item_count}
                  partslogo={partslogo}
                  screenName="Registry"
                  handleAddPress={() => {}}
                  handleDecrement={() => {}}
                  handleIncrement={() => {}}
                  handleManualChange={() => {}}
                  onDeletePress={() => handleRemoveRegistryPart(part.line_item_id)}
                  showDeleteWhenReadOnly
                  navigateToPartsDetails={part => SubNavigation({ to: PARTSDETAILS, params: { ...part, partslogo }, navigation })}
                  handleBarcodeScan={() => {}}
                  onToggleSerialParts={() => setRegistryOpenSerialParts(prev => ({
                    ...prev,
                    [part.line_item_id]: !prev[part.line_item_id],
                  }))}
                  disbleToggleSerialParts={!(part?.data?.length > 0)}
                  readOnly
                  editingPartNumber={null}
                  setEditingPartNumber={() => {}}
                  serialData={part.data ?? []}
                  isSerialOpen={!!registryOpenSerialParts[part.line_item_id]}
                  partSerialChecksApiData={{}}
                  onSerialCheck={() => {}}
                  onEditCost={() => {}}
                  section={part}
                  sectionId={part.line_item_id}
                />
                {activeDropdownId && <View style={styles.dimOverlay} pointerEvents="auto" />}
                </View>
              ))
            )
          )}
        </View>

        {/* Labor Section */}
        <View style={styles.section}>
          <SectionHeader
            Icon={LaborIcon}
            title="Labor"
            showAdd={canEditWarrantyInfo}
            onAddPress={() => setLaborModalVisible(true)}
            expanded={laborExpanded}
            onToggle={() => setLaborExpanded(v => !v)}
            disabled={Boolean(activeDropdownId)}
          />
          {laborExpanded && (
            laborLines.length === 0 ? (
              <View style={styles.equipmentEmptyCard}>
                <LockIcon width={48} height={48} />
                <Text style={styles.equipmentEmptyTitle}>No labor entries</Text>
                <Text style={styles.equipmentEmptySubtitle}>
                  Time sheet entries for this work order will appear here.
                </Text>
              </View>
            ) : (
              laborLines.map(line => (
                <View key={line.work_order_timesheet_id ?? line.interface_number} style={styles.dimWrapper}>
                <View style={styles.laborCard}>
                  <View style={styles.laborIconCircle}>
                    <Icon name="time-outline" size={theme.iconSize.xs} color={Colors.black3} />
                  </View>
                  <Text style={styles.laborInterfaceNumber} numberOfLines={1}>
                    {line.technician_name || line.interface_number}
                  </Text>
                  <View style={styles.laborValuesCol}>
                    <Text style={styles.laborAmount}>
                      $ {Number(line.charge_amount || 0).toFixed(2)}
                    </Text>
                    <Text style={styles.laborHours}>
                      {Number(line.work_hours || 0).toFixed(2)} hrs
                    </Text>
                  </View>
                  <Pressable
                    style={styles.laborDeleteButton}
                    onPress={() => handleRemoveLaborLine(line.work_order_timesheet_id)}
                    disabled={Boolean(activeDropdownId)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Icon name="trash-outline" size={theme.iconSize.sm} color={Colors.black} />
                  </Pressable>
                </View>
                {activeDropdownId && <View style={styles.dimOverlay} pointerEvents="auto" />}
                </View>
              ))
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

      <WorkOrderErrorModal
        errorModal={errorModal}
        HandleCloseErrorModal={HandleCloseErrorModal}
        modalErrors={modalErrors}
        onErrorPress={HandleCloseErrorModal}
      />

      <ShowMessageModal
        messageModalVisible={claimSubmittedModal}
        showMessage="Your warranty claim has been submitted and is being processed. You will be notified when the processing is complete."
        primaryResponseButton={Strings.BTNPOSITIVE}
        handleMessageModal={handleClaimSubmittedOk}
        closeModal={handleClaimSubmittedOk}
        centerMessage
      />

      <AddWarrantyLaborModal
        visible={laborModalVisible}
        onClose={() => setLaborModalVisible(false)}
        onSave={item => {
          setLaborLines(prev => [...prev, item]);
          setLaborModalVisible(false);
        }}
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
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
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
  dimWrapper: {
    position: 'relative',
  },
  dimOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,.2)',
    borderRadius: 8,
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
  laborCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    backgroundColor: Colors.white,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  laborIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.gray4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  laborInterfaceNumber: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  laborValuesCol: {
    alignItems: 'flex-end',
  },
  laborAmount: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  laborHours: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.px11,
    color: Colors.gray6,
    marginTop: 2,
  },
  laborDeleteButton: {
    borderWidth: 1.5,
    borderColor: Colors.blue7,
    borderRadius: 10,
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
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
