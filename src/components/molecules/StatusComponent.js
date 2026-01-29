import React, { useState, memo, useMemo, useCallback, useEffect } from "react";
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
import { statusChangeApi, updateStatusForWorkOrderAndAssignment } from "../../services/StatusChangeService";
import { SubNavigation } from "../../navigation/SubNavigation";
import { TOP_TABS_NAVIGATION, WORK_FLOW } from "../../utils/constants";
import db from "../../sqlDatabase/SqliteMainDb";


// -----------------------------------------
// BACKEND → UI STATUS NORMALIZATION
// -----------------------------------------
const BACKEND_TO_UI = {
    NOTIFY: "To Do",
    ACKNOWLEDGE: "Acknowledge",
    TRAVELING: "Travelling",
    STARTED: "Started",
    DONE: "Done",
    Suspend: "Suspend",
    Departed: "Departure",
    UndoTravel: "Undo Travel",
};


// -----------------------------------------
// UI → API mapping (same as your original)
// -----------------------------------------
const STATUS_MAP = {
    Acknowledge: "ACKNOWLEDGE",
    Travelling: "Travel",
    Started: "STARTED",
    Done: "DONE",
    Suspend: "Suspend",
    Departure: "Departed",
    "Undo Travel": "UndoTravel",
    "To Do": "NOTIFY",
};


// -----------------------------------------
// NEXT STATUS FLOW
// -----------------------------------------
const STATUS_FLOW = {
    NONE: ["To Do", "Acknowledge", "Travelling", "Started"],
    Acknowledge: ["Acknowledge","Travelling", "Started"],
    Travelling: ["Travelling","Started", "Undo Travel"],
    Started: ["Started","Done", "Suspend", "Departure"],
    Done: ["Done","Suspend", "Departure", "Lunch"],
    Suspend: ["Suspend","Resume", "Work Order Status"],
    Departure: ["Departure","Work Order Status"],
};


// -----------------------------------------
// ICONS
// -----------------------------------------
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




// -----------------------------------------
// BUTTON COMPONENT (memoized)
// -----------------------------------------
const StatusButton = memo(({ label, active, onPress, loading }) => {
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
});




// -----------------------------------------
// MAIN COMPONENT
// -----------------------------------------
function StatusComponent({ sono, interfaceNumber, status, navigation }) {
console.log(status,'status in status component');
    // Normalize incoming backend status for UI
    // const normalizedStatus = BACKEND_TO_UI[status] || "To Do";

    const [current, setCurrent] = useState('');
    const [modalVisible, setModalVisible] = useState(false);
    const [loadingStatus, setLoadingStatus] = useState("");
useEffect(() => {
    if(sono){
  getAssignmentStatus()
    }  
}, [sono]);

const getAssignmentStatus = useCallback(() => {
    console.log('fetching assignment status for sono:',typeof sono);
    db.transaction((tx) => {
        tx.executeSql(
            `SELECT * FROM assignment WHERE work_order_id = ?`,
            [sono],
            (_, results) => {
                console.log(results, "resultsresults");

                if (results.rows.length > 0) {
                    const dbStatus = results.rows.item(0)?.status;
                    console.log("DB STATUS:", dbStatus,results.rows.item(0));

                    const uiStatus =
                        BACKEND_TO_UI[dbStatus?.trim()?.toUpperCase()] || "To Do";

                    console.log("UI STATUS:", uiStatus);

                    // setLoadingStatus(uiStatus);
                    setCurrent(uiStatus);
                } else {
                    console.log("No assignment status found");
                    // setLoadingStatus(status); // fallback
                }
            },
            (_, error) => {
                console.log("SQL ERROR:", error);
                return true; // stops the transaction from crashing
            }
        );
    });
}, [sono]);


    // List of buttons to show
    const listToShow = useMemo(() => {
        const next = STATUS_FLOW[current] || [];
        console.log(next,'slkdjglksdfjg',current)
        return current === "To Do" ? STATUS_FLOW.NONE : [...next];
    }, [current]);

const getRoundedHHMM = (date) => {
    console.log(date,'date in rounding function');
  let hours = date.getHours();
  let minutes = date.getMinutes();

  // Round minutes to nearest 5 (rounded up)
  let rounded = Math.ceil(minutes / 5) * 5;

  // If rounded hits 60 → reset to 0 and increase hour
  if (rounded === 60) {
    rounded = 0;
    hours = (hours + 1) % 24;
  }

  const hh = String(hours).padStart(2, "0");
  const mm = String(rounded).padStart(2, "0");

  return `${hh}${mm}`;
};
    // -----------------------------------------
    // Status Change Handler
    // -----------------------------------------
    const handleStatusChange = useCallback(async (uiStatus) => {

        // Normalize UI label again (safety)
        const newStatus = uiStatus;

        setCurrent(newStatus);
        setLoadingStatus(newStatus);

        const apiStatus = STATUS_MAP[newStatus] || newStatus;

        // Modals for suspend or departure
        if (newStatus === "Suspend" || newStatus === "Departure") {
            Alert.alert("Info", `Further details required for status: ${newStatus}`);
            setLoadingStatus("");
            return;
        }

        // Auto navigate for Started
        if (newStatus === "Started") {
            SubNavigation({
                to: TOP_TABS_NAVIGATION,
                params: {
                    sono,
                    interfacenumber: interfaceNumber,
                    custNo: "90",
                    customerName: "test",
                    customerDesc: "test desc",
                    jobStatus: "status",
                    cookies: "",
                    attachment: [],
                    woObject: {},
                    woName: "",
                    screen: WORK_FLOW,
                },
                navigation,
            });
        }

        // TIME: HHMM format
        const now = new Date();
        const HHMM = now.toTimeString().slice(0, 5).replace(":", "");
const  rountTime= getRoundedHHMM(now);
console.log('Rounded Time HHMM:', rountTime);
        let apiObj;
     if (newStatus === "Done") {
    // ✔ DONE → send stoptime
    apiObj = {
        workorder_id: sono,
        laborstatus: apiStatus,
        starttime: "0000",   // or remove if backend allows
        stoptime: rountTime,      // use current time
        reference_id: 0,
        reference_type: 0,
        uuid: "b7a1c9e2-4f3ea9e44",
    };
} else {
    // ✔ All other statuses → send starttime
    apiObj = {
        workorder_id: sono,
        laborstatus: apiStatus,
        starttime: rountTime,
        stoptime: "0000",    // or keep "0819" if backend requires
        reference_id: 0,
        reference_type: 0,
        uuid: "b7a1c9e2-4f3ea9e44",
    };
}
console.log('API Object for status change:', apiObj);
        try {
            const changeFun = await statusChangeApi(apiObj);
console.log('Status Change API Result:', changeFun);
            await updateStatusForWorkOrderAndAssignment(
                sono,
                changeFun?.workorderstatus,
                changeFun?.assignment_status
            );

        } catch (e) {
            console.log("Status API Error:", e);
        } finally {
            setLoadingStatus("");
        }
    }, [sono, interfaceNumber, navigation]);


    return (
        <>
        {console.log('status component render',listToShow)}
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
                status={status}
                sono={sono}
            />
        </>
    );
}

export default memo(StatusComponent);


// -----------------------------------------
// STYLES
// -----------------------------------------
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
