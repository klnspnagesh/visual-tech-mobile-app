import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import {
  getModifiedWoByDate,
  fetchRolePermissionBundleAsync,
} from '../../services/AuthService';
import {
  formattedDateHandler,
} from '../../services/AttachmentServices';
import { runInitialWorkOrderSync, waitForInitialWorkOrderSync } from '../../services/InitialWorkOrderSync';

import { getLoginTimeStampStorageAsync } from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';

import {theme} from '../../theme';

import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { waitForCriticalWrites } from '../../sqlDatabase/DbWriteQueue';
import {fetchOpenWoList, fetchWoList} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {View} from 'react-native';
import { getUnsyncTransactions } from '../../services/DbInteractor';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { notesTagsTypes, PREFERENCES } from '../../utils/constants';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { getEquipmentIdsFromWorkOrders } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderEquipment';
import { useWorkOrderListStore } from './Store/WorkOrderListStore';
import WoResetHost from './workorder/WoResetHost';
import useWorkOrderDetailsStore from '../workorderdetails/WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';
import { setRolePermissionBundle, useLoginDetailsStore } from '../../store/globalStore';
import CustomerModal from './modals/customermodal/CustomerModal';
import WoDateFilterSection from './workorder/WoDateFilterSection';
import { loadEstimatesForList } from '../estimate/data/estimateLocalData';
import { canSyncFromErp, fetchUpdatedDataFromErp } from '../workorderdetails/DetailAsyncServices';
import { useWebSocket } from '../WebSocket/WebSocketContext';
import { applyActivityLineSyncEvents, applyAttachmentSyncEvents, withoutDeletedWorkflowRows, withoutSocketRoutedTables } from '../../services/ModifiedWoSync';
import { SocketChangesFunction } from '../../components/SocketChanges';
// import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import {
  WORK_ORDER_TOUR_ID,
  // WORK_ORDER_WALKTHROUGH_STEPS,
  // WORK_ORDER_WALKTHROUGH_STEPS_WITH_TASKS,
  workOrderWalkthroughSteps,
} from './workorder/WorkOrderWalkthrough';
import { useRolePermission } from '../../utils/rolePermissions';
import useCreateMenuItems from '../../components/molecules/CreateMenu/useCreateMenuItems';
import ProfileMenuWalkthrough from '../../components/organisms/walkthrough/ProfileMenuWalkthrough';

const REFRESH_WINDOW_OVERLAP_MS = 2 * 60 * 1000;

// The Work Orders page tour. Its steps depend on permissions (tasks, the "+"
// menu's options) and, through ProfileMenuWalkthrough, the connection; those
// are read here, in this leaf, so the list screen doesn't re-render with them.
const WorkOrderTour = React.memo(({ navigation }) => {
  // Tasks are in the list only with this permission (WoMainList); the welcome
  // card mentions them only then.
  const canViewTasks = useRolePermission('workOrders.task.view');
  // The "+" menu's options for this role (the same list the header shows), so
  // the Create step names exactly what it offers.
  const createMenuItems = useCreateMenuItems({ navigation });
  const createKeys = createMenuItems
    .filter(item => item.visible !== false)
    .map(item => item.key)
    .join(',');
  const tourSteps = useMemo(
    () => workOrderWalkthroughSteps({ canViewTasks, createKeys: createKeys.split(',') }),
    [canViewTasks, createKeys],
  );
  // Starts right away, not after the list loads: after a login the list waits
  // on the whole first work order sync. The tour checks again on every Next,
  // so the card steps join in once the cards are there.
  return <ProfileMenuWalkthrough tourId={WORK_ORDER_TOUR_ID} steps={tourSteps} />;
});

