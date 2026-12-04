import { InteractionManager } from 'react-native';
import { loginUserDataAsync, workorderListAsync, fetchRolePermissionBundleAsync } from './AuthService';
import { syncAllAttachmentsAfterLogin } from './AttachmentServices';
import { syncDataplateAliases } from './AIServices';
import { saveUserInLocalStorageAsync } from './LocalStorage';
import { downloadAttachmentToCache, storeLocalDeviceAttachments } from './LocalDeviceStorage';
import { sniffImageMime } from '../utils/MediaUri';
import { getNotesTypes } from './NotesService';
import { downloadFormAttributeByWorkOrder } from './WorkFlowService';
import { downloadMasterFields, downloadPreferences, initialBrowseData } from './WorkOrderService';
import { generateUuiduuidv4 } from './Uuid';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { useLoginDetailsStore, useNoteTypeList, setRolePermissionBundle } from '../store/globalStore';
import { setThemeColorsFromLogin } from '../store/themeColorStore';
import { DIVISION_QR_KEY, qrDesignFromLogin } from './QrSettingsService';
import { withStep } from '../store/ApiLogStore';
import Strings from '../utils/Strings';
import { equipmentAssignArr, FALLBACK_TYPE_OPTIONS, manufactureAssignArr } from '../utils/constants';
import { insertWorkFlowlistFn } from '../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { localdbStepSummary } from '../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import localdbStepChoice from '../sqlDatabase/LocalDbComponents/DbWorkFlowStepChoice';
import insertUser from '../sqlDatabase/LocalDbComponents/DbLoginUser';
import { localdbAllTechnicians } from '../sqlDatabase/LocalDbComponents/DbAllTechnicians';
import { localdbSponsor } from '../sqlDatabase/LocalDbComponents/DbSponsor';
import { localdbMultiplePdfs } from '../sqlDatabase/LocalDbComponents/DbMultiplePdfs';
import { localdbAllCountries } from '../sqlDatabase/LocalDbComponents/DbAllCountriesStatesCities';
import { insertWorkFlowFolders } from '../sqlDatabase/LocalDbComponents/DbWorkFlowFolders';
import insertOrReplaceBulkObjects, { WritePriority } from '../sqlDatabase/DownloadWoData';
import { getAllTagMaintanceData, getEquipmentTypesAndPreferences, getMaintenanceData } from '../screens/equipment/components/EquipDropDownAPI';
import { getPartsDataAync } from './PartsService';
import { replacePartsData } from '../sqlDatabase/LocalDbComponents/DbParts';
import { LoginValidation } from '../screens/login/ValidateLogin';
import { applyFreshSchema } from '../sqlDatabase/LocalDbComponents/DbSchema';
import { initComPDF } from '../utils/ComPDFService';
import { syncEstimatesFromServer } from '../screens/estimate/data/estimateLocalData';
import { syncTaskDropdowns } from './TaskService';
import { syncDepartureStatuses } from './StatusChangeService';

const FORM_ATTRIBUTE_DOWNLOAD_BATCH_SIZE = 5;

const UserData = async (userId, sponsorId) => {
  try {
    const response = await loginUserDataAsync(userId, sponsorId);
    // Exclude the (large) user_image before persisting into the login store.
    const { user_image, user_signature, ...userDetails } = response.data ?? {};
    useLoginDetailsStore.getState().setLoginDetails({ userDetails });
    insertUser(response.data);
  } catch (error) {}
};

const getNoteTypeListHandler = async () => {
  const allNotesTypes = await getNotesTypes();
  const { setNoteTypeList } = useNoteTypeList.getState();
  if (allNotesTypes?.data?.length > 0) {
    setNoteTypeList(allNotesTypes?.data);
  } else {
    setNoteTypeList(FALLBACK_TYPE_OPTIONS || []);
  }
};

const syncPartsData = async () => {
  try {
    const warehouseCode = useLoginDetailsStore.getState()[Strings.WAREHOUSECODE];
    let parts = await getPartsDataAync({ WarehouseCode: warehouseCode, pageSize: 100 });

    // Tech's own warehouse has nothing to sync — pull every warehouse instead,
    // so the offline parts list (PartsScreen.getPartsList) has a fallback to
    // show when the tech's own warehouse is empty.
    if (!parts?.length) {
      parts = await getPartsDataAync({ warehouseList: true, pageSize: 100 });
    }

    await replacePartsData(warehouseCode, parts);
  } catch (error) {
    console.error('syncPartsData failed:', error);
  }
};

