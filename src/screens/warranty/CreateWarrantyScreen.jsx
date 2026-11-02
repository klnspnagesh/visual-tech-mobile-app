import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Colors from '../../utils/Colors';
import { styles } from './WarrantyStyles';
import { getCustomerIdByWOId, getCustDeatils } from '../../sqlDatabase/LocalDbComponents/DbCustomer';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { getRegistryDataAync } from '../../services/PartsService';
import { getCompanyLogoSource } from '../../services/LocalDeviceStorage';
import { createWarrantyClaim, addAndUpdateWarranty, getWarrantyAccounts, getWarrantyTypes } from '../../services/WarrantyService';
import { useLoginDetailsStore } from '../../store/globalStore';
import { getTimeSheetServiceBySponser } from '../../services/StatusChangeService';
import { getManfAndEquipTypesFromDb } from '../../services/EquipmentServices';
import { SubNavigation } from '../../navigation/SubNavigation';
import { PARTSSCREEN } from '../../utils/constants';
import { ADDEQUIPMENT, CREATE_WARRANTY, WARRANTYINFO, PDFCOMVIEW } from '../../utils/constants';
import { generateAoSmithWarrantyPdf } from './utils/AoSmithWarrantyPdf';
import { getRolePermission } from '../../utils/rolePermissions';
import WorkOrderErrorModal from '../workorder/workorder/modals/WorkOrderErrorModal';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import Strings from '../../utils/Strings';
import {
  CUSTOMER_FIELDS,
  WARRANTY_TYPES,
  getInfoFields,
} from './utils/WarrantyFields';
import { buildWarrantyClaimPayload as buildWarrantyClaimPayloadForForm } from './utils/WarrantyPayloads';
import AddWarrantyLaborModal from './modals/AddWarrantyLaborModal';
import WarrantyCustomerSection from './components/sections/CustomerSection';
import WarrantyEquipmentSection from './components/sections/EquipmentSection';
import WarrantyInfoFieldsSection from './components/sections/InfoFieldsSection';
import WarrantyRegistrySection from './components/sections/RegistrySection';
import WarrantyLaborSection from './components/sections/LaborSection';
import WarrantyMainHeader from './components/sections/MainHeader';
import useWorkflowDataStore from '../workflow/WorkflowStore/stores/WorkflowDataStore';
import { updateStepComplete } from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../workflow/components/utils/CompletionUtils/wfCompleteEvaluation';

const CUSTOMER_KEY_SET = new Set(CUSTOMER_FIELDS.map(f => f.key));

