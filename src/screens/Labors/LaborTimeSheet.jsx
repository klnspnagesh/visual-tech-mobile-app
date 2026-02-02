import React, { useEffect, useState, useCallback, memo } from "react";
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


const Row = memo(({ item }) => {
    const formatTo12Hour = useCallback((isoString) => {
        if (!isoString) return "";
        const date = new Date(isoString);
        let hours = date.getUTCHours();
        let minutes = String(date.getUTCMinutes()).padStart(2, "0");
        const ampm = hours >= 12 ? "PM" : "AM";
        hours = hours % 12 || 12;
        return `${hours}:${minutes} ${ampm}`;
    }, []);

    return (
        <View style={styles.row}>
            <View style={styles.colWO}>
                <Text style={styles.woText}>
                    {item?.work_order_interface_number || item?.work_order_id}
                </Text>
            </View>

            <View style={styles.colActivity}>
                <Text style={styles.activityText}>{item?.work_order_status}</Text>
            </View>

            <View style={styles.colActivity}>
                <Text style={styles.activityText}>{item?.timesheet_status}</Text>
            </View>

            <View style={styles.colTime}>
                <Text style={styles.timeText}>{formatTo12Hour(item.start_time)}</Text>
            </View>
        </View>
    );
});



export default function LaborTimeSheet({ route, navigation }) {

    const { sono } = route?.params;
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const response = await getTimeSheetService(sono);
            setData(response.objects || []);
        } catch (error) {
        } finally {
            setLoading(false);
        }
    }, [sono]);

    const renderItem = useCallback(({ item }) => <Row item={item} />, []);

    return (
        <View style={styles.container}>

            {/* Header */}
            <View style={styles.mainView}>
                <View style={styles.backButtonView}>
                    <Pressable
                        onPress={navigation.goBack}
                        style={({ pressed }) => ({
                            opacity: pressed ? 0.6 : 1,
                        })}
                    >
                        <ArrowIcon width={28} height={28} />
                    </Pressable>
                </View>

                <View style={styles.headerView}>
                    <Text style={styles.headerTextView}>Time Log</Text>
                </View>
            </View>

            <View style={styles.borderLine} />

            {/* Table */}
            <View style={styles.tableWrapper}>
                <View style={styles.headerRow}>
                    <Text style={[styles.headerText, { flex: 1 }]}>WO #</Text>
                    <Text style={[styles.headerText, { flex: 2 }]}>Wo Status</Text>
                    <Text style={[styles.headerText, { flex: 2 }]}>Assignment Status</Text>
                    <Text style={[styles.headerText, { flex: 1, textAlign: "center" }]}>Time</Text>
                </View>

                <View style={styles.card}>
                    <FlatList
                        data={data}
                        keyExtractor={(_, index) => index.toString()}
                        renderItem={renderItem}
                        ItemSeparatorComponent={() => <View style={styles.separator} />}
                        ListEmptyComponent={
                            !loading ? (
                                <View style={styles.emptyView}>
                                    <Text style={styles.emptyText}>No data found</Text>
                                </View>
                            ) : null
                        }

                        initialNumToRender={15}
                        maxToRenderPerBatch={10}
                        windowSize={10}
                        removeClippedSubviews={true}
                        contentContainerStyle={{ paddingBottom: 10 }}
                    />
                  
                </View>
                  <View style={{marginTop:10, alignItems:'flex-end', marginRight:20}}> 
                        <Text>{}</Text>
                    </View>
            </View>

        </View>
    );
}


const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#fff" },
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
        padding: 7,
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
    },
    emptyView: { padding: 20, alignItems: "center" },
    emptyText: { fontSize: 14, color: "#666" },
    mainView: {
        height: 30,
        flexDirection: FlexProps.DIRECTIONROW,
        paddingHorizontal: 5,
    },
    backButtonView: {
        flex: 0.05,
        alignItems: alignProps.ITEMSCENTER,
        justifyContent: JustifyContentProps.CONTENTCENTER,
        flexDirection: "row",
    },
    headerView: {
        flex: 0.95,
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignItems: alignProps.ITEMSCENTER,
    },
    headerTextView: {
        letterSpacing: 0.5,
        fontFamily: FontsFamily.SOFIAPROBOLD,
        color: Colors.black,
        fontSize: 16,
    },
    borderLine: {
        width: "100%",
        height: 2,
        backgroundColor: Colors.blue7,
        marginVertical: 5,
    },
    tableWrapper: { paddingHorizontal: 12 },
});