// The login response's logo comes as a data URI, bare base64 or a URL; all
// three are saved to the same CompanyLogo.jpg (LocalDeviceStorage.getCompanyLogoPath).
// Anything else used to be dropped silently, leaving the VT logo on the passcode screens.
const storeLogo = async (logo) => {
  const value = typeof logo === 'string' ? logo.trim() : '';
  if (!value) return;
  let verdorImage = null;
  if (/^https?:\/\//i.test(value)) {
    // A failed download throws (offline, expired link, non-2xx); the caller
    // doesn't await this step, so catch it here rather than leave it unhandled.
    try {
      verdorImage = await downloadAttachmentToCache(value, 'CompanyLogo.jpg', null, true);
    } catch (error) {
      console.warn('storeLogo: logo download failed:', error);
      return;
    }
  } else {
    const ClogoBase64 = (value.startsWith('data:') ? value.split(',')[1] : value)?.replace(/\s/g, '');
    // Only write a recognised image: a stray string ("null", a file name, a
    // relative path) is invalid base64, and writing it throws or leaves a junk logo.
    if (ClogoBase64 && sniffImageMime(ClogoBase64)) {
      try {
        verdorImage = await storeLocalDeviceAttachments('CompanyLogo.jpg', ClogoBase64);
      } catch (error) {
        console.warn('storeLogo: logo write failed:', error);
        return;
      }
    }
  }
  if (verdorImage) {
    await saveUserInLocalStorageAsync(verdorImage, 'companyLogo');
  } else {
    console.warn('storeLogo: unrecognised logo in login response:', value.slice(0, 60));
  }
};

export const applyLoginResponse = async (responseData, password) => {
  // Before the awaits below, so the app is in the tenant's colours from the
  // first screen after login.
  setThemeColorsFromLogin(responseData);

  const permissionBundle = await fetchRolePermissionBundleAsync(responseData?.user_id);
  setRolePermissionBundle(permissionBundle);

  useLoginDetailsStore.getState().setLoginDetails({
    create_work_order: responseData?.create_work_order === '1',
    create_equipment: responseData?.create_equipment === '1',
    create_contact: responseData?.create_contact === '1',
    enabled_training: responseData?.enabled_training === '1',
    [Strings.TECHEMAIL]: responseData?.email,
    [Strings.VIEWLIMIT]: responseData?.viewLimit,
    [Strings.SPONSOR]: responseData?.sponsor,
    [Strings.TECH_ID]: responseData?.techid,
    [Strings.PSWD]: password,
    [Strings.COMPANYID]: responseData?.company_id,
    [Strings.EMPID]: responseData?.techcode,
    [Strings.TECH_AVATAR]: responseData?.technician_avatar,
    [Strings.TECH_NAME]: responseData?.technician_name,
    [Strings.USER_ID]: responseData?.user_id,
    [Strings.WAREHOUSECODE]: responseData?.warehouse_code,
    [Strings.USERINTERFACENUMBER]: responseData?.user_interface_number,
    [Strings.DIVISION_COUNTRY]: responseData?.division_country,
    [Strings.SPONSOR_COUNTRY]: responseData?.country,
    [Strings.DEVICE_ID]: responseData?.transLog?.device_id,
    [Strings.PHONENBR]: responseData?.contact_number,
    erp_search: responseData?.ERP_search,
    activity_visibility: ['1', 'true'].includes(String(responseData?.activity_visibility).toLowerCase()),
    // The division's QR code design (division_preferences.qr_logo_mode / qr_style).
    [DIVISION_QR_KEY]: qrDesignFromLogin(responseData),
  });

  withStep('Store company logo', () => storeLogo(responseData?.logo));
};

