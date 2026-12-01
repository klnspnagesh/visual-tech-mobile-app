import moment from 'moment';
import { ORIGINALWOMASTERFIELDS, createworkorderUI_keys } from '../../../../utils/constants';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { emailValidation } from '../../../../utils/MobileEmailValidations';
import { useRolePermissionsStore } from '../../../../store/globalStore';
import { ownNodeLabel } from '../../../../utils/permissionTerms';

// Add an entry here (keyboardType + validate) to give any text field
// format validation driven by cfg.fieldType, e.g. fieldType: 'phone'.
export const FIELD_TYPE_CONFIG = {
  email: {
    keyboardType: 'email-address',
    validate: emailValidation,
  },
};

export const getFieldViewPermissionsByMasterField = () => ({
  [ORIGINALWOMASTERFIELDS.CUSTOMERNAME]: getRolePermission('workOrders.details.fields.customer_name.view'),
  [ORIGINALWOMASTERFIELDS.WORKORDERNAME]: getRolePermission('workOrders.details.fields.name.view'),
  [ORIGINALWOMASTERFIELDS.WODATE]: getRolePermission('workOrders.details.fields.work_order_date.view'),
  [ORIGINALWOMASTERFIELDS.WOTYPE]: getRolePermission('workOrders.details.fields.work_order_type.view'),
  [ORIGINALWOMASTERFIELDS.WOSTATUS]: getRolePermission('workOrders.details.fields.status.view'),
  [ORIGINALWOMASTERFIELDS.CALLTYPECODE]: getRolePermission('workOrders.details.fields.call_type_code.view'),
  [ORIGINALWOMASTERFIELDS.WOREASON]: getRolePermission('workOrders.details.fields.reason.view'),
  [ORIGINALWOMASTERFIELDS.WODESCRIPTION]: getRolePermission('workOrders.details.fields.description.view'),
  [ORIGINALWOMASTERFIELDS.WOTECHNICIAN]: getRolePermission('workOrders.details.fields.technician_code.view'),
  [ORIGINALWOMASTERFIELDS.WOCOMMENT]: getRolePermission('workOrders.details.fields.work_comment.view'),
  [ORIGINALWOMASTERFIELDS.BILLCOMMENT]: getRolePermission('workOrders.details.fields.bill_comment.view'),
  [ORIGINALWOMASTERFIELDS.EMAIL]: getRolePermission('workOrders.details.fields.email_id.view'),
});

export const getFieldEditPermissionsByMasterField = () => ({
  [ORIGINALWOMASTERFIELDS.CUSTOMERNAME]: getRolePermission('workOrders.details.fields.customer_name.edit'),
  [ORIGINALWOMASTERFIELDS.WORKORDERNAME]: getRolePermission('workOrders.details.fields.name.edit'),
  [ORIGINALWOMASTERFIELDS.WODATE]: getRolePermission('workOrders.details.fields.work_order_date.edit'),
  [ORIGINALWOMASTERFIELDS.WOTYPE]: getRolePermission('workOrders.details.fields.work_order_type.edit'),
  [ORIGINALWOMASTERFIELDS.WOSTATUS]: getRolePermission('workOrders.details.fields.status.edit'),
  [ORIGINALWOMASTERFIELDS.CALLTYPECODE]: getRolePermission('workOrders.details.fields.call_type_code.edit'),
  [ORIGINALWOMASTERFIELDS.WOREASON]: getRolePermission('workOrders.details.fields.reason.edit'),
  [ORIGINALWOMASTERFIELDS.WODESCRIPTION]: getRolePermission('workOrders.details.fields.description.edit'),
  [ORIGINALWOMASTERFIELDS.WOTECHNICIAN]: getRolePermission('workOrders.details.fields.technician_code.edit'),
  [ORIGINALWOMASTERFIELDS.WOCOMMENT]: getRolePermission('workOrders.details.fields.work_comment.edit'),
  [ORIGINALWOMASTERFIELDS.BILLCOMMENT]: getRolePermission('workOrders.details.fields.bill_comment.edit'),
  [ORIGINALWOMASTERFIELDS.EMAIL]: getRolePermission('workOrders.details.fields.email_id.edit'),
});

