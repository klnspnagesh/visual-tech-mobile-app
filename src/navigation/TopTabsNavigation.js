import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Toast from '../utils/Toast';
import { PanResponder, View, StyleSheet, useWindowDimensions, Pressable, Platform, ActivityIndicator, Alert } from 'react-native';
import { EventRegister } from 'react-native-event-listeners';
import { TabView } from 'react-native-tab-view';

import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';
import Registry from '../screens/Registry/Registry';

import Strings from '../utils/Strings';
import Colors from '../utils/Colors';
import { BACKEND_TO_UI, completedStatus, notesTagsTypes, ORIGINALWOMASTERFIELDS, WORK_ORDER_DETAILS, Status/*, TOP_TABS_NAVIGATION*/ } from '../utils/constants';

import DynamicHeader from '../components/molecules/DynamicHeader';
import TopSocketSyncHandler from './TopTabSocketHandler/TopSocketSyncHandler';

import { saveUserInLocalStorageAsync } from '../services/LocalStorage';
import { UseAppContext } from '../screens/AppContextLogin/LoginAppContext';

import CustomTabBar from './TopTabsTabBar';
import { top_tabs_test_ids } from '../utils/AutomationTestId';
import LabourStatusFilter from '../components/TopDetailLabour/LabourStatusFilter';
import { fetchLabourTimeSheetFromdb, resolveLabourUiStatus } from '../services/StatusChangeService';
import useRegistryStore from '../store/RegistryStore';
import PartsCancelDiscardModal from '../screens/Parts/modal/PartsCancelDiscardModal';
// import LunchUpdateModal from '../screens/workflow/WorkFlowModals/LunchUpdateModal';
// import { fetchDetails } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
// import { SubNavigation } from '../navigation/SubNavigation';
import useLabourStore, { useIsLabourHalted } from '../components/TopDetailLabour/LabourStore';
import LunchWoDetails from '../screens/workorderdetails/LunchWoDetails';
import { isTablet } from '../utils/Responsive';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { getRolePermission } from '../utils/rolePermissions';
import { getRemoteDownload, getRemoteDownloadResult, holdRemotePreview, isRemotePreviewKey, releaseRemotePreview } from '../screens/workorder/workorder/workOrderUtils/RemoteWorkOrderPreview';
import { getReadOnlyParams } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import { MathTruncStringHandler } from '../components/MathTruncHandler';
import { generateUuidGlobal } from '../services/Uuid';
import { storeLocalDeviceAttachments } from '../services/LocalDeviceStorage';
import { uploadMediaToBlob, sanitizeDisplayName, getFileTimestamp } from '../services/AttachmentServices';
import { getAttachmentsByReferenceIdAndType } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import CustomerSignatureModal from '../components/signature/CustomerSignatureModal';
import ShowMessageModal from '../screens/workflow/WorkFlowModals/ShowMessageModal';
import SignatureIcon from '../assets/Images/signature.svg';
import RNFS from 'react-native-fs';
import { getStatusSignatureSettings } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { MODAL_HANDOFF_DELAY, REQUEST_STATUS_SIGNATURE } from '../services/StatusSignatureGate';

// Mirrors ViewFormButtonComponent's resolveSignatureDataUrl: the pad only accepts a
// data: URL, so a locally cached file or remote blob URL both need converting.
const readLocalFileAsDataUrl = async rawPath => {
  try {
    const cleanPath = rawPath.split('?')[0].replace('file://', '');
    const base64 = await RNFS.readFile(cleanPath, 'base64');
    return `data:image/png;base64,${base64}`;
  } catch (e) {
    return null;
  }
};

const fetchRemoteAsDataUrl = async url => {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    return null;
  }
};

const resolveSignatureDataUrl = async attachment => {
  if (!attachment) return null;

  const candidates = [
    attachment.local_file_path,
    attachment.original_file_path,
    attachment.original_path_url,
    attachment.file_path,
  ].filter(Boolean);

  for (const candidate of candidates) {
    const isRemote = candidate.startsWith('http://') || candidate.startsWith('https://');
    const result = isRemote
      ? await fetchRemoteAsDataUrl(candidate.replace(/ /g, '%20'))
      : await readLocalFileAsDataUrl(candidate);
    if (result) return result;
  }

  return null;
};

const IOS_MODAL_HANDOFF_DELAY = 650;
const PREVIEW_DOWNLOAD_TIMEOUT_MS = 15000;

// --------------------------------------------------

const WorkdetailsComponent = React.memo(({ params, navigation, syncFlag, isReadOnly, isWoCompleted, isGeneralLockdown, onReadOnlyPress, onSignaturePress, onEditPreWorkSignature, onEditPostWorkSignature, signatureApplies, signatureMissing, canResignPre, canResignPost, isPreviewPending }) => (
  <WorkOrderDetails route={{params}} navigation={navigation} syncFlag={syncFlag} isPreviewPending={isPreviewPending} isReadOnly={isReadOnly} isWoCompleted={isWoCompleted}   isGeneralLockdown={isGeneralLockdown} onReadOnlyPress={onReadOnlyPress} onSignaturePress={onSignaturePress} onEditPreWorkSignature={onEditPreWorkSignature} onEditPostWorkSignature={onEditPostWorkSignature} signatureApplies={signatureApplies} signatureMissing={signatureMissing} canResignPre={canResignPre} canResignPost={canResignPost} />
));

