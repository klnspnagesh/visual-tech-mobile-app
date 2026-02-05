import React, {
    useState,
    memo,
    useMemo,
    useCallback,
    useEffect,
    useRef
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
import useWorkflowUIStore from "../../screens/workflow/WorkflowStore/stores/WorkflowUIStore";
import Strings from "../../utils/Strings";
import { EventRegister } from "react-native-event-listeners";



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



function StatusComponent({navigation,initialParams }) {
    const [current, setCurrent] = useState("");
    const currentWoStatus = useWorkflowUIStore(state => state.currentWoStatus);
    const setCurrentWoStatus = useWorkflowUIStore(state => state.setCurrentWoStatus);
    const [modalVisible, setModalVisible] = useState(false);
    // const [loadingStatus, setLoadingStatus] = useState("");
    const loadingStatus = useWorkflowUIStore(state => state.loadingStatus); 
    const setLoadingStatus = useWorkflowUIStore(state => state.setLoadingStatus);
    const setassignmentStatus = useWorkflowUIStore(state => state.setAssignmentStatus);
    const uniqueAssi = initialParams?.assignmentId || initialParams?.woObject?.assignmentId || '';

    // Stable navigation reference
    const navigationRef = useRef(navigation);
    navigationRef.current = navigation;


    // Fetch DB status
    const getAssignmentStatus = useCallback(async () => {
        try {
            const dbStatus = await fetchAssignmentStatusFromdb(initialParams?.sono);
            const uiStatus =
                BACKEND_TO_UI[dbStatus?.trim()?.toUpperCase()] || "To Do";
            setCurrentWoStatus(uiStatus);
        } catch (error) {
        }
    }, [initialParams?.sono]);




    useEffect(() => {
        grounsdTimeSheet();
    }, [grounsdTimeSheet]);

    const grounsdTimeSheet = useCallback(async () => {
        try {
            //  if (initialParams?.sono){await getAssignmentStatus()};

            const dbLabourTimeSheet = await fetchLabourTimeSheetFromdb(initialParams?.sono, uniqueAssi);
            setCurrentWoStatus(
                dbLabourTimeSheet?.[0]
                    ? BACKEND_TO_UI[
                    (dbLabourTimeSheet?.[0]?.status || dbLabourTimeSheet?.[0]?.timesheet_status)
                        ?.trim()
                        ?.toUpperCase()
                    ] || "To Do"
                    : "To Do"
            );

        } catch (error) {
        }
    }, [initialParams?.sono])


    // Memoize visible list
    const listToShow = useMemo(() => {
        if (!currentWoStatus) return EMPTY;

        if (currentWoStatus === "To Do") return STATUS_FLOW.NONE;

        return STATUS_FLOW[currentWoStatus] || EMPTY;
    }, [currentWoStatus]);



    // Handle status change
   const handleStatusChange = useCallback(
        async (uiStatus) => {
            if (uiStatus === "Work Order Status") {
                setModalVisible(true)
                return
            }

            
        const rounded = getRoundedHHMM();

            setCurrentWoStatus(uiStatus === "Resume" ? "Started" : uiStatus == "Undo Travel" ? "Travelling" : uiStatus);
            setLoadingStatus(uiStatus);
 
            const apiStatus = STATUS_MAP[uiStatus] || uiStatus;
            // Modal statuses
            if (uiStatus === "Suspend") {
                const apiBody = {
                    workorder_id: Number(initialParams?.sono),
                    laborstatus: uiStatus === "Suspend" ? "suspend" : "link",
                    starttime: rounded,
                    stoptime: null,
                    reference_id: Number(initialParams?.sono),
                    reference_type: notesTagsTypes.work_order,
                    uuid: await generateUUID(),
                    assignmentid: uniqueAssi || '',
                };
                const changeFun = await statusChangeApi(apiBody);

                await insertOrUpdateTimeSheetFromStatusChange(changeFun?.timesheet, uniqueAssi);
                await updateStatusForWorkOrderAndAssignment(
                    initialParams?.sono,
                    changeFun?.workorderstatus,
                    changeFun?.assignment_status,
                    uniqueAssi
                );
                setLoadingStatus("");
                // SubNavigation({
                //     to: BOTTOM_TAB_NAVIGATION,
                //     params: {
                //         screen: Strings.WORKORDERS,
                //     },
                //     navigation: navigation,
                // });
                return;
            }
 
            // Navigation for Started
            if (uiStatus === "Started") {
                SubNavigation({
                    to: TOP_TABS_NAVIGATION,
                    params: {
                        sono:initialParams?.sono,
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
                    },
                    navigation: navigationRef.current,
                });
            }
            if (uiStatus === "Done") {
                SubNavigation({
                    to: TOP_TABS_NAVIGATION,
                    params: {
                        sono:initialParams?.sono,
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
                    },
                    navigation: navigationRef.current,
                });
                EventRegister.emit(
                     EquipmentWorkFlows_Values.eventListener,
                    apiStatus,
                );
                return;
            }

           if (uiStatus === "Undo Travel") {
               const apiObj = {
                   workorder_id: Number(initialParams?.sono),
                   laborstatus: 'Travel',
                   starttime: rounded,
                   stoptime: null,
                   reference_id: Number(initialParams?.sono),
                   reference_type: notesTagsTypes.work_order,
                   uuid: await generateUUID(),
                   assignmentid: uniqueAssi || '',
               };
               const changeFun = await statusChangeApi(apiObj);

               await insertOrUpdateTimeSheetFromStatusChange(changeFun?.timesheet, uniqueAssi);
                              await updateStatusForWorkOrderAndAssignment(
                   initialParams?.sono,
                   changeFun?.workorderstatus,
                   changeFun?.assignment_status,
                   uniqueAssi
               );
               setLoadingStatus("");
               return;
           }
 
 
            const apiObj = {
                workorder_id: Number(initialParams?.sono),
                laborstatus: apiStatus,
                starttime: uiStatus === "Done" ? null : rounded,
                stoptime: uiStatus === "Done" ? rounded : null,
                reference_id: Number(initialParams?.sono),
                reference_type: notesTagsTypes.work_order,
                uuid: await generateUUID(),
                assignmentid: uniqueAssi || '',
            };
 
            try {
                const changeFun = await statusChangeApi(apiObj);
                await insertOrUpdateTimeSheetFromStatusChange(changeFun?.timesheet, uniqueAssi);
                await updateStatusForWorkOrderAndAssignment(
                    initialParams?.sono,
                    changeFun?.workorderstatus,
                    changeFun?.assignment_status,
                    uniqueAssi
                );
                setassignmentStatus(changeFun?.assignment_status || '');
            } finally {
                setLoadingStatus("");
            }
        },
        [initialParams?.sono, initialParams?.interfacenumber]
    );



    const handleNewStatusPush = () => {
        setModalVisible(false)
    }
    
    return (
        <>
            <View style={styles.container}>
                {listToShow.map((label) => (
                    <StatusButton
                        key={label}
                        label={label}
                        active={label === currentWoStatus}
                        loading={loadingStatus === label}
                        onPress={() => handleStatusChange(label)}
                    />
                ))}
            </View>

            <WoStatusUpdateModal
                modalVisible={modalVisible}
                handleModal={() => setModalVisible(false)}
                navigation={navigation}
                status={initialParams?.status}
                sono={initialParams?.sono}
                handleNewStatusPush={handleNewStatusPush}
            />
        </>
    );
}

export default memo(StatusComponent);

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        columnGap: 6,
        width: "100%",
        paddingHorizontal: 3,
        flexWrap: "wrap",
        backgroundColor: "white",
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