export const getWoAddressFieldViewPermission = () => getRolePermission('workOrders.details.fields.address.view');
export const getWoAddressFieldEditPermission = () => getRolePermission('workOrders.details.fields.address.edit');

export const getCommentFieldsConfig = ({
  route,
  customername,
  showHideWoFields,
  workOrderDataRef,
  activeDropdownId,
  isCustNameFieldVisible,
  isWoDateFieldVisible,
  isTimeFieldVisible,
  isWoNameFieldVisible,
  isEmailFieldVisible,
  isDescriptionFieldVisible,
  isworkCommentFieldVisible,
  isbillCommentFieldVisible,
  handlePressAllCustomers,
  datePickerFun,
  scheduledDateFun,
  convertToDateFormat,
  dateIcon,
  timeIcon,
  convertTo12HourFormat,
  scheduledTimeFun,
  handleTimePickerModal,
}) => [
  {
    masterField: ORIGINALWOMASTERFIELDS.CUSTOMERNAME,
    defaultLabel: createworkorderUI_keys.Customer_Name,
    placeholder: createworkorderUI_keys.Select_Placeholder,
    testID: work_order_test_ids.work_order_customer,
    errorKey: 'customer_NameErr',
    isVisible: isCustNameFieldVisible,
    getValue: () =>
      route?.params?.type === 'Add'
        ? String(customername)
          ? String(customername)
          : showHideWoFields?.find(
            i =>
              i?.master_field === ORIGINALWOMASTERFIELDS.CUSTOMERNAME,
          )?.default_value
        : String(customername),
    editable: false,
    extraDisabled: route?.params?.type === 'Edit',
    rightIconRequire: true,
    maxLength: 100,
    showCounter: false,
    onPress: handlePressAllCustomers,
    pressableDisabled:
      route?.params?.type === 'Edit' || Boolean(activeDropdownId),
    wrapWithPointerEventsNone: true,
  },
  {
    masterField: ORIGINALWOMASTERFIELDS.WODATE,
    defaultLabel: createworkorderUI_keys.Date,
    placeholder: createworkorderUI_keys.customer_Placeholder,
    testID: work_order_test_ids.create_work_order_date_input,
    errorKey: 'date_Err',
    isVisible: isWoDateFieldVisible,
    getValue: () =>
      (workOrderDataRef.current?.scheduled &&
        convertToDateFormat(workOrderDataRef.current.scheduled)) ||
      scheduledDateFun(),
    editable: false,
    rightIconRequire: true,
    LogoComponent: () => dateIcon(),
    noMaxLength: true,
    showCounter: false,
    onPress: datePickerFun,
    pressableDisabled: Boolean(activeDropdownId),
    pressableTestID: work_order_test_ids.create_work_order_date_input,
  },
  {
    masterField: ORIGINALWOMASTERFIELDS.WOTIME,
    defaultLabel: createworkorderUI_keys.Time,
    placeholder: createworkorderUI_keys.Time_Placeholder,
    testID: work_order_test_ids.create_work_order_time_input,
    errorKey: 'time_Err',
    isVisible: isTimeFieldVisible,
    getValue: () =>
      workOrderDataRef.current?.scheduled_time
        ? convertTo12HourFormat(workOrderDataRef.current?.scheduled_time)
        : scheduledTimeFun(),
    editable: false,
    rightIconRequire: true,
    LogoComponent: () => timeIcon(),
    noMaxLength: true,
    showCounter: false,
    onPress: () => handleTimePickerModal(),
    pressableDisabled: Boolean(activeDropdownId),
  },
  {
    masterField: ORIGINALWOMASTERFIELDS.WORKORDERNAME,
    defaultLabel: createworkorderUI_keys.Name,
    placeholder: createworkorderUI_keys.Name_Placeholder,
    testID: work_order_test_ids.work_order_name_input,
    dataKey: 'name',
    errorKey: 'name_Err',
    isVisible: isWoNameFieldVisible && customername !== 'COD',
    maxLength: 500,
    showCounter: false,
  },
  {
    masterField: ORIGINALWOMASTERFIELDS.EMAIL,
    defaultLabel: createworkorderUI_keys.Email,
    placeholder: createworkorderUI_keys.Email_Placeholder,
    testID: work_order_test_ids.work_order_email,
    dataKey: 'email_id',
    errorKey: 'email_Err',
    isVisible: isEmailFieldVisible,
    maxLength: 30,
    showCounter: false,
    fieldType: 'email',
  },
  {
    masterField: ORIGINALWOMASTERFIELDS.WODESCRIPTION,
    defaultLabel: createworkorderUI_keys.Description,
    placeholder: createworkorderUI_keys.Description_Placeholder,
    testID: work_order_test_ids.work_order_description,
    dataKey: 'description',
    errorKey: 'note_Err',
    isVisible: isDescriptionFieldVisible,
  },
  {
    masterField: ORIGINALWOMASTERFIELDS.WOCOMMENT,
    defaultLabel: createworkorderUI_keys.Work_Comment,
    placeholder: createworkorderUI_keys.Work_Comment_Placeholder,
    testID: work_order_test_ids.work_order_work_comment,
    dataKey: 'work_comment',
    errorKey: 'woComment_Err',
    isVisible: isworkCommentFieldVisible,
  },
  {
    masterField: ORIGINALWOMASTERFIELDS.BILLCOMMENT,
    defaultLabel: createworkorderUI_keys.Bill_Comment,
    placeholder: createworkorderUI_keys.Bill_Comment_Placeholder,
    testID: work_order_test_ids.work_order_bill_comment,
    dataKey: 'bill_comment',
    errorKey: 'billComment_Err',
    isVisible: isbillCommentFieldVisible,
  },
];