const onLoginSuccessApiHandlers = async (userId, sponsorId) => {
  await withStep('Fetch & store user data', () => UserData(userId, sponsorId));
  withStep('Insert workflow folders', () => insertWorkFlowFolders());
  withStep('Insert workflow list', () => insertWorkFlowlistFn());
  withStep('Insert step summary', () => localdbStepSummary());
  withStep('Fetch note types', () => getNoteTypeListHandler());
  withStep('Sync dataplate aliases', () => syncDataplateAliases());

  const equipAndManufacture = await withStep('Fetch maintenance data', () => getMaintenanceData());
  const equipTypes = await withStep('Fetch equipment types & preferences', () => getEquipmentTypesAndPreferences());
  equipmentAssignArr(equipTypes?.objects);
  manufactureAssignArr(equipAndManufacture?.data[0]?.objects);
  InteractionManager.runAfterInteractions(() => {
    // Neither is needed for the passcode screen; deferred to avoid blocking
    // login, parts in particular being a potentially large catalog download.
    withStep('Sync technicians', () => localdbAllTechnicians());
    withStep('Sync parts data', () => syncPartsData());
  });
  await Promise.all([
    withStep('Sync step choices', () => localdbStepChoice(undefined)),
    withStep('Download preferences', () => downloadPreferences()),
    withStep('Download master fields', () => downloadMasterFields()),
    withStep('Sync sponsor data', () => localdbSponsor()),
    withStep('Fetch initial browse data', () => initialBrowseData()),
    // The work order list waits on this (loadEstimatesForList) so estimates
    // render with the work orders.
    withStep('Sync estimates', () => syncEstimatesFromServer()),
    withStep('Sync countries/states/cities', () => localdbAllCountries()),
    withStep('Fetch tag maintenance data', () => getAllTagMaintanceData()),
    // Create Task's schedule types and landmark addresses, for offline use.
    withStep('Sync task dropdowns', () => syncTaskDropdowns()),
    // The Departure status list (ERP, else VT complete_status = 1), for offline use.
    withStep('Sync departure statuses', () => syncDepartureStatuses()),
    withStep('Sync PDFs (batch 1)', () => localdbMultiplePdfs()),
  ]);

  // Fetch and sync all attachments for sponsor (background task)
  InteractionManager.runAfterInteractions(async () => {
    if (sponsorId) {
      let result;
      try {
        result = await withStep('Sync attachments', () => syncAllAttachmentsAfterLogin(sponsorId));
      } catch (err) {
        result = { success: false, attachments: [] };
      }
      // Store API attachments in Zustand for instant display (with online URLs)
      if (result?.success && Array.isArray(result.attachments)) {
        useWorkOrderListStore.getState().setAttachmentsFromApi(result.attachments);
      }
    }
  });

  withStep('Initialize ComPDF', () => initComPDF()); // background — no await needed
};

export const downloadInitialData = async (userId, sponsorId) => {
  await onLoginSuccessApiHandlers(userId, sponsorId);

  const res = await workorderListAsync();
  if (!res?.data) throw new Error('workorderListAsync returned no data');

  // Navigation is held on this write, so it goes in ahead of the background
  // sync (workflows, PDFs, note types) that login kicked off without
  // awaiting. The work order screen hydrates its store straight from these
  // tables, so an early navigation shows an empty list.
  await withStep('Save work orders to local DB', () => insertOrReplaceBulkObjects(res.data, {
    priority: WritePriority.HIGH,
  }));

  const woTable = Array.isArray(res.data)
    ? res.data.find(t => t.tableName === 'work_order')
    : null;
  const woIds = woTable?.objects?.map(wo => wo?.work_order_id) ?? [];

  // Deferred and batched — downloading every attribute at once blocked login.
  InteractionManager.runAfterInteractions(async () => {
    for (let i = 0; i < woIds.length; i += FORM_ATTRIBUTE_DOWNLOAD_BATCH_SIZE) {
      const batch = woIds.slice(i, i + FORM_ATTRIBUTE_DOWNLOAD_BATCH_SIZE);
      await Promise.all(
        batch.map(woId => downloadFormAttributeByWorkOrder(woId).catch(() => {}))
      );
    }
  });

  return Array.isArray(woTable?.objects) && woTable.objects.length > 0;
};

export const APP_UPDATE_REFRESH_RESULT = {
  DONE: 'done',
  FAILED: 'failed',
  FAILED_AFTER_SCHEMA_RESET: 'failed-after-schema-reset',
  CREDENTIALS_REJECTED: 'credentials-rejected',
};

export const refreshAfterAppUpdate = async ({ schemaChanged, onValidated, onFailed }) => {
  const loginDetails = useLoginDetailsStore.getState();
  const user = loginDetails?.[Strings.EMPID];
  const password = loginDetails?.[Strings.PSWD];
  if (!user || !password) return APP_UPDATE_REFRESH_RESULT.CREDENTIALS_REJECTED;

  const uuidNo = await generateUuiduuidv4();
  const res = await LoginValidation(user, password, 0, uuidNo, loginDetails?.enabled_training ? 1 : 0);
  if (res?.success === false) return APP_UPDATE_REFRESH_RESULT.CREDENTIALS_REJECTED;
  if (!res?.success) return APP_UPDATE_REFRESH_RESULT.FAILED;

  onValidated?.(res);
  try {
    if (schemaChanged) {
      await applyFreshSchema();
    }
    await applyLoginResponse(res.data, password);
    await downloadInitialData(res.data?.user_id, res.data?.sponsor);
    return APP_UPDATE_REFRESH_RESULT.DONE;
  } catch (error) {
    onFailed?.(error);
    return schemaChanged
      ? APP_UPDATE_REFRESH_RESULT.FAILED_AFTER_SCHEMA_RESET
      : APP_UPDATE_REFRESH_RESULT.FAILED;
  }
};
