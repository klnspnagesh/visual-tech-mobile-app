import React, {
    memo,
    useMemo,
    useCallback,
    useEffect,
    useState,
    useRef,
    use
} from "react";
import {
    View,
    Text,
    Pressable,
    StyleSheet,
    ActivityIndicator,
    InteractionManager,
    ScrollView,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import {
    statusChangeApi,
    updateStatusForWorkOrderAndAssignment,
} from "../../services/StatusChangeService";
import { getIsManualWorkflow } from "../../utils/rolePermissions";
import { performLaborStatusChange } from "../../services/LaborStatusChangeCore";
import { numericIdOrRaw } from "../MathTruncHandler";
import { getRoundedHHMM, ICONS, notesTagsTypes, STATUS_FLOW, STATUS_MAP, TOP_TABS_NAVIGATION } from "../../utils/constants";
import { generateUUID } from "../../services/uuidOperations";
import { insertOrUpdateTimeSheetFromStatusChange } from "../../sqlDatabase/LocalDbComponents/localdbTimeSheet";
import useWorkflowDataStore from "../../screens/workflow/WorkflowStore/stores/WorkflowDataStore";
import useWorkflowUIStore from "../../screens/workflow/WorkflowStore/stores/WorkflowUIStore";
import useLabourStore from "./LabourStore";
import { insertAssignments } from "../../sqlDatabase/LocalDbComponents/DbAssignmentTable";
import { fetchDetails, getOpenAssignDataViaWoid } from "../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline";
import { areAllRequiredWorkflowsComplete, areAllWorkflowsComplete, getWoWorkFlow } from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import { excludeViewOnlyWorkflows } from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { replaceNavigation, SubNavigation } from "../../navigation/SubNavigation";
import Strings from "../../utils/Strings";
import { useWorkOrderListStore } from "../../screens/workorder/Store/WorkOrderListStore";
import { scale } from "../../utils/Responsive";
import {theme, Surface, buttonPaint, useThemeColors} from '../../theme';
import { getReadOnlyParams } from "../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils";
import { useAuthStore, useLoginDetailsStore } from "../../store/globalStore";
import ShowMessageModal from '../../screens/workflow/WorkFlowModals/ShowMessageModal';
import CheckRing from '../../assets/Images/CheckRing.svg';
import { handleTimerClickEvent } from "../../screens/workflow/WorkFlowUtils/WorkFlowTimerUtils/WfTimerUtils";
import CreateAssignmentScheduleModal from "./CreateAssignmentScheduleModal";
import { requestWoDoneStatus } from "../../services/WorkOrderDoneStatusService";
import { WORK_ORDER_PARENT } from '../../screens/workflow/WorkflowParent';
import { labor_test_ids } from '../../utils/AutomationTestId';
// import ActionMenu from '../molecules/ActionMenu';
import ActivityLineStatusModal from './ActivityLineStatusModal';

const EMPTY = [];
const STATUSES_ALLOWED_WITHOUT_SIGNATURE = ['Acknowledge', 'Travelling', 'Undo Travel'];

// Placeholder MaterialIcons per default status (matched upper-cased), until the API supplies icons
const DEFAULT_STATUS_ICONS = {
    ACCTG: 'account-balance',
    COMPL: 'check-circle',
    CONT: 'play-circle-outline',
    DELETE: 'delete',
    HOLD: 'pause-circle-outline',
    INVOICE: 'receipt',
    JOBCLS: 'lock',
    LOCK: 'lock-outline',
    LOCKED: 'lock',
    LOST: 'report-problem',
    MANAGER: 'supervisor-account',
    NOTE: 'note',
    OPEN: 'lock-open',
    OPENU: 'lock-open',
    OSHV: 'local-shipping',
    OTRK: 'local-shipping',
    PEND: 'hourglass-empty',
    PIN: 'push-pin',
    POR: 'shopping-cart',
    PROB: 'error-outline',
    PSEARCH: 'search',
    QUOTE: 'request-quote',
    QUOTEC: 'request-quote',
    REJECT: 'cancel',
    RESTORED: 'restore',
    SCHEDULE: 'event',
    SIGNATURES: 'gesture',
    SPIN: 'sync',
    SPOR: 'sync',
    STARTED: 'play-arrow',
    TRAVELING: 'directions-car',
    WARRANTY: 'verified-user',
};
const getDefaultStatusIcon = (status) => DEFAULT_STATUS_ICONS[String(status).toUpperCase()] || 'label-outline';

// Replaced by ActivityLineStatusModal
// // ActionMenu renders item icons as <Icon width height />; cache one wrapper per glyph so items stay stable
// const statusMenuIconCache = {};
// const getStatusMenuIcon = (status) => {
//     const name = getDefaultStatusIcon(status);
//     if (!statusMenuIconCache[name]) {
//         statusMenuIconCache[name] = ({ width }) => <Icon name={name} size={width} color="#555" />;
//     }
//     return statusMenuIconCache[name];
// };

// const getRoundedHHMM = (date) => {
//     let hours = date.getHours();
//     let minutes = date.getMinutes();
//     let rounded = Math.ceil(minutes / 5) * 5;
//     if (rounded === 60) {
//         rounded = 0;
//         hours = (hours + 1) % 24;
//     }
//     return `${String(hours).padStart(2, "0")}${String(rounded).padStart(2, "0")}`;
// };

// Painted like web's buttons (theme/themeColors buttonPaint): the tenant's
// button colour with its contrast text, tertiary while pressed. The current
// status stays on the tertiary colour - the same "active" colour the tabs use.
const statusPaint = (themeColors, active, pressed) =>
    active
        ? {fill: themeColors.tertiary, text: themeColors.tertiaryText}
        : buttonPaint(themeColors, pressed);

const StatusButton = memo(
    ({ label, active, onPress, loading }) => {
        const iconName = ICONS[label];
        const themeColors = useThemeColors();
        return (
            <Pressable
                testID={labor_test_ids.labor_status_button(label)}
                accessible={true}
                accessibilityLabel={labor_test_ids.labor_status_button(label)}
                disabled={active || loading}
                style={({ pressed }) => {
                    const paint = statusPaint(themeColors, active, pressed);
                    return [
                        styles.tab,
                        active && styles.activeTab,
                        loading && styles.disabled,
                        // The border takes the fill too, so no grey outline rings it.
                        { backgroundColor: paint.fill, borderColor: paint.fill },
                    ];
                }}
                onPress={onPress}
            >
                {({ pressed }) => {
                    const paint = statusPaint(themeColors, active, pressed);
                    return (
                        <Surface color={paint.fill}>
                            {loading ? (
                                <ActivityIndicator
                                    size="small"
                                    color={paint.text}
                                    // color={active ? "#fff" : "#555"}
                                    style={{ marginRight: active ? 6 : 4 }}
                                />
                            )
                            : (
                                iconName && (
                                    <Icon
                                        name={iconName}
                                        size={active ? 18 : 14}
                                        color={paint.text}
                                        // color={active ? "#fff" : "#555"}
                                        style={{marginRight: active ? undefined : 4}}
                                    />
                                )
                            )
                            }

                            {!active && (
                                <Text style={[styles.tabText, { color: paint.text }]}>
                                    {label}
                                </Text>
                            )}
                        </Surface>
                    );
                }}
            </Pressable>
        );
    },
    (prev, next) =>
        prev.label === next.label &&
        prev.active === next.active &&
        prev.loading === next.loading
);

function LabourStatusFilter({navigation,initialParams, onGoToWorkflow, signatureMissing, onSignatureRequired }) {
    const signatureGateRef = useRef({ signatureMissing, onSignatureRequired });
    signatureGateRef.current = { signatureMissing, onSignatureRequired };
    const labourStatus = useLabourStore(state => state.labourStatus);
    const setLabourStatus = useLabourStore(state => state.setLabourStatus);
    const lunchLabourStatus = useLabourStore(state => state.lunchLabourStatus);
    const setLunchLabourStatus = useLabourStore(state => state.setLunchLabourStatus);
    // const [loadingStatus, setLoadingStatus] = useState("");
    const loadingStatus = useLabourStore(state => state.loadingStatus); 
    const setLoadingStatus = useLabourStore(state => state.setLoadingStatus);
    const setAssignmentStatus = useLabourStore(state => state.setAssignmentStatus);
    const updateWorkOrderField = useWorkOrderListStore.getState().updateWorkOrderField;
    const clearZustData = useWorkflowDataStore.getState().clearZustData;
    const assignmentid = initialParams?.assignmentId || initialParams?.woObject?.assignmentId || '';
    const [startedInfoModalVisible, setStartedInfoModalVisible] = useState(false);
    const [startedInfoMessage, setStartedInfoMessage] = useState('');
    const [assignmentScheduleModalVisible, setAssignmentScheduleModalVisible] = useState(false);
    const [undoTravelInProgress, setUndoTravelInProgress] = useState(false);
    const workOrderPreferences = useAuthStore(state => state.preferences?.work_order);
    // Login flag: true shows the labour StatusButtons, false shows the activity status rows
    const activityVisibility = useLoginDetailsStore(state => state.activity_visibility);

  // default_statuses come from the "status" field of the division's work order preferences
  const defaultStatuses = useMemo(() => {
    if (!Array.isArray(workOrderPreferences)) return EMPTY;
    const statusField = workOrderPreferences.find(pref => pref?.master_field === 'status');
    return Array.isArray(statusField?.default_statuses) ? statusField.default_statuses : EMPTY;
  }, [workOrderPreferences]);

  // Current status starts as the assignment's own status; the dropdown lists the rest
  const assignStatus = useWorkOrderListStore(
    state => state.workOrdersById?.[assignmentid]?.assignStatus
  ) || initialParams?.woObject?.assignStatus || '';
  const [selectedStatus, setSelectedStatus] = useState('');

  // A real status change (Started, Suspend, ...) replaces any local pick
  useEffect(() => {
    setSelectedStatus('');
  }, [assignStatus]);

  const currentStatus = useMemo(() => {
    if (selectedStatus) return selectedStatus;
    if (!assignStatus) return '';
    // Prefer the list's spelling (exact, then case-insensitive), else show the assignment status as-is
    const upper = String(assignStatus).toUpperCase();
    return defaultStatuses.find(status => status === assignStatus)
      || defaultStatuses.find(status => String(status).toUpperCase() === upper)
      || assignStatus;
  }, [selectedStatus, assignStatus, defaultStatuses]);

  // Replaced by ActivityLineStatusModal
  // const changeStatusItems = useMemo(
  //   () =>
  //     defaultStatuses
  //       .filter(status => status !== currentStatus)
  //       .map(status => ({
  //         key: status,
  //         label: status,
  //         Icon: getStatusMenuIcon(status),
  //         testID: labor_test_ids.labor_change_status_option(status),
  //         onPress: () => setSelectedStatus(status),
  //       })),
  //   [defaultStatuses, currentStatus]
  // );
  const [activityStatusModalVisible, setActivityStatusModalVisible] = useState(false);

  const isLunchTask = useMemo(() => {
    return Boolean(
      initialParams?.woObject?.isTaskLunch ??
      initialParams?.woObject?.Technician?.reference_type ===
      notesTagsTypes.unapplied_time
    );
  }, [initialParams?.woObject]);

    // Memoize visible list
  const listToShow = useMemo(() => {
    // 🍔 Lunch flow
    if (isLunchTask) {
      switch (lunchLabourStatus) {
        case '':
          return EMPTY;
        case 'Done':
          return ["Done"] || EMPTY;
        case 'Lunch':
          return ["Started"] || EMPTY;
        default:
          return STATUS_FLOW.Lunch || EMPTY;
      }
    }

    const current = labourStatus?.currentLabourStatus;
    if (!current) return EMPTY;

    if (current === 'Open') {
      return STATUS_FLOW.OPEN || EMPTY;
    }

    return STATUS_FLOW[current] || EMPTY;
  }, [
    isLunchTask,
    lunchLabourStatus,
    labourStatus?.currentLabourStatus,
  ]);

    // Handle status change
  const handleStatusChange = useCallback(
    async (uiStatus) => {
      const sono = numericIdOrRaw(initialParams?.sono);
      const interface_number =
        initialParams?.interfacenumber ??
        initialParams?.woObject?.interface_number ??
        '';

      const rounded = getRoundedHHMM();
      const apiStatus = STATUS_MAP[uiStatus] || uiStatus;

      const normalized = uiStatus === 'Undo Travel'
        ? 'Open'
        : uiStatus;
      if (isLunchTask) {
        setLunchLabourStatus(normalized);
      } else if (normalized?.toUpperCase() !== 'LUNCH' && uiStatus !== 'Departure' && uiStatus !== 'Done' && normalized?.toUpperCase() !== 'STARTED' && normalized?.toUpperCase() !== 'SUSPEND' && uiStatus?.toUpperCase() !== 'UNDO TRAVEL') {
        setLabourStatus({ currentLabourStatus: normalized });
      }

      const doStatusChange = async (body, { setAssign = false } = {}) => {
        setLoadingStatus(uiStatus);
        const customer_id = useWorkOrderListStore.getState().assignments[assignmentid]?.customerId;

        try {
          const res = await performLaborStatusChange(body, {
            assignmentId: assignmentid,
            sono: initialParams?.sono,
            customerId: customer_id,
          });
          if (setAssign) setAssignmentStatus(res?.assignment_status || '');
          if (res?.activity_line?.status) {
            const msg = `${res.activity_line.status} time has been recorded`;
            useLabourStore.getState().setToastMessage(msg);
          }
          return res;
        } catch (error) {
          console.error('Error in status change:', error);
        } finally {
          setLoadingStatus('');
        }
      };

      // Started → show an acknowledge modal, then navigate to workflow once the user confirms
      if (uiStatus === 'Started') {
        // View-only workflows (outside the user's teams) are never started.
        const wfEntries = await excludeViewOnlyWorkflows(await getWoWorkFlow(sono, WORK_ORDER_PARENT), WORK_ORDER_PARENT);
        // const msg = (wfEntries?.length || 0) > 0
        //   ? Strings.TO_START_WKFL
        //   : Strings.TO_START_WKFL_NONE;
        const firstIncompleteWorkflow = wfEntries?.find(wf => !wf.workflow_complete);
        const isManual = getIsManualWorkflow();
        if (!firstIncompleteWorkflow || isManual) {
          const timeData = await doStatusChange({
              workorder_id: sono,
              laborstatus: apiStatus,
              starttime: rounded,
              stoptime: null,
              reference_id: sono,
              reference_type: notesTagsTypes.work_order,
              uuid: await generateUUID(),
              assignmentid,
            },
            { setAssign: true },
          );
        setLabourStatus({ currentLabourStatus: uiStatus || '' });
        } else {
          onGoToWorkflow?.();
          await handleTimerClickEvent({
            workflowId: firstIncompleteWorkflow?.work_order_workflow_id,
            sono: sono,
            assignmentId: assignmentid,
          });
        }
        // setStartedInfoMessage(msg);
        // setStartedInfoModalVisible(true);
        return;
      }
      // Done → open workflows first if any are incomplete; otherwise go through the
      // payment step (requestWoDoneStatus), which completes the WO once paid. The
      // labour status is set to Done by completeWoDoneStatus only when it really completes.
      if (uiStatus === 'Done') {

        const areAllWfComplete = await areAllWorkflowsComplete(sono, WORK_ORDER_PARENT);

        const isManual = getIsManualWorkflow();
         if (!areAllWfComplete) {
          onGoToWorkflow?.();
          useWorkflowUIStore.getState().setPendingStatusTrigger(apiStatus);
          return;
        }

        const doneParams = { sono, assignmentid, apiStatus, isManual, isLunchTask, interface_number, navigation };
        const { timeData } = await requestWoDoneStatus(doneParams, {
          woObject: initialParams?.woObject,
          customerName: initialParams?.customerName,
          custNo: initialParams?.custNo,
          interfacenumber: interface_number,
        });
        return timeData;
      }

      if (uiStatus === 'Departure') {
        const areAllWfComplete = await areAllRequiredWorkflowsComplete(sono, WORK_ORDER_PARENT);
        onGoToWorkflow?.();
        useWorkflowUIStore.getState().setPendingStatusTrigger(
          areAllWfComplete ? 'DEPARTED_ALL_COMPLETE' : apiStatus,
        );
        return;
      }

      if (uiStatus === 'Lunch') {
        onGoToWorkflow?.();
        // Always pass apiStatus — setCompleteWoFun queries DB directly to decide required/non-required
        useWorkflowUIStore.getState().setPendingStatusTrigger('LUNCHCOMPLETE');
        return;
      }

      // Suspend → special laborstatus
      if (uiStatus === 'Suspend') {
        // const areAllWfComplete = await areAllRequiredWorkflowsComplete(sono);
        // if (!areAllWfComplete) {
        //   onGoToWorkflow?.();
        //   useWorkflowUIStore.getState().setPendingStatusTrigger(apiStatus);
        //   return;
        // }
        const isManual = getIsManualWorkflow();
        const result = await doStatusChange({
          workorder_id: numericIdOrRaw(sono),
          laborstatus: 'Suspend',
          is_manual:  isManual,
          starttime: rounded,
          stoptime: null,
          reference_id: numericIdOrRaw(sono),
          reference_type: notesTagsTypes.work_order,
          uuid: await generateUUID(),
          assignmentid,
        }, { setAssign: true });
        setLabourStatus({ currentLabourStatus: normalized });

        return result;
      }

      if (uiStatus === 'Resume') {
        setLoadingStatus(uiStatus);
        try {
          const closestOpenAssignment = await getOpenAssignDataViaWoid(sono);
          if (closestOpenAssignment) {
            const navWoData = await fetchDetails(
              closestOpenAssignment?.work_order_id,
              closestOpenAssignment?.customer_id,
              interface_number,
              closestOpenAssignment?.status || '',
              closestOpenAssignment?.assignment_id,
              closestOpenAssignment?.reference_type
            );
            const assignmentInStore = useWorkOrderListStore.getState().assignments?.[navWoData?.assignmentId];
            if (!assignmentInStore) return;
            // const readOnlyParams = await getReadOnlyParams(subscribedPackages, navWoData?.assignmentId, navWoData?.id);
            InteractionManager.runAfterInteractions(() => {
              clearZustData();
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
                  // ...readOnlyParams,
                },
                navigation: navigation,
              });
            });
          }
        } finally {
          setLoadingStatus('');
        }
        return;
      }

      if (uiStatus === 'Undo Travel') {
        // The button spinner stays on from the Addlabourlines call until the replace fires; on
        // success this screen unmounts with it still on, so it is only cleared on a failure path.
        setUndoTravelInProgress(true);
        let navigating = false;
        try {
          const undoRes = await closePreviousAssignmentOnUndoTravel();
          if (!undoRes) return;

          const customer_id =
            useWorkOrderListStore.getState().assignments[assignmentid]?.customerId ?? initialParams?.custNo;
          const navWoData = await fetchDetails(
            sono,
            customer_id,
            interface_number,
            undoRes?.assignment_status || '',
            assignmentid,
            initialParams?.woObject?.Technician?.reference_type ?? notesTagsTypes.work_order
          );
          if (!navWoData) return;

          navigating = true;
          InteractionManager.runAfterInteractions(() => {
            try {
              clearZustData();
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
                  assignmentId: navWoData?.assignmentId ?? assignmentid,
                },
                navigation: navigation,
              });
            } catch (navError) {
              console.error('Error re-opening assignment after undo travel:', navError);
              setUndoTravelInProgress(false);
            }
          });
        } catch (error) {
          console.error('Error in undo travel:', error);
        } finally {
          if (!navigating) setUndoTravelInProgress(false);
        }
        return;
      }

      const isManual = getIsManualWorkflow();
      // Default
      return doStatusChange(
        {
          workorder_id: isLunchTask ? interface_number : sono,
          laborstatus: apiStatus,
          LunchStatus: isLunchTask ? "Lunch" : null,
          is_manual:  isLunchTask ? isManual : null,
          starttime: rounded,
          stoptime: null,
          reference_id: isLunchTask ? interface_number : sono,
          reference_type: isLunchTask ? notesTagsTypes.unapplied_time : notesTagsTypes.work_order,
          uuid: await generateUUID(),
          assignmentid,
        },
        { setAssign: true }
      );
    },
    [initialParams?.sono, assignmentid]
  );
  // StatusButton's memo ignores onPress, so the buttons call through this ref. Otherwise a screen
  // opened on a search preview kept sending the preview's ids (assignmentid "remote:…", empty
  // workorder_id) after the downloaded ids were swapped in.
  const handleStatusChangeRef = useRef(handleStatusChange);
  handleStatusChangeRef.current = handleStatusChange;

  // Activity status picked in ActivityLineStatusModal: same status change call as the
  // default labour status buttons, with the picked status as laborstatus
  const handleActivityStatusChange = useCallback(
    async (status) => {
      if (signatureGateRef.current.signatureMissing) {
        signatureGateRef.current.onSignatureRequired?.();
        return;
      }
      const sono = numericIdOrRaw(initialParams?.sono);
      const interface_number =
        initialParams?.interfacenumber ??
        initialParams?.woObject?.interface_number ??
        '';
      const isManual = getIsManualWorkflow();
      const customer_id = useWorkOrderListStore.getState().assignments[assignmentid]?.customerId;

      setLoadingStatus(status);
      try {
        const res = await performLaborStatusChange(
          {
            workorder_id: isLunchTask ? interface_number : sono,
            laborstatus: status,
            LunchStatus: isLunchTask ? "Lunch" : null,
            is_manual: isLunchTask ? isManual : null,
            starttime: getRoundedHHMM(),
            stoptime: null,
            reference_id: isLunchTask ? interface_number : sono,
            reference_type: isLunchTask ? notesTagsTypes.unapplied_time : notesTagsTypes.work_order,
            uuid: await generateUUID(),
            assignmentid,
          },
          {
            assignmentId: assignmentid,
            sono: initialParams?.sono,
            customerId: customer_id,
          }
        );
        setAssignmentStatus(res?.assignment_status || '');
        setSelectedStatus(res?.activity_line?.status || status);
        if (res?.activity_line?.status) {
          useLabourStore.getState().setToastMessage(`${res.activity_line.status} time has been recorded`);
        }
      } catch (error) {
        console.error('Error in activity status change:', error);
      } finally {
        setLoadingStatus('');
      }
    },
    [initialParams?.sono, initialParams?.interfacenumber, initialParams?.woObject?.interface_number, isLunchTask, assignmentid, setLoadingStatus, setAssignmentStatus]
  );

  const [containerWidth, setContainerWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const scrollEnabled = contentWidth > containerWidth;
  
  const closePreviousAssignmentOnUndoTravel = async () => {
    const sono = numericIdOrRaw(initialParams?.sono);
    const rounded = getRoundedHHMM();
    const isManual = getIsManualWorkflow();
    const customer_id = useWorkOrderListStore.getState().assignments[assignmentid]?.customerId;

    setLoadingStatus('Undo Travel');
    try {
      const res = await statusChangeApi({
        workorder_id: sono,
        laborstatus: STATUS_MAP['Undo Travel'],
        is_manual: isManual,
        starttime: rounded,
        stoptime: rounded,
        reference_id: sono,
        reference_type: notesTagsTypes.work_order,
        uuid: await generateUUID(),
        assignmentid,
      });
      if (!res) {
        throw new Error('No response from status change API');
      }
      if (res?.activity_line) {
        await insertOrUpdateTimeSheetFromStatusChange(res.activity_line);
      }
      if (res?.assignment) {
        await insertAssignments([{ ...res.assignment, customer_id }]);
      }
      await updateStatusForWorkOrderAndAssignment(
        initialParams?.sono || 0,
        res?.workorderstatus,
        res?.assignment_status,
        assignmentid
      );
      updateWorkOrderField(assignmentid, 'assignStatus', res?.assignment_status);
      setAssignmentStatus(res?.assignment_status || '');
      return res;
    } catch (error) {
      console.error('Error closing previous assignment before undo travel save:', error);
      return null;
    } finally {
      setLoadingStatus('');
    }
  };

  const handleAssignmentScheduleSave = async (response) => {
    try {
      const customer_id = useWorkOrderListStore.getState().assignments[assignmentid]?.customerId;

      const navWoData = await insertAssignments(response?.data ? [{ ...response?.data, customer_id, work_order_id: initialParams?.sono }] : []);

      if (navWoData) {
        // Wait for navigation to actually fire before resolving — the Save
        // button's loading state (in CreateAssignmentScheduleModal) awaits this
        // whole function, so it must stay disabled until we're done navigating,
        // otherwise the button re-enables while this is still pending and can be tapped again.
        await new Promise((resolve) => {
          InteractionManager.runAfterInteractions(() => {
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
              navigation: navigation,
            });
            resolve();
          });
        });
      }

      setAssignmentScheduleModalVisible(false);
      useLabourStore.getState().setToastMessage('Assignment schedule created');
    } catch (error) {
      console.error('Error inserting new assignment schedule:', error);
      setAssignmentScheduleModalVisible(false);
    }
  };



  if (activityVisibility ? listToShow.length === 0 : defaultStatuses.length === 0) return null;

    return (
        <View style={{ width: '100%' }} onLayout={e => setContainerWidth(e.nativeEvent.layout.width)}>
            {activityVisibility ? (
            <ScrollView
                horizontal
                scrollEnabled={scrollEnabled}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.container, !scrollEnabled && styles.containerNoScroll]}
                style={{ flexGrow: 0 }}
                onContentSizeChange={w => setContentWidth(w)}
            >
                {listToShow?.map((label) => (
                    <StatusButton
                        key={label}
                        label={label}
                        active={label === (isLunchTask ? lunchLabourStatus : labourStatus?.currentLabourStatus)}
                        loading={loadingStatus === label || (label === 'Undo Travel' && undoTravelInProgress)}
                        onPress={() => (
                            signatureGateRef.current.signatureMissing && !STATUSES_ALLOWED_WITHOUT_SIGNATURE.includes(label)
                                ? signatureGateRef.current.onSignatureRequired?.()
                                : handleStatusChangeRef.current(label)
                        )}
                    />
                ))}

            </ScrollView>
            ) : (
            <>
            {/* {defaultStatuses.length > 0 && (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.defaultStatusRow}
                    style={styles.defaultStatusScroll}
                    testID={labor_test_ids.labor_default_status_row}
                    accessibilityLabel={labor_test_ids.labor_default_status_row}
                >
                    {defaultStatuses.map((status, index) => (
                        <View
                            key={`${status}_${index}`}
                            style={styles.defaultStatusChip}
                            testID={labor_test_ids.labor_default_status_chip(status)}
                            accessibilityLabel={labor_test_ids.labor_default_status_chip(status)}
                        >
                            <Icon name={getDefaultStatusIcon(status)} size={12} color="#555" style={styles.defaultStatusIcon} />
                            <Text style={styles.defaultStatusText}>{status}</Text>
                        </View>
                    ))}
                </ScrollView>
            )} */}

            {defaultStatuses.length > 0 && (
                <View style={styles.currentStatusRow}>
                    <Icon name={getDefaultStatusIcon(currentStatus)} size={18} color="#2F80ED" />
                    <Text
                        style={styles.currentStatusText}
                        numberOfLines={1}
                        testID={labor_test_ids.labor_current_status_text}
                        accessibilityLabel={labor_test_ids.labor_current_status_text}
                    >
                        <Text style={styles.currentStatusValue}>{currentStatus || '-'}</Text>
                    </Text>
                    {/* <ActionMenu
                        items={changeStatusItems}
                        align="right"
                        itemLabelNumberOfLines={0}
                        panelStyle={styles.changeStatusPanel}
                        liftTrigger
                        triggerStyle={styles.tab}
                        triggerTestID={labor_test_ids.labor_change_status_button}
                    >
                        <Icon name="swap-vert" size={14} color="#555" style={styles.changeStatusIcon} />
                        <Text style={styles.tabText}>Change Status</Text>
                    </ActionMenu> */}
                    <Pressable
                        style={[styles.tab, !!loadingStatus && styles.disabled]}
                        testID={labor_test_ids.labor_change_status_button}
                        accessible={true}
                        accessibilityLabel={labor_test_ids.labor_change_status_button}
                        disabled={!!loadingStatus}
                        onPress={() => setActivityStatusModalVisible(true)}
                    >
                        {loadingStatus ? (
                            <ActivityIndicator size="small" color="#555" style={styles.changeStatusIcon} />
                        ) : (
                            <Icon name="swap-vert" size={14} color="#555" style={styles.changeStatusIcon} />
                        )}
                        <Text style={styles.tabText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>Change Status</Text>
                    </Pressable>
                </View>
            )}
            {activityStatusModalVisible && (
                <ActivityLineStatusModal
                    visible={activityStatusModalVisible}
                    onClose={() => setActivityStatusModalVisible(false)}
                    onSelect={handleActivityStatusChange}
                    statuses={defaultStatuses}
                    currentStatus={currentStatus}
                    // getStatusIcon={getDefaultStatusIcon}
                />
            )}
            </>
            )}

            {startedInfoModalVisible && (
                <ShowMessageModal
                    messageModalVisible={startedInfoModalVisible}
                    showMessage={startedInfoMessage}
                    handleMessageModal={() => {
                        setStartedInfoModalVisible(false);
                        onGoToWorkflow?.();
                    }}
                    multipleActions={false}
                    primaryResponseButton={Strings.BTNPOSITIVE}
                    primaryButtonIcon={CheckRing}
                />
            )}
            {assignmentScheduleModalVisible && (
                <CreateAssignmentScheduleModal
                    visible={assignmentScheduleModalVisible}
                    onClose={() => setAssignmentScheduleModalVisible(false)}
                    onSave={handleAssignmentScheduleSave}
                    onBeforeSave={closePreviousAssignmentOnUndoTravel}
                    status={'Open'}
                    technician={useLoginDetailsStore.getState()?.[Strings.TECH_NAME] || ''}
                    technicianCode={useLoginDetailsStore.getState()?.[Strings.TECH_ID] || ''}
                    scheduleType="WO - Service Order"
                    scheduleTypeCode="WO"
                    workOrder={initialParams?.sono}
                    interface_number ={initialParams?.interfacenumber ??  initialParams?.woObject?.interface_number ?? ''}
                />
            )}
        </View>
    );
}