export const getDropdownFieldsConfig = ({
  dropdownRefs,
  getWoType,
  formatWoType,
  WorkOrderTypeObj,
  setWorkOrderTypeObj,
  setWorkOrderData,
  setvalidationErrors,
  setdataChanged,
  statusType,
  StatusTypeObj,
  setStatusTypeObj,
  woCallType,
  CallTypeObj,
  formatCallType,
  setCallTypeObj,
  isWoTypeFieldVisible,
  isStatusFieldVisible,
  isCallTypeFieldVisible,
  getFieldCharLength,
}) => [
  {
    key: 'workOrderType',
    ref: dropdownRefs.workOrderType,
    data: getWoType,
    masterField: ORIGINALWOMASTERFIELDS.WOTYPE,
    defaultLabel: createworkorderUI_keys.WorkOrder_Type,
    dropDownDescription: ORIGINALWOMASTERFIELDS.WOTYPEDESCRIPTION,
    dropdownIdLabel: 'work_order_type_id',
    dropdownNameLabel: 'work_order_type_code',
    errorKey: 'workOrder_TypeErr',
    value: formatWoType(WorkOrderTypeObj),
    placeholder: 'Search for work order types to display',
    openAboveKey: createworkorderUI_keys.WorkOrder_Type,
    isVisible: isWoTypeFieldVisible,
    maxLength: getFieldCharLength(ORIGINALWOMASTERFIELDS.WOTYPE, 100),
    onItemSelect: item => {
      setWorkOrderTypeObj(item);
      setWorkOrderData(prev => ({
        ...prev,
        work_order_type: item?.work_order_type_code || '',
      }));
      setvalidationErrors(prev => ({
        ...prev,
        workOrder_TypeErr: false,
      }));
      setdataChanged(true);
    },
  },
  {
    key: 'status',
    ref: dropdownRefs.status,
    data: statusType,
    masterField: ORIGINALWOMASTERFIELDS.WOSTATUS,
    defaultLabel: createworkorderUI_keys.WorkOrder_Status,
    dropdownIdLabel: 'status_id',
    dropdownNameLabel: ORIGINALWOMASTERFIELDS.WOSTATUS,
    errorKey: 'statusType_Err',
    value: StatusTypeObj?.[ORIGINALWOMASTERFIELDS.WOSTATUS],
    placeholder: 'Search for work order status to display',
    openAboveKey: createworkorderUI_keys.WorkOrder_Status,
    isVisible: isStatusFieldVisible,
    maxLength: getFieldCharLength(ORIGINALWOMASTERFIELDS.WOSTATUS, 50),
    onItemSelect: item => {
      setStatusTypeObj(item);
      setWorkOrderData(prev => ({
        ...prev,
        status: item.status,
      }));
      setvalidationErrors(prev => ({
        ...prev,
        statusType_Err: false,
      }));
      setdataChanged(true);
    },
  },
  {
    key: 'callType',
    ref: dropdownRefs.callType,
    data: woCallType,
    masterField: ORIGINALWOMASTERFIELDS.CALLTYPECODE,
    defaultLabel: createworkorderUI_keys.WorkOrder_CallTypes,
    dropDownDescription: ORIGINALWOMASTERFIELDS.CALLTYPENAME,
    dropdownIdLabel: 'call_type_id',
    dropdownNameLabel: ORIGINALWOMASTERFIELDS.CALLTYPECODE,
    errorKey: 'type_Err',
    value: formatCallType(CallTypeObj),
    placeholder: 'Search for call types to display',
    openAboveKey: createworkorderUI_keys.WorkOrder_CallTypes,
    isVisible: isCallTypeFieldVisible,
    maxLength: getFieldCharLength(ORIGINALWOMASTERFIELDS.CALLTYPECODE, 100),
    onItemSelect: item => {
      setCallTypeObj(item);
      setWorkOrderData(prev => ({
        ...prev,
        call_type_code: item.call_type_code,
      }));
      setvalidationErrors(prev => ({
        ...prev,
        type_Err: false,
      }));
      setdataChanged(true);
    },
  },
];

