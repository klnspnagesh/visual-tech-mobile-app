import { Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {
  getCustOriginalEquip,
  initialworkorderListAsync,
  workorderListAsync,
  addDeviceDetailsfun,
} from './AuthService';
import { formattedDateHandler, syncAttachmentsForCustomers } from './AttachmentServices';
import { syncCustomerTagsNotesFromServer } from './CustomerService';
import { insertOrReplaceCrticalData } from '../sqlDatabase/DownloadWoData';
import { waitForCriticalWrites } from '../sqlDatabase/DbWriteQueue';
import { fetchEquipmentDetails } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { getWorkflowStepsWithAttachments } from '../sqlDatabase/LocalDbComponents/DbWorkFlowSteps';
import { getStepInstructionAttachments } from '../sqlDatabase/LocalDbComponents/DbAttachments';
import { localdbTimeSheet } from '../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import { useWoSignatureStore } from '../store/WoSignatureStore';
import { getFormattedDate } from '../screens/workorder/workorder/workOrderUtils/WorkOrderUtils';
import { MathTruncHandler } from '../components/MathTruncHandler';
import { getPersistentDeviceId } from '../utils/Values';

// First-login work order sync: timesheets, customer/equipment data and the
// work order attachments the list cards show offline. It used to run from the
// Work Orders tab, but the bottom tabs are lazy, so a user who landed on the
// Dashboard and went offline before opening Work Orders never got it.
// BottomtabsNavigation starts it once per login; the Work Orders screen waits
// on the same promise so its skeleton covers the timesheet step as before.

// The timesheet step, while it is running. Cleared when it settles, so the
// next login starts a fresh run.
let inFlight = null;

const deduplicateByCustomerId = data =>
  data.filter(
    (item, index, self) =>
      self.findIndex(obj => obj.Customer?.id === item.Customer?.id) === index,
  );

const runCriticalBackgroundTasks = async (resList, woIds) => {
  const batchUpsertEquipmentsForWo = useWorkOrderListStore.getState().batchUpsertEquipmentsForWo;

  /* -------- customer critical part -------- */
  const uniqueCustomers = deduplicateByCustomerId(resList?.data || []);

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
  /* -------- initial sync -------- */
  // Always fetch — syncAttachmentsForCustomers pulls work-order-step-level
  // attachments (e.g. signatures), which have no other cold-start sync path.
  // insertOrReplaceBulkObjects is skipped since this only runs on initial
  // login, where that data was already populated via initialworkorderListAsync.
  const res = await workorderListAsync();

  if (res?.data) {
    await syncAttachmentsForCustomers(res.data);
  }

  /* -------- non‑critical workorder stuff -------- */
  const woIds = Array.from(
    new Set(resList?.data?.map(o => o?.id).filter(Boolean) || [])
  );

  // Attachments are now synced after login via syncAllAttachmentsAfterLogin
  // No need for individual API calls per equipment/step

  try {
    await getWorkflowStepsWithAttachments();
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
  const uniqueCustomers = deduplicateByCustomerId(resList?.data || []);

  for (const customer of uniqueCustomers) {
    try {
      await syncCustomerTagsNotesFromServer(MathTruncHandler(customer?.Customer?.id));
    } catch { }
  }
};

/**
 * Starts the first-login sync, or returns the run already in progress.
 * Resolves once the timesheets are written; the heavier customer, equipment
 * and attachment sync then carries on in the background without being awaited.
 */
export const runInitialWorkOrderSync = () => {
  if (inFlight) return inFlight;

  inFlight = (async () => {
    // Login queues the work order insert as a blocking write.
    await waitForCriticalWrites();
    const res = await initialworkorderListAsync();
    const woIds = Array.from(
      new Set(res?.data?.map(o => o?.id).filter(Boolean) || [])
    );
    await Promise.all(woIds.map(id => localdbTimeSheet(id)));

    // Defer heavy API sync + DB writes until after the UI is interactive.
    setTimeout(() => {
      runCriticalBackgroundTasks(res, woIds).catch(error =>
        console.warn('[InitialWorkOrderSync] critical background tasks failed', error?.message),
      );
      startBackgroundTask(res).catch(error =>
        console.warn('[InitialWorkOrderSync] background task failed', error?.message),
      );
      // Logout cleared the local signatures and the syncs above don't bring them
      // back: pull the required ones now, so they're there if the device goes offline.
      useWoSignatureStore.getState().prefetchWoSignatures(woIds).catch(error =>
        console.warn('[InitialWorkOrderSync] signature prefetch failed', error?.message),
      );
    }, 0);
  })().finally(() => {
    inFlight = null;
  });

  return inFlight;
};

/** The run in progress, or an already-resolved promise when there is none. */
export const waitForInitialWorkOrderSync = () => inFlight ?? Promise.resolve();
