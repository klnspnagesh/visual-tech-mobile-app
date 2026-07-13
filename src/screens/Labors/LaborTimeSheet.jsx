import React, { useEffect, useState, useCallback, memo, useRef } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { FlashList } from "@shopify/flash-list";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import moment from "moment";

import {
  fetchLabourTimeSheetFromdb,
  getActivityLines,
  updateStartEndTimeinLocalDb,
  updateTimeSheetasync,
} from "../../services/StatusChangeService";

import { FontsFamily } from "../../utils/Values";
import Colors from "../../utils/Colors";
import ArrowIcon from "../../assets/Images/arrow.svg";
import EditIcon from "../../assets/Images/EditPencil.svg";
import SaveIcon from "../../assets/Images/save.svg";
import Strings from "../../utils/Strings";
import { HandleModeChange } from "../../utils/OrientationChange";
import { labor_test_ids } from "../../utils/AutomationTestId";
import Icon from "react-native-vector-icons/Ionicons";
import { EDITLABORTIMESHEET } from "../../utils/constants";
import LaborTimeSheetTypesModal, { TYPE_OPTIONS } from "./Modals/LaborTimeSheetTypesModal";
import InternetConnectionCheck from "../../components/molecules/InternetConnectionCheck";
import Loader from "../../utils/Loader";
import { WorkFlowStyles } from "../workflow/WorkFlowStyles";

/* =======================================================
    ⭐ ROW COMPONENT (MEMOIZED + RESPONSIVE)
======================================================= */
const Row = memo(
  ({ item, onEdit, orientation }) => {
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
        {console.log(item,'askldjhkajshdkajsh')}
        {/* WO Number */}
        <View style={styles.colWO(orientation)}>
          <Text style={styles.woText}>
            {item?.work_order_interface_number || item?.work_order_id}
          </Text>
          <Text style={styles.woText}>
            {item?.work_order_name || ''}
          </Text>
        </View>

        {/* Status */}
        <View style={styles.colActivity(orientation)}>
          <Text style={styles.activityText}>{item?.assignment_status || item?.status}</Text>
        </View>

        {/* Start Time */}
        <Pressable
        testID={labor_test_ids.labor_time_sheet_start_time}
        accessible={true}
        accessibilityLabel={labor_test_ids.labor_time_sheet_start_time}
           onPress={() => onEdit(item, "START")}
          style={styles.timeCol}
        > {item?.start_time ? (
          <>
             {/* <EditIcon width={14} height={14} /> */}
          <Text style={styles.timeText}>{formatTo12Hour(item?.start_time)}</Text></>
        ): (
            <Text style={styles.timeText}>---</Text>
          )}
        </Pressable>

        {/* End Time */}
        <Pressable
         testID={labor_test_ids.labor_time_sheet_end_time}
         accessible={true}
         accessibilityLabel={labor_test_ids.labor_time_sheet_end_time}
          onPress={() => onEdit(item, "END")}
          style={[styles.timeCol, { marginLeft: 10 }]}
        >
          {item?.end_time ? (
            <>
              {/* <EditIcon width={14} height={14} /> */}
              <Text style={styles.timeText}>{formatTo12Hour(item?.end_time)}</Text>
            </>
          ) : (
            <View style={{ alignItems: "center" }}>
            <Text style={styles.timeText}>---</Text>
            </View>
          )}
        </Pressable>
      </View>
    );
  },
  (prev, next) =>
    prev.item === next.item && prev.orientation === next.orientation
);

