import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, InteractionManager } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Colors from '../../utils/Colors';
import { styles } from './WarrantyStyles';
import { getCustomerIdByWOId, getCustDeatils } from '../../sqlDatabase/LocalDbComponents/DbCustomer';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { getRegistryDataAync } from '../../services/PartsService';
import { getCompanyLogoSource } from '../../services/LocalDeviceStorage';
import { createWarrantyClaim, addAndUpdateWarranty, extractWarrantyId, getWarrantyAccounts, getWarrantyTypes, notifyWarrantyClaim, validateWarrantySerial } from '../../services/WarrantyService';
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
  getCheckingSerialMessage,
  getInfoFields,
  getInvalidSerialMessage,
  getValidSerialMessage,
  isWelbiltWarranty,
} from './utils/WarrantyFields';
import {
  buildWarrantyClaimPayload as buildWarrantyClaimPayloadForForm,
  buildWarrantyViewForm,
  getJobClaimNumber,
  parseWarrantyDetails,
  viewFormToValues,
} from './utils/WarrantyPayloads';
import { getWelbiltDateErrors, getWelbiltServiceDelays, isWelbiltServiceDelayed } from './utils/WelbiltDateRules';
import AddWarrantyLaborModal from './modals/AddWarrantyLaborModal';
import ReasonForDelayModal from './modals/ReasonForDelayModal';
import WarrantyCustomerSection from './components/sections/CustomerSection';
import WarrantyEquipmentSection from './components/sections/EquipmentSection';
import WarrantyInfoFieldsSection from './components/sections/InfoFieldsSection';
import WarrantyRegistrySection from './components/sections/RegistrySection';
import WarrantyLaborSection from './components/sections/LaborSection';
import WarrantyMainHeader from './components/sections/MainHeader';
import useWorkflowDataStore from '../workflow/WorkflowStore/stores/WorkflowDataStore';
import { updateStepComplete } from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../workflow/components/utils/CompletionUtils/wfCompleteEvaluation';
import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughScroller, useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { CREATE_WARRANTY_TOUR_ID, CREATE_WARRANTY_WALKTHROUGH_STEPS } from './CreateWarrantyWalkthrough';
import { renameText } from '../../Hooks/usePageNames';

const CUSTOMER_KEY_SET = new Set(CUSTOMER_FIELDS.map(f => f.key));
const NO_FIELD_ERRORS = {};
const NO_FIELD_STATUSES = {};
const NO_SERIAL_CHECK = { status: 'idle', message: '' };
// Hoshizaki's Distributor / Vendor, filled from the equipment's manufacturer
// like VTWeb's HandleSelectEquipment.
const getEquipmentVendor = equipment => {
  const vendor = equipment?.manufacturer_id || equipment?.manufacturer_code;
  return vendor ? String(vendor) : '';
};
const NO_CLAIM_NUMBER_MESSAGE =
  "This claim has no Welbilt claim number yet, so it can't be updated on the portal. Saving again would create a duplicate claim.";

