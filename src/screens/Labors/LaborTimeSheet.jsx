import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    Pressable,
} from "react-native";
import { getTimeSheetService } from "../../services/StatusChangeService";
import { alignProps, FlexProps, FontsFamily, JustifyContentProps } from "../../utils/Values";
import Colors from "../../utils/Colors";
import ArrowIcon from '../../assets/Images/arrow.svg';

const Row = ({ item }) => {

    const formatTo12Hour = (isoString) => {
        if (!isoString) return "";

        const date = new Date(isoString);

        let hours = date.getUTCHours();       // IMPORTANT: use UTC hours
        let minutes = String(date.getUTCMinutes()).padStart(2, "0");

        const ampm = hours >= 12 ? "PM" : "AM";
        hours = hours % 12 || 12;

        return `${hours}:${minutes} ${ampm}`;
    };




    return (
        
        <View style={styles.row}>
            <View style={styles.colWO}>
                <Text style={styles.woText}>{item?.work_order_interface_number || item?.work_order_id}</Text>
            </View>

            <View style={styles.colActivity}>
                <Text style={styles.activityText}>{item?.work_order_status}
                </Text>
            </View>

                   <View style={styles.colActivity}>
                <Text style={styles.activityText}>{item?.timesheet_status}
                </Text>
            </View>
            



            <View style={styles.colTime}>
                <Text style={styles.timeText}>{formatTo12Hour(item.start_time)}</Text>
            </View>
            {/* 
      <View style={styles.colTime}>
        <Text style={styles.timeText}>{item.timeOut}</Text>
      </View> */}
        </View>
    );
};

export default function LaborTimeSheet({ route, navigation }) {

    const { sono } = route?.params;
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const response = await getTimeSheetService(sono);
            console.log(response, 'responseresponseresponse')
            setData(response);
        } catch (error) {
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.mainView}>
                <View style={styles.backButtonView}>
                    <Pressable
                        // hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}

                        onPress={() => {
                            navigation.goBack();
                        }}
                        style={({ pressed }) => ({
                            opacity: pressed ? 0.6 : 1,
                        })}>
                        <ArrowIcon width={28} height={28} />
                    </Pressable>
                </View>
                <View style={styles.headerView}>
                    <Text style={styles.headerTextView}>
                        Time Log 
                    </Text>
                </View>

            </View>
            <View
                style={styles.borderLine}
            />


            {/* Table Header */}
            <View style={styles.tableWrapper}>
            <View style={styles.headerRow}>
                <Text style={[styles.headerText, { flex: 1 }]}>WO #</Text>
                <Text style={[styles.headerText, { flex: 2 }]}>Wo Status</Text>
                   <Text style={[styles.headerText, { flex: 2 }]}>Assigment Status</Text>
                <Text style={[styles.headerText, { flex: 1, textAlign: "center" }]}>Time</Text>
                {/* <Text style={[styles.headerText, { flex: 1, textAlign: "center" }]}>Out</Text> */}
            </View>

            {/* Card */}
            <View style={styles.card}>
                {/* {loading ? (
          <ActivityIndicator size="large" color="#000" style={{ marginTop: 20 }} />
        ) : error ? (
          <Text style={{ textAlign: "center", marginTop: 20, color: "red" }}>
            {error}
          </Text>
        ) : ( */}
                    <FlatList
                        data={data}
                        keyExtractor={(_, index) => index.toString()}
                        renderItem={({ item }) => <Row item={item} />}
                        ItemSeparatorComponent={() => <View style={styles.separator} />}
                        ListEmptyComponent={
                            !loading ? (
                                <View style={{ padding: 20, alignItems: "center" }}>
                                    <Text style={{ fontSize: 14, color: "#666" }}>No data found</Text>
                                </View>
                            ) : null
                        }
                        contentContainerStyle={{ paddingBottom: 10 }}
                    />
                {/* )} */}
            </View>

            {/* Total Hours */}
            {/* <View style={styles.totalHoursRow}>
                <Text style={styles.totalHoursText}>Total Hours 8:34</Text>
            </View> */}
        </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#fff", },
    filterRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 12,
        padding: 12
    },
    filterBtn: {
        borderWidth: 1,
        borderColor: "#ccc",
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8,
    },
    filterText: { fontSize: 14 },

    headerRow: {
        flexDirection: "row",
        backgroundColor: "#f1f1f1",
        paddingVertical: 10,
        borderRadius: 6,
        paddingHorizontal: 6,
    },
    headerText: { fontSize: 12, fontWeight: "bold", color: "#333" },

    row: {
        flexDirection: "row",
        alignItems: "center",
        padding:7,
        // paddingVertical: 12,
        paddingHorizontal: 6,
    },

    separator: { height: 1, backgroundColor: "#ddd" },

    colWO: { flex: 1 },
    colActivity: { flex: 2, flexDirection: "row", alignItems: "center" },
    colTime: {
        flex: 1,
        alignItems: "center",
        borderWidth: 1,
        padding: 1,
        borderColor: "#eee",
        borderRadius: 4,
    },

    woText: { fontSize: 12, fontWeight: "600", color: "#000" },
    activityText: { fontSize: 12, color: "#444" },
    timeText: { fontSize: 12, color: "#444" },

    card: {
        marginTop: 8,
        borderWidth: 1,
        borderColor: "#ddd",
        borderRadius: 12,
        backgroundColor: "#fff",
        // maxHeight: "72%",
    },

    totalHoursRow: {
        marginTop: 10,
        alignItems: "flex-end",
        paddingRight: 4,
    },
    totalHoursText: { fontSize: 13, fontWeight: "600" },
    backButtonView: {
        flex: 0.05,
        alignItems: alignProps.ITEMSCENTER,
        justifyContent: JustifyContentProps.CONTENTCENTER,
        flexDirection: 'row',
    },
    mainView: {
        height: 30,
        flexDirection: FlexProps.DIRECTIONROW,
        paddingHorizontal: 5,
    },
    headerView: {
        flex: 0.95,
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignItems: alignProps.ITEMSCENTER,
    },
    headerTextView: {
        // fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
        letterSpacing: 0.5,
        fontFamily: FontsFamily.SOFIAPROBOLD,
        color: Colors.black,
        fontSize: 16
    },
    borderLine: {
        width: '100%',
        height: 2,
        backgroundColor: Colors.blue7,
        marginVertical: 5,
    },
    tableWrapper: {
  paddingHorizontal: 12,

},
});
