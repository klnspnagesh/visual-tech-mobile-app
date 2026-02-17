import React, {
    useState,
    memo,
    useMemo,
    useCallback,
    useEffect,
    useRef,
    use
} from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import WoStatusUpdateModal from "../../screens/workflow/WorkFlowModals/WoStatusUpdateModal";
import {
    fetchAssignmentStatusFromdb,
    fetchLabourTimeSheetFromdb,
    statusChangeApi,
    updateStatusForWorkOrderAndAssignment,
} from "../../services/StatusChangeService";
import { SubNavigation } from "../../navigation/SubNavigation";
import { BACKEND_TO_UI, BOTTOM_TAB_NAVIGATION, EquipmentWorkFlows_Values, getRoundedHHMM, ICONS, notesTagsTypes, STATUS_FLOW, STATUS_MAP, TOP_TABS_NAVIGATION, WORK_FLOW } from "../../utils/constants";
import { generateUUID } from "../../services/uuidOperations";
import { insertOrUpdateTimeSheetFromStatusChange, upsertTimeSheet } from "../../sqlDatabase/LocalDbComponents/localdbTimeSheet";
import { EventRegister } from "react-native-event-listeners";
import useWorkflowDataStore from "../../screens/workflow/WorkflowStore/stores/WorkflowDataStore";
import useLabourStore from "./LabourStore";
import { insertAssignments } from "../../sqlDatabase/LocalDbComponents/DbAssignmentTable";



const EMPTY = [];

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



const StatusButton = memo(
    ({ label, active, onPress, loading }) => {
        const iconName = ICONS[label];
        return (
            <TouchableOpacity
                disabled={active || loading}
                style={[
                    styles.tab,
                    active && styles.activeTab,
                    loading && styles.disabled
                ]}
                onPress={onPress}
            >
                {loading && active ? (
                    <ActivityIndicator size="small" color="#fff" style={{ marginRight: 6 }} />
                ) : (
                    iconName && (
                        <Icon
                            name={iconName}
                            size={16}
                            color={active ? "#fff" : "#555"}
                            style={{ marginRight: 6 }}
                        />
                    )
                )}

                <Text style={[styles.tabText, active && styles.activeTabText]}>
                    {label}
                </Text>
            </TouchableOpacity>
        );
    },
    (prev, next) =>
        prev.label === next.label &&
        prev.active === next.active &&
        prev.loading === next.loading
);




