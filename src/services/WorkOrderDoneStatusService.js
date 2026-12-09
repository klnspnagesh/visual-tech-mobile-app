import { InteractionManager } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { performLaborStatusChange } from './LaborStatusChangeCore';
import { stopAllRunningWorkflowTimers } from '../sqlDatabase/LocalDbComponents/localdbTimeSheet';
import { fetchDetails, getClosestOpenAssignmentByTechnician } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { generateUUID } from './uuidOperations';
import { replaceNavigation } from '../navigation/SubNavigation';
import { APPLY_COLLECT_PAYMENTS, getRoundedHHMM, notesTagsTypes, TOP_TABS_NAVIGATION } from '../utils/constants';
import Strings from '../utils/Strings';
import { useLoginDetailsStore } from '../store/globalStore';
import { useWorkOrderListStore } from '../screens/workorder/Store/WorkOrderListStore';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import useLabourStore from '../components/TopDetailLabour/LabourStore';
import { getRolePermission } from '../utils/rolePermissions';

// Same leaf permission PaymentProcessModal uses to allow collecting a payment.
export const PAYMENT_COLLECT_PERMISSION = 'workOrders.details.paymentCollection.collect';

const isOnline = async () => {
  try {
    const state = await NetInfo.fetch();
    return !!state.isConnected && state.isInternetReachable !== false;
  } catch {
    return false;
  }
};

// Company-level switch from the login response (`is_payment`). Off → Done works as it
// always did, with no payment step.
const isPaymentEnabled = () => {
  const value = useLoginDetailsStore.getState()?.is_payment;
  return value === true || value === 1 || value === '1' || value === 'true';
};

// Entry point for every "Done" request (direct Done button and the
// RequiredStepsExistAllModal Confirm). When payments are enabled for the company
// (is_payment), the user may collect payments and the device is online, the work order is only completed after a payment is recorded on
// Apply & Collect Payments (or the balance due is already $0) — that screen calls
// completeWoDoneStatus itself. Lunch tasks, offline devices and users without the
// collect permission complete immediately, as before.
//
// `payment` carries what the payment screen needs: woObject, customerName, custNo,
// interfacenumber. Missing values are filled from the work order list store.
export const requestWoDoneStatus = async (doneParams, payment = {}) => {
  const { sono, assignmentid, apiStatus, isManual, isLunchTask = false, navigation } = doneParams;

  if (isLunchTask || !(await needsPaymentStep(navigation))) {
    const timeData = await completeWoDoneStatus(doneParams);
    return { completed: true, timeData };
  }

  openPaymentScreen({ sono, assignmentid, navigation, payment }, {
    completeDoneOnPayment: { sono, assignmentid, apiStatus, isManual },
  });
  return { completed: false };
};

// Payment step applies: company has payments on (is_payment), the user may collect,
// and the device is online.
export const needsPaymentStep = async navigation =>
  isPaymentEnabled() &&
  !!navigation &&
  !!getRolePermission(PAYMENT_COLLECT_PERMISSION) &&
  (await isOnline());

// Fired by Apply & Collect Payments once a payment is recorded for a Departed status
// change that the ERP refused first (payload: completeDepartOnPayment). WorkflowModalHost
// then runs the regular Departed flow (Addlabourlines → /workorder/update → next assignment).
export const DEPART_AFTER_PAYMENT_EVENT = 'DEPART_AFTER_PAYMENT';

// Departed → Change Status refused by /workorder/update (e.g. "Open schedule record
// exists"): collect payment first.
export const requestPaymentBeforeDepart = ({ sono, assignmentid, status, navigation, payment = {} }) =>
  openPaymentScreen({ sono, assignmentid, navigation, payment }, {
    completeDepartOnPayment: { sono: String(sono), assignmentid, status },
  });

const openPaymentScreen = ({ sono, assignmentid, navigation, payment }, completion) => {
  const { workOrdersById, assignments, customersById } = useWorkOrderListStore.getState();
  const storedWo = workOrdersById?.[assignmentid] || {};
  const customerId = payment.custNo ?? assignments?.[assignmentid]?.customerId;

  navigation.navigate(APPLY_COLLECT_PAYMENTS, {
    woObject: {
      ...storedWo,
      ...(payment.woObject || {}),
      id: payment.woObject?.id ?? sono,
      assignmentId: payment.woObject?.assignmentId ?? assignmentid,
    },
    customerName: payment.customerName ?? customersById?.[customerId]?.name,
    custNo: customerId,
    interfacenumber:
      payment.interfacenumber ||
      payment.woObject?.interfacenumber ||
      storedWo?.interfacenumber ||
      storedWo?.interface_number,
    // Serializable only — the payment screen passes its own navigation.
    ...completion,
  });
};