export const findWorkOrderTypeObj = (field_setup, resType) =>
  resType?.find(
    item => item?.work_order_type_code?.toString().trim() === field_setup?.toString().trim(),
  );

export const findStatusTypeObj = (field_setup, resType) =>
  resType?.find(
    item => item?.status?.toString().trim() === field_setup?.toString().trim(),
  );

export const findCallTypeObj = (field_setup, resType) =>
  resType?.find(
    item => item?.call_type_code?.toString().trim() === field_setup?.toString().trim(),
  );

export const findCountryObj = (field_setup, resType) =>
  resType?.find(item => item?.country_name === field_setup);

export const findStateObj = (field_setup, resType) =>
  resType?.find(item => item?.state_name === field_setup);

export const findCityObj = (field_setup, resType) =>
  resType?.find(item => item?.city_name === field_setup);

export const findReasonTypeObjs = (field_setup, resType) => {
  if (!field_setup) return [];
  const codes = field_setup.split(',').map(code => code.trim());
  return resType.filter(item => codes.includes(item.request_code));
};

export const formatWoType = item =>
  item?.['work_order_type_code']
    ? item['work_order_type_description']
      ? `${item['work_order_type_code']} - ${item['work_order_type_description']}`
      : item['work_order_type_code']
    : undefined;

export const formatCallType = item =>
  item?.['call_type_code']
    ? item['call_type_name']
      ? `${item['call_type_code']} - ${item['call_type_name']}`
      : item['call_type_code']
    : undefined;

export const convertToDateFormat = date => {
  if (!date) return '';

  const parsedDate = moment(
    date,
    ['YYYY/MM/DD', 'YYYY-MM-DD', 'MM/DD/YYYY'],
    true,
  );

  return parsedDate.isValid() ? parsedDate.format('MM/DD/YYYY') : '';
};

export const convertTo12HourFormat = time24 => {
  if (!time24 || typeof time24 !== 'string' || !time24.includes(':')) {
    return '';
  }

  const [hours, minutes] = time24.split(':');
  const hoursInt = parseInt(hours, 10);

  if (isNaN(hoursInt) || isNaN(parseInt(minutes, 10))) {
    return '';
  }

  const hours12 = hoursInt % 12 || 12;
  return `${hours12}:${minutes}`;
};

