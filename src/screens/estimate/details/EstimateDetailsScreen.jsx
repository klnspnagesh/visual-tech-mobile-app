import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Alert, StyleSheet, View, useWindowDimensions} from 'react-native';
import {TabView} from 'react-native-tab-view';
import CustomTabBar from '../../../navigation/TopTabsTabBar';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import useEstimateStore from '../store/useEstimateStore';
import useEstimateCartStore from '../store/useEstimateCartStore';
import useProposalStore from '../store/useProposalStore';
import {fetchEstimateById} from '../../../sqlDatabase/LocalDbComponents/DbEstimate';
import {loadProposals} from '../data/proposalData';
import {refreshEstimateChildren} from '../data/estimateChildren';
import {toEstimateDetailsModel} from './estimateDetailsModel';
import EstimateDetailsHeader from './EstimateDetailsHeader';
import EstimateDetailsTab from './tabs/EstimateDetailsTab';
import EstimateRegistryTab from './tabs/EstimateRegistryTab';
import EstimateWorkflowsTab, {estimateWorkflowParams} from './tabs/EstimateWorkflowsTab';
import {SubNavigation} from '../../../navigation/SubNavigation';
import EstimateMediaTab from './tabs/EstimateMediaTab';
import {useRolePermission} from '../../../utils/rolePermissions';
import useWorkflowParentClaim from '../../workflow/useWorkflowParentClaim';
import {ESTIMATE_PARENT} from '../../workflow/WorkflowParent';
import ProposalMediaPicker from '../proposals/components/ProposalMediaPicker';
import {ADD_WORKFLOW_PAGE, BOTTOM_TAB_NAVIGATION, PDFCOMVIEW, notesTagsTypes} from '../../../utils/constants';
import ViewFormIcon from '../../../assets/Images/View_Form_Icon.svg';
import {
  MASTER_FORM_FLAGS,
  generateEstimateSummaryPdf,
  loadDivisionMasterForm,
} from '../../workorderdetails/WorkorderContainer/DetailSection/WorkOrderSummaryPdf';
import {estimate_details_test_ids, top_tabs_test_ids} from '../../../utils/AutomationTestId';
import GalleryAddIcon from '../../../assets/Images/GalleryAdd.svg';
import EyeIcon from '../../../assets/Images/Eye.svg';
import ShareIcon from '../../../assets/Images/share.svg';
import SearchIcon from '../../../assets/Images/SearchMain.svg';
import EditIcon from '../../../assets/Images/EditPencil.svg';
import TemplateIcon from '../../../assets/Images/FileOutline.svg';
import DeleteIcon from '../../../assets/Images/Delete.svg';
import {useAuthStore} from '../../../store/globalStore';
import {ESTIMATE_ADDITIONAL_FIELDS_PREFERENCE_KEY} from '../form/config/estimateAdditionalFields';
import toEstimateFormValues from '../form/toEstimateFormValues';
import {CREATE_ESTIMATE_MODE} from '../estimateConstants';
import {deleteEstimateAsync} from '../../../services/EstimateService';
import {deleteEstimateLocal} from '../../../sqlDatabase/LocalDbComponents/DbEstimateChildren';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {ESTIMATE_DETAILS_TOUR_ID, ESTIMATE_DETAILS_WALKTHROUGH_STEPS} from './EstimateDetailsWalkthrough';
import {ESTIMATE_REGISTRY_TOUR_ID} from './EstimateRegistryWalkthrough';
import {renameText} from '../../../Hooks/usePageNames';

// Keys match CustomTabBar's icon map, so the work order tab bar is reused as
// is. Order follows Figma "Estimate Registry". Workflows and Media are shown
// only with estimates.details.tabs.workflows.view / .mediaCenter.view.
const DETAILS_ROUTE = {key: 'details', title: Strings.DETAILS};
const REGISTRY_ROUTE = {key: 'registry', title: Strings.REGISTRY};
const WORKFLOW_ROUTE = {key: 'workflow', title: Strings.WORKFLOW, labelPath: 'estimates.details.tabs.workflows'};
const MEDIA_ROUTE = {key: 'media', title: Strings.MEDIACENTER2, labelPath: 'estimates.details.tabs.mediaCenter'};

const TAB_ICON_PROPS = {width: theme.iconSize.base, height: theme.iconSize.base};
const LARGE_SCREEN_WIDTH = 500;

/**
 * Estimate details, laid out like the work order TopTabsNavigation.
 * route.params: { estimateId, screen? (tab title to open on),
 *                 catalogSelection? (catalog hand-back for the Registry cart) }
 */
