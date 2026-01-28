import React, { useState, memo, useMemo, useCallback } from "react";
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
import { statusChangeApi } from "../../services/StatusChangeService";
import { SubNavigation } from "../../navigation/SubNavigation";
import { TOP_TABS_NAVIGATION, WORK_FLOW } from "../../utils/constants";
import Strings from "../../utils/Strings";

// ⭐ STATUS FLOW kept outside to prevent re-creation
const STATUS_FLOW = {
    NONE: ["To Do", "Acknowledge", "Travelling", "Started"],
    Acknowledge: ["Travelling", "Started"],
    Travelling: ["Started", "Undo Travel"],
    Started: ["Done", "Suspend", "Departure"],
    Done: ["Suspend", "Departure", "Lunch"],
    Suspend: ["Resume", "Work Order Status"],//lunch added
    Departure: ["Work Order Status"],//lunch added
};

const ICONS = {
    "To Do": null,
    Acknowledge: "thumb-up",
    Travelling: "directions-car",
    Started: "play-circle-outline",
    Done: "emoji-events",
    Suspend: "pause-circle-filled",
    Departure: "flight-takeoff",
    Resume: "play-arrow",
    "Undo Travel": "undo",
    "Work Order Status": "work-outline",
};

// ⭐ Highly optimized Status Button
const StatusButton = memo(({ label, active, onPress, loading }) => {
    const iconName = ICONS[label];

    return (
        <TouchableOpacity
            disabled={loading}
            style={[
                styles.tab,
                active && styles.activeTab,
                loading && { opacity: 0.6 }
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
});

function StatusComponent({ sono, interfaceNumber, status, navigation }) {
    const [current, setCurrent] = useState("To Do");
    const [modalVisible, setModalVisible] = useState(false);

    // ⭐ useCallback → stable reference
const handleStatusChange = useCallback((newStatus) => {
    console.log("Selected Status:", newStatus);
    setCurrent(newStatus);

    // ⭐ Status Mapping for API
    const STATUS_MAP = {
        "Acknowledge": "ACKNOWLEDGE",
        "Travelling": "Travel",
        "Started": "STARTED",
        "Done": "DONE",
        "Suspend": "Suspend",
        "Departure": "Departed",
        "Undo Travel": "UndoTravel",
        "To Do": "NOTIFY"
    };

    const apiStatus = STATUS_MAP[newStatus] || newStatus;

    // ⭐ Open modal cases
    if (newStatus === "Suspend" || newStatus === "Departure") {
        Alert.alert('Info', `Further details required for status: ${newStatus}`);
        // setModalVisible(true);
        return;
    }

    // ⭐ Auto-navigate when status is STARTED
    if (newStatus === "Started") {
        SubNavigation({
            to: TOP_TABS_NAVIGATION,
            params: {
                sono: sono,
                interfacenumber: interfaceNumber,
                custNo: '90',
                customerName: 'test',
                customerDesc: 'test desc',
                jobStatus: 'status',
                cookies: '',
                attachment: [],
                woObject: {},
                woName: '',
                screen: WORK_FLOW,
            },
            navigation: navigation,
        });
    }

    // ⭐ Format HHMM
    const now = new Date();
    const HHMM =
        String(now.getHours()).padStart(2, "0") +
        String(now.getMinutes()).padStart(2, "0");

    // ⭐ Final API Object
    const apiObj = {
        workorder_id: sono,
        laborstatus: apiStatus,   // <-- API format value here
        starttime: HHMM,
        stoptime: "0819",
        work_order_workflow_id: 0,
        work_order_workflow_step_id: 0,
        uuid: "b7a1c9e2-4f3ea9e44"
    };

    console.log("Status Change API Object:", apiObj);
    statusChangeApi(apiObj);

}, [sono, navigation]);



    // ⭐ useMemo → prevent recomputing list on every render
    const listToShow = useMemo(() => {
        const nextStatuses = STATUS_FLOW[current] || [];
        return current === "To Do"
            ? STATUS_FLOW.NONE
            : [current, ...nextStatuses];
    }, [current]);

    // ⭐ useCallback for closing modal
    const closeModal = useCallback(() => setModalVisible(false), []);

    return (
        <>
            <View style={styles.container}>
                {listToShow.map((label) => (
                    <StatusButton
                        key={label}
                        label={label}
                        active={label === current}
                        onPress={() => handleStatusChange(label)}
                        loading={false}
                    />
                ))}
            </View>

            <WoStatusUpdateModal
                modalVisible={modalVisible}
                handleModal={closeModal}
                navigation={navigation}
                status={status}
                sono={sono}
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
        // marginVertical: 2,
    },
    activeTab: {
        backgroundColor: "#2F80ED",
        borderColor: "#2F80ED",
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
