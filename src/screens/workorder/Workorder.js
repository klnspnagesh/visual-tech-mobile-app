import React, { useCallback, useEffect, useRef, useState } from 'react';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import WoReorderHeader from './workorder/WoReorderHeader';
import {
  getCustOriginalEquip,
  initialworkorderListAsync,
  workorderListAsync,
  addDeviceDetailsfun,
  getModifiedWoByDate,
  fetchRolePermissionsAsync,
} from '../../services/AuthService';
import {
  formattedDateHandler,
  syncAttachmentsForCustomers,
} from '../../services/AttachmentServices';

import { getLoginTimeStampStorageAsync } from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';

import {theme} from '../../theme';
import {
  getPersistentDeviceId,
} from '../../utils/Values';

import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import insertOrReplaceBulkObjects, { insertOrReplaceCrticalData } from '../../sqlDatabase/DownloadWoData';
import { waitForCriticalWrites } from '../../sqlDatabase/DbWriteQueue';
import {fetchOpenWoList, fetchWoList, fetchEquipmentDetails} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { getWorkflowStepsWithAttachments } from '../../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import { getStepInstructionAttachments } from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import useWorkflowDataStore from '../workflow/WorkflowStore/stores/WorkflowDataStore';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import DeviceInfo from 'react-native-device-info';
import {Platform, View} from 'react-native';
import { syncCustomerTagsNotesFromServer } from '../../services/CustomerService';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { getUnsyncTransactions } from '../../services/DbInteractor';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import { notesTagsTypes, PREFERENCES } from '../../utils/constants';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { localdbTimeSheet } from '../../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import { getEquipmentIdsFromWorkOrders } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderEquipment';
import { useWoListOrderStore } from './Store/WoListOrderStore';
import { useWorkOrderListStore } from './Store/WorkOrderListStore';
import WoResetHost from './workorder/WoResetHost';
import { getFormattedDate } from './workorder/workOrderUtils/WorkOrderUtils';
import useWorkOrderDetailsStore from '../workorderdetails/WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';
import { setRolePermissions, useLoginDetailsStore } from '../../store/globalStore';
import CustomerModal from './modals/customermodal/CustomerModal';
import WoDateFilterSection from './workorder/WoDateFilterSection';
import { loadEstimatesForList } from '../estimate/data/estimateLocalData';
import { canSyncFromErp, fetchUpdatedDataFromErp } from '../workorderdetails/DetailAsyncServices';
import { useWebSocket } from '../WebSocket/WebSocketContext';
import { applyActivityLineSyncEvents, applyAttachmentSyncEvents, withoutDeletedWorkflowRows, withoutSocketRoutedTables } from '../../services/ModifiedWoSync';
import { SocketChangesFunction } from '../../components/SocketChanges';

const REFRESH_WINDOW_OVERLAP_MS = 2 * 60 * 1000;

