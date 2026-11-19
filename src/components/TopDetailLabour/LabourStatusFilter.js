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
import { replaceNavigation, SubNavigation } from "../../navigation/SubNavigation";
import Strings from "../../utils/Strings";
import { useWorkOrderListStore } from "../../screens/workorder/Store/WorkOrderListStore";
import { scale } from "../../utils/Responsive";
import {theme, Surface, buttonPaint, useThemeColors} from '../../theme';
import { getReadOnlyParams } from "../../screens/workorder/workorder/workOrderUtils/WorkOrderUtils";
import { UseAppContext } from "../../screens/AppContextLogin/LoginAppContext";
import { useLoginDetailsStore } from "../../store/globalStore";
import ShowMessageModal from '../../screens/workflow/WorkFlowModals/ShowMessageModal';
import CheckRing from '../../assets/Images/CheckRing.svg';
import { handleTimerClickEvent } from "../../screens/workflow/WorkFlowUtils/WorkFlowTimerUtils/WfTimerUtils";
import CreateAssignmentScheduleModal from "./CreateAssignmentScheduleModal";
import { completeWoDoneStatus } from "../../services/WorkOrderDoneStatusService";
import { WORK_ORDER_PARENT } from '../../screens/workflow/WorkflowParent';
import { labor_test_ids } from '../../utils/AutomationTestId';

const EMPTY = [];
const STATUSES_ALLOWED_WITHOUT_SIGNATURE = ['Acknowledge', 'Travelling', 'Undo Travel'];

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
    const { subscribedPackages } = UseAppContext();
    const [startedInfoModalVisible, setStartedInfoModalVisible] = useState(false);
    const [startedInfoMessage, setStartedInfoMessage] = useState('');
    const [assignmentScheduleModalVisible, setAssignmentScheduleModalVisible] = useState(false);
    const [undoTravelInProgress, setUndoTravelInProgress] = useState(false);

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
      } else if (normalized?.toUpperCase() !== 'LUNCH' && uiStatus !== 'Departure' && normalized?.toUpperCase() !== 'STARTED' && normalized?.toUpperCase() !== 'SUSPEND' && uiStatus?.toUpperCase() !== 'UNDO TRAVEL') {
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
        const wfEntries = await getWoWorkFlow(sono, WORK_ORDER_PARENT);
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
      // Done → navigate + emit (no API call as per current logic)
      if (uiStatus === 'Done') {

        const areAllWfComplete = await areAllWorkflowsComplete(sono, WORK_ORDER_PARENT);

        const isManual = getIsManualWorkflow();
         if (!areAllWfComplete) {
          onGoToWorkflow?.();
          useWorkflowUIStore.getState().setPendingStatusTrigger(apiStatus);
          return;
        }

        const doneParams = { sono, assignmentid, apiStatus, isManual, isLunchTask, interface_number, navigation };
        return await completeWoDoneStatus(doneParams);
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

  if (listToShow.length === 0) return null;

    return (
        <View style={{ width: '100%' }} onLayout={e => setContainerWidth(e.nativeEvent.layout.width)}>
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
});