function LabourStatusFilter({navigation,initialParams }) {
    const labourStatus = useLabourStore(state => state.labourStatus);
    const setLabourStatus = useLabourStore(state => state.setLabourStatus);
    const lunchLabourStatus = useLabourStore(state => state.lunchLabourStatus);
    const setLunchLabourStatus = useLabourStore(state => state.setLunchLabourStatus);
    // const [loadingStatus, setLoadingStatus] = useState("");
    const loadingStatus = useLabourStore(state => state.loadingStatus); 
    const setLoadingStatus = useLabourStore(state => state.setLoadingStatus);
    const setAssignmentStatus = useLabourStore(state => state.setAssignmentStatus);
    const assignmentid = initialParams?.assignmentId || initialParams?.woObject?.assignmentId || '';

  const isLunchTask = useMemo(() => {

    return (
      initialParams?.woObject?.isTaskLunch ??
      (initialParams?.woObject?.Technician?.reference_type === notesTagsTypes.unapplied_time) ? true : false
    );
  }, [initialParams?.sono, initialParams?.woObject]);


    // Memoize visible list
  const listToShow = useMemo(() => {

    if(isLunchTask) return STATUS_FLOW["Lunch"] || EMPTY;

    if (!labourStatus?.currentLabourStatus) return EMPTY;

    if (labourStatus?.currentLabourStatus === "Open") return STATUS_FLOW.NONE;

    return STATUS_FLOW[labourStatus?.currentLabourStatus] || EMPTY;
  }, [labourStatus?.currentLabourStatus, lunchLabourStatus]);



    // Handle status change
  const handleStatusChange = useCallback(
    async (uiStatus) => {

      const sono = Number(initialParams?.sono);
      const interface_number =
        initialParams?.interfacenumber ??
        initialParams?.woObject?.interface_number ??
        '';

      const rounded = getRoundedHHMM();
      const apiStatus = STATUS_MAP[uiStatus] || uiStatus;

      const normalized =
        uiStatus === 'Resume'
          ? 'Started'
          : uiStatus === 'Undo Travel'
            ? 'Travelling'
            : uiStatus;

      if (isLunchTask) {
        setLunchLabourStatus(normalized);
      } else {
        setLabourStatus({ currentLabourStatus: normalized });
      }
      const navToWorkFlow = () =>
        SubNavigation({
          to: TOP_TABS_NAVIGATION,
          params: {
            sono: initialParams?.sono,
            interfacenumber: initialParams?.interfacenumber,
            custNo: initialParams?.custNo,
            customerName: initialParams?.customerName,
            customerDesc: initialParams?.customerDesc,
            jobStatus: initialParams?.jobStatus,
            cookies: initialParams?.cookies,
            attachment: initialParams?.attachment,
            woObject: initialParams?.woObject,
            woName: initialParams?.woName,
            screen: WORK_FLOW,
            assignmentId: assignmentid,
          },
          navigation: navigation,
        });

      const doStatusChange = async (body, { setAssign = false } = {}) => {
        setLoadingStatus(uiStatus);
        try {
          const res = await statusChangeApi(body);
          if (!res) {
            throw new Error('No response from status change API');
          }
          if (res?.timesheet) {
            await insertOrUpdateTimeSheetFromStatusChange(res.timesheet);
          }
          if (res?.assignment) {
            await insertAssignments(res?.assignment ? [res.assignment] : []);
          }
          await updateStatusForWorkOrderAndAssignment(
            initialParams?.sono || 0,
            res?.workorderstatus,
            res?.assignment_status,
            assignmentid
          );
          if (setAssign) setAssignmentStatus(res?.assignment_status || '');
          return res;
        } catch (error) {
          console.error('Error in status change:', error);
         } finally {
          setLoadingStatus('');
        }
      };

      // Started → navigate and log time
      if (uiStatus === 'Started') {
        // navToWorkFlow();
        return doStatusChange(
          {
            workorder_id: isLunchTask ? interface_number : sono,
            laborstatus: apiStatus,
            LunchStatus: isLunchTask ? "Lunch" : null,
            starttime: rounded,
            stoptime: null,
            reference_id: isLunchTask ? interface_number : sono,
            reference_type: isLunchTask ? notesTagsTypes.unapplied_time : notesTagsTypes.work_order,
            uuid: await generateUUID(),
            assignmentid,
          },
          { setAssign: true }
        );
      }

      // Done → navigate + emit (no API call as per current logic)
      if (uiStatus === 'Done') {
        const workflowsById = useWorkflowDataStore.getState().workflowsById;
        const areAllWfComplete = Object.values(workflowsById).every(wf => wf.workflow_complete);
        if (areAllWfComplete) {
          return doStatusChange({
            workorder_id: isLunchTask ? interface_number : sono,
            laborstatus: apiStatus,
            LunchStatus: isLunchTask ? "Lunch" : null,
            starttime: null,
            stoptime: rounded,
            reference_id: isLunchTask ? interface_number : sono,
            reference_type: isLunchTask ? notesTagsTypes.unapplied_time : notesTagsTypes.work_order,
            uuid: await generateUUID(),
            assignmentid,
          }, { setAssign: true });
        }
        // navToWorkFlow();
        EventRegister.emit(EquipmentWorkFlows_Values.eventListener, apiStatus);
        return;
      }

      if (uiStatus === 'Departure') {
        // navToWorkFlow();
        EventRegister.emit(EquipmentWorkFlows_Values.eventListener, apiStatus);
        return;
      }

       if (uiStatus === 'Lunch') {

        //  const workflowsById = useWorkflowDataStore.getState().workflowsById;
        //  const areAllWfComplete = Object.values(workflowsById).every(wf => wf.workflow_complete);
        // if (areAllWfComplete) {
        //  return doStatusChange({
        //   workorder_id: sono,
        //   laborstatus: 'Lunch',
        //   LunchStatus: "LUN",
        //   starttime: rounded,
        //   stoptime: null,
        //   reference_id: sono,
        //   reference_type: notesTagsTypes.unapplied_time,
        //   uuid: await generateUUID(),
        //   DepartStatus: '',
        //   assignmentid,
        // }, { setAssign: true });
        // }
        // navToWorkFlow();
        EventRegister.emit(EquipmentWorkFlows_Values.eventListener, apiStatus);
        return;
      }

      // Suspend → special laborstatus
      if (uiStatus === 'Suspend') {
        return doStatusChange({
          workorder_id: sono,
          laborstatus: 'suspend',
          starttime: rounded,
          stoptime: null,
          reference_id: sono,
          reference_type: notesTagsTypes.work_order,
          uuid: await generateUUID(),
          assignmentid,
        }, { setAssign: true });
      }

      // Undo Travel → special laborstatus
      if (uiStatus === 'Undo Travel') {
        return doStatusChange({
          workorder_id: sono,
          laborstatus: 'UndoTravel',
          starttime: rounded,
          stoptime: null,
          reference_id: sono,
          reference_type: notesTagsTypes.work_order,
          uuid: await generateUUID(),
          assignmentid,
        }, { setAssign: true });
      }

      // Default
      return doStatusChange(
        {
          workorder_id: isLunchTask ? interface_number : sono,
          laborstatus: apiStatus,
          LunchStatus: isLunchTask ? "Lunch" : null,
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
    [initialParams?.sono]
  );


    return (
        <>
            <View style={styles.container}>
                {listToShow.map((label) => (
                    <StatusButton
                        key={label}
                        label={label}
                        active={label === (isLunchTask ? lunchLabourStatus : labourStatus?.currentLabourStatus)}
                        loading={loadingStatus === label}
                        onPress={() => handleStatusChange(label)}
                    />
                ))}
            </View>
        </>
    );
}

export default memo(LabourStatusFilter);

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    columnGap: 6,
    width: "100%",
    paddingHorizontal: 3,
    flexWrap: "wrap",
    backgroundColor: "white",
    rowGap: 5,
    paddingBottom: 5
  },
    tab: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 4,
        backgroundColor: "#fff",
    },
    activeTab: {
        backgroundColor: "#2F80ED",
        borderColor: "#2F80ED",
    },
    disabled: {
        opacity: 0.6,
    },
    tabText: {
        color: "#555",
        fontSize: 13,
        fontWeight: "600",
    },
    activeTabText: {
        color: "#fff",
    },
});