export const roundUpToNextHalfHour = timeString => {
  let m = moment(timeString, 'hh:mm A');

  let minutes = m.minutes();
  let hours = m.hours();

  if (minutes === 0) {
    // keep same
  } else if (minutes <= 30) {
    minutes = 30;
  } else {
    minutes = 0;
    hours += 1;
  }

  m.set({ hour: hours, minute: minutes, second: 0, millisecond: 0 });

  return m.format('HH:mm');
};

const roundUpToNext30Min = m => {
  const minutes = m.minutes();

  if (minutes === 0) return m.clone().seconds(0);

  if (minutes <= 30) {
    return m.clone().minutes(30).seconds(0);
  }

  return m.clone().add(1, 'hour').minutes(0).seconds(0);
};

export const resolveScheduledDate = scheduledValue => {
  if (!scheduledValue) return '';

  const today = moment();
  const value = scheduledValue.toString().trim().toLowerCase();

  const relativeMap = {
    today: today,
    tomorrow: today.clone().add(1, 'day'),
    '1 week': today.clone().add(1, 'week'),
    '2 weeks': today.clone().add(2, 'weeks'),
    '1 month': today.clone().add(1, 'month'),
    '6 months': today.clone().add(6, 'months'),
    '1 year': today.clone().add(1, 'year'),
  };

  if (relativeMap[value]) {
    return relativeMap[value].format('YYYY-MM-DD');
  }

  const parsedDate = moment(scheduledValue);

  if (parsedDate.isValid()) {
    return parsedDate.local().format('YYYY-MM-DD');
  }

  return '';
};

export const resolveScheduledTime = timeValue => {
  if (!timeValue) return '';

  const now = moment();
  const value = timeValue.toString().trim().toLowerCase();

  if (value === 'now') {
    const roundedNow = roundUpToNext30Min(now);
    return roundedNow.format('hh:mm a');
  }

  const match = value.match(/(\d+)\s*hour/);

  if (match) {
    const hoursToAdd = parseInt(match[1], 10);
    const futureTime = now.clone().add(hoursToAdd, 'hours');
    const roundedFuture = roundUpToNext30Min(futureTime);
    return roundedFuture.format('hh:mm a');
  }

  const parsed = moment(timeValue, ['HH:mm:ss', 'hh:mm A', 'hh:mm a']);

  if (parsed.isValid()) {
    const roundedParsed = roundUpToNext30Min(parsed);
    return roundedParsed.format('hh:mm a');
  }

  return '';
};

export const getFieldCharLength = (fieldName, defaultLength, showHideWoFields) => {
  const field = showHideWoFields?.find(item => item?.master_field === fieldName);
  return field?.characterlength ? Number(field.characterlength) : defaultLength;
};

// Master fields whose permission node is named workOrders.details.fields.<master_field>.
const WO_LABEL_NODE_FIELDS = new Set([
  ORIGINALWOMASTERFIELDS.CUSTOMERNAME,
  ORIGINALWOMASTERFIELDS.WORKORDERNAME,
  ORIGINALWOMASTERFIELDS.ADDRESS,
  ORIGINALWOMASTERFIELDS.WODATE,
  ORIGINALWOMASTERFIELDS.WOTYPE,
  ORIGINALWOMASTERFIELDS.WOSTATUS,
  ORIGINALWOMASTERFIELDS.CALLTYPECODE,
  ORIGINALWOMASTERFIELDS.WOREASON,
  ORIGINALWOMASTERFIELDS.WODESCRIPTION,
  ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
  ORIGINALWOMASTERFIELDS.WOCOMMENT,
  ORIGINALWOMASTERFIELDS.BILLCOMMENT,
  ORIGINALWOMASTERFIELDS.EMAIL,
]);

// Sponsor's page name for the field's permission node (e.g. "WO Address"), first;
// then the work-order field setup's name; then the built-in label.
export const getFieldLabel = (fieldName, defaultLabel, showHideWoFields) => {
  const nodeLabel = WO_LABEL_NODE_FIELDS.has(fieldName)
    ? ownNodeLabel(
        useRolePermissionsStore.getState().permissionLabels,
        `workOrders.details.fields.${fieldName}`,
      )
    : null;
  return (
    nodeLabel ||
    showHideWoFields?.find(item => item?.master_field === fieldName)?.name ||
    defaultLabel
  );
};