const Workorder = ({navigation}) => {
  const {fontSize} = useFontSize();
  const allWoAssignAndWoIds = useWorkOrderListStore((state) => state.allWoAssignAndWoIds);
  const { saveFlagForSocketRender } = useWebSocket();
  const { resetAllWorkOrdersFromStore } = useWorkOrderListStore.getState();
  const { isInitialLogin } = UseAppContext();

  const isFirstLoad = useRef(true);
  const dateFilterListRef = useRef(null);


  const [loading, setLoading] = useState(true);
  const [isRefreshing, setisRefreshing] = useState(false);
  const [selectedWO, setSelectedWO] = useState(null);
  const [modalType, setModalType] = useState(null);


  const openModal = useCallback((type, workOrder) => {
    setSelectedWO(workOrder);
    setModalType(type);
  }, []);

  const closeModal = useCallback(() => {
    setSelectedWO(null);
    setModalType(null);
  }, []);



  useEffect(() => {
    filterWorkOrdersByDateRange();
    return () => {    
      // resetAllWorkOrdersFromStore();
    }
  }, []);

    const getWorkoOrderPreferences = async () => {
      const setShowHideFields = useWorkOrderDetailsStore.getState().setShowHideFields;
    const response = await getDynamicPreferences(PREFERENCES.WorkOrder);
    const parsed = JSON.parse(response[0].work_order_preferences);
    const filteredParse = parsed?.filter(item => !item?.additional);
    setShowHideFields(filteredParse);
  };



const filterWorkOrdersByDateRange = useCallback(async () => {
  try {
    setLoading(true);
    // Login queues the work order insert as a blocking write; hydrating the
    // store before it commits is what left this list empty after a login.
    // Background sync is not waited for.
    await waitForCriticalWrites();
    // Estimates load behind the same skeleton so both card types show together.
    await Promise.all([fetchOpenWoList(), loadEstimatesForList()]);

    // The first-login sync is started by BottomtabsNavigation so it runs even
    // when this lazy tab is never opened; the skeleton still covers its
    // timesheet step. On a first mount alongside the tabs this effect runs
    // before the parent's, so it may be the one that starts it.
    await (isInitialLogin ? runInitialWorkOrderSync() : waitForInitialWorkOrderSync())
      .catch(error => console.warn('[Workorder] initial work order sync failed', error?.message));

    getWorkoOrderPreferences();

  } finally {
    setLoading(false);
    isFirstLoad.current = false;
  }
}, [isInitialLogin]);


  const refreshRolePermissions = async () => {
    try {
      const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID];
      const permissionBundle = await fetchRolePermissionBundleAsync(userId);
      setRolePermissionBundle(permissionBundle);
    } catch (error) {
      console.error('Error in refreshRolePermissions:', error);
    }
  };

  const onRefresh = async () => {
    setisRefreshing(true);
    try {
      isFirstLoad.current = true;

      if (await canSyncFromErp()) {
        const {workOrdersById} = useWorkOrderListStore.getState();
        const interfaceNumbers = [
          ...new Set(
            Object.values(workOrdersById || {})
              // Previews (date filter / search rows not on the device) aren't synced from the ERP.
              .filter(wo => !wo?.isRemotePreview)
              .map(wo => wo?.interfacenumber || wo?.interface_number || wo?.id)
              .filter(Boolean)
              .map(String),
          ),
        ];
        await Promise.all(
          interfaceNumbers.map(number => fetchUpdatedDataFromErp(number, saveFlagForSocketRender)),
        );
      }

      const TechncianDate = await getLoginTimeStampStorageAsync(
        Strings.FORMATTEDLOGINDATE,
      );
      const refreshStartedAt = Date.now();
      const res = await getModifiedWoByDate(0, TechncianDate);
      await insertOrReplaceBulkObjects(await withoutDeletedWorkflowRows(withoutSocketRoutedTables(res?.data)));
      await applyAttachmentSyncEvents(res, event => SocketChangesFunction(event, saveFlagForSocketRender))
        .catch(error => console.warn('[Workorder] attachment sync failed', error?.message));
      await applyActivityLineSyncEvents(res, event => saveFlagForSocketRender({ flag: true, data: event }))
        .catch(error => console.warn('[Workorder] activity_line sync failed', error?.message));
      if (res?.data) {
        await formattedDateHandler(new Date(refreshStartedAt - REFRESH_WINDOW_OVERLAP_MS));
      }
      refreshRolePermissions();
      // await Promise.all(
      //   allWoAssignAndWoIds?.map(async (item) => {

      //     const res = await getModifiedWoByDate(item?.woId);
      //     await insertOrReplaceBulkObjects(res);
      //     // await fetchImagesapi(item?.id)
      //   }) || []
      // );
      // const Wores = await fetchWoList(TechId, loggedInSponsor);
      // Reload the list the user is on: "all" (fetchWoList) keeps DEPARTED assignments.
      const assignmentFilterMode = useWorkOrderListStore.getState().assignmentFilterMode;
      await getAssaignmentViaOpen(assignmentFilterMode !== 'all');
    } catch (error) {
    } finally {
      setisRefreshing(false);
    }
  };

  const getAssaignmentViaOpen = useCallback(async (flag) => {
    try {

      isFirstLoad.current = true;
      setLoading(true);
      getWorkoOrderPreferences();
      resetAllWorkOrdersFromStore();

      dateFilterListRef.current?.resetDateFilter();

      // const network = await InternetConnectionCheck();
       const techId = await useLoginDetailsStore.getState()?.[Strings.TECH_ID];
        useWorkOrderListStore.getState().setAssignmentFilterMode(flag ? 'open' : 'all');
        await Promise.all([
          flag ? fetchOpenWoList(techId) : fetchWoList(techId),
          loadEstimatesForList(),
        ]);
       setLoading(false);
    } catch(error){
      console.error('Error in getAssaignmentViaOpen:', error);
    } finally {
      setLoading(false);
      isFirstLoad.current = false;
    }
  }, []);


  return (
    <View style={Workorderstyles.mainView}>
      <View style={Workorderstyles.mainView}>
        <Header
          IconWidth={theme.iconSize.px23}
          IconHeight={theme.iconSize.px23}
          headerText={Strings.WORKORDERS}
          pageKey="workOrders"
          headerStyle={Workorderstyles.headerStyle}
          textColor={Colors.shadow}
          textSize={theme.fontSize.xl}
          navigation={navigation}
          woListLenth={allWoAssignAndWoIds?.length}
          getAssaignmentViaOpen={getAssaignmentViaOpen}
          walkthroughTourId={WORK_ORDER_TOUR_ID}
        />
        {!loading || !isFirstLoad.current ? (
          <>
            <WoDateFilterSection
              listRef={dateFilterListRef}
              navigation={navigation}
              openModal={openModal}
              fontSize={fontSize}
              isRefreshing={isRefreshing}
              onRefresh={onRefresh}
              getAssaignmentViaOpen={getAssaignmentViaOpen}
            />

            {modalType === "CUSTOMER" && selectedWO && (
              <CustomerModal
                custModalVisible={true}
                customerItem={selectedWO}
                closeCustomerModal={closeModal}
              />
            )}

            {/* {modalType === "SHARE" && selectedWO && (
              <SharingOptionsModal
                visible={true}
                close={closeModal}
                url={selectedWO}
              />
            )} */}
            <WoResetHost />
          </>
        ) : (
          <WorkOrderSkeleton />
        )}
      </View>
      {/* <Walkthrough
        tourId={WORK_ORDER_TOUR_ID}
        steps={WORK_ORDER_WALKTHROUGH_STEPS}
        ready={!loading}
      /> */}
      <WorkOrderTour navigation={navigation} />
    </View>
  );
};

export default Workorder;