const WorkFlowComponent = React.memo(({ params, navigation, isReadOnly, onReadOnlyPress }) => {
  return (
    <View style={{marginTop:10,flex:1}}>
      <WorkFlow
        route={{ params }}
        navigation={navigation}
        isReadOnly={isReadOnly}
        onReadOnlyPress={onReadOnlyPress}
      />
    </View>
  );
});

const LibraryComponent = ({ params, navigation, isReadOnly, onReadOnlyPress }) => (
  <Library route={{params}} navigation={navigation} isReadOnly={isReadOnly} onReadOnlyPress={onReadOnlyPress} />
);

// --------------------------------------------------

const TopTabsNavigation = ({ route, navigation }) => {
const { workorderPreferences } = route.params;
const customerNameField = workorderPreferences?.find(item => item.master_field === ORIGINALWOMASTERFIELDS.CUSTOMERNAME) || {};
  const { subscribedPackages } = UseAppContext();
  const layout = useWindowDimensions();


  // workOrders.view is a module-wide master switch, sibling to list/details -
  // both must be true for the WO details screen to be reachable.
  const canViewWorkOrderDetails = getRolePermission('workOrders.view') && getRolePermission('workOrders.details.view');
  const canViewWorkflowTab = getRolePermission('workOrders.details.tabs.workflows.view');
  const canViewMediaCenterTab = getRolePermission('workOrders.details.tabs.mediaCenter.view');
  const canViewRegistryTab = getRolePermission('workOrders.details.tabs.registry');

  const iconSizeValue = 24;

  const tabIconDimensions = {
    width: iconSizeValue,
    height: iconSizeValue,
    style: styles.iconStyle,
  };

  const [title, setTitle] = useState(WORK_ORDER_DETAILS);
  // Seeded from the route so the first render's header isn't "Work Order #undefined".
  const [params, setParams] = useState(() => route?.params?.params ?? route?.params ?? {});

  // const isReadOnly = params?.isReadOnly ?? false;
  // const prevAssignment = params?.prevAssignment ?? {};
  // const [guardModalVisible, setGuardModalVisible] = useState(false);
  // const handleReadOnlyPress = useCallback(() => setGuardModalVisible(true), []);


  // const handleLunchStatusPush = async prevAssign => {
  //   try {
  //     const navWoData = await fetchDetails(
  //       prevAssign?.work_order_id,
  //       prevAssign?.customerId,
  //       params?.interfacenumber,
  //       prevAssign?.status || '',
  //       prevAssign?.assignment_id,
  //       prevAssign?.reference_type,
  //     );
  //
  //     const navAssignmentId = navWoData?.assignmentId;
  //     if (navAssignmentId) {
  //       const storeState = useWorkOrderListStore.getState();
  //       const existsInStore = storeState.assignments[String(navAssignmentId)];
  //       if (!existsInStore) {
  //         storeState.addAssignmentWithDetails(navWoData);
  //       }
  //     }
  //
  //     SubNavigation({
  //       to: TOP_TABS_NAVIGATION,
  //       params: {
  //         sono: navWoData?.id,
  //         interfacenumber: navWoData?.interfacenumber,
  //         custNo: prevAssign?.customerId,
  //         customerName: navWoData?.Customer?.name,
  //         customerDesc: navWoData?.Customer?.description || '',
  //         cookies: '',
  //         attachment: navWoData?.attachments,
  //         woObject: navWoData,
  //         woName: navWoData?.name || '',
  //         screen: Strings.DETAILS,
  //         assignmentId: navWoData?.assignmentId,
  //       },
  //       navigation,
  //     });
  //   } catch (error) {
  //     console.error('Error navigating to previous assignment:', error);
  //   } finally {
  //     setGuardModalVisible(false);
  //   }
  // };

  const IS_LARGE_SCREEN = layout.width > 500;

  const initialAssignmentId = route?.params?.params?.assignmentId ?? route?.params?.assignmentId;

  const forwardedAssignmentId = useWorkOrderListStore(
    state => state.forwardedAssignmentIds?.[String(initialAssignmentId)],
  );

  useEffect(() => {
    if (!forwardedAssignmentId) return;
    const newWoId = useWorkOrderListStore.getState().assignments[forwardedAssignmentId]?.woId;
    const interfaceNumber = useWorkOrderListStore.getState().workOrdersById[forwardedAssignmentId]?.interfacenumber;

    setParams(prev => ({
      ...prev,
      ...(newWoId ? { sono: newWoId } : {}),
      ...(interfaceNumber ? { interfacenumber: interfaceNumber } : {}),
      assignmentId: forwardedAssignmentId,
    }));
  }, [forwardedAssignmentId]);

  // Opened on a date-filter / search preview (not on the device yet): its download is already
  // running. When it lands, the real ids go into the route params once; the tabs stay mounted
  // (see tabViewKey) and the store-backed sections pick up the real assignment in place.
  // If the download fails, go back to the list.
  // While the download runs the screen can't be left (see the beforeRemove guard); this lets the
  // failure / timeout paths through.
  const canLeavePreviewRef = useRef(false);

  useEffect(() => {
    if (!isRemotePreviewKey(initialAssignmentId)) return;
    let active = true;
    // Keeps the preview in the store until the real ids are in, so Info never blanks mid-swap.
    holdRemotePreview(initialAssignmentId);

    const leavePreview = () => {
      canLeavePreviewRef.current = true;
      navigation.goBack();
    };

    // The download keeps running in the background; if it lands later it is in the list.
    const timeoutId = setTimeout(() => {
      if (!active) return;
      active = false;
      Alert.alert(
        'Download is taking too long',
        'This work order could not be downloaded in time. Please check your connection and try again.',
        [{ text: 'OK', onPress: leavePreview }],
        { cancelable: false },
      );
    }, PREVIEW_DOWNLOAD_TIMEOUT_MS);

    const applyDownloaded = async assignmentKey => {
      if (!active) return;
      clearTimeout(timeoutId);
      if (!assignmentKey) {
        // downloadRemoteWorkOrder has already alerted why.
        leavePreview();
        return;
      }
      const { workOrdersById, assignments, customersById } = useWorkOrderListStore.getState();
      const woObject = workOrdersById[assignmentKey];
      const customer = customersById[assignments[assignmentKey]?.customerId];
      let readOnlyParams = {};
      try {
        readOnlyParams = await getReadOnlyParams(subscribedPackages, assignmentKey, woObject?.id);
      } catch (e) {
        console.error('getReadOnlyParams failed, continuing without readOnly check:', e);
      }
      if (!active) return;
      navigation.setParams({
        sono: woObject?.id,
        woId: woObject?.id,
        interfacenumber: woObject?.interfacenumber,
        assignmentId: assignmentKey,
        woObject,
        woName: woObject?.name || '',
        attachment: woObject?.attachments,
        custNo: customer?.id,
        custId: customer?.id,
        customerName: customer?.name,
        customerDesc: customer?.description || '',
        // ProcessTechDataSync just synced this work order from the ERP; the details screen skips its
        // landing sync for it. Tied to the id so it can't leak to another work order.
        justDownloadedSono: woObject?.id,
        ...readOnlyParams,
      });
    };

    const downloadedKey = getRemoteDownloadResult(initialAssignmentId);
    const pendingDownload = getRemoteDownload(initialAssignmentId);
    if (downloadedKey) applyDownloaded(downloadedKey);
    else if (pendingDownload) pendingDownload.then(applyDownloaded);
    else applyDownloaded(null);

    return () => {
      active = false;
      clearTimeout(timeoutId);
      releaseRemotePreview(initialAssignmentId);
    };
  }, [initialAssignmentId, navigation, subscribedPackages]);

  // ---------- params sync ----------
  useEffect(() => {
      setParams(route?.params?.params ?? route?.params);
      fetchTimeSheetData(route?.params?.params ?? route?.params);
  }, [route?.params]);

  const fetchTimeSheetData = async (params) => {
    const { setLabourStatus, setLunchLabourStatus } = useLabourStore.getState();
    const isLunchTaskLocal = Boolean(
      params?.woObject?.isTaskLunch ??
      params?.woObject?.Technician?.reference_type ===
      notesTagsTypes.unapplied_time
    );
    const dbLabourTimeSheet = await fetchLabourTimeSheetFromdb(params?.sono || params?.interfacenumber, params?.assignmentId || params?.woObject?.assignmentId, isLunchTaskLocal);
    if( isLunchTaskLocal){
     setLunchLabourStatus(BACKEND_TO_UI[dbLabourTimeSheet[0]?.status?.toUpperCase() || params?.woObject?.status?.toUpperCase()] || '');
    } else{
      setLabourStatus({
      currentLabourStatus: resolveLabourUiStatus(
        dbLabourTimeSheet[0] ?? { assignment_status: params?.woObject?.assignStatus },
      ),
      isWfStarted: dbLabourTimeSheet[0]?.is_started_workflow || 1
    });
    }
    
  }

  // When navigating to this screen with a specific tab (e.g. from Library footer),
  // the component may already be mounted so useState won't re-initialize.
  // This effect keeps the active tab in sync with route.params.screen changes.
  useEffect(() => {
    const screen = route?.params?.screen;
    if (!screen || !routes?.length) return;
    const foundIndex = routes.findIndex(
      r => r.title?.toLowerCase() === screen?.toLowerCase()
    );
    if (foundIndex !== -1) {
      setIndex(foundIndex);
    }
  }, [route?.params?.screen, routes]);

  
  // ---------- status handler ----------


  // ---------- routes ----------
  const isLunchTask = Boolean(
    params?.woObject?.isTaskLunch ??
    params?.woObject?.Technician?.reference_type ===
    notesTagsTypes.unapplied_time
  );

  const routes = useMemo(() => {
    if (params && isLunchTask) return [{ key: 'details', title: Strings.DETAILS }];
    const base = [
      { key: 'details', title: Strings.DETAILS },
      ...(canViewWorkflowTab ? [{ key: 'workflow', title: Strings.WORKFLOW }] : []),
      ...(canViewMediaCenterTab ? [{ key: 'media', title: Strings.MEDIACENTER2 }] : []),
    ];

    if (subscribedPackages?.hasVisualTechParts && canViewRegistryTab) {
      base.push({ key: 'registry', title: Strings.REGISTRY });
    }

    return base;
  }, [subscribedPackages, params, canViewWorkflowTab, canViewMediaCenterTab, canViewRegistryTab]);


  const goToWorkflowTab = useCallback(() => {
    const workflowIndex = routes.findIndex(r => r.key === 'workflow');
    if (workflowIndex !== -1) {
      setIndex(workflowIndex);
    }
  }, [routes]);


  // ---------- initial index (MATCH BY TITLE) ----------
  const initialIndex = useMemo(() => {
    const screen = route?.params?.screen;

    if (!screen || !routes?.length) return 0;

    const foundIndex = routes.findIndex(
      r => r.title?.toLowerCase() === screen?.toLowerCase()
    );

    return foundIndex !== -1 ? foundIndex : 0;

  }, [routes, route?.params?.screen]);

  const [index, setIndex] = useState(initialIndex);

  // ---------- registry unsaved-changes guard ----------
  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const [pendingIndex, setPendingIndex] = useState(null);
  const [toastVisible, setToastVisible] = useState(false);
  const toastMessage = useLabourStore(state => state.toastMessage);
  const laburStatusHalt = useIsLabourHalted();

  const currentAssignmentId = params?.assignmentId || params?.woObject?.assignmentId;
  // Still on a preview while its download finishes: Details shows its Info from the preview, read-only;
  // everything else waits for the real ids.
  const isPreviewPending = isRemotePreviewKey(currentAssignmentId);

  // Header back arrow, Android back and the swipe-back gesture all wait for the download.
  useEffect(() => {
    if (!isPreviewPending) return undefined;
    return navigation.addListener('beforeRemove', event => {
      if (!canLeavePreviewRef.current) event.preventDefault();
    });
  }, [navigation, isPreviewPending]);
  // The preview this screen opened on. The tabs keep its key once the downloaded ids are swapped in,
  // so the swap fills the open Details screen instead of remounting (and reloading) it.
  const [openedOnPreview] = useState(() => (isRemotePreviewKey(initialAssignmentId) ? initialAssignmentId : null));
  const tabViewKey =
    openedOnPreview &&
    (currentAssignmentId === openedOnPreview ||
      String(currentAssignmentId) === String(getRemoteDownloadResult(openedOnPreview)))
      ? openedOnPreview
      : currentAssignmentId;
  const woStatus = useWorkOrderListStore(state => state.workOrdersById[currentAssignmentId]?.status);
  const isWoCompleted = completedStatus.includes(woStatus);

  // ---------- pre-work / post-work signature gate (applies across all tabs) ----------
  const [existingSignatureUri, setExistingSignatureUri] = useState(null);
  const [isSignatureSaving, setIsSignatureSaving] = useState(false);
  const [signatureModalVisible, setSignatureModalVisible] = useState(false);
  const [signatureRequiredModalVisible, setSignatureRequiredModalVisible] = useState(false);
  // null = not checked yet, false = confirmed missing, true = confirmed present.
  const [hasRequiredSignature, setHasRequiredSignature] = useState(null);
  const [requiredSignatureStage, setRequiredSignatureStage] = useState(null);
  // Which signature the open modal is currently capturing/showing — decides both
  // the reference_type it saves under and which existing image it preloads.
  const [signatureStage, setSignatureStage] = useState('pre');
  // Whether the WO's *current status* is one that carries signature_settings at
  // all (e.g. "signatures") — the Details page only shows the pencil icon then.
  const [signatureApplies, setSignatureApplies] = useState(false);
  const [signatureSettings, setSignatureSettings] = useState(null);

  // Tracks which WO we've already auto-opened the pad for, so landing back on
  // the same Details page (e.g. switching tabs and back) doesn't reopen it.
  const autoPromptedSonoRef = useRef(null);
  const autoPromptTimerRef = useRef(null);
  useEffect(() => () => clearTimeout(autoPromptTimerRef.current), [params?.sono]);

      const checkSignatureRequirement = async () => {
      // A preview has no work_order_id yet; this runs again once the downloaded ids are in.
      if (isRemotePreviewKey(params?.assignmentId)) return;
      try {
        const settings = await getStatusSignatureSettings(woStatus);
        setSignatureApplies(!!(settings?.pre_signature_required || settings?.post_signature_required));
        setSignatureSettings(settings);

        // Already read-only for another reason — no need to gate on signature too.
        if (laburStatusHalt || isWoCompleted) return;

        const stage = settings?.pre_signature_required ? 'pre' : settings?.post_signature_required ? 'post' : null;
        setRequiredSignatureStage(stage);

        if (!stage) {
          // This work order's current status doesn't require a signature at
          // all — nothing to gate on, treat it as already satisfied.
          setHasRequiredSignature(true);
          return;
        }

        const referenceType = stage === 'pre' ? notesTagsTypes.work_order_pre_signature : notesTagsTypes.work_order_post_signature;
        const woId = MathTruncStringHandler(params.sono);
        const attachments = await getAttachmentsByReferenceIdAndType(woId, referenceType);
        const latest = [...(attachments || [])].sort(
          (a, b) => new Date(b.created_date) - new Date(a.created_date)
        )[0];
        const hasSignature = !!latest;
        setHasRequiredSignature(hasSignature);

        // First arrival on this WO's Details page while the current status's
        // signature is required and missing — jump straight into the signature
        // pad instead of waiting for a tap. If the user closes it without
        // signing, the passive tap-anywhere gate (handleReadOnlyHalt) takes over below.
        const autoPromptKey = `${params.sono}:${stage}`;
        if (!hasSignature && autoPromptedSonoRef.current !== autoPromptKey) {
          autoPromptedSonoRef.current = autoPromptKey;
          // Lists that open this screen (Customer/Equipment → Workorders) keep their
          // "Fetching data..." Modal up until after navigating, so on iOS it is
          // still fading out when we land here — presenting the pad then gets
          // dropped and leaves an invisible Modal swallowing every touch.
          if (Platform.OS === 'ios') {
            autoPromptTimerRef.current = setTimeout(() => beginSignatureFlow(stage), IOS_MODAL_HANDOFF_DELAY);
          } else {
            beginSignatureFlow(stage);
          }
        }
      } catch (error) {
        console.error('Error checking signature requirement:', error);
      }
    };


  // General lockdown (labour halted / WO completed) blocks everything with no
  // exceptions, same as before this feature existed. The signature gate is
  // narrower — DetailInfoSection carves the pencil + memory-board icons out
  // of it specifically, so keep the two reasons distinguishable.
  const isGeneralLockdown = laburStatusHalt || isWoCompleted;
  const signatureLocked = !isGeneralLockdown && hasRequiredSignature === false;
  const canResignPre = !isWoCompleted && !!signatureSettings?.pre_signature_required;
  const canResignPost = !isWoCompleted && !!signatureSettings?.post_signature_required;
  const isReadOnly = isGeneralLockdown || hasRequiredSignature === false;
  const [signatureRefreshKey, setSignatureRefreshKey] = useState(0);
  useEffect(() => {
    const listener = EventRegister.addEventListener('WO_SIGNATURE_UPDATED', payload => {
      if (Number(payload?.sono) === Number(params?.sono)) setSignatureRefreshKey(key => key + 1);
    });
    return () => EventRegister.removeEventListener(listener);
  }, [params?.sono]);
  useEffect(() => {
    checkSignatureRequirement();

  }, [params?.sono, woStatus, hasRequiredSignature, signatureApplies, isGeneralLockdown, isReadOnly, signatureRefreshKey]);

  const signatureReferenceType = signatureStage === 'pre'
    ? notesTagsTypes.work_order_pre_signature
    : notesTagsTypes.work_order_post_signature;

  // Loads whatever was last saved for that stage (so re-opening to re-sign shows
  // the existing image instead of a blank pad or the wrong stage's signature),
  // then opens the modal.
  const beginSignatureFlow = useCallback(async stage => {
    setSignatureStage(stage);
    const referenceType = stage === 'pre'
      ? notesTagsTypes.work_order_pre_signature
      : notesTagsTypes.work_order_post_signature;
    try {
      const woId = MathTruncStringHandler(params?.sono);
      const attachments = await getAttachmentsByReferenceIdAndType(woId, referenceType);
      const latest = [...(attachments || [])].sort(
        (a, b) => new Date(b.created_date) - new Date(a.created_date)
      )[0];
      const uri = latest ? await resolveSignatureDataUrl(latest) : null;
      setExistingSignatureUri(uri);
    } catch (error) {
      console.error('Error loading signature for stage:', error);
      setExistingSignatureUri(null);
    }
    setSignatureModalVisible(true);
  }, [params?.sono]);

  // The single Info-section pencil icon always opens whichever stage the
  // current status actually requires.
  const openSignatureModal = useCallback(() => {
    beginSignatureFlow(requiredSignatureStage || 'pre');
  }, [beginSignatureFlow, requiredSignatureStage]);

  // The pencil/box on the Pre-work Signature thumbnail always re-opens THAT
  // signature specifically, regardless of what stage the sequence is on.
  const openPreWorkSignatureModal = useCallback(() => {
    if (isWoCompleted) return;
    beginSignatureFlow('pre');
  }, [beginSignatureFlow, isWoCompleted]);

  // Same idea for the Post-work Signature thumbnail.
  const openPostWorkSignatureModal = useCallback(() => {
    if (isWoCompleted) return;
    beginSignatureFlow('post');
  }, [beginSignatureFlow, isWoCompleted]);

  const statusSignatureResolverRef = useRef(null);
  const settleStatusSignatureRequest = useCallback(result => {
    const resolve = statusSignatureResolverRef.current;
    if (!resolve) return;
    statusSignatureResolverRef.current = null;
    setTimeout(() => resolve(result), MODAL_HANDOFF_DELAY);
  }, []);

  useEffect(() => {
    const listener = EventRegister.addEventListener(REQUEST_STATUS_SIGNATURE, payload => {
      if (Number(payload?.sono) !== Number(params?.sono)) return;
      payload.onHandled?.();
      statusSignatureResolverRef.current?.(false);
      statusSignatureResolverRef.current = payload.onResult;
      beginSignatureFlow(payload.stage);
    });
    return () => {
      EventRegister.removeEventListener(listener);
      statusSignatureResolverRef.current?.(false);
      statusSignatureResolverRef.current = null;
    };
  }, [params?.sono, beginSignatureFlow]);

  const handleSignatureSave = useCallback(async (signatureData, signedByName) => {
    let saved = false;
    try {
      setIsSignatureSaving(true);
      const woId = MathTruncStringHandler(params?.sono);

      // Snapshot whatever is already cached for this stage BEFORE uploading the
      // new one — each save inserts its own attachment row (server + local db
      // handle that fine), but the OLD local cache file was never cleaned up,
      // left sitting on device storage after every edit. Removed below once the
      // new one is safely uploaded.
      const previousAttachments = await getAttachmentsByReferenceIdAndType(woId, signatureReferenceType).catch(() => []);
      const latestPreviousAttachment = [...(previousAttachments || [])].sort(
        (a, b) => new Date(b.created_date) - new Date(a.created_date)
      )[0];

      const uuidNo = await generateUuidGlobal();
      const fileBase = sanitizeDisplayName(signedByName || params?.customerName) || String(woId);
      const filename = `${fileBase}_${getFileTimestamp()}.png`;

      const localPath = await storeLocalDeviceAttachments(
        'original_' + filename,
        signatureData.split(',')[1],
      );

      // On an edit, pass the previous signature's real attachment_id instead of
      // letting it default to 0 — the backend updates that record in place
      // instead of minting a new one (confirmed via postMediaAttachForBlob).
      // Only a REAL numeric server id is safe to send — the "previous"
      // attachment can itself still be an unsynced offline pending record,
      // whose id is a temporary uuid string, not something the server
      // understands as an attachment_id.
      const previousIsRealServerId = /^\d+$/.test(String(latestPreviousAttachment?.attachment_id ?? ''));
      await uploadMediaToBlob(localPath, {
        reference_id: woId,
        reference_type: signatureReferenceType,
        work_order_id: woId,
        uuid_uuid: uuidNo,
        file_type: 'Signature',
        file_name: filename,
        existing_attachment_id: previousIsRealServerId ? latestPreviousAttachment.attachment_id : null,
      });

      if (previousAttachments?.length) {
        await Promise.all(previousAttachments.map(async old => {
          const cleanupPaths = [old.original_path_url, old.thumbnail_url];
          await Promise.all(cleanupPaths.map(async p => {
            if (!p || p.startsWith('http')) return;
            const cleanPath = p.startsWith('file://') ? p.slice(7) : p;
            await RNFS.unlink(cleanPath).catch(() => {});
          }));
        }));
      }

      setExistingSignatureUri(signatureData);
      if (signatureStage === requiredSignatureStage) setHasRequiredSignature(true);
      // DetailInfoSection (a separate tree, mounted under the Details tab) shows the
      // saved signature — let it refetch without requiring a leave/re-enter.
      EventRegister.emit('WO_SIGNATURE_UPDATED', { sono: params?.sono });
      saved = true;
    } catch (error) {
      console.error('Error saving customer signature:', error);
    } finally {
      setIsSignatureSaving(false);
      setSignatureModalVisible(false);
      settleStatusSignatureRequest(saved);
    }
  }, [params?.sono, params?.customerName, signatureStage, signatureReferenceType, requiredSignatureStage, settleStatusSignatureRequest]);

  const handleReadOnlyHalt = useCallback(() => {
    if (hasRequiredSignature === false) {
      setSignatureRequiredModalVisible(true);
      return;
    }
    const message = isWoCompleted
      ? 'This work order is completed.'
      : 'The assignment is inactive. Navigate to an active assignment.';
    useLabourStore.getState().setToastMessage(message);
  }, [isWoCompleted, hasRequiredSignature]);

  useEffect(() => {
    if (!toastMessage) return;
    setToastVisible(true);
    const timer = setTimeout(() => {
      setToastVisible(false);
      useLabourStore.getState().setToastMessage('');
    }, 10000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const hasUnsavedCartChanges = useRegistryStore(state =>
    Object.values(state.RegistrycartCounter || {}).some(item => item?.isChange === true)
  );
  const RegistryHandleBulkDataCartCounter = useRegistryStore(state => state.RegistryHandleBulkDataCartCounter);

  const registryTabIndex = routes.findIndex(r => r.key === 'registry');

  const hasRegistryUnsavedChanges = registryTabIndex !== -1 && hasUnsavedCartChanges;

  // Keep fresh values accessible inside the stable PanResponder callbacks
  const guardStateRef = useRef({ index, registryTabIndex, hasRegistryUnsavedChanges, totalRoutes: routes.length });
  useEffect(() => {
    guardStateRef.current = { index, registryTabIndex, hasRegistryUnsavedChanges, totalRoutes: routes.length };
  }, [index, registryTabIndex, hasRegistryUnsavedChanges, routes.length]);

  // Created once — reads from guardStateRef so it never goes stale
  const swipeGuard = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) => {
        const { index: i, registryTabIndex: ri, hasRegistryUnsavedChanges: hasChanges } = guardStateRef.current;
        if (!(i === ri && hasChanges)) return false;
        return Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy);
      },
      onPanResponderGrant: (_, { dx }) => {
        const { index: i, totalRoutes } = guardStateRef.current;
        const target = dx > 0 ? i - 1 : i + 1;
        if (target >= 0 && target < totalRoutes) setPendingIndex(target);
        setDiscardModalVisible(true);
      },
    })
  ).current;

  const handleIndexChange = (newIndex) => {
    setIndex(newIndex);
  };

  const handleDiscardConfirm = () => {
    RegistryHandleBulkDataCartCounter({ type: 'RESET_CART' });
    setDiscardModalVisible(false);
    if (pendingIndex !== null) {
      setIndex(pendingIndex);
      setPendingIndex(null);
    }
  };

  const handleDiscardCancel = () => {
    setDiscardModalVisible(false);
    setPendingIndex(null);
  };

  // ---------- render scene ----------