const CreateWarrantyScreen = ({ route, navigation }) => {
  const { sono, assignmentId, warrantyName, workorder_step_id, work_order_workflow_id } = route?.params ?? {};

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

  const [customerValues, setCustomerValues] = useState({});
  const [infoValues, setInfoValues] = useState(() => (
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
  const [activeDateFieldMode, setActiveDateFieldMode] = useState('date');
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
  const customerNameRef = useRef('');

  const latestRef = useRef({});
  latestRef.current = {
    customerValues,
    infoValues,
    customerRaw,
    registryParts,
    laborLines,
    primaryContact,
    selectedEquipment,
    partslogo,
    warrantyTypeOptions,
    submittingClaim,
    canSaveWarranty,
    warrantyName,
    interfacenumber,
    sono,
    customerId,
    workOrdersById,
    assignmentId,
    infoFields,
    assignmentIdParam: route?.params?.assignmentId ?? 0,
    workorder_step_id,
  };

  useEffect(() => {
    customerNameRef.current = customerValues.customerName;
  }, [customerValues.customerName]);

  const initializedRef = useRef(false);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      (async () => {
        setPartslogo(await getCompanyLogoSource());
      })();

      if (infoFields.some(field => field.key === 'manufactureCode')) {
        (async () => {
          const { manufacturers } = await getManfAndEquipTypesFromDb();
          setManufacturerOptions(
            (manufacturers || []).map(m => ({
              id: String(m.manufacturer_id),
              name: m.manufacturer_code,
              description: m.manufacturer_description || undefined,
            }))
          );
        })();
      }
    }

    if (workComment || billComment) {
      setInfoValues(prev => ({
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
          setCustomerValues(prev => ({
            ...prev,
            customerName: customer.name || '',
            customerPhone: customer.telephone || '',
            customerEmail: customer.email || '',
            address: addrParts.join(', '),
          }));
          setInfoValues(prev => ({
            ...prev,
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

  const handleChange = useCallback((key, value) => {
    if (CUSTOMER_KEY_SET.has(key)) {
      setCustomerValues(prev => ({ ...prev, [key]: value }));
    } else {
      setInfoValues(prev => ({ ...prev, [key]: value }));
    }
    if (value) {
      setHighlightedFields(prev => (prev.includes(key) ? prev.filter(k => k !== key) : prev));
    }
  }, []);

  const warrantyVendor = String(warrantyName || '').trim().toLowerCase().replace(/\s+/g, '');

  const handleManufacturerSelect = useCallback(async item => {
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
            accounts.map(acc => ({
              id: acc.accountNumber,
              name: acc.accountNumber,
              description: acc.description || undefined,
            }))
          );
        } catch (_) {}
      })(),
      (async () => {
        try {
          const types = await getWarrantyTypes(warrantyVendor, item.name);
          const mapped = types.map(t => ({ id: t.WarrantyCode, name: t.WarrantyCode, description: t.WarrantyDesc, raw: t }));
          setWarrantyTypeOptions(mapped);
        } catch (error) {
        }
      })(),
    ]);
    setLoadingManufacturerData(false);
  }, [warrantyVendor, handleChange]);

  const handleEquipSelection = useCallback(equipment => {
    setSelectedEquipment(equipment);
    setInfoValues(prev => ({
      ...prev,
      serialNumber: equipment?.serial_number || '',
      modelNumber: equipment?.model_number || '',
      installDate: equipment?.install_date || prev.installDate,
    }));
  }, []);

  const handleRemoveEquipment = useCallback(() => {
    if (!canRemoveWarrantyEquipment) return;
    setSelectedEquipment(null);
    setInfoValues(prev => ({
      ...prev,
      serialNumber: '',
      modelNumber: '',
      installDate: '',
    }));
  }, [canRemoveWarrantyEquipment]);

  const handleRemoveRegistryPart = useCallback(lineItemId => {
    setRegistryParts(prev => prev.filter(part => part.line_item_id !== lineItemId));
  }, []);

  const handleToggleSerialPart = useCallback(lineItemId => {
    setRegistryOpenSerialParts(prev => ({
      ...prev,
      [lineItemId]: !prev[lineItemId],
    }));
  }, []);

  const handleRemoveLaborLine = useCallback(timesheetId => {
    setLaborLines(prev => prev.filter(line => line.work_order_timesheet_id !== timesheetId));
  }, []);

  const HandleAddEquipment = useCallback(() => {
    if (!canAddWarrantyEquipment) return;
    SubNavigation({
      to: ADDEQUIPMENT,
      navigation: navigation,
      params: {
        sono: sono,
        custNo: customerId,
        customerName: customerNameRef.current,
        work_order_workflow_id: 0,
        workorder_step_id: 0,
        pageName: CREATE_WARRANTY,
        type: 'Add',
        assignmentId: route?.params?.assignmentId ?? 0,
        handleEquipSelectionInAddWorkflow: handleEquipSelection,
      },
    });
  }, [canAddWarrantyEquipment, navigation, sono, customerId, route?.params?.assignmentId, handleEquipSelection]);

  const handleAddRegistryParts = useCallback(() => {
    SubNavigation({
      to: PARTSSCREEN,
      navigation,
      params: {
        sono,
        custNo: customerId,
        customerName: customerNameRef.current,
        onLocalSave: items => setRegistryParts(prev => [...prev, ...items]),
      },
    });
  }, [navigation, sono, customerId]);

  const handleDateConfirm = useCallback(date => {
    const d = new Date(date);
    const formatted = activeDateFieldMode === 'time'
      ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setActiveDateField(current => {
      if (current) handleChange(current, formatted);
      return current;
    });
    setDatePickerVisible(false);
    setActiveDateField(null);
  }, [handleChange, activeDateFieldMode]);

  const handleDatePress = useCallback((key, mode = 'date') => {
    setActiveDateField(key);
    setActiveDateFieldMode(mode);
    setDatePickerVisible(true);
  }, []);

  const handleDatePickerCancel = useCallback(() => setDatePickerVisible(false), []);

  const toggleCustomerExpanded = useCallback(() => setCustomerExpanded(v => !v), []);
  const toggleEquipmentExpanded = useCallback(() => setEquipmentExpanded(v => !v), []);
  const toggleInfoExpanded = useCallback(() => setInfoExpanded(v => !v), []);
  const togglePartsExpanded = useCallback(() => setPartsExpanded(v => !v), []);
  const toggleLaborExpanded = useCallback(() => setLaborExpanded(v => !v), []);

  const handleAddCustomer = useCallback(() => {
    if (!canAddWarrantyCustomer) return;
    navigation.navigate('AllCustomers', {
      getUserFromStorage: customer => {
        const addrParts = [customer.address, customer.city, customer.state, customer.zip_code].filter(Boolean);
        setCustomerId(customer.customer_id);
        setCustomerValues(prev => ({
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
  }, [canAddWarrantyCustomer, navigation]);

  const openLaborModal = useCallback(() => setLaborModalVisible(true), []);
  const closeLaborModal = useCallback(() => setLaborModalVisible(false), []);
  const handleSaveLaborLine = useCallback(item => {
    setLaborLines(prev => [...prev, item]);
    setLaborModalVisible(false);
  }, []);

  const getMissingRequiredFields = useCallback(() => {
    const { customerValues, infoFields, infoValues } = latestRef.current;
    const missing = [];
    CUSTOMER_FIELDS.forEach(field => {
      if (field.required && !customerValues[field.key]) missing.push(field);
    });
    infoFields.forEach(field => {
      if (field.required && !infoValues[field.key]) missing.push(field);
    });
    return missing;
  }, []);

  const HandleCloseErrorModal = useCallback(() => setErrorModal(false), []);

  const buildWarrantyClaimPayload = useCallback(() => {
    const {
      warrantyName, customerValues, infoValues, customerRaw, registryParts,
      laborLines, primaryContact, interfacenumber, sono, warrantyTypeOptions,
    } = latestRef.current;
    return buildWarrantyClaimPayloadForForm({
      warrantyName,
      formValues: { ...customerValues, ...infoValues },
      customerRaw,
      registryParts,
      laborLines,
      primaryContact,
      interfacenumber,
      sono,
      selectedWarrantyType: warrantyTypeOptions.find(o => o.name === infoValues.warrantyType)?.raw,
    });
  }, []);

  const navigateToWarrantyInfo = useCallback(result => {
    const {
      warrantyName, customerValues, infoValues, selectedEquipment, registryParts,
      partslogo, sono, customerId, interfacenumber, workOrdersById, assignmentId, assignmentIdParam,
    } = latestRef.current;
    navigation.navigate(WARRANTYINFO, {
      warrantyName,
      formValues: { ...customerValues, ...infoValues },
      selectedEquipment,
      registryParts,
      partslogo,
      claimResult: result,
      sono,
      custNo: customerId,
      customerName: customerValues?.customerName,
      interfacenumber,
      assignmentId: assignmentIdParam,
      customerDesc: workOrdersById[assignmentId]?.description,
      WoData: workOrdersById[assignmentId],
    });
  }, [navigation]);

  // A.O. Smith has no ERP claim to fetch, so AddWarrantyComponent's hasWarrantyClaim
  // auto-check never fires for it - mark the workflow step complete here instead,
  // once the claim summary PDF has actually been generated.
  const completeWarrantyWorkflowStep = useCallback(async (stepId, sonoVal, assignmentIdVal) => {
    if (!stepId) return;
    const { stepsById, updateStep } = useWorkflowDataStore.getState();
    const step = stepsById[stepId];
    if (!step || step.step_complete === 1) return;
    try {
      const specificStep = { ...step, step_complete: 1 };
      updateStep(stepId, specificStep);
      await updateStepComplete(stepId, false);
      await processWorkflowCompletion({ specificStep, sono: sonoVal, assignmentId: assignmentIdVal });
    } catch (_) {}
  }, []);

  const handlePostClaims = useCallback(async () => {
    const {
      submittingClaim, canSaveWarranty, warrantyName, infoValues,
      customerValues, primaryContact, workOrdersById, assignmentId,
      workorder_step_id, sono,
    } = latestRef.current;
    if (submittingClaim || !canSaveWarranty) return;

    const missing = getMissingRequiredFields();
    if (missing.length > 0) {
      setModalErrors(missing.map(field => field.label));
      setHighlightedFields(missing.map(field => field.key));
      setErrorModal(true);
      return;
    }

    const normalizedWarrantyName = String(warrantyName || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normalizedWarrantyName === 'aosmith') {
      setSubmittingClaim(true);
      try {
        const filePath = await generateAoSmithWarrantyPdf({
          unit: { serial: infoValues.serialNumber, model: infoValues.modelNumber },
          owner: {
            name: customerValues.customerName,
            phone: customerValues.customerPhone,
            email: customerValues.customerEmail,
            address: customerValues.address,
          },
          service: {
            failureDate: infoValues.failureDate,
            reason: workOrdersById[assignmentId]?.description || '',
            correctiveAction: workOrdersById[assignmentId]?.bill_comment || '',
          },
          servicer: {
            name: primaryContact.name || `${primaryContact.first_name ?? ''} ${primaryContact.last_name ?? ''}`.trim() || '',
            email: primaryContact.email || '',
          },
        });
        await completeWarrantyWorkflowStep(workorder_step_id, sono, assignmentId);
        SubNavigation({
          to: PDFCOMVIEW,
          navigation,
          params: { fileName: 'AOSmithWarrantyClaimSummary', title: 'A.O.Smith Warranty Claim Summary', filePath, action: 'view', popCount: 2 },
        });
      } catch (error) {
        setModalErrors(['Failed to generate warranty PDF.']);
        setErrorModal(true);
      } finally {
        setSubmittingClaim(false);
      }
      return;
    }

    setSubmittingClaim(true);
    try {
      const payload = buildWarrantyClaimPayload();
      const response = await createWarrantyClaim(payload, warrantyName);

      try {
        const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID] ?? 0;
        await addAndUpdateWarranty({
          warranty_id: 0,
          serial_number: infoValues.serialNumber || '',
          manufacturer_code: infoValues.manufactureCode || '',
          model_number: infoValues.modelNumber || '',
          claim_id: response?.jobId ? String(response.jobId) : '',
          is_submitted: infoValues.submitToPortal === 'Yes',
          pdf_url: '',
          warranty_details: payload,
          sponsor_id: useLoginDetailsStore.getState()?.[Strings.SPONSOR] ?? 0,
          created_by: userId,
          modified_by: userId,
          warranty_type: warrantyName || '',
        });
      } catch (saveError) {
      }

      if (response?.jobId && String(response?.status).toLowerCase() === 'pending') {
        pendingClaimResultRef.current = response;
        setClaimSubmittedModal(true);
      } else {
        navigateToWarrantyInfo(response);
      }
    } catch (error) {
    } finally {
      setSubmittingClaim(false);
    }
  }, [getMissingRequiredFields, buildWarrantyClaimPayload, navigateToWarrantyInfo, navigation, completeWarrantyWorkflowStep]);

  const handleClaimSubmittedOk = useCallback(() => {
    setClaimSubmittedModal(false);
    navigateToWarrantyInfo(pendingClaimResultRef.current);
    pendingClaimResultRef.current = null;
  }, [navigateToWarrantyInfo]);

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
      <WarrantyMainHeader
        navigation={navigation}
        activeDropdownId={activeDropdownId}
        warrantyName={warrantyName}
        canSaveWarranty={canSaveWarranty}
        submittingClaim={submittingClaim}
        handlePostClaims={handlePostClaims}
      />

      <KeyboardAwareScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <WarrantyCustomerSection
          canAddWarrantyCustomer={canAddWarrantyCustomer}
          customerExpanded={customerExpanded}
          onToggleExpand={toggleCustomerExpanded}
          activeDropdownId={activeDropdownId}
          customerValues={customerValues}
          onChange={handleChange}
          highlightedFields={highlightedFields}
          primaryContact={primaryContact}
          onAddCustomer={handleAddCustomer}
        />

        <WarrantyEquipmentSection
          selectedEquipment={selectedEquipment}
          canAddWarrantyEquipment={canAddWarrantyEquipment}
          canRemoveWarrantyEquipment={canRemoveWarrantyEquipment}
          equipmentExpanded={equipmentExpanded}
          onToggleExpand={toggleEquipmentExpanded}
          activeDropdownId={activeDropdownId}
          onAddEquipment={HandleAddEquipment}
          onRemoveEquipment={handleRemoveEquipment}
        />

        <WarrantyInfoFieldsSection
          infoFields={infoFields}
          infoExpanded={infoExpanded}
          onToggleExpand={toggleInfoExpanded}
          activeDropdownId={activeDropdownId}
          setActiveDropdownId={setActiveDropdownId}
          infoValues={infoValues}
          onChange={handleChange}
          highlightedFields={highlightedFields}
          canEditWarrantyInfo={canEditWarrantyInfo}
          manufacturerOptions={manufacturerOptions}
          accountOptions={accountOptions}
          warrantyTypeOptions={warrantyTypeOptions}
          loadingManufacturerData={loadingManufacturerData}
          onManufacturerSelect={handleManufacturerSelect}
          onDatePress={handleDatePress}
        />

        <WarrantyRegistrySection
          registryParts={registryParts}
          partsExpanded={partsExpanded}
          onToggleExpand={togglePartsExpanded}
          activeDropdownId={activeDropdownId}
          partslogo={partslogo}
          navigation={navigation}
          registryOpenSerialParts={registryOpenSerialParts}
          onAddParts={handleAddRegistryParts}
          onDelete={handleRemoveRegistryPart}
          onToggleSerial={handleToggleSerialPart}
        />

        <WarrantyLaborSection
          laborLines={laborLines}
          laborExpanded={laborExpanded}
          onToggleExpand={toggleLaborExpanded}
          activeDropdownId={activeDropdownId}
          canEditWarrantyInfo={canEditWarrantyInfo}
          onAddLabor={openLaborModal}
          onRemove={handleRemoveLaborLine}
        />
      </KeyboardAwareScrollView>

      <DateTimePickerModal
        isVisible={datePickerVisible}
        mode={activeDateFieldMode}
        onConfirm={handleDateConfirm}
        onCancel={handleDatePickerCancel}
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
        onClose={closeLaborModal}
        onSave={handleSaveLaborLine}
      />
    </View>
  );
};

export default CreateWarrantyScreen;