export const isFieldRequired = (fieldName, showHideWoFields) => {
  return showHideWoFields?.find(item => item?.master_field === fieldName)
    ?.required;
};

export const isFieldVisible = (fieldName, {
  showHideWoFields,
  isAddOrDuplicate,
  isEditingExistingWorkOrder,
  fieldViewPermissionsByMasterField,
  isWoAddressFieldRoleVisible,
}) =>
  showHideWoFields?.some(
    item =>
      item?.master_field === fieldName &&
      ((isAddOrDuplicate && item?.create) ||
        (isEditingExistingWorkOrder && (item?.edit || item?.view))),
  ) &&
  (fieldViewPermissionsByMasterField[fieldName] ?? true) &&
  (fieldName !== ORIGINALWOMASTERFIELDS.ADDRESS || isWoAddressFieldRoleVisible);

export const formatViewDate = dateStr => {
  if (!dateStr) return 'Select Date';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const year = parts[0];
    const month = parts[1].padStart(2, '0');
    const day = parts[2].padStart(2, '0');
    return `${month}/${day}/${year}`;
  }
  return dateStr;
};

export const resolveSelectedFieldDate = (getAddFields, selectedAddFieldDate) => {
  const rawValue = getAddFields?.[selectedAddFieldDate?.index]?.value;

  if (rawValue) {
    const [month, day, year] = rawValue.split('/').map(Number);
    const parsedDate = new Date(year, month - 1, day);

    return isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
  }

  return new Date();
};

const ADDITIONAL_FIELD_PLACEHOLDER_MAP = {
  Numeric: 'Enter Numeric Value',
  integer: 'Enter Numbers',
  Character: 'Enter Text',
  Date: 'Select Date',
};

const ADDITIONAL_FIELD_KEYBOARD_MAP = {
  Numeric: 'numeric',
  integer: 'phone-pad',
};

export const getAdditionalFieldDisplayConfig = control_type => ({
  placeholder: ADDITIONAL_FIELD_PLACEHOLDER_MAP[control_type] || 'Enter Value',
  keyboardType: ADDITIONAL_FIELD_KEYBOARD_MAP[control_type] || 'default',
  multiline: control_type !== 'Numeric',
});

export const woShowHideValidation = (valid_name, { showHideWoFields, route, creationType, creationTypes }) => {
  const item = showHideWoFields?.find(
    item => item?.master_field === valid_name,
  );
  return (route?.params?.type === 'Add' || creationType === creationTypes.DUPLICATE)
    ? item?.create && item?.required
    : (route?.params?.type === 'Edit' && creationType !== creationTypes.DUPLICATE)
      ? item?.edit && item?.required
      : false;
};

export const isAdditionalFieldDisabled = (item, { route, creationType, creationTypes }) =>
  route?.params?.type === 'Edit' && creationType !== creationTypes.DUPLICATE && (!item?.edit && item?.view);

export const getFilteredAdditionalFields = (getAddFields, { route, creationType, creationTypes }) =>
  getAddFields
    ?.sort((a, b) => a.field_id - b.field_id)
    ?.filter(
      item =>
        item?.additional &&
        (
          ((route?.params?.type === 'Add' || creationType === creationTypes.DUPLICATE) && item?.create) ||
          (route?.params?.type === 'Edit' && creationType !== creationTypes.DUPLICATE && (item?.edit || item?.view))
        )
    );

export const handleDisabledField = (fieldName, {
  showHideWoFields,
  isEditingExistingWorkOrder,
  isWoAddressFieldRoleEditable,
  fieldEditPermissionsByMasterField,
}) => {
  const disabledByPreferences = showHideWoFields?.some(
    item =>
      item?.master_field === fieldName &&
      (isEditingExistingWorkOrder && (!item?.edit && item?.view))
  );
  const disabledByRole = isEditingExistingWorkOrder && (
    fieldName === ORIGINALWOMASTERFIELDS.ADDRESS
      ? !isWoAddressFieldRoleEditable
      : !(fieldEditPermissionsByMasterField[fieldName] ?? true)
  );
  return disabledByPreferences || disabledByRole;
};