const renderScene = useCallback(
  ({ route }) => {
    const isLunchTask = Boolean(
      params?.woObject?.isTaskLunch ??
      params?.woObject?.Technician?.reference_type ===
      notesTagsTypes.unapplied_time
    );

    if (!params || Object.keys(params).length === 0) {
      return null; // wait until params are ready
    }

    let content;
    if (isPreviewPending && route.key !== 'details') {
      content = (
        <View style={styles.previewLoader}>
          <ActivityIndicator size="large" color={Colors.blue7} />
        </View>
      );
    } else if (route.key === 'details' && isPreviewPending) {
      content = <WorkdetailsComponent params={params} navigation={navigation} isPreviewPending isReadOnly isWoCompleted={false} isGeneralLockdown onReadOnlyPress={undefined} />;
    } else if (route.key === 'details' && isLunchTask) {
      content = <LunchWoDetails route={{params}} navigation={navigation} />;
    } else {
      switch (route.key) {
        case 'details':
          content = <WorkdetailsComponent params={params} navigation={navigation} isReadOnly={false} isWoCompleted={isWoCompleted} isGeneralLockdown={isGeneralLockdown} onReadOnlyPress={handleReadOnlyHalt} onSignaturePress={openSignatureModal} onEditPreWorkSignature={openPreWorkSignatureModal} onEditPostWorkSignature={openPostWorkSignatureModal} signatureApplies={signatureApplies} signatureMissing={hasRequiredSignature === false} canResignPre={canResignPre} canResignPost={canResignPost} />;
          break;
        case 'workflow':
          content = <WorkFlowComponent params={params} navigation={navigation} isReadOnly={isReadOnly} onReadOnlyPress={handleReadOnlyHalt} />;
          break;
        case 'media':
          content = <LibraryComponent params={params} navigation={navigation} isReadOnly={isGeneralLockdown} onReadOnlyPress={handleReadOnlyHalt} />;
          break;
        case 'registry':
          content = <Registry route={{ params }} navigation={navigation} isReadOnly={isGeneralLockdown} onReadOnlyPress={handleReadOnlyHalt} />;
          break;
        default:
          return null;
      }
    }

    return (
      <View style={{ flex: 1 }}>
        {content}
      </View>
    );
  },
  [params, navigation, isPreviewPending, isReadOnly, isGeneralLockdown, handleReadOnlyHalt, openSignatureModal, openPreWorkSignatureModal, openPostWorkSignatureModal, signatureApplies, hasRequiredSignature, isWoCompleted, canResignPre, canResignPost]);

  // ---------- title sync ----------
  useEffect(() => {
    setTitle(routes[index]?.title);
  }, [index, routes]);

  useEffect(() => {
    if (!canViewWorkOrderDetails) {
      navigation.goBack();
    }
  }, [canViewWorkOrderDetails]);

  if (!canViewWorkOrderDetails) {
    return null;
  }

  return (
    <View style={styles.MainView} {...swipeGuard.panHandlers}>

      <DynamicHeader
        title={title}
        route={params}
        sono={params?.sono}
        assignmentId={params?.assignmentId || params?.woObject?.assignmentId}
        navigation={navigation}
        customerNameField={customerNameField}
        onGoToWorkflow={goToWorkflowTab}
        isReadOnly={isGeneralLockdown || isPreviewPending}
        isWorkflowLocked={signatureLocked}
        onReadOnlyPress={isPreviewPending ? undefined : handleReadOnlyHalt}
      />

      <TabView
        key={tabViewKey}
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={handleIndexChange}
        initialLayout={{ width: layout.width }}
        lazy
        swipeEnabled={!(index === registryTabIndex && hasRegistryUnsavedChanges)}
        renderTabBar={(props) => {
          const guardedJumpTo = (key) => {
            const newIndex = routes.findIndex(r => r.key === key);
            if (index === registryTabIndex && hasRegistryUnsavedChanges && newIndex !== registryTabIndex) {
              setPendingIndex(newIndex);
              setDiscardModalVisible(true);
            } else {
              props.jumpTo(key);
            }
          };
          return (
          <View>
           {!isLunchTask && (
            <View style={styles.tabBarShadowParent}>
              <CustomTabBar
                {...props}
                jumpTo={guardedJumpTo}
                iconProps={tabIconDimensions}
                isLargeScreen={IS_LARGE_SCREEN}
                tabTestID={top_tabs_test_ids.work_order_top_tab}
              />
            </View>
            )}

             {/* STATUS WITHOUT SHADOW */}
            {subscribedPackages?.hasVisualTechLabor && props.navigationState.index === 0 && (
              <View>
                <View style={styles.statusBox} pointerEvents={isPreviewPending || isWoCompleted || hasRequiredSignature == null ? 'none' : 'auto'}>
                  <LabourStatusFilter
                    initialParams={route?.params?.params ?? route?.params}
                    navigation={navigation}
                    onGoToWorkflow={goToWorkflowTab}
                    signatureMissing={signatureLocked}
                    onSignatureRequired={handleReadOnlyHalt}
                  />
                </View>
                {!isPreviewPending && !isWoCompleted && hasRequiredSignature == null && (
                  <Pressable
                    testID={top_tabs_test_ids.work_order_labor_status_signature_guard}
                    accessible={true}
                    accessibilityLabel={top_tabs_test_ids.work_order_labor_status_signature_guard}
                    onPress={handleReadOnlyHalt}
                    style={StyleSheet.absoluteFillObject}
                  />
                )}
              </View>
            )}
          </View>
          );
        }}
        style={{ backgroundColor: Colors.white }}
      />

      {params && !isPreviewPending && (
        <TopSocketSyncHandler
          sono={params?.sono}
          customerId={params?.custNo}
          assignmentId={
            params?.assignmentId || params?.woObject?.assignmentId
          }
        />
      )}
      {/* isReadOnly && guardModalVisible && (
        <LunchUpdateModal
          modalVisible={guardModalVisible}
          handleModal={() => setGuardModalVisible(false)}
          title="Work Order in Progress"
          actions={[{ key: 'NAVIGATE', label: 'Navigate to' }]}
          onSelectStatus={handleLunchStatusPush}
          isPrevAssignment={prevAssignment}
        />
      ) */}

      {discardModalVisible && (
        <PartsCancelDiscardModal
          visible={discardModalVisible}
          onDiscard={handleDiscardConfirm}
          onCancel={handleDiscardCancel}
        />
      )}

      {signatureRequiredModalVisible && (<ShowMessageModal
        messageModalVisible={signatureRequiredModalVisible}
        showMessage={`This work order does not have a ${requiredSignatureStage === 'post' ? 'post-work' : 'pre-work'} signature. Please add it first.`}
        multipleActions={true}
        primaryResponseButton="Sign"
        primaryButtonIcon={SignatureIcon}
        handleMessageModal={() => {
          setSignatureRequiredModalVisible(false);
          // Opening a second native Modal in the same tick as closing the first can
          // leave the first stuck on screen (RN Modal teardown race on Android) — wait
          // for its close animation to finish before opening the next one.
          setTimeout(() => beginSignatureFlow(requiredSignatureStage || 'pre'), Platform.OS === 'ios' ? IOS_MODAL_HANDOFF_DELAY : 300);
        }}
        secondaryResponseButton={Strings.CANCEL}
        closeModal={() => setSignatureRequiredModalVisible(false)}
      />)}

      {signatureModalVisible && (<CustomerSignatureModal
        isVisible={signatureModalVisible}
        onClose={() => {
          setSignatureModalVisible(false);
          settleStatusSignatureRequest(false);
        }}
        onSave={handleSignatureSave}
        isLoading={isSignatureSaving}
        fieldLabel={signatureStage === 'pre' ? 'Pre-work Signature' : 'Post work Signature'}
        signedByName={params?.customerName || ''}
        existingSignatureUri={existingSignatureUri}
        viewOnly={signatureStage === 'pre' ? !canResignPre : !canResignPost}
      />)}

      <Toast visible={toastVisible} message={toastMessage} duration={30000} />

      {/* Transparent: Info still shows the preview and the details spinner, but nothing on the
          screen (header included) takes a tap until the download lands. */}
      {isPreviewPending && (
        <View
          testID={top_tabs_test_ids.work_order_preview_download_blocker}
          accessibilityLabel={top_tabs_test_ids.work_order_preview_download_blocker}
          style={StyleSheet.absoluteFillObject}
          onStartShouldSetResponder={() => true}
        />
      )}
    </View>
  );
};

export default TopTabsNavigation;

// --------------------------------------------------

const styles = StyleSheet.create({
  previewLoader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  iconStyle: {
    padding: 0,
    marginTop:isTablet() ? 5 :0
  },
  statusBox: {
    width: '100%',
    backgroundColor: Colors.white,
    // marginTop: 5,
    // paddingHorizontal: 5,
    borderColor: '#e3e3e3',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#777',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  tabBarShadowParent: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 6,
    zIndex: 5,
  },
});