const Workorder = ({navigation}) => {
  const {fontSize} = useFontSize();
  const allWoAssignAndWoIds = useWorkOrderListStore((state) => state.allWoAssignAndWoIds);
  // Reordering swaps the header for back arrow + Save (WoReorderHeader).
  const isReorderingList = useWoListOrderStore(state => state.isReordering);
  const { saveFlagForSocketRender } = useWebSocket();
  const { resetAllWorkOrdersFromStore } = useWorkOrderListStore.getState();
  const { isInitialLogin ,handleSetInitialLogin} = UseAppContext();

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
  let res;
  let woIds = [];
  try {
    setLoading(true);
    // Login queues the work order insert as a blocking write; hydrating the
    // store before it commits is what left this list empty after a login.
    // Background sync is not waited for.
    await waitForCriticalWrites();
    // Estimates load behind the same skeleton so both card types show together.
    await Promise.all([fetchOpenWoList(), loadEstimatesForList()]);

    if (isInitialLogin) {
      res = await initialworkorderListAsync();
      woIds = Array.from(
        new Set(res?.data?.map(o => o?.id).filter(Boolean) || [])
      );
      await Promise.all(woIds.map(id => localdbTimeSheet(id)));

    }

    getWorkoOrderPreferences();

  } finally {
    setLoading(false);
    isFirstLoad.current = false;
  }

  // Only on first login: defer heavy API sync + DB writes until after UI is interactive
  if (isInitialLogin) {
    setTimeout(() => {
      runCriticalBackgroundTasks(res, woIds);
      startBackgroundTask(res);
    }, 0);
  }
  handleSetInitialLogin(false);
}, [isInitialLogin]);

 
  const runCriticalBackgroundTasks = async (resList, woIds) => {
    const batchUpsertEquipmentsForWo = useWorkOrderListStore.getState().batchUpsertEquipmentsForWo;

    /* -------- customer critical part -------- */
    const uniqueCustomers = await deduplicateByCustomerId(resList?.data || []);

    await Promise.all(uniqueCustomers.map(async (customer) => {
      const customerId = customer?.Customer?.id;
      if (!customerId) return;

      const custData = await getCustOriginalEquip([customer]);
      if (Array.isArray(custData) && custData.length > 0) {
        for (const tableData of custData) {
          if (tableData?.tableName && tableData?.objects?.length) {
            await insertOrReplaceCrticalData(tableData.tableName, tableData.objects);
          }
        }

      }
       fetchMediaapi([customer]);
    }));

    await Promise.all(woIds.map(async (workorderId) => {
      try {
        const equipments = await fetchEquipmentDetails(workorderId);
        if (equipments?.length) {
          await batchUpsertEquipmentsForWo(equipments, workorderId);
        }
      } catch { }
    }));
  };

  const startBackgroundTask = async (resList) => {
   

    try {
      // fire and forget
      (async () => {
        try {
          /* -------- initial sync -------- */
          // Always fetch — syncAttachmentsForCustomers pulls work-order-step-level
          // attachments (e.g. signatures), which have no other cold-start sync path.
          // insertOrReplaceBulkObjects is skipped on initial login since that data
          // was already populated via initialworkorderListAsync above.
          const res = await workorderListAsync();

          if (res?.data) {
            if (!isInitialLogin) {
              await insertOrReplaceBulkObjects(res.data);
            }
            await syncAttachmentsForCustomers(res.data);
          }

          /* -------- non‑critical workorder stuff -------- */
          const woIds = Array.from(
            new Set(resList?.data?.map(o => o?.id).filter(Boolean) || [])
          );

          // Attachments are now synced after login via syncAllAttachmentsAfterLogin
          // No need for individual API calls per equipment/step

          try {
            const stepList = await getWorkflowStepsWithAttachments();
            // Patch Zustand store so StepInstruction renders without needing re-login
            const { stepsById, updateStep } = useWorkflowDataStore.getState();
            await Promise.all(
              Object.entries(stepsById ?? {}).map(async ([workorderStepId, step]) => {
                try {
                  const attachments = await getStepInstructionAttachments(step?.workflow_step_id);
                  if (attachments?.length > 0) {
                    updateStep(workorderStepId, { step_instruction_list: attachments });
                  }
                } catch {}
              })
            );
          } catch { }

          /* -------- device info -------- */
          const deviceName =
            Platform.OS === 'ios'
              ? DeviceInfo.getModel()
              : await DeviceInfo.getDeviceName();

          const deviceId =
            Platform.OS === 'ios'
              ? await getPersistentDeviceId()
              : await DeviceInfo.getUniqueId();

          if (woIds.length) {
            addDeviceDetailsfun({
              name:
                Platform.OS === 'ios'
                  ? deviceName.replace(/\s+/g, '')
                  : deviceName || 'UnknownDevice',
              device_id: deviceId,
              device_detail_id: 0,
              longitude: 0,
              latitude: 0,
              created_date: getFormattedDate(),
              work_order_ids: woIds,
            });
          }

          formattedDateHandler();

          /* -------- non‑critical customer data -------- */
          const uniqueCustomers = await deduplicateByCustomerId(resList?.data || []);

          for (const customer of uniqueCustomers) {
            try {
              await syncCustomerTagsNotesFromServer(MathTruncHandler(customer?.Customer?.id));
            } catch { }
          }
        } finally {
        }
      })();
    } catch { }
  };


  const fetchMediaapi = async res => {
    // Attachments are now synced after login via syncAllAttachmentsAfterLogin
    // No need for individual API calls per customer
  };





  const deduplicateByCustomerId = async (data) => {
    return data.filter(
      (item, index, self) =>
        self.findIndex(obj => obj.Customer?.id === item.Customer?.id) === index,
    );
  };



  const refreshRolePermissions = async () => {
    try {
      const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID];
      const rolePerms = await fetchRolePermissionsAsync(userId);
      setRolePermissions(rolePerms);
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
        {isReorderingList ? (
          <WoReorderHeader
            title={Strings.WORKORDERS}
            headerStyle={Workorderstyles.headerStyle}
            textColor={Colors.shadow}
            textSize={theme.fontSize.xl}
          />
        ) : (
          <Header
            IconWidth={theme.iconSize.px23}
            IconHeight={theme.iconSize.px23}
            headerText={Strings.WORKORDERS}
            headerStyle={Workorderstyles.headerStyle}
            textColor={Colors.shadow}
            textSize={theme.fontSize.xl}
            navigation={navigation}
            woListLenth={allWoAssignAndWoIds?.length}
            getAssaignmentViaOpen={getAssaignmentViaOpen}
          />
        )}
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
    </View>
  );
};

export default Workorder;

