import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Toast from '../utils/Toast';
import { PanResponder, View, StyleSheet, useWindowDimensions/*, Pressable*/ } from 'react-native';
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
import LabourStatusFilter from '../components/TopDetailLabour/LabourStatusFilter';
import { fetchLabourTimeSheetFromdb } from '../services/StatusChangeService';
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
import { MathTruncStringHandler } from '../components/MathTruncHandler';
import { generateUuidGlobal } from '../services/Uuid';
import { storeLocalDeviceAttachments } from '../services/LocalDeviceStorage';
import { uploadMediaToBlob, sanitizeDisplayName, getFileTimestamp } from '../services/AttachmentServices';
import { getAttachmentsByReferenceIdAndType } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import CustomerSignatureModal from '../components/signature/CustomerSignatureModal';
import ShowMessageModal from '../screens/workflow/WorkFlowModals/ShowMessageModal';
import RNFS from 'react-native-fs';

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

// --------------------------------------------------

const WorkdetailsComponent = React.memo(({ params, navigation, syncFlag, isReadOnly, onReadOnlyPress, onSignaturePress, onEditPreWorkSignature }) => (
  <WorkOrderDetails route={{params}} navigation={navigation} syncFlag={syncFlag} isReadOnly={isReadOnly} onReadOnlyPress={onReadOnlyPress} onSignaturePress={onSignaturePress} onEditPreWorkSignature={onEditPreWorkSignature} />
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
  const [params, setParams] = useState({});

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
      currentLabourStatus: BACKEND_TO_UI[dbLabourTimeSheet[0]?.status?.toUpperCase()] || 'Open',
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
  const woStatus = useWorkOrderListStore(state => state.workOrdersById[currentAssignmentId]?.status);
  const isWoCompleted = completedStatus.includes(woStatus);

  // ---------- pre-work / post-work signature gate (applies across all tabs) ----------
  const [existingSignatureUri, setExistingSignatureUri] = useState(null);
  const [isSignatureSaving, setIsSignatureSaving] = useState(false);
  const [signatureModalVisible, setSignatureModalVisible] = useState(false);
  const [signatureRequiredModalVisible, setSignatureRequiredModalVisible] = useState(false);
  // null = not checked yet, false = confirmed missing, true = confirmed present.
  const [hasPreWorkSignature, setHasPreWorkSignature] = useState(null);
  // Which signature the open modal is currently capturing/showing — decides both
  // the reference_type it saves under and which existing image it preloads.
  const [signatureStage, setSignatureStage] = useState('pre');

  useEffect(() => {
    // Already read-only for another reason — no need to gate on signature too.
    if (laburStatusHalt || isWoCompleted || !params?.sono) return;

    const checkPreWorkSignature = async () => {
      try {
        const woId = MathTruncStringHandler(params.sono);
        const attachments = await getAttachmentsByReferenceIdAndType(woId, notesTagsTypes.work_order_pre_signature);
        const latest = [...(attachments || [])].sort(
          (a, b) => new Date(b.created_date) - new Date(a.created_date)
        )[0];
        setHasPreWorkSignature(!!latest);
      } catch (error) {
        console.error('Error checking pre-work signature:', error);
      }
    };

    checkPreWorkSignature();
  }, [params?.sono, laburStatusHalt, isWoCompleted]);

  const isReadOnly = laburStatusHalt || isWoCompleted || hasPreWorkSignature === false;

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

  // The single Info-section pencil icon: pre-work first, then — once that's
  // saved — the same icon moves on to capturing the post-work signature.
  const openSignatureModal = useCallback(() => {
    beginSignatureFlow(hasPreWorkSignature ? 'post' : 'pre');
  }, [beginSignatureFlow, hasPreWorkSignature]);

  // The pencil on the Pre-work Signature thumbnail always re-opens THAT
  // signature specifically, regardless of what stage the sequence is on.
  const openPreWorkSignatureModal = useCallback(() => {
    beginSignatureFlow('pre');
  }, [beginSignatureFlow]);

  const handleSignatureSave = useCallback(async signatureData => {
    try {
      setIsSignatureSaving(true);
      const woId = MathTruncStringHandler(params?.sono);
      const uuidNo = await generateUuidGlobal();
      const fileBase = sanitizeDisplayName(params?.customerName) || String(woId);
      const filename = `${fileBase}_${getFileTimestamp()}.png`;

      const localPath = await storeLocalDeviceAttachments(
        'original_' + filename,
        signatureData.split(',')[1],
      );

      await uploadMediaToBlob(localPath, {
        reference_id: woId,
        reference_type: signatureReferenceType,
        work_order_id: woId,
        uuid_uuid: uuidNo,
        file_type: 'Signature',
        file_name: filename,
      });
      setExistingSignatureUri(signatureData);
      if (signatureStage === 'pre') setHasPreWorkSignature(true);
      // DetailInfoSection (a separate tree, mounted under the Details tab) shows the
      // saved signature — let it refetch without requiring a leave/re-enter.
      EventRegister.emit('WO_SIGNATURE_UPDATED', { sono: params?.sono });
    } catch (error) {
      console.error('Error saving customer signature:', error);
    } finally {
      setIsSignatureSaving(false);
      setSignatureModalVisible(false);
    }
  }, [params?.sono, params?.customerName, signatureStage, signatureReferenceType]);

  const handleReadOnlyHalt = useCallback(() => {
    if (hasPreWorkSignature === false) {
      setSignatureRequiredModalVisible(true);
      return;
    }
    const message = isWoCompleted
      ? 'This work order is completed.'
      : 'The assignment is inactive. Navigate to an active assignment.';
    useLabourStore.getState().setToastMessage(message);
  }, [isWoCompleted, hasPreWorkSignature]);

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
    if (route.key === 'details' && isLunchTask) {
      content = <LunchWoDetails route={{params}} navigation={navigation} />;
    } else {
      switch (route.key) {
        case 'details':
          content = <WorkdetailsComponent params={params} navigation={navigation} isReadOnly={isReadOnly} onReadOnlyPress={handleReadOnlyHalt} onSignaturePress={openSignatureModal} onEditPreWorkSignature={openPreWorkSignatureModal} />;
          break;
        case 'workflow':
          content = <WorkFlowComponent params={params} navigation={navigation} isReadOnly={isReadOnly} onReadOnlyPress={handleReadOnlyHalt} />;
          break;
        case 'media':
          content = <LibraryComponent params={params} navigation={navigation} isReadOnly={isReadOnly} onReadOnlyPress={handleReadOnlyHalt} />;
          break;
        case 'registry':
          content = <Registry route={{ params }} navigation={navigation} isReadOnly={isReadOnly} onReadOnlyPress={handleReadOnlyHalt} />;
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
  [params, navigation, isReadOnly, handleReadOnlyHalt, openSignatureModal, openPreWorkSignatureModal]);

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
        isReadOnly={isReadOnly}
        // onReadOnlyPress={handleReadOnlyPress}
      />

      <TabView
        key={params?.assignmentId || params?.woObject?.assignmentId}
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
              />
            </View>
            )}

             {/* STATUS WITHOUT SHADOW */}
            {subscribedPackages?.hasVisualTechLabor && props.navigationState.index === 0 && (
              <View style={styles.statusBox} pointerEvents={isWoCompleted ? 'none' : 'auto'}>
                {/* {isReadOnly ? (
                  <Pressable onPress={handleReadOnlyPress} style={{ width: '100%' }}>
                    <View pointerEvents="none">
                      <LabourStatusFilter
                        initialParams={route?.params?.params ?? route?.params}
                        navigation={navigation}
                        onGoToWorkflow={goToWorkflowTab}
                      />
                    </View>
                  </Pressable>
                ) : ( */}
                  <LabourStatusFilter
                    initialParams={route?.params?.params ?? route?.params}
                    navigation={navigation}
                    onGoToWorkflow={goToWorkflowTab}
                  />
                {/* )} */}
              </View>
            )}
          </View>
          );
        }}
        style={{ backgroundColor: Colors.white }}
      />

      {params && (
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
        showMessage="This work order does not have a pre-work signature. Please add it first."
        multipleActions={true}
        primaryResponseButton="Sign"
        handleMessageModal={() => {
          setSignatureRequiredModalVisible(false);
          // Opening a second native Modal in the same tick as closing the first can
          // leave the first stuck on screen (RN Modal teardown race on Android) — wait
          // for its close animation to finish before opening the next one.
          setTimeout(() => beginSignatureFlow('pre'), 300);
        }}
        secondaryResponseButton={Strings.CANCEL}
        closeModal={() => setSignatureRequiredModalVisible(false)}
      />)}

      {signatureModalVisible && (<CustomerSignatureModal
        isVisible={signatureModalVisible}
        onClose={() => setSignatureModalVisible(false)}
        onSave={handleSignatureSave}
        isLoading={isSignatureSaving}
        fieldLabel={signatureStage === 'pre' ? 'Pre-work Signature' : 'Post work Signature'}
        signedByName={params?.customerName || ''}
        existingSignatureUri={existingSignatureUri}
      />)}

      <Toast visible={toastVisible} message={toastMessage} duration={30000} />
    </View>
  );
};

export default TopTabsNavigation;

// --------------------------------------------------

const styles = StyleSheet.create({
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