// Shared "Done" completion flow — status change API call, timesheet/timer bookkeeping,
// and forwarding to the next open assignment. Used both by the direct Done button
// (LabourStatusFilter) and by the RequiredStepsExistAllModal's Confirm action, which
// forces completion after the user acknowledges open (required or non-required) workflows.
export const completeWoDoneStatus = async ({
  sono,
  assignmentid,
  apiStatus,
  isManual,
  isLunchTask = false,
  interface_number = '',
  navigation,
}) => {
  const { setLoadingStatus, setAssignmentStatus, setToastMessage } = useLabourStore.getState();
  const { updateWorkOrderField } = useWorkOrderListStore.getState();
  const rounded = getRoundedHHMM();
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];

  setLoadingStatus(apiStatus);
  const customer_id = useWorkOrderListStore.getState().assignments[assignmentid]?.customerId;

  let timeData;
  try {
    const request = {
      workorder_id: isLunchTask ? interface_number : sono,
      laborstatus: apiStatus,
      LunchStatus: isLunchTask ? 'Lunch' : null,
      is_manual: isManual,
      starttime: isLunchTask ? null : rounded,
      stoptime:  rounded,
      reference_id: isLunchTask ? interface_number : sono,
      reference_type: isLunchTask ? notesTagsTypes.unapplied_time : notesTagsTypes.work_order,
      uuid: await generateUUID(),
      assignmentid,
    };
    const res = await performLaborStatusChange(request, {
      assignmentId: assignmentid,
      sono,
      customerId: customer_id,
    });
    updateWorkOrderField(assignmentid, 'assignStatus', res?.assignment_status);
    setAssignmentStatus(res?.assignment_status || '');
    if (!isLunchTask) {
      useLabourStore.getState().setLabourStatus({ currentLabourStatus: 'Done' });
    }
    if (res?.activity_line?.status) {
      setToastMessage(`${res.activity_line.status} time has been recorded`);
    }
    timeData = res;
  } catch (error) {
    console.error('Error in status change:', error);
  } finally {
    setLoadingStatus('');
  }

  if (timeData) {
    const { workflowsById, updateWorkflow } = useWorkflowDataStore.getState();
    Object.keys(workflowsById).forEach(id => {
      if (workflowsById[id]?.is_started_workflow) {
        updateWorkflow(id, { is_started_workflow: 0 });
      }
    });
    await stopAllRunningWorkflowTimers(assignmentid);
  }

  const closestOpenAssignment = await getClosestOpenAssignmentByTechnician(
    timeData?.activity_line?.technician_code ?? Tech_Id
  );
  if (closestOpenAssignment?.assignment_id && isLunchTask) {
    const navWoData = await fetchDetails(
      closestOpenAssignment?.work_order_id,
      closestOpenAssignment?.customer_id,
      interface_number,
      closestOpenAssignment?.status || '',
      closestOpenAssignment?.assignment_id,
      closestOpenAssignment?.reference_type,
    );
    const assignmentInStore = useWorkOrderListStore.getState().assignments?.[navWoData?.assignmentId];
    if (!assignmentInStore) return timeData;
    InteractionManager.runAfterInteractions(() => {
      useWorkflowDataStore.getState().clearZustData();
      replaceNavigation({
        to: TOP_TABS_NAVIGATION,
        params: {
          sono: navWoData?.id,
          interfacenumber: navWoData?.interfacenumber,
          custNo: navWoData?.Customer?.id,
          customerName: navWoData?.Customer?.name,
          customerDesc: navWoData?.Customer?.description
            ? navWoData?.Customer?.description
            : '',
          cookies: '',
          attachment: navWoData?.attachments,
          woObject: navWoData,
          woName: navWoData?.name || '',
          screen: Strings.DETAILS,
          assignmentId: navWoData?.assignmentId,
        },
        navigation,
      });
    });
  } else if (isLunchTask) {
    useWorkOrderListStore.getState().removeAssignmentById(assignmentid);
  }

  return timeData;
};