/* =======================================================
    ⭐ MAIN COMPONENT — HIGH PERFORMANCE VERSION
======================================================= */
export default function LaborTimeSheet({ route, navigation, assignmentId }) {
  const { sono } = route?.params;
  const orientation = HandleModeChange();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedType, setSelectedType] = useState(null);

  const [filterPickerVisible, setFilterPickerVisible] = useState(false);
  const [filterPickerMode, setFilterPickerMode] = useState("time");
  const [filterDate, setFilterDate] = useState(null);
  const [filterTime, setFilterTime] = useState(null);

  const [typesModalVisible, setTypesModalVisible] = useState(false);
  const [selectedFilterType, setSelectedFilterType] = useState("time");
  const [timeBtnLayout, setTimeBtnLayout] = useState(null);
  const timeBtnRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const network = await InternetConnectionCheck();
      let res = [];
      if (network) {
        res = await getActivityLines();
      } else {
        res = await fetchLabourTimeSheetFromdb(sono, assignmentId || route?.params?.assignmentId);
      }
      setData(res);
      setLoading(false);
    } catch (err) {

    } finally {
      setLoading(false);
    }
  };

  /* -------------------------------------------------
        ⭐ Convert time to picker date
  ------------------------------------------------- */
  const toPickerDate = useCallback((time) => {
    if (!time) return new Date();
    const d = new Date();

    if (typeof time === "string" && time.includes("T")) {
      const iso = new Date(time);
      d.setHours(iso.getUTCHours());
      d.setMinutes(iso.getUTCMinutes());
      d.setSeconds(0);
      return d;
    }

    const m = moment(time, "DDMMYYYYHHmm");
    d.setHours(m.hours());
    d.setMinutes(m.minutes());
    d.setSeconds(0);
    return d;
  }, []);

  /* -------------------------------------------------
        ⭐ On Edit
  ------------------------------------------------- */
  const onEdit = useCallback((item, type) => {
    setSelectedItem(item);
    setSelectedType(type);
    setTimePickerVisible(true);
  }, []);

  const openFilterDatePicker = useCallback(() => {
    setFilterPickerMode("date");
    setFilterPickerVisible(true);
  }, []);

  const handleFilterConfirm = useCallback((value) => {
    if (filterPickerMode === "time") {
      setFilterTime(value);
    } else {
      setFilterDate(value);
    }
    setFilterPickerVisible(false);
  }, [filterPickerMode]);

  /* -------------------------------------------------
        ⭐ Total Hours Calculation (HH:MM)
  ------------------------------------------------- */
