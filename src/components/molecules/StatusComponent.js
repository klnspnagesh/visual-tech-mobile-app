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
    Alert,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import WoStatusUpdateModal from "../../screens/workflow/WorkFlowModals/WoStatusUpdateModal";
import {
    fetchAssignmentStatusFromdb,
    statusChangeApi,
    updateStatusForWorkOrderAndAssignment
} from "../../services/StatusChangeService";
import { SubNavigation } from "../../navigation/SubNavigation";
import { BACKEND_TO_UI, ICONS, STATUS_FLOW, STATUS_MAP, TOP_TABS_NAVIGATION, WORK_FLOW } from "../../utils/constants";
import db from "../../sqlDatabase/SqliteMainDb";



const EMPTY = [];

const getRoundedHHMM = (date) => {
    let hours = date.getHours();
    let minutes = date.getMinutes();
    let rounded = Math.ceil(minutes / 5) * 5;
    if (rounded === 60) {
        rounded = 0;
        hours = (hours + 1) % 24;
    }
    return `${String(hours).padStart(2, "0")}${String(rounded).padStart(2, "0")}`;
};


const StatusButton = memo(
    ({ label, active, onPress, loading }) => {
        const iconName = ICONS[label];

        return (
            <TouchableOpacity
                disabled={loading}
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
    console.log(initialParams,'askdjhaksjdh')
    const [current, setCurrent] = useState("");
    const [modalVisible, setModalVisible] = useState(false);
    const [loadingStatus, setLoadingStatus] = useState("");

    // Stable navigation reference
    const navigationRef = useRef(navigation);
    navigationRef.current = navigation;


    // Fetch DB status
    const getAssignmentStatus = useCallback(async () => {
        try {
            const dbStatus = await fetchAssignmentStatusFromdb(initialParams?.sono);

            const uiStatus =
                BACKEND_TO_UI[dbStatus?.trim()?.toUpperCase()] || "To Do";

            console.log(uiStatus, "uiStatusuiStatusuiStatus");

            setCurrent(uiStatus);
        } catch (error) {
            console.log("Error fetching assignment status:", error);
        }
    }, [initialParams?.sono]);




    useEffect(() => {
        if (initialParams?.sono){getAssignmentStatus()};
    }, [initialParams?.sono, getAssignmentStatus]);



    // Memoize visible list
    const listToShow = useMemo(() => {
        if (!current) return EMPTY;

        if (current === "To Do") return STATUS_FLOW.NONE;

        return STATUS_FLOW[current] || EMPTY;
    }, [current]);



    // Handle status change
    const handleStatusChange = useCallback(
        async (uiStatus) => {
            setCurrent(uiStatus);
            setLoadingStatus(uiStatus);

            const apiStatus = STATUS_MAP[uiStatus] || uiStatus;

            // Modal statuses
            if (uiStatus === "Suspend" || uiStatus === "Departure") {
                Alert.alert("Info", `Further details required for status: ${uiStatus}`);
                setLoadingStatus("");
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

            const rounded = getRoundedHHMM(new Date());

            const apiObj = {
                workorder_id: initialParams?.sono,
                laborstatus: apiStatus,
                starttime: uiStatus === "Done" ? "0000" : rounded,
                stoptime: uiStatus === "Done" ? rounded : "0000",
                reference_id: 0,
                reference_type: 0,
                uuid: "b7a1c9e2-4f3ea9e44",
            };

            try {
                const changeFun = await statusChangeApi(apiObj);
                await updateStatusForWorkOrderAndAssignment(
                    initialParams?.sono,
                    changeFun?.workorderstatus,
                    changeFun?.assignment_status
                );
            } finally {
                setLoadingStatus("");
            }
        },
        [initialParams?.sono, initialParams?.interfacenumber]
    );



    return (
        <>
            <View style={styles.container}>
                {listToShow.map((label) => (
                    <StatusButton
                        key={label}
                        label={label}
                        active={label === current}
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