const EstimateDetailsScreen = ({route, navigation}) => {
  const estimateId = route?.params?.estimateId;
  // While this screen is in front, the shared workflow / equipment code runs on the
  // estimate tables (Workflows tab, Media tab, Details > Equipment) - WorkflowParent.js
  useWorkflowParentClaim(ESTIMATE_PARENT);
  const catalogSelection = route?.params?.catalogSelection;
  const layout = useWindowDimensions();

  const row = useEstimateStore(state => state.estimatesById[String(estimateId)]);
  const details = useMemo(() => toEstimateDetailsModel(row), [row]);

  // Start the Registry's proposals + cart load now, so the tab is filled (or close)
  // by the time it is opened; the tab joins this load instead of starting another.
  useEffect(() => {
    if (estimateId != null) {
      loadProposals(estimateId);
    }
  }, [estimateId]);

  // Set once Delete succeeds, so the read below never puts the estimate back
  const deletedRef = useRef(false);

  // Opened without the list having loaded it (e.g. a deep link): read it.
  useEffect(() => {
    if (row || estimateId == null || deletedRef.current) {
      return;
    }
    fetchEstimateById(estimateId)
      .then(found => found && useEstimateStore.getState().upsertEstimate(found))
      .catch(error => console.error('Error loading estimate details:', error));
  }, [row, estimateId]);

  const canViewWorkflows = useRolePermission('estimates.details.tabs.workflows.view');
  const canViewMedia = useRolePermission('estimates.details.tabs.mediaCenter.view');
  const routes = useMemo(
    () => [
      DETAILS_ROUTE,
      ...(canViewWorkflows ? [WORKFLOW_ROUTE] : []),
      ...(canViewMedia ? [MEDIA_ROUTE] : []),
      REGISTRY_ROUTE,
    ],
    [canViewWorkflows, canViewMedia],
  );

  const initialIndex = Math.max(
    routes.findIndex(r => r.title.toLowerCase() === route?.params?.screen?.toLowerCase()),
    0,
  );
  const [index, setIndex] = useState(initialIndex);
  // A tab can disappear when permissions arrive after the first paint
  const safeIndex = Math.min(index, routes.length - 1);

  // Media tab: header ⋮ menu (Figma) - Add media opens the shared attachment picker
  // (AttachPickerModal / camera / video) with the estimate as reference (110).
  // Customer View, Share and Search have no estimate feature behind them yet: shown disabled.
  const canAddMedia = useRolePermission('estimates.details.tabs.mediaCenter.create');
  const [addMediaVisible, setAddMediaVisible] = useState(false);
  const [mediaReloadKey, setMediaReloadKey] = useState(0);
  const isMediaTab = routes[safeIndex]?.key === MEDIA_ROUTE.key;

  // Details tab: header ⋮ menu (Figma) - Edit opens the Create Estimate form in EDIT
  // mode, Delete removes the estimate and everything tied to it (server, then device).
  // Template, Customer View, Share and Search have no estimate feature yet: disabled.
  const canEdit = useRolePermission('estimates.details.edit');
  const canDelete = useRolePermission('estimates.details.delete');
  const isDetailsTab = routes[safeIndex]?.key === DETAILS_ROUTE.key;
  // Workflows tab: the same ⋮ menu, plus a header "+" to add a workflow (work order Workflows tab)
  const isWorkflowTab = routes[safeIndex]?.key === WORKFLOW_ROUTE.key;
  const canCreateWorkflow = useRolePermission('estimates.details.tabs.workflows.create');
  const isRegistryTab = routes[safeIndex]?.key === REGISTRY_ROUTE.key;
  const [busy, setBusy] = useState(false);
  const [hasSummaryForm, setHasSummaryForm] = useState(false);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const isOfflineSyncing = useAuthStore(state => state.isOfflineSyncing);

  useEffect(() => {
    let active = true;
    loadDivisionMasterForm(MASTER_FORM_FLAGS.ESTIMATE)
      .then(form => active && setHasSummaryForm(!!form))
      .catch(() => active && setHasSummaryForm(false));
    return () => {
      active = false;
    };
  }, []);

  const onSummary = useCallback(async () => {
    if (isGeneratingSummary) {
      return;
    }
    setIsGeneratingSummary(true);
    try {
      const result = await generateEstimateSummaryPdf({estimateId});
      if (!result?.success) {
        Alert.alert('Error', result?.reason || renameText('Failed to generate the estimate summary PDF.'));
        return;
      }
      SubNavigation({
        to: PDFCOMVIEW,
        navigation,
        params: {
          fileName: result.data.name,
          filePath: result.data.path,
          title: renameText('Estimate Summary'),
          action: 'view',
          estimateId,
        },
      });
      if (result.stale) {
        Alert.alert(Strings.SUMMARY_STALE_TITLE, Strings.SUMMARY_STALE_MESSAGE);
      }
    } finally {
      setIsGeneratingSummary(false);
    }
  }, [isGeneratingSummary, estimateId, navigation]);

  // Page tours, one per tab: Details (mounted below), Registry (in its tab) and
  // Workflows / Media (WorkFlow.js's and Library.js's own, on while that tab is
  // open). The header and the tab bar are shared, so they register with the
  // Details or Registry tour while one of those tabs is open.
  const activeTourId = isDetailsTab
    ? ESTIMATE_DETAILS_TOUR_ID
    : isRegistryTab
    ? ESTIMATE_REGISTRY_TOUR_ID
    : null;
  const tabsTourRef = useWalkthroughTarget(activeTourId, 'tabs');

  const onEdit = useCallback(async () => {
    if (!row) {
      return;
    }
    const preferences =
      useAuthStore.getState().preferences?.[ESTIMATE_ADDITIONAL_FIELDS_PREFERENCE_KEY] ?? [];
    const initialValues = await toEstimateFormValues(row, preferences);
    navigation.navigate(Strings.CREATE_ESTIMATE_SCREEN, {
      mode: CREATE_ESTIMATE_MODE.EDIT,
      estimateId,
      initialValues,
      uuid: row.uuid_id || undefined,
    });
  }, [row, estimateId, navigation]);

  const runDelete = useCallback(async () => {
    setBusy(true);
    try {
      const result = await deleteEstimateAsync(estimateId);
      if (!result.success) {
        Alert.alert(renameText('Estimate not deleted'), result.message);
        return;
      }
      deletedRef.current = true;
      // Same data the server just removed, from the device, then from memory
      let proposalIds = [];
      try {
        ({proposalIds} = await deleteEstimateLocal(estimateId));
      } catch (error) {
        // Server copy is gone; the next download no longer brings it back
        console.error('Error removing the estimate from the device:', error);
      }
      useProposalStore.getState().removeEstimateProposals(estimateId, proposalIds);
      useEstimateCartStore.getState().removeCart(estimateId);
      useEstimateStore.getState().removeEstimate(estimateId);
      // Back to the list (Work Orders tab), whatever screen opened this estimate
      navigation.popTo(BOTTOM_TAB_NAVIGATION, {screen: Strings.WORKORDERS}, {merge: true});
    } finally {
      setBusy(false);
    }
  }, [estimateId, navigation]);

  const onDelete = useCallback(() => {
    Alert.alert(
      renameText('Delete estimate'),
      `Delete "${details.title || renameText('this estimate')}" ${renameText('with its workflows, equipment, proposals, notes, tags and media? This cannot be undone.')}`,
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Delete', style: 'destructive', onPress: runDelete},
      ],
    );
  }, [details.title, runDelete]);

  const headerMenuItems = useMemo(
    () =>
      isDetailsTab || isWorkflowTab
        ? [
            {key: 'edit', label: 'Edit', Icon: EditIcon, visible: canEdit, disabled: busy || !row, testID: estimate_details_test_ids.menu_edit, onPress: onEdit},
            {key: 'template', label: 'Template', Icon: TemplateIcon, disabled: true, testID: estimate_details_test_ids.menu_template},
            {key: 'summary', label: 'Summary', Icon: ViewFormIcon, visible: hasSummaryForm, disabled: !row || isOfflineSyncing, loading: isGeneratingSummary, keepOpen: true, testID: estimate_details_test_ids.menu_summary, onPress: onSummary},
            {key: 'customer_view', label: 'Customer View', Icon: EyeIcon, disabled: true, testID: estimate_details_test_ids.menu_customer_view},
            {key: 'share', label: 'Share', Icon: ShareIcon, disabled: true, testID: estimate_details_test_ids.menu_share},
            {key: 'search', label: 'Search', Icon: SearchIcon, disabled: true, testID: estimate_details_test_ids.menu_search},
            {key: 'divider', type: 'divider', visible: canDelete},
            {key: 'delete', label: 'Delete', Icon: DeleteIcon, visible: canDelete, disabled: busy, testID: estimate_details_test_ids.menu_delete, onPress: onDelete},
          ]
        : isMediaTab
        ? [
            {
              key: 'add_media',
              label: 'Add media',
              Icon: GalleryAddIcon,
              visible: canAddMedia,
              testID: estimate_details_test_ids.media_add,
              onPress: () => setAddMediaVisible(true),
            },
            {key: 'customer_view', label: 'Customer View', Icon: EyeIcon, disabled: true, testID: estimate_details_test_ids.media_customer_view},
            {key: 'share', label: 'Share', Icon: ShareIcon, disabled: true, testID: estimate_details_test_ids.media_share},
            {key: 'search', label: 'Search', Icon: SearchIcon, disabled: true, testID: estimate_details_test_ids.media_search},
          ]
        : undefined,
    [isDetailsTab, isWorkflowTab, isMediaTab, canAddMedia, canEdit, canDelete, busy, row, onEdit, onDelete, hasSummaryForm, isGeneratingSummary, isOfflineSyncing, onSummary],
  );
  const headerAddAction = useMemo(
    () =>
      isWorkflowTab && canCreateWorkflow && row
        ? {
            testID: estimate_details_test_ids.workflows_add_button,
            onPress: () =>
              SubNavigation({
                to: ADD_WORKFLOW_PAGE,
                params: estimateWorkflowParams(estimateId, row),
                navigation,
              }),
          }
        : undefined,
    [isWorkflowTab, canCreateWorkflow, row, estimateId, navigation],
  );

  const onMediaUploaded = useCallback(() => {
    setMediaReloadKey(key => key + 1);
    refreshEstimateChildren(estimateId); // card media count
  }, [estimateId]);

  const renderScene = useCallback(
    ({route: tab}) => {
      switch (tab.key) {
        case 'details':
          return <EstimateDetailsTab row={row} details={details} navigation={navigation} />;
        case 'registry':
          return (
            <EstimateRegistryTab
              estimateId={estimateId}
              catalogSelection={catalogSelection}
              navigation={navigation}
              isActive={isRegistryTab}
            />
          );
        case 'workflow':
          return (
            <EstimateWorkflowsTab
              estimateId={estimateId}
              row={row}
              navigation={navigation}
              isActive={isWorkflowTab}
            />
          );
        case 'media':
          return (
            <EstimateMediaTab
              estimateId={estimateId}
              navigation={navigation}
              reloadKey={mediaReloadKey}
              isActive={isMediaTab}
            />
          );
        default:
          return null;
      }
    },
    [
      row,
      details,
      estimateId,
      catalogSelection,
      navigation,
      mediaReloadKey,
      isRegistryTab,
      isWorkflowTab,
      isMediaTab,
    ],
  );

  const renderTabBar = useCallback(
    props => (
      <View ref={tabsTourRef} collapsable={false} style={styles.tabBarShadow}>
        <CustomTabBar
          {...props}
          iconProps={TAB_ICON_PROPS}
          isLargeScreen={layout.width > LARGE_SCREEN_WIDTH}
          tabTestID={top_tabs_test_ids.estimate_details_top_tab}
        />
      </View>
    ),
    [layout.width, tabsTourRef],
  );

  return (
    <View style={styles.screen}>
      <EstimateDetailsHeader
        title={details.title}
        titleName={details.titleName}
        titleNumber={details.titleNumber}
        customerName={details.site.customerName}
        status={details.status}
        onBack={() => navigation.goBack()}
        menuItems={headerMenuItems}
        addAction={headerAddAction}
        walkthroughTourId={activeTourId}
      />
      {row ? (
        <TabView
          navigationState={{index: safeIndex, routes}}
          renderScene={renderScene}
          renderTabBar={renderTabBar}
          onIndexChange={setIndex}
          initialLayout={{width: layout.width}}
          lazy
          style={styles.tabs}
        />
      ) : null}
      {estimateId != null ? (
        <ProposalMediaPicker
          visible={addMediaVisible}
          onClose={() => setAddMediaVisible(false)}
          referenceType={notesTagsTypes.estimate}
          referenceId={estimateId}
          displayName={details.title}
          navigation={navigation}
          onUploaded={onMediaUploaded}
        />
      ) : null}
      <Walkthrough
        tourId={ESTIMATE_DETAILS_TOUR_ID}
        steps={ESTIMATE_DETAILS_WALKTHROUGH_STEPS}
        ready={!!row}
        enabled={isDetailsTab}
      />
    </View>
  );
};

export default EstimateDetailsScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  tabs: {
    backgroundColor: Colors.white,
  },
  // Same lift as the work order tab bar.
  tabBarShadow: {
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 6,
    zIndex: 5,
  },
});