const calculateTotalHours = useCallback(() => {
  if (!data || data.length === 0) return "00:00";

  let totalMinutes = 0;

  data.forEach((item) => {
    if (!item.start_time || !item.end_time) return;

    const start = moment(item.start_time);
    let end = moment(item.end_time);

    if (!start.isValid() || !end.isValid()) return;

    // If end time is before start → treat as next day
    if (end.isBefore(start)) {
      end = end.add(1, "day");
    }

    const diff = end.diff(start, "minutes");

    if (diff > 0 && !isNaN(diff)) {
      totalMinutes += diff;
    }
  });

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}, [data]);




  /* -------------------------------------------------
        ⭐ Render Row
  ------------------------------------------------- */
  const renderItem = useCallback(
    ({ item }) => (
      <Row item={item} onEdit={onEdit} orientation={orientation} />
    ),
    [onEdit, orientation]
  );

  /* -------------------------------------------------
        ⭐ Save Edited Time
  ------------------------------------------------- */
  const handleTimeConfirm = useCallback(async (time) => {
    try {
      if (!selectedItem?.work_order_timesheet_id) return;

      const formattedTime = moment(time).seconds(0).format("DDMMYYYYHHmm");

      const Apiobj = {
        work_order_timesheet_id: selectedItem.work_order_timesheet_id,
        start_time: selectedType === "START" ? formattedTime : null,
        end_time: selectedType === "END" ? formattedTime : null,
      };

      const res = await updateTimeSheetasync(Apiobj, "TEMP_TOKEN");
      if (!res) return;

      await updateStartEndTimeinLocalDb(res);

      setData((prev) =>
        prev.map((i) =>
          i.work_order_timesheet_id === res.work_order_timesheet_id
            ? { ...i, ...res }
            : i
        )
      );
    } finally {
      setTimePickerVisible(false);
    }
  }, [selectedItem, selectedType]);

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.mainView}>
        <Pressable
          testID={labor_test_ids.labor_time_sheet_back}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_time_sheet_back}
          onPress={navigation.goBack}
          style={styles.backButtonView}>
          <ArrowIcon width={28} height={28} />
        </Pressable>

        <View style={styles.headerView}>
          <Text style={styles.headerTextView}>Time Log</Text>
        </View>

        <Pressable
          style={styles.editButtonView}
          // onPress={() => navigation.navigate(EDITLABORTIMESHEET, { item: data[0], sono })}
          >
          <SaveIcon width={22} height={22} />
          {/* <EditIcon width={22} height={22} /> */}
        </Pressable>
      </View>

      <View style={styles.borderLine} />

      {/* Filters */}
      {data.length > 0 && (
        <View style={styles.filterRow}>
          <View style={styles.filterLeftGroup}>
            <Pressable
              ref={timeBtnRef}
              testID={labor_test_ids.labor_time_filter_time}
              accessible={true}
              accessibilityLabel={labor_test_ids.labor_time_filter_time}
              onPress={() => {
                timeBtnRef.current?.measureInWindow((x, y, width, height) => {
                  setTimeBtnLayout({ x, y, width, height });
                  setTypesModalVisible(true);
                });
              }}
              style={styles.filterBtn}>
              <Text style={styles.filterText}>
                {TYPE_OPTIONS.find((o) => o.key === selectedFilterType)?.label ?? "Time"}
              </Text>
              <Icon name="chevron-down" size={20} color="#000" style={{ marginLeft: 4 }} />
            </Pressable>
            <Pressable
              testID={labor_test_ids.labor_time_filter_today}
              accessible={true}
              accessibilityLabel={labor_test_ids.labor_time_filter_today}
              onPress={openFilterDatePicker}
              style={[styles.filterBtn, { marginLeft: 8 }]}>
              <Text style={styles.filterText}>
                {filterDate ? moment(filterDate).format("MM/DD/YYYY") : "Today"}
              </Text>
              <Icon name="calendar-outline" size={20} color="#000" style={{ marginLeft: 4 }} />
            </Pressable>
          </View>
          {/* <Pressable
            testID={labor_test_ids.labor_time_filter_clock_in}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_time_filter_clock_in}
            style={styles.filterBtn}>
            <Text style={styles.filterText}>Clock In</Text>
            <Icon name="time-outline" size={20} color="#000" style={{ marginLeft: 4 }} />
          </Pressable> */}
        </View>
      )}

      {/* Table */}
      <View style={[styles.tableWrapper, { flex: 1 }]}>
        {loading ? (
          <View style={WorkFlowStyles.loaderStyle}>
            <Loader />
          </View>
        ) : (
          <>
            {data.length > 0 && (
              <View style={styles.headerRow}>
                <Text style={[styles.headerText, { flex: 1.2 }]}>WO #</Text>
                <Text style={[styles.headerText, { flex: 2.5 }]}>
                  Assignment Status
                </Text>

                <View style={styles.timeHeaderCol}>
                  <Text style={styles.headerText}>Start</Text>
                </View>

                <View style={[styles.timeHeaderCol, { marginLeft: 10 }]}>
                  <Text style={styles.headerText}>End</Text>
                </View>
              </View>
            )}

            <View style={[styles.card, { flex: 1 }]}>
              <FlashList
                data={data}
                keyExtractor={(item, index) =>
                  `${item?.work_order_timesheet_id ?? index}-${index}`
                }
                renderItem={renderItem}
                estimatedItemSize={40}
                ItemSeparatorComponent={() => <View style={styles.separator} />}
                ListEmptyComponent={
                  <View style={styles.emptyView}>
                    <Text style={styles.emptyText}>No data found</Text>
                  </View>
                }
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
              />
            </View>
          </>
        )}
      </View>

      {/* ⭐ FLOATING TOTAL HOURS BAR */}
      {data.length > 0 && (
        <View style={styles.floatingBottom}>
          <Text style={styles.bottomLabel}>Total Hours :</Text>
          <Text style={styles.bottomValue}>{calculateTotalHours()}</Text>
        </View>
      )}

      {/* Filter Picker (Time / Date) */}
      <DateTimePickerModal
        isVisible={filterPickerVisible}
        mode={filterPickerMode}
        is24Hour={false}
        date={
          filterPickerMode === "time"
            ? filterTime || new Date()
            : filterDate || new Date()
        }
        onCancel={() => setFilterPickerVisible(false)}
        onConfirm={handleFilterConfirm}
        modalPropsIOS={styles.modalPropsIOS}
        pickerStyleIOS={styles.pickerStyleIOS}
        pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
      />

      {/* Types Modal */}
      <LaborTimeSheetTypesModal
        visible={typesModalVisible}
        selectedType={selectedFilterType}
        anchorLayout={timeBtnLayout}
        onSelect={setSelectedFilterType}
        onClose={() => setTypesModalVisible(false)}
      />

      {/* Time Picker */}
      <DateTimePickerModal
        isVisible={timePickerVisible}
        mode={Strings.TIME}
        is24Hour={false}
        date={toPickerDate(
          selectedType === "START"
            ? selectedItem?.start_time
            : selectedItem?.end_time
        )}
        onCancel={() => setTimePickerVisible(false)}
        onConfirm={handleTimeConfirm}
        modalPropsIOS={styles.modalPropsIOS}
        pickerStyleIOS={styles.pickerStyleIOS}
        pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
      />
    </View>
  );
}