export default memo(LabourStatusFilter);

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: scale(4),
    padding: scale(2),
    paddingLeft: scale(6),
  },
  containerNoScroll: {
    flexGrow: 1,
    justifyContent: "flex-start",
  },
    tab: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        // borderColor: "#ccc", - StatusButton paints the border with the fill.
        borderRadius: 8,
         paddingHorizontal: 4,
        paddingVertical: 4,
        // backgroundColor: "#fff", - StatusButton paints the theme's button colour.
    },
    activeTab: {
        // backgroundColor: "#2F80ED", - StatusButton paints the tertiary colour.
        // borderColor: "#2F80ED",
        paddingHorizontal: 12,
    },
    disabled: {
        opacity: 0.6,
    },
    tabText: {
        // color: "#555", - StatusButton uses the fill's contrast text colour.
        fontSize:theme.fontSize.md,
        fontFamily:theme.fontFamily.medium
    },
    activeTabText: {
        color: "#fff",
    },
    defaultStatusRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: scale(4),
        paddingHorizontal: scale(6),
        paddingVertical: scale(2),
    },
    defaultStatusChip: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: theme.radius.pill,
        paddingHorizontal: 8,
        paddingVertical: 2,
        backgroundColor: "#f2f2f2",
    },
    defaultStatusScroll: {
        flexGrow: 0,
    },
    defaultStatusIcon: {
        marginRight: 3,
    },
    changeStatusIcon: {
        marginRight: 4,
    },
    changeStatusPanel: {
        minWidth: scale(200),
    },
    defaultStatusText: {
        color: "#555",
        fontSize: theme.fontSize.xs,
        fontFamily: theme.fontFamily.medium,
    },
    // Change Status drops below the status when a large text size leaves no room.
    currentStatusRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: scale(6),
        paddingHorizontal: scale(6),
        paddingVertical: scale(2),
    },
    // The floor keeps the status beside its icon and sends the button down first.
    currentStatusText: {
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: 0,
        minWidth: 96,
        color: "#555",
        fontSize: theme.fontSize.md,
        fontFamily: theme.fontFamily.medium,
    },
    currentStatusValue: {
        color: "#2F80ED",
    },
});