const CreateWarrantyScreen = ({ route, navigation }) => {
  const { sono, assignmentId, warrantyName, workorder_step_id, work_order_workflow_id } = route?.params ?? {};

  const canViewWarranty = getRolePermission('warranty.view');
  const canSaveWarranty = getRolePermission('warranty.details.actions.save');
  const canAddWarrantyCustomer = getRolePermission('warranty.details.customer.add');
  const canAddWarrantyEquipment = getRolePermission('warranty.details.equipment.add');
  const canRemoveWarrantyEquipment = getRolePermission('warranty.details.equipment.remove');
  const canEditWarrantyInfo = getRolePermission('warranty.details.warrantyInfo.edit');
  const canEditWarranty = getRolePermission('warranty.details.edit');

  // Page tour: the sections it points at, and the ScrollView it scrolls to
  // reach them. Save / edit register in MainHeader.
  const tourScrollRef = useRef(null);
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(CREATE_WARRANTY_TOUR_ID, tourScrollRef, tourScrollYRef);
  const customerTourRef = useWalkthroughTarget(CREATE_WARRANTY_TOUR_ID, 'customer');
  const equipmentTourRef = useWalkthroughTarget(CREATE_WARRANTY_TOUR_ID, 'equipment');
  const infoTourRef = useWalkthroughTarget(CREATE_WARRANTY_TOUR_ID, 'info');
  const registryTourRef = useWalkthroughTarget(CREATE_WARRANTY_TOUR_ID, 'registry');
  const laborTourRef = useWalkthroughTarget(CREATE_WARRANTY_TOUR_ID, 'labor');
  const handleTourScroll = useCallback(e => {
    tourScrollYRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const infoFields = React.useMemo(() => getInfoFields(warrantyName), [warrantyName]);
  const isWelbilt = isWelbiltWarranty(warrantyName);
  const normalizedName = String(warrantyName || '').trim().toLowerCase();
  const isHoshizaki = normalizedName.includes(WARRANTY_TYPES.HOSHIZAKI);
  // Vendors whose saved row gets the portal's claim number once the job
  // finishes (and customer/view_data in warranty_details), same as VTWeb.
  const linksClaimNumber = isWelbilt
    || isHoshizaki
    || normalizedName.includes(WARRANTY_TYPES.GLOBAL);
  // Vendors whose saved row keeps customer/view_data in warranty_details, so the claim
  // opened from its card shows its form, parts and labor. Hatco has no claim number to
  // link, but its card view needs view_data all the same.
  const savesViewData = linksClaimNumber || normalizedName.includes(WARRANTY_TYPES.HATCO);

  // A saved claim opened from its card (Records/Fetch row): shown read-only,
  // filled from warranty_details.view_data. Edit (Welbilt only) updates that
  // row and that portal claim instead of creating new ones.
  const viewWarranty = route?.params?.viewWarranty ?? null;
  const viewData = React.useMemo(() => parseWarrantyDetails(viewWarranty)?.view_data ?? null, [viewWarranty]);
  // A claim just submitted from here, sent back by WarrantyInfo's Edit
  // (Welbilt only): { warrantyId, claimId, claimResult }. Save then updates
  // that row and portal claim, same as one opened from its card.
  const [editingSavedClaim, setEditingSavedClaim] = useState(null);
  const savedWarrantyId = Number(viewWarranty?.warranty_id) || Number(editingSavedClaim?.warrantyId) || 0;
  const existingClaimNumber = viewWarranty?.claim_id || editingSavedClaim?.claimId || '';
  const initialViewValues = React.useMemo(
    () => (viewData?.form ? viewFormToValues(viewData.form, infoFields) : null),
    [viewData, infoFields],
  );

  const assignments = useWorkOrderListStore(state => state.assignments);
  const contactsById = useWorkOrderListStore(state => state.contactsById);
  const workOrdersById = useWorkOrderListStore(state => state.workOrdersById);
  const interfacenumber = workOrdersById[assignmentId]?.interfacenumber;
  const workComment = workOrdersById[assignmentId]?.work_comment;
  const billComment = workOrdersById[assignmentId]?.bill_comment;
  // The work order's Reason (as shown on its details) - Hoshizaki's Problem.
  const woReason = workOrdersById[assignmentId]?.reason;

  const primaryContact = React.useMemo(() => {
    const assignment = Object.values(assignments).find(a => String(a.woId) === String(sono));
    return assignment?.contactId ? (contactsById[assignment.contactId] ?? {}) : {};
  }, [assignments, contactsById, sono]);

  const linkedEquipment = route?.params?.linkedEquipment?.equipment_id
    ? route.params.linkedEquipment
    : null;

  // Opened by WarrantyInfo's Edit on a saved claim: straight into editing.
  // Back returns to that view unchanged; Save shows it there updated.
  const editFromInfo = Boolean(route?.params?.editFromInfo);
  const [isViewMode, setIsViewMode] = useState(() => Boolean(viewWarranty) && !editFromInfo);
  // Values to go back to when an edit of a saved claim is discarded.
  const editSnapshotRef = useRef(null);
  const [customerValues, setCustomerValues] = useState(() => initialViewValues?.customerValues ?? {});
  const [infoValues, setInfoValues] = useState(() => {
    if (initialViewValues) return initialViewValues.infoValues;
    return linkedEquipment ? {
      serialNumber: linkedEquipment.serial_number || '',
      modelNumber: linkedEquipment.model_number || '',
      installDate: linkedEquipment.install_date || '',
      ...(isHoshizaki ? { vendor: getEquipmentVendor(linkedEquipment) } : {}),
    } : {};
  });
  const [customerId, setCustomerId] = useState(() => viewData?.selectedCustomerId ?? null);
  const [customerRaw, setCustomerRaw] = useState(() => viewData?.customerRecord ?? {});
  const [selectedEquipment, setSelectedEquipment] = useState(() => viewData?.selectedEquipment || linkedEquipment || {});
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  // const scrollRef = useRef(null);
  // The same ScrollView the page tour scrolls (tourScrollRef, above), so the KeyboardAwareScrollView
  // takes one ref for both.
  const scrollRef = tourScrollRef;

  // Page scroll is locked while a dropdown is open, so bring the field to the
  // top first; otherwise a list opened near the bottom runs off-screen.
  const scrollToDropdown = useCallback(node => {
    if (!node || !scrollRef.current) return;
    InteractionManager.runAfterInteractions(() => {
      node.measureLayout?.(
        scrollRef.current,
        (x, y) => scrollRef.current?.scrollTo({ y, animated: true }),
        err => console.warn('measureLayout error', err),
      );
    });
  }, [scrollRef]);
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
  const [registryParts, setRegistryParts] = useState(() => (Array.isArray(viewData?.parts) ? viewData.parts : []));
  const [registryOpenSerialParts, setRegistryOpenSerialParts] = useState({});
  const [partslogo, setPartslogo] = useState(null);
  const [manufacturerOptions, setManufacturerOptions] = useState([]);
  // Set once the manufacturer list has loaded (even empty), so the equipment's
  // manufacturer is only appended after the real options are in.
  const [manufacturersLoaded, setManufacturersLoaded] = useState(false);
  const [accountOptions, setAccountOptions] = useState([]);
  const [warrantyTypeOptions, setWarrantyTypeOptions] = useState([]);
  const [loadingManufacturerData, setLoadingManufacturerData] = useState(false);
  // Result of the vendor's serial/validate API: idle | checking | valid | invalid.
  const [serialCheck, setSerialCheck] = useState(NO_SERIAL_CHECK);
  const serialError = serialCheck.status === 'invalid' ? serialCheck.message : '';
  const [laborLines, setLaborLines] = useState(() => (Array.isArray(viewData?.labor) ? viewData.labor : []));
  const [highlightedFields, setHighlightedFields] = useState([]);
  const [modalErrors, setModalErrors] = useState([]);
  const [errorModal, setErrorModal] = useState(false);
  const [claimSubmittedModal, setClaimSubmittedModal] = useState(false);
  const [reasonForDelayModal, setReasonForDelayModal] = useState(false);
  const [postAfterReason, setPostAfterReason] = useState(false);
  const pendingClaimResultRef = useRef(null);
  const pendingWarrantyIdRef = useRef(null);
  // An edited saved claim goes back to where it was opened from after its save.
  const goBackAfterSubmitRef = useRef(false);
  // editFromInfo: the saved claim's result and updated row, for WarrantyInfo.
  const savedClaimForInfoRef = useRef(null);

  // Worked out on every change so fixing one date clears the messages of the
  // dates that depend on it straight away. Other vendors get none.
  const welbiltDateErrors = React.useMemo(
    () => (isWelbilt && !isViewMode ? getWelbiltDateErrors(infoValues) : NO_FIELD_ERRORS),
    [isWelbilt, isViewMode, infoValues],
  );
  const infoFieldErrors = React.useMemo(
    () => (serialError ? { ...welbiltDateErrors, serialNumber: serialError } : welbiltDateErrors),
    [welbiltDateErrors, serialError],
  );
  // Non-error notes shown under a field ({ [fieldKey]: { status, message } }).
  const infoFieldStatuses = React.useMemo(
    () => (serialCheck.status === 'checking' || serialCheck.status === 'valid' ? { serialNumber: serialCheck } : NO_FIELD_STATUSES),
    [serialCheck],
  );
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
    viewWarranty,
    editFromInfo,
    isWelbilt,
    linksClaimNumber,
    savesViewData,
    savedWarrantyId,
    existingClaimNumber,
    editingSavedClaim,
    isViewMode,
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
          setManufacturersLoaded(true);
        })();
      }
    }

    // A saved claim keeps what it was saved with - no work order prefill.
    if (viewWarranty) return;

    const prefillProblem = isHoshizaki && woReason;
    if (workComment || billComment || prefillProblem) {
      setInfoValues(prev => ({
        ...prev,
        ...(workComment ? { serviceIncidentSummary: workComment } : {}),
        ...(billComment ? { referenceInformation: billComment } : {}),
        ...(prefillProblem ? { problem: woReason } : {}),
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
            interface_number: customer.interface_number || '',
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
  }, [sono, interfacenumber, workComment, billComment, woReason, isHoshizaki, warrantyName, viewWarranty]);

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

  const validatesSerial = infoFields.some(field => field.key === 'serialNumber' && field.validateWithVendor);
  const serialToValidate = String(infoValues.serialNumber || '').trim();
  const mfgCodeToValidate = infoValues.manufactureCode || '';
  // Serial + code of the latest check and its request, so a slow reply for an
  // older value is dropped and Post Claims can wait on one still running.
  const serialCheckRef = useRef({ key: '', promise: null });
  const postingRef = useRef(false);

  // Runs when the serial field loses focus (keyboard Done blurs it too) and
  // before Post Claims. Resolves to the check result. A failed request
  // (offline, server error) leaves the field unmarked rather than blocking
  // the claim.
  const validateSerial = useCallback(() => {
    const { infoValues: values, isViewMode: viewing } = latestRef.current;
    const serial = String(values.serialNumber || '').trim();
    const mfgCode = values.manufactureCode || '';
    if (!validatesSerial || viewing || !serial || !mfgCode) return Promise.resolve(NO_SERIAL_CHECK);
    const checkKey = `${mfgCode}|${serial}`;
    if (serialCheckRef.current.key === checkKey) return serialCheckRef.current.promise;
    setSerialCheck({ status: 'checking', message: getCheckingSerialMessage(serial, latestRef.current.warrantyName) });
    const promise = (async () => {
      let result = NO_SERIAL_CHECK;
      let failed = false;
      try {
        const { isValid, message } = await validateWarrantySerial(warrantyVendor, mfgCode, serial);
        result = isValid
          ? { status: 'valid', message: getValidSerialMessage(serial) }
          : { status: 'invalid', message: message || getInvalidSerialMessage(serial) };
      } catch (_) {
        failed = true;
      }
      if (serialCheckRef.current.key === checkKey) {
        setSerialCheck(result);
        // Forget a failed check so the next blur or Post Claims tries again.
        if (failed) serialCheckRef.current = { key: '', promise: null };
      }
      return result;
    })();
    serialCheckRef.current = { key: checkKey, promise };
    return promise;
  }, [validatesSerial, warrantyVendor]);

  // Editing the serial or picking another code makes the last result stale;
  // a new code with a serial already typed is checked straight away, since
  // there's no blur to trigger it.
  useEffect(() => {
    serialCheckRef.current = { key: '', promise: null };
    setSerialCheck(NO_SERIAL_CHECK);
  }, [serialToValidate]);
  useEffect(() => {
    serialCheckRef.current = { key: '', promise: null };
    setSerialCheck(NO_SERIAL_CHECK);
    validateSerial();
  }, [mfgCodeToValidate]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleInfoFieldBlur = useCallback(key => {
    if (key === 'serialNumber') validateSerial();
  }, [validateSerial]);

  const handleManufacturerSelect = useCallback(async item => {
    handleChange('manufactureCode', item.name ?? '');
    // Clearing the code locks its dependent fields again, so drop what was typed in them.
    if (!item.name) {
      infoFields
        .filter(field => field.dependsOn === 'manufactureCode')
        .forEach(field => handleChange(field.key, ''));
    }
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
  }, [warrantyVendor, handleChange, infoFields]);


  const equipmentMfgCode = String(selectedEquipment?.manufacturer_code || '').trim().toLowerCase();
  useEffect(() => {
    // OLD: if (viewWarranty || isViewMode || !equipmentMfgCode || !manufacturerOptions.length) return;
    if (viewWarranty || isViewMode || !equipmentMfgCode || !manufacturersLoaded) return;
    // OLD: const match = manufacturerOptions.find(
    let match = manufacturerOptions.find(
      option => String(option.name || '').trim().toLowerCase() === equipmentMfgCode,
    );
    // The equipment's manufacturer isn't in the list (e.g. it holds the name,
    // "Manitowoc Food Service Group", not a code): append it as an option and
    // select it. Adding it re-runs this effect, which then finds it.
    if (!match) {
      const value = String(selectedEquipment.manufacturer_code).trim();
      // Prefixed id: the value may look like an existing manufacturer's id ("41"),
      // and two options with one id confuse the dropdown.
      match = { id: `equipment:${value}`, name: value };
      setManufacturerOptions(prev => [...prev, match]);
    }
    // OLD: if (!match || match.name === latestRef.current.infoValues.manufactureCode) return;
    if (match.name === latestRef.current.infoValues.manufactureCode) return;
    handleManufacturerSelect(match);
  }, [equipmentMfgCode, manufacturerOptions, manufacturersLoaded]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleEquipSelection = useCallback(equipment => {
    setSelectedEquipment(equipment);
    setInfoValues(prev => ({
      ...prev,
      serialNumber: equipment?.serial_number || '',
      modelNumber: equipment?.model_number || '',
      installDate: equipment?.install_date || prev.installDate,
      ...(isHoshizaki ? { vendor: getEquipmentVendor(equipment) || prev.vendor } : {}),
    }));
  }, [isHoshizaki]);

  const handleRemoveEquipment = useCallback(() => {
    if (!canRemoveWarrantyEquipment) return;
    setSelectedEquipment(null);
    setInfoValues(prev => ({
      ...prev,
      serialNumber: '',
      modelNumber: '',
      installDate: '',
      ...(isHoshizaki ? { vendor: '' } : {}),
    }));
  }, [canRemoveWarrantyEquipment, isHoshizaki]);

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
          interface_number: customer.interface_number || '',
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
      laborLines, primaryContact, interfacenumber, sono, warrantyTypeOptions, customerId,
      existingClaimNumber,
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
      customerId,
      // Editing a saved Welbilt claim: update that portal claim.
      existingClaimNumber,
    });
  }, []);

  // warranty_details for Welbilt/Hoshizaki/Global/Hatco: the claim response plus
  // what the claim view (here and VTWeb's) reads back - customer, and
  // view_data with the whole form, equipment, parts and labor. The posted
  // payload stays in it too - equipment's warranty claims list reads
  // claimType/authorizationNumber/submitter from it.
  const buildSavedWarrantyDetails = useCallback((payload, response) => {
    const {
      customerValues, infoValues, customerRaw, customerId, selectedEquipment,
      registryParts, laborLines, interfacenumber,
    } = latestRef.current;
    return {
      ...payload,
      ...(response || {}),
      customer: {
        customer_id: customerId ?? null,
        interface_number: customerRaw.interface_number || '',
        name: customerValues.customerName || '',
        phone: customerValues.customerPhone || '',
        email: customerValues.customerEmail || '',
        address: customerValues.address || '',
      },
      view_data: {
        form: buildWarrantyViewForm({ ...customerValues, ...infoValues }),
        selectedCustomerId: customerId ?? null,
        customerRecord: customerRaw,
        selectedEquipment,
        parts: registryParts,
        labor: laborLines,
        woInterfaceNumber: interfacenumber || '',
      },
    };
  }, []);

  // Edit from WarrantyInfo: remember the claim as it is, then edit it here.
  const handleEditSavedClaim = useCallback(savedClaim => {
    const { customerValues, infoValues, customerRaw, customerId, selectedEquipment, registryParts, laborLines } = latestRef.current;
    editSnapshotRef.current = { customerValues, infoValues, customerRaw, customerId, selectedEquipment, registryParts, laborLines };
    // An update's result may carry no claim number or row id: keep the ones
    // this claim already has.
    setEditingSavedClaim(prev => ({
      ...savedClaim,
      warrantyId: savedClaim.warrantyId || prev?.warrantyId || null,
      claimId: savedClaim.claimId || prev?.claimId || '',
    }));
    // Still running when Edit was tapped: take its claim number once it lands.
    const { pendingJob } = savedClaim;
    pendingJob?.then(job => {
      const claimId = getJobClaimNumber(job);
      if (!claimId) return;
      setEditingSavedClaim(prev => (
        prev?.pendingJob === pendingJob && !prev.claimId ? { ...prev, claimId, claimResult: job } : prev
      ));
    });
  }, []);

  // formState: values to show instead of the current ones (a discarded edit's
  // snapshot, whose restore hasn't rendered yet).
  const navigateToWarrantyInfo = useCallback((result, warrantyId, formState) => {
    const {
      warrantyName, partslogo, sono, interfacenumber, workOrdersById, assignmentId, assignmentIdParam,
      isWelbilt,
    } = latestRef.current;
    const { customerValues, infoValues, selectedEquipment, registryParts, laborLines, customerId } = formState ?? latestRef.current;
    navigation.navigate(WARRANTYINFO, {
      warrantyName,
      formValues: { ...customerValues, ...infoValues },
      selectedEquipment,
      registryParts,
      laborLines,
      partslogo,
      claimResult: result,
      sono,
      custNo: customerId,
      customerName: customerValues?.customerName,
      interfacenumber,
      assignmentId: assignmentIdParam,
      customerDesc: workOrdersById[assignmentId]?.description,
      WoData: workOrdersById[assignmentId],
      // The saved warranty row, so WarrantyInfo can link the finished job's claim number to it.
      warrantyId: warrantyId ?? null,
      // Edit updates the Welbilt portal claim (see existingClaimNumber);
      // other vendors' Edit just comes back to this form.
      onEditSavedClaim: isWelbilt ? handleEditSavedClaim : undefined,
    });
  }, [navigation, handleEditSavedClaim]);

  // editFromInfo: back to the WarrantyInfo it was opened from, showing the
  // saved claim as just saved (and polling its job). Its other params stay.
  const returnToWarrantyInfo = useCallback(({ result, savedClaim }) => {
    const { customerValues, infoValues, selectedEquipment, registryParts, laborLines, customerId, partslogo } = latestRef.current;
    navigation.popTo(WARRANTYINFO, {
      formValues: { ...customerValues, ...infoValues },
      selectedEquipment,
      registryParts,
      laborLines,
      partslogo,
      claimResult: result,
      custNo: customerId,
      customerName: customerValues?.customerName,
      viewWarranty: savedClaim,
    }, { merge: true });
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

  const postClaims = useCallback(async () => {
    const {
      submittingClaim, canSaveWarranty, warrantyName, infoValues,
      customerValues, primaryContact, workOrdersById, assignmentId,
      workorder_step_id, sono, isWelbilt, linksClaimNumber, savesViewData, savedWarrantyId,
      existingClaimNumber, editingSavedClaim, viewWarranty, editFromInfo,
      registryParts, laborLines,
    } = latestRef.current;
    if (submittingClaim || !canSaveWarranty) return;

    // A saved Welbilt claim with no portal claim number (its first run never
    // read one back): posting would run the create wizard again and leave a
    // second claim on the portal instead of updating this one.
    // Same for one edited from WarrantyInfo, even if its row never saved.
    if (isWelbilt && (savedWarrantyId || editingSavedClaim) && !existingClaimNumber) {
      setModalErrors([NO_CLAIM_NUMBER_MESSAGE]);
      setErrorModal(true);
      return;
    }

    const missing = getMissingRequiredFields();
    if (missing.length > 0) {
      setModalErrors(missing.map(field => field.label));
      setHighlightedFields(missing.map(field => field.key));
      setErrorModal(true);
      return;
    }

    if (validatesSerial) {
      // Spinner while the check waits on the API; it also locks the info fields
      // (see canEditWarrantyInfo below), so the serial checked is the one posted.
      setSubmittingClaim(true);
      let serialResult;
      try {
        serialResult = await validateSerial();
      } finally {
        setSubmittingClaim(false);
      }
      if (serialResult.status === 'invalid') {
        setModalErrors([serialResult.message]);
        setHighlightedFields(['serialNumber']);
        setErrorModal(true);
        return;
      }
    }

    if (isWelbilt) {
      // Welbilt stops its claim wizard on an out-of-order or future date, so
      // don't send the claim while any is wrong (each shows under its field).
      const dateErrors = getWelbiltDateErrors(infoValues);
      if (Object.keys(dateErrors).length > 0) {
        setModalErrors(Object.values(dateErrors));
        setHighlightedFields(Object.keys(dateErrors));
        setErrorModal(true);
        return;
      }
      // Servicer was late: Welbilt won't pass Service Details without a reason.
      if (isWelbiltServiceDelayed(infoValues) && !String(infoValues.reasonForDelay || '').trim()) {
        setReasonForDelayModal(true);
        return;
      }
    }

    const normalizedWarrantyName = String(warrantyName || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normalizedWarrantyName === 'aosmith') {
      setSubmittingClaim(true);
      try {
        // The form has no separate owner, so the customer is the install location.
        const customer = {
          name: customerValues.customerName,
          phone: customerValues.customerPhone,
          email: customerValues.customerEmail,
          address: customerValues.address,
        };
        const claimedAmount = registryParts.reduce(
          (sum, part) => sum + Number(part?.net_price ?? part?.unit_price ?? 0) * Number(part?.line_item_count ?? 1), 0,
        ) + laborLines.reduce((sum, line) => sum + Number(line?.charge_amount ?? 0), 0);
        const filePath = await generateAoSmithWarrantyPdf({
          customer,
          unit: { serial: infoValues.serialNumber, model: infoValues.modelNumber },
          owner: customer,
          service: {
            failureDate: infoValues.failureDate,
            repairDate: infoValues.repairCompleted,
            reason: workOrdersById[assignmentId]?.description || '',
            correctiveAction: workOrdersById[assignmentId]?.bill_comment || '',
            invoiceNumber: infoValues.invoiceNumber,
            claimedAmount: claimedAmount > 0 ? String(Math.round(claimedAmount * 100) / 100) : '',
          },
          parts: registryParts.map(part => ({
            partNumber: part?.part_number != null ? String(part.part_number) : '',
            description: part?.description || '',
          })),
          servicer: {
            name: primaryContact.name || `${primaryContact.first_name ?? ''} ${primaryContact.last_name ?? ''}`.trim() || '',
            phone: primaryContact.telephone || '',
            email: primaryContact.email || '',
          },
        });
        // The PDF is already saved, so a failed notify shouldn't block the claim.
        try {
          await notifyWarrantyClaim({
            erpName: 'A.O.Smith',
            subject: 'Warranty Claim Received',
            body: 'Vijay we have received the claim',
            attachmentId: null,
          });
        } catch (notifyError) {
          console.log('[WarrantyClaim] A.O.Smith notify failed:', notifyError?.response?.status, notifyError?.message);
        }
        await completeWarrantyWorkflowStep(workorder_step_id, sono, assignmentId);
        SubNavigation({
          to: PDFCOMVIEW,
          navigation,
          params: { fileName: 'AOSmithWarrantyClaimSummary', title: 'A.O.Smith Warranty Claim Summary', filePath, action: 'view', popCount: 2 },
        });
      } catch (error) {
        setModalErrors([renameText('Failed to generate warranty PDF.')]);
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
      // const warrantyDetails = linksClaimNumber ? buildSavedWarrantyDetails(payload, response) : payload;
      const warrantyDetails = savesViewData ? buildSavedWarrantyDetails(payload, response) : payload;

      let newWarrantyId = null;
      try {
        const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID] ?? 0;
        const saveRes = await addAndUpdateWarranty({
          // Editing a saved claim updates its row.
          warranty_id: savedWarrantyId || 0,
          serial_number: infoValues.serialNumber || '',
          manufacturer_code: infoValues.manufactureCode || '',
          model_number: infoValues.modelNumber || '',
          // The portal's claim number, linked once the job finishes
          // (WarrantyInfo) - not the jobId, which is kept in warranty_details.
          claim_id: linksClaimNumber
            ? existingClaimNumber
            : response?.jobId ? String(response.jobId) : '',
          is_submitted: infoValues.submitToPortal === 'Yes',
          pdf_url: '',
          warranty_details: warrantyDetails,
          sponsor_id: useLoginDetailsStore.getState()?.[Strings.SPONSOR] ?? 0,
          created_by: userId,
          modified_by: userId,
          warranty_type: warrantyName || '',
        });
        newWarrantyId = extractWarrantyId(saveRes);
      } catch (saveError) {
      }

      // Edited from WarrantyInfo: same row, shown there again like a new claim.
      const infoWarrantyId = editingSavedClaim ? (newWarrantyId || savedWarrantyId || null) : newWarrantyId;
      if (editingSavedClaim) {
        editSnapshotRef.current = null;
        setEditingSavedClaim(prev => ({ ...prev, warrantyId: infoWarrantyId, claimResult: response, pendingJob: null }));
      }

      if (savedWarrantyId && !editingSavedClaim) {
        // Edited saved claim: it already has its claim number, so there's
        // nothing to link - go back to where it was opened from.
        editSnapshotRef.current = null;
        if (editFromInfo) {
          savedClaimForInfoRef.current = {
            result: response,
            savedClaim: { ...viewWarranty, warranty_details: warrantyDetails },
          };
        } else {
          setIsViewMode(true);
        }
        goBackAfterSubmitRef.current = true;
        setClaimSubmittedModal(true);
      } else if (response?.jobId && String(response?.status).toLowerCase() === 'pending') {
        pendingClaimResultRef.current = response;
        pendingWarrantyIdRef.current = infoWarrantyId;
        setClaimSubmittedModal(true);
      } else {
        navigateToWarrantyInfo(response, infoWarrantyId);
      }
    } catch (error) {
    } finally {
      setSubmittingClaim(false);
    }
  }, [getMissingRequiredFields, validatesSerial, validateSerial, buildWarrantyClaimPayload, buildSavedWarrantyDetails, navigateToWarrantyInfo, navigation, completeWarrantyWorkflowStep]);

  // submittingClaim only stops a second tap once it has re-rendered; the ref
  // covers that gap for the whole post, serial check included.
  const handlePostClaims = useCallback(async () => {
    if (postingRef.current) return;
    postingRef.current = true;
    try {
      await postClaims();
    } finally {
      postingRef.current = false;
    }
  }, [postClaims]);

  const handleClaimSubmittedOk = useCallback(() => {
    setClaimSubmittedModal(false);
    if (goBackAfterSubmitRef.current) {
      goBackAfterSubmitRef.current = false;
      if (savedClaimForInfoRef.current) {
        returnToWarrantyInfo(savedClaimForInfoRef.current);
        savedClaimForInfoRef.current = null;
        return;
      }
      navigation.goBack();
      return;
    }
    // A second tap on OK before the modal hides: already handled above.
    if (!pendingClaimResultRef.current) return;
    navigateToWarrantyInfo(pendingClaimResultRef.current, pendingWarrantyIdRef.current);
    pendingClaimResultRef.current = null;
    pendingWarrantyIdRef.current = null;
  }, [navigateToWarrantyInfo, returnToWarrantyInfo, navigation]);

  // Edit (from the view): remember the claim as it is, then make it editable.
  const handleStartEdit = useCallback(() => {
    const { customerValues, infoValues, customerRaw, customerId, selectedEquipment, registryParts, laborLines } = latestRef.current;
    editSnapshotRef.current = { customerValues, infoValues, customerRaw, customerId, selectedEquipment, registryParts, laborLines };
    setIsViewMode(false);
  }, []);

  const restoreEditSnapshot = useCallback(snapshot => {
    setCustomerValues(snapshot.customerValues);
    setInfoValues(snapshot.infoValues);
    setCustomerRaw(snapshot.customerRaw);
    setCustomerId(snapshot.customerId);
    setSelectedEquipment(snapshot.selectedEquipment);
    setRegistryParts(snapshot.registryParts);
    setLaborLines(snapshot.laborLines);
    setHighlightedFields([]);
    editSnapshotRef.current = null;
  }, []);

  // Back while editing a saved claim drops the edits and returns to its view.
  const handleDiscardEdit = useCallback(() => {
    const snapshot = editSnapshotRef.current;
    if (!snapshot) return;
    restoreEditSnapshot(snapshot);
    setIsViewMode(true);
  }, [restoreEditSnapshot]);

  // Same for a claim edited from WarrantyInfo: its view is that screen.
  const handleDiscardSavedClaimEdit = useCallback(() => {
    const { editingSavedClaim } = latestRef.current;
    const snapshot = editSnapshotRef.current;
    if (snapshot) restoreEditSnapshot(snapshot);
    navigateToWarrantyInfo(editingSavedClaim?.claimResult ?? null, editingSavedClaim?.warrantyId ?? null, snapshot ?? undefined);
  }, [restoreEditSnapshot, navigateToWarrantyInfo]);

  // Re-run the submit once the reason is in infoValues (latestRef has it after this render).
  useEffect(() => {
    if (!postAfterReason) return;
    setPostAfterReason(false);
    handlePostClaims();
  }, [postAfterReason, handlePostClaims]);

  const handleReasonForDelayContinue = useCallback(reason => {
    handleChange('reasonForDelay', reason);
    setReasonForDelayModal(false);
    setPostAfterReason(true);
  }, [handleChange]);

  const handleReasonForDelayCancel = useCallback(() => setReasonForDelayModal(false), []);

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
        isViewMode={isViewMode}
        // Edit updates the Welbilt portal claim (see existingClaimNumber).
        canEditWarranty={canEditWarranty && isWelbilt}
        onEditPress={handleStartEdit}
        onBackPress={
          viewWarranty && !isViewMode && !editFromInfo
            ? handleDiscardEdit
            : editingSavedClaim ? handleDiscardSavedClaimEdit : undefined
        }
        walkthroughTourId={CREATE_WARRANTY_TOUR_ID}
      />

      <KeyboardAwareScrollView
        // scrollRef is tourScrollRef: one view for both the dropdown scroll and the page tour.
        ref={scrollRef}
        onScroll={handleTourScroll}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        // CustomSearchDropdown's list has nestedScrollEnabled={false}, so on
        // Android the page would take every drag while a list is open.
        scrollEnabled={!activeDropdownId}
        nestedScrollEnabled={!activeDropdownId}
      >
        <View ref={customerTourRef} collapsable={false}>
          <WarrantyCustomerSection
            canAddWarrantyCustomer={canAddWarrantyCustomer && !isViewMode}
            customerExpanded={customerExpanded}
            onToggleExpand={toggleCustomerExpanded}
            activeDropdownId={activeDropdownId}
            customerValues={customerValues}
            onChange={handleChange}
            highlightedFields={highlightedFields}
            primaryContact={primaryContact}
            onAddCustomer={handleAddCustomer}
          />
        </View>

        <View ref={equipmentTourRef} collapsable={false}>
          <WarrantyEquipmentSection
            selectedEquipment={selectedEquipment}
            canAddWarrantyEquipment={canAddWarrantyEquipment && !isViewMode}
            canRemoveWarrantyEquipment={canRemoveWarrantyEquipment && !isViewMode}
            equipmentExpanded={equipmentExpanded}
            onToggleExpand={toggleEquipmentExpanded}
            activeDropdownId={activeDropdownId}
            onAddEquipment={HandleAddEquipment}
            onRemoveEquipment={handleRemoveEquipment}
          />
        </View>

        <View ref={infoTourRef} collapsable={false}>
          <WarrantyInfoFieldsSection
            infoFields={infoFields}
            infoExpanded={infoExpanded}
            onToggleExpand={toggleInfoExpanded}
            activeDropdownId={activeDropdownId}
            setActiveDropdownId={setActiveDropdownId}
            onDropdownOpen={scrollToDropdown}
            infoValues={infoValues}
            onChange={handleChange}
            highlightedFields={highlightedFields}
            canEditWarrantyInfo={canEditWarrantyInfo && !isViewMode && !submittingClaim}
            manufacturerOptions={manufacturerOptions}
            accountOptions={accountOptions}
            warrantyTypeOptions={warrantyTypeOptions}
            loadingManufacturerData={loadingManufacturerData}
            onManufacturerSelect={handleManufacturerSelect}
            onDatePress={handleDatePress}
            // infoFieldErrors is welbiltDateErrors plus the serial number error.
            fieldErrors={infoFieldErrors}
            fieldStatuses={infoFieldStatuses}
            onFieldBlur={handleInfoFieldBlur}
          />
        </View>

        <View ref={registryTourRef} collapsable={false}>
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
            readOnly={isViewMode}
          />
        </View>

        <View ref={laborTourRef} collapsable={false}>
          <WarrantyLaborSection
            laborLines={laborLines}
            laborExpanded={laborExpanded}
            onToggleExpand={toggleLaborExpanded}
            activeDropdownId={activeDropdownId}
            canEditWarrantyInfo={canEditWarrantyInfo && !isViewMode}
            onAddLabor={openLaborModal}
            onRemove={handleRemoveLaborLine}
            readOnly={isViewMode}
          />
        </View>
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
        showMessage={renameText('Your warranty claim has been submitted and is being processed. You will be notified when the processing is complete.')}
        primaryResponseButton={Strings.BTNPOSITIVE}
        handleMessageModal={handleClaimSubmittedOk}
        closeModal={handleClaimSubmittedOk}
        centerMessage
      />

      <ReasonForDelayModal
        visible={reasonForDelayModal}
        delays={reasonForDelayModal ? getWelbiltServiceDelays(infoValues) : []}
        onCancel={handleReasonForDelayCancel}
        onContinue={handleReasonForDelayContinue}
      />

      <AddWarrantyLaborModal
        visible={laborModalVisible}
        onClose={closeLaborModal}
        onSave={handleSaveLaborLine}
      />

      <Walkthrough tourId={CREATE_WARRANTY_TOUR_ID} steps={CREATE_WARRANTY_WALKTHROUGH_STEPS} />
    </View>
  );
};

export default CreateWarrantyScreen;