/* =======================================================
    ⭐ STYLES (RESPONSIVE + FLOATING BAR)
======================================================= */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },

  tableWrapper: { paddingHorizontal: 12 },

  headerRow: {
    flexDirection: "row",
    backgroundColor: "#f1f1f1",
    paddingVertical: 10,
    borderRadius: 6,
    paddingHorizontal: 6,
  },

  headerText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#333",
    textAlign: "center",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 6,
  },

  separator: { height: 1, backgroundColor: "#ddd" },

  colWO: (orientation) => ({
    flex: orientation === "landscape" ? 1.8 : 1,
  }),

  colActivity: (orientation) => ({
    flex: orientation === "landscape" ? 3.2 : 2,
  }),

  timeHeaderCol: {
    width: 90,
    alignItems: "center",
    justifyContent: "center",
  },

  timeCol: {
    width: 70,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#eee",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: "#fafafa",
    justifyContent: "space-between",
  },

  timeText: { fontSize: 12, color: "#333",textAlign:'center'},
  woText: { fontSize: 12, fontWeight: "600", color: Colors.blue7 },
  activityText: { fontSize: 12, color: "#444" },

  card: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    backgroundColor: "#fff",
    overflow: "hidden",
  },

  emptyView: { padding: 20, alignItems: "center" },
  emptyText: { fontSize: 14, color: "#777" },

  filterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    marginVertical: 10,
  },

  filterLeftGroup: {
    flexDirection: "row",
    alignItems: "center",
  },

  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    backgroundColor: "#fff",
  },

  filterText: { fontSize: 14, fontWeight: "500", color: "#000" },

  mainView: {
    height: 30,
    flexDirection: "row",
    paddingHorizontal: 5,
  },

  backButtonView: {
    flex: 0.05,
    alignItems: "center",
    justifyContent: "center",
  },

  headerView: {
    flex: 0.95,
    justifyContent: "center",
    alignItems: "center",
  },

  editButtonView: {
    flex: 0.1,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTextView: {
    fontSize: 16,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  },

  borderLine: {
    width: "100%",
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  },

  /* ⭐ FLOATING BAR */
floatingBottom: {
  position: "absolute",
  bottom: 12,
  right: 12,          // 👉 stick to right edge
  width: '50%',       // or remove if you want compact width
  paddingVertical: 12,
  paddingHorizontal: 16,
  backgroundColor: Colors.blue7,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: "#ccc",
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
  shadowColor: "#000",
  shadowOpacity: 0.15,
  shadowRadius: 4,
  elevation: 5,
},

  bottomLabel: {
    fontSize: 17,
    letterSpacing: 0.5,
    fontWeight: "600",
    color: "white",
  },

  bottomValue: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
  },

  pickerStyleIOS: { alignSelf: "center" },

  pickerContainerStyleIOS: () => ({
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  }),

  modalPropsIOS: {
    supportedOrientations: ["portrait", "landscape"],
    presentationStyle: "pageSheet",
  },
});
