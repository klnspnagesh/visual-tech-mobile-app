import React, { useEffect, useState, useCallback, memo, useRef, useMemo } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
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
import Strings from "../../utils/Strings";
import { HandleModeChange } from "../../utils/OrientationChange";
import { labor_test_ids } from "../../utils/AutomationTestId";
import Icon from "react-native-vector-icons/Ionicons";
import { EDITLABORTIMESHEET } from "../../utils/constants";
import LaborTimeSheetTypesModal, { TYPE_OPTIONS } from "./Modals/LaborTimeSheetTypesModal";
import TimeSheetDiscardModal from "./Modals/TimeSheetDiscardModal";
import InternetConnectionCheck from "../../components/molecules/InternetConnectionCheck";
import Loader from "../../utils/Loader";
import { WorkFlowStyles } from "../workflow/WorkFlowStyles";
import { useLoginDetailsStore } from "../../store/globalStore";

/* ── pure utility ── */
const formatTo12Hour = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  let hours = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${ampm}`;
};

/* =======================================================
    TIME ENTRY ROW — one status line inside an expanded workflow
======================================================= */
const calcDuration = (start, end) => {
  if (!start || !end) return null;
  const s = moment(start);
  const e = moment(end);
  if (!s.isValid() || !e.isValid()) return null;
  let diff = e.diff(s, "minutes");
  if (diff < 0) diff += 24 * 60;
  if (diff <= 0) return null;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

const TimeEntryRow = memo(({ item, onEdit }) => {
  const status = item.status || item.assignment_status || "";
  const startTime = item.start_time ? formatTo12Hour(item.start_time) : null;
  const endTime = item.end_time ? formatTo12Hour(item.end_time) : null;
  const duration = calcDuration(item.start_time, item.end_time);

  const canEditStart = status === "Started" || status === "Completed";
  const canEditEnd = status === "Completed";

  return (
    <View style={styles.timeEntryRow}>
      {/* Status */}
      <Text style={styles.entryStatusCol}>{status}</Text>

      {/* Start */}
      <View style={styles.entryTimeCol}>
        {startTime ? (
          <Pressable onPress={() => onEdit(item, "START")} style={styles.entryTimeBtn} disabled={!canEditStart}>
            {canEditStart && <EditIcon width={10} height={10} style={{ marginRight: 3 }} />}
            <Text style={styles.entryTime}>{startTime}</Text>
          </Pressable>
        ) : (
          <Text style={styles.entryTimeDash}>---</Text>
        )}
      </View>

      {/* End */}
      <View style={styles.entryTimeCol}>
        {endTime ? (
          <Pressable onPress={() => onEdit(item, "END")} style={styles.entryTimeBtn} disabled={!canEditEnd}>
            {canEditEnd && <EditIcon width={10} height={10} style={{ marginRight: 3 }} />}
            <Text style={styles.entryTime}>{endTime}</Text>
          </Pressable>
        ) : (
          <Text style={styles.entryTimeDash}>---</Text>
        )}
      </View>

      {/* Total */}
      <View style={styles.entryTotalCol}>
        <Text style={duration ? styles.entryDuration : styles.entryTimeDash}>
          {duration ?? "---"}
        </Text>
      </View>
    </View>
  );
});

/* =======================================================
    ROW COMPONENT — used by flat-list and activities view
======================================================= */
const Row = memo(
  ({ item, onEdit, orientation, inCard, hideActivity }) => (
    <View style={styles.row}>
      {!inCard && (
        <View style={styles.colWO(orientation)}>
          <Text style={styles.woText}>
            {item?.work_order_interface_number || item?.work_order_id}
          </Text>
          <Text style={styles.woText}>{item?.work_order_name || ""}</Text>
        </View>
      )}

      {!hideActivity && (
        <View style={styles.colActivity(orientation)}>
          <Text style={styles.activityText}>{item?.assignment_status || item?.status}</Text>
        </View>
      )}

      <Pressable
        testID={labor_test_ids.labor_time_sheet_start_time}
        accessible={true}
        accessibilityLabel={labor_test_ids.labor_time_sheet_start_time}
        onPress={() => onEdit(item, "START")}
        style={styles.timeCol}
      >
        {item?.start_time ? (
          <Text style={styles.timeText}>{formatTo12Hour(item.start_time)}</Text>
        ) : (
          <Text style={styles.timeText}>---</Text>
        )}
      </Pressable>

      <Pressable
        testID={labor_test_ids.labor_time_sheet_end_time}
        accessible={true}
        accessibilityLabel={labor_test_ids.labor_time_sheet_end_time}
        onPress={() => onEdit(item, "END")}
        style={[styles.timeCol, { marginLeft: 10 }]}
      >
        {item?.end_time ? (
          <Text style={styles.timeText}>{formatTo12Hour(item.end_time)}</Text>
        ) : (
          <Text style={styles.timeText}>---</Text>
        )}
      </Pressable>

      <View style={styles.totalCol}>
        <Text style={styles.totalColText}>
          {calcDuration(item?.start_time, item?.end_time) ?? "---"}
        </Text>
      </View>
    </View>
  ),
  (prev, next) =>
    prev.item === next.item &&
    prev.orientation === next.orientation &&
    prev.inCard === next.inCard &&
    prev.hideActivity === next.hideActivity
);

/* =======================================================
    MAIN COMPONENT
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

  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const [typesModalVisible, setTypesModalVisible] = useState(false);
  const [selectedFilterType, setSelectedFilterType] = useState("work_order");
  const [timeBtnLayout, setTimeBtnLayout] = useState(null);
  const timeBtnRef = useRef(null);

  /* expanded workflow keys: "${work_order_id}-${workflow_id}" */
  const [expandedWorkflows, setExpandedWorkflows] = useState(new Set());

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (filterType) => {
    try {
      setLoading(true);
      const network = await InternetConnectionCheck();
      let res = [];
      if (network) {
        const currentTechCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
        const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
        let payload = {}
        // if (filterType === 'work_order') {
        //   payload = {
        //     TechnicianCode: String(currentTechCode),
        //     SponsorId: sponsor_id,
        //     WorkOrderId: sono,
        //     HasActivity: true,
        //   }
        // } else{
          payload = {
            TechnicianCode: String(currentTechCode),
            SponsorId: sponsor_id,
            WorkOrderId: 0,
            FromDate: new Date().toISOString(),
            ToDate: new Date().toISOString(),
            // HasActivity: true,
          }
        // }
       
        res = await getActivityLines(payload);
        console.log(res,'apigetres')
      } else {
        res = await fetchLabourTimeSheetFromdb(sono, assignmentId || route?.params?.assignmentId);
      }
      setData(res);
    } catch (err) {
 
    } finally {
      setLoading(false);
    }
  };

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

  const onEdit = useCallback((item, type) => {
    setSelectedItem(item);
    setSelectedType(type);
    setTimePickerVisible(true);
  }, []);

  const toggleWorkflow = useCallback((key) => {
    setExpandedWorkflows((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const openFilterDatePicker = useCallback(() => {
    setFilterPickerMode("date");
    setFilterPickerVisible(true);
  }, []);

  const handleFilterConfirm = useCallback(
    (value) => {
      if (filterPickerMode === "time") setFilterTime(value);
      else setFilterDate(value);
      setFilterPickerVisible(false);
    },
    [filterPickerMode]
  );

  const clearFilterDate = useCallback(() => setFilterDate(null), []);

  /* ── filtered data ── */
  const filteredData = useMemo(() => {
    if (!filterDate) return data;
    return data.filter(
      (item) => item.start_time && moment(item.start_time).isSame(moment(filterDate), "day")
    );
  }, [data, filterDate]);

  /* ── total hours (flat) ── */
  const calculateTotalHours = useCallback(() => {
    if (!filteredData.length) return "00:00";
    let totalMinutes = 0;
    filteredData.forEach((item) => {
      if (!item.start_time || !item.end_time) return;
      const start = moment(item.start_time);
      const end = moment(item.end_time);
      if (!start.isValid() || !end.isValid()) return;
      let diff = end.diff(start, "minutes");
      if (diff < 0) diff += 24 * 60;
      if (diff > 0) totalMinutes += diff;
    });
    return `${String(Math.floor(totalMinutes / 60)).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
  }, [filteredData]);

  /* ── workflow-level hours ── */
  const calcWorkflowHours = useCallback((items) => {
    let totalMinutes = 0;
    items.forEach((item) => {
      if (!item.start_time || !item.end_time) return;
      const start = moment(item.start_time);
      const end = moment(item.end_time);
      if (!start.isValid() || !end.isValid()) return;
      const diff = end.diff(start, "minutes");
      if (diff > 0) totalMinutes += diff;
    });
    if (!totalMinutes) return "0";
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return m === 0 ? `${h}` : `${h}:${String(m).padStart(2, "0")}`;
  }, []);

  /* ── hierarchical sections: WO → Workflow → Date → entries ── */
  const timeLogSections = useMemo(() => {
    const woMap = {};
    const woOrder = [];

    filteredData.forEach((item) => {
      const woKey = item.work_order_id ?? "unknown";
      if (!woMap[woKey]) {
        woMap[woKey] = {
          work_order_id: woKey,
          work_order_interface_number: item.work_order_interface_number,
          work_order_name: item.work_order_name,
          wfMap: {},
          wfOrder: [],
        };
        woOrder.push(woKey);
      }
      const wo = woMap[woKey];

      const wfKey = item.work_order_workflow_id ?? item.workflow_name ?? "default";
      if (!wo.wfMap[wfKey]) {
        wo.wfMap[wfKey] = {
          workflow_id: wfKey,
          workflow_name: item.workflow_name || "Workflow",
          dateMap: {},
          dateOrder: [],
          allItems: [],
        };
        wo.wfOrder.push(wfKey);
      }
      const wf = wo.wfMap[wfKey];
      wf.allItems.push(item);

      const dateKey = item.start_time
        ? moment(item.start_time).format("M/DD/YY")
        : "Unknown";
      if (!wf.dateMap[dateKey]) {
        wf.dateMap[dateKey] = [];
        wf.dateOrder.push(dateKey);
      }
      wf.dateMap[dateKey].push(item);
    });

    return woOrder.map((woKey) => {
      const wo = woMap[woKey];
      return {
        work_order_id: wo.work_order_id,
        work_order_interface_number: wo.work_order_interface_number,
        work_order_name: wo.work_order_name,
        workflows: wo.wfOrder.map((wfKey) => {
          const wf = wo.wfMap[wfKey];
          return {
            workflow_id: wf.workflow_id,
            workflow_name: wf.workflow_name,
            totalHrs: calcWorkflowHours(wf.allItems),
            dates: wf.dateOrder.map((dateKey) => ({
              date: dateKey,
              items: wf.dateMap[dateKey],
            })),
          };
        }),
      };
    });
  }, [filteredData, calcWorkflowHours]);

  /* ── grouped for activities view: workflow → WO → date → entries ── */
  const activitySections = useMemo(() => {
    const groupMap = {};
    const groupOrder = [];

    filteredData.forEach((item) => {
      const actKey = item.workflow_name || item.assignment_status || "Unknown";
      if (!groupMap[actKey]) {
        groupMap[actKey] = { activity: actKey, woMap: {}, woOrder: [] };
        groupOrder.push(actKey);
      }
      const group = groupMap[actKey];

      const woKey = item.work_order_id ?? "unknown";
      if (!group.woMap[woKey]) {
        group.woMap[woKey] = {
          work_order_id: woKey,
          work_order_interface_number: item.work_order_interface_number,
          work_order_name: item.work_order_name,
          dateMap: {},
          dateOrder: [],
        };
        group.woOrder.push(woKey);
      }
      const wo = group.woMap[woKey];
      const dateKey = item.start_time ? moment(item.start_time).format("M/DD/YY") : "Unknown";
      if (!wo.dateMap[dateKey]) { wo.dateMap[dateKey] = []; wo.dateOrder.push(dateKey); }
      wo.dateMap[dateKey].push(item);
    });

    return groupOrder.map((actKey) => {
      const g = groupMap[actKey];
      return {
        activity: g.activity,
        workOrders: g.woOrder.map((woKey) => {
          const wo = g.woMap[woKey];
          return {
            work_order_id: wo.work_order_id,
            work_order_interface_number: wo.work_order_interface_number,
            work_order_name: wo.work_order_name,
            dates: wo.dateOrder.map((dk) => ({ date: dk, items: wo.dateMap[dk] })),
          };
        }),
      };
    });
  }, [filteredData]);

  /* ── flat list render ── */
  const renderItem = useCallback(
    ({ item }) => <Row item={item} onEdit={onEdit} orientation={orientation} />,
    [onEdit, orientation]
  );

  /* ── save edited time ── */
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
          i.work_order_timesheet_id === res.work_order_timesheet_id ? { ...i, ...res } : i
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
          onPress={() => setDiscardModalVisible(true)}
          style={styles.backButtonView}
        >
          <ArrowIcon width={28} height={28} />
        </Pressable>

        <View style={styles.headerView}>
          <Text style={styles.headerTextView}>Time Log</Text>
        </View>

        <Pressable style={styles.editButtonView}>
          <EditIcon width={22} height={22} />
        </Pressable>
      </View>

      <View style={styles.borderLine} />

      {/* Filters — hidden when loading or no data */}
      {!loading && filteredData.length > 0 && (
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
              style={styles.filterBtn}
            >
              <Text style={styles.filterText}>
                {TYPE_OPTIONS.find((o) => o.key === selectedFilterType)?.label ?? "Work Order #"}
              </Text>
              <Icon name="chevron-down" size={20} color="#000" style={{ marginLeft: 4 }} />
            </Pressable>

            <Pressable
              testID={labor_test_ids.labor_time_filter_today}
              accessible={true}
              accessibilityLabel={labor_test_ids.labor_time_filter_today}
              onPress={openFilterDatePicker}
              style={[styles.filterBtn, { marginLeft: 8 }]}
            >
              <Text style={styles.filterText}>
                {filterDate ? moment(filterDate).format("MM/DD/YYYY") : "Today"}
              </Text>
              {filterDate ? (
                <Pressable onPress={clearFilterDate} hitSlop={8} style={{ marginLeft: 4 }}>
                  <Icon name="close-circle" size={18} color="#999" />
                </Pressable>
              ) : (
                <Icon name="calendar-outline" size={20} color="#000" style={{ marginLeft: 4 }} />
              )}
            </Pressable>
          </View>

          <Pressable
            testID={labor_test_ids.labor_time_filter_clock_in}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_time_filter_clock_in}
            style={styles.filterBtn}
          >
            <Text style={styles.filterText}>Clock In</Text>
            <Icon name="time-outline" size={20} color="#000" style={{ marginLeft: 4 }} />
          </Pressable>
        </View>
      )}

      {/* Table */}
      <View style={[styles.tableWrapper, { flex: 1 }]}>
        {loading ? (
          <View style={WorkFlowStyles.loaderStyle}>
            <Loader />
          </View>
        ) : filteredData.length === 0 ? (
          <View style={styles.emptyView}>
            <Text style={styles.emptyText}>No data found</Text>
          </View>
        ) : selectedFilterType === "work_order" ? (
          /* ── Hierarchical Time Log View ── */
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 80 }}
          >
            {/* Column headers */}
            <View style={styles.timeLogHeader}>
              <View style={styles.timeLogWOCol}>
                <Text style={styles.headerText}>WO #</Text>
                <Icon name="swap-vertical" size={14} color="#555" style={{ marginLeft: 3 }} />
              </View>
              <View style={styles.timeLogActCol}>
                <Text style={styles.headerText}>Activities</Text>
              </View>
            </View>

            {timeLogSections.length === 0 ? (
              <View style={styles.emptyView}>
                <Text style={styles.emptyText}>No data found</Text>
              </View>
            ) : (
              timeLogSections.map((wo, woIdx) => (
                <View
                  key={`wo-${wo.work_order_id}`}
                  style={[
                    styles.timeLogRow,
                    woIdx < timeLogSections.length - 1 && styles.timeLogRowBorder,
                  ]}
                >
                  {/* Left: WO # and name */}
                  <View style={styles.timeLogWOCol}>
                    <Text style={styles.woLinkText}>
                      #{wo.work_order_interface_number || wo.work_order_id}
                    </Text>
                    {wo.work_order_name ? (
                      <Text style={styles.woNameText}>{wo.work_order_name}</Text>
                    ) : null}
                  </View>

                  {/* Right: Workflows */}
                  <View style={styles.timeLogActCol}>
                    {wo.workflows.map((wf, wfIdx) => {
                      const wfKey = `${wo.work_order_id}-${wf.workflow_id}`;
                      const isExpanded = expandedWorkflows.has(wfKey);
                      return (
                        <View key={wf.workflow_id} style={[styles.wfContainer, wfIdx > 0 && styles.wfContainerBorder]}>
                          {/* Workflow toggle row */}
                          <Pressable
                            style={styles.wfRow}
                            onPress={() => toggleWorkflow(wfKey)}
                          >
                            <Icon
                              name={isExpanded ? "chevron-down" : "chevron-forward"}
                              size={14}
                              color="#333"
                              style={{ marginRight: 4 }}
                            />
                            <Text style={styles.wfName} numberOfLines={1}>
                              {wf.workflow_name}
                            </Text>
                            <Text style={styles.totalHrsLabel}>  Total Hrs</Text>
                            <Text style={styles.totalHrsValue}>  {wf.totalHrs}</Text>
                          </Pressable>

                          {/* Expanded: date groups */}
                          {isExpanded &&
                            wf.dates.map((dateGroup) => (
                              <View key={dateGroup.date} style={styles.dateGroup}>
                                <Text style={styles.dateGroupText}>{dateGroup.date}</Text>
                                {/* Column headers */}
                                <View style={styles.timeEntryHeader}>
                                  <Text style={styles.timeEntryHeaderText}>Status</Text>
                                  <Text style={[styles.timeEntryHeaderText, styles.entryTimeCol]}>Start</Text>
                                  <Text style={[styles.timeEntryHeaderText, styles.entryTimeCol]}>End</Text>
                                  <Text style={[styles.timeEntryHeaderText, styles.entryTotalCol]}>Total</Text>
                                </View>
                                {dateGroup.items.map((item, idx) => (
                                  <TimeEntryRow
                                    key={item.workflow_activity_id ?? idx}
                                    item={item}
                                    onEdit={onEdit}
                                  />
                                ))}
                              </View>
                            ))}
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))
            )}

            {timeLogSections.length > 0 && (
              <View style={styles.totalTimeRow}>
                <Text style={styles.totalTimeLabel}>Total Time</Text>
                <Text style={styles.totalTimeValue}>{calculateTotalHours()}</Text>
              </View>
            )}
          </ScrollView>

        ) : selectedFilterType === "activities" ? (
          /* ── Activities View ── */
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 80 }}
          >
            {/* Column headers */}
            <View style={styles.timeLogHeader}>
              <View style={styles.timeLogWOCol}>
                <Text style={styles.headerText}>Activities</Text>
              </View>
              <View style={styles.timeLogActCol}>
                <Text style={styles.headerText}>Work Details</Text>
              </View>
            </View>

            {activitySections.length === 0 ? (
              <View style={styles.emptyView}>
                <Text style={styles.emptyText}>No data found</Text>
              </View>
            ) : (
              activitySections.map((section, sIdx) => (
                <View
                  key={`act-${section.activity}`}
                  style={[
                    styles.timeLogRow,
                    sIdx < activitySections.length - 1 && styles.timeLogRowBorder,
                  ]}
                >
                  {/* Left: Activity name */}
                  <View style={styles.timeLogWOCol}>
                    <Text style={styles.woLinkText}>{section.activity}</Text>
                  </View>

                  {/* Right: Work orders */}
                  <View style={styles.timeLogActCol}>
                    {section.workOrders.map((wo, woIdx) => {
                      const woKey = `act-${section.activity}-${wo.work_order_id}`;
                      const isExpanded = expandedWorkflows.has(woKey);
                      return (
                        <View key={wo.work_order_id} style={[styles.wfContainer, woIdx > 0 && styles.wfContainerBorder]}>
                          <Pressable style={styles.wfRow} onPress={() => toggleWorkflow(woKey)}>
                            <Icon
                              name={isExpanded ? "chevron-down" : "chevron-forward"}
                              size={14}
                              color="#333"
                              style={{ marginRight: 4 }}
                            />
                            <Text style={styles.wfName} numberOfLines={1}>
                              #{wo.work_order_interface_number || wo.work_order_id} {wo.work_order_name}
                            </Text>
                          </Pressable>

                          {isExpanded && wo.dates.map((dateGroup) => (
                            <View key={dateGroup.date} style={styles.dateGroup}>
                              <Text style={styles.dateGroupText}>{dateGroup.date}</Text>
                              {dateGroup.items.map((item, idx) => (
                                <TimeEntryRow
                                  key={item.workflow_activity_id ?? idx}
                                  item={item}
                                  onEdit={onEdit}
                                />
                              ))}
                            </View>
                          ))}
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))
            )}
          </ScrollView>

        ) : (
          /* ── Flat FlashList View ── */
          <>
            {filteredData.length > 0 && (
              <View style={styles.headerRow}>
                <Text style={[styles.headerText, { flex: 1 }]}>WO #</Text>
                <Text style={[styles.headerText, { flex: 2 }]}>Status</Text>
                <View style={{ width: 70, alignItems: "center" }}>
                  <Text style={styles.headerText}>Start</Text>
                </View>
                <View style={{ width: 70, marginLeft: 10, alignItems: "center" }}>
                  <Text style={styles.headerText}>End</Text>
                </View>
                <View style={{ width: 55, marginLeft: 10, alignItems: "center" }}>
                  <Text style={styles.headerText}>Total</Text>
                </View>
              </View>
            )}
            <View style={[styles.card, { flex: 1 }]}>
              <FlashList
                data={filteredData}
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

      {/* Floating total hours bar */}
      {filteredData.length > 0 && (
        <View style={styles.floatingBottom}>
          <Text style={styles.bottomLabel}>Total Hours :</Text>
          <Text style={styles.bottomValue}>{calculateTotalHours()}</Text>
        </View>
      )}

      {/* Filter date picker */}
      <DateTimePickerModal
        isVisible={filterPickerVisible}
        mode={filterPickerMode}
        is24Hour={false}
        date={filterPickerMode === "time" ? filterTime || new Date() : filterDate || new Date()}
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

      {/* Discard Modal */}
      <TimeSheetDiscardModal
        isVisible={discardModalVisible}
        onClose={() => setDiscardModalVisible(false)}
        onSave={() => {
          setDiscardModalVisible(false);
          navigation.goBack();
        }}
      />

      {/* Time picker */}
      <DateTimePickerModal
        isVisible={timePickerVisible}
        mode={Strings.TIME}
        is24Hour={false}
        date={toPickerDate(
          selectedType === "START" ? selectedItem?.start_time : selectedItem?.end_time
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
    STYLES
======================================================= */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },

  tableWrapper: { paddingHorizontal: 12 },

  /* ── header row (flat view) ── */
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

  /* ── flat list row ── */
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

  timeText: { fontSize: 12, color: "#333", textAlign: "center" },

  totalCol: {
    width: 55,
    marginLeft: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  totalColText: { fontSize: 11, color: "#555", fontWeight: "600", textAlign: "center" },

  woText: { fontSize: 12, fontWeight: "600", color: Colors.blue7 },
  activityText: { fontSize: 12, color: "#444", textAlign: "center" },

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

  /* ── filters ── */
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

  /* ── page header ── */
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

  /* ── floating total bar ── */
  floatingBottom: {
    position: "absolute",
    bottom: 12,
    right: 12,
    width: "50%",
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

  /* ── activity cards (activities view) ── */
  woCard: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    backgroundColor: "#fff",
    overflow: "hidden",
    marginBottom: 12,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },

  woCardHeader: {
    backgroundColor: Colors.blue7,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },

  woCardHeaderText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#fff",
  },

  woCardColHeader: {
    flexDirection: "row",
    backgroundColor: "#f1f1f1",
    paddingVertical: 8,
    paddingHorizontal: 6,
  },

  /* ── NEW hierarchical time-log view ── */
  timeLogHeader: {
    flexDirection: "row",
    backgroundColor: "#f1f1f1",
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 6,
    marginBottom: 2,
    alignItems: "center",
  },

  timeLogWOCol: {
    width: 90,
    paddingRight: 6,
  },

  timeLogActCol: {
    flex: 1,
  },

  timeLogRow: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: "flex-start",
  },

  timeLogRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },

  /* WO link text */
  woLinkText: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.blue7,
    textDecorationLine: "underline",
  },

  woNameText: {
    fontSize: 11,
    color: Colors.blue7,
    marginTop: 2,
    flexWrap: "wrap",
  },

  /* Workflow container */
  wfContainer: {
    paddingBottom: 4,
    backgroundColor: "#f5f5f5",
    borderRadius: 6,
    paddingHorizontal: 6,
  },

  wfContainerBorder: {
    marginTop: 6,
  },

  /* Workflow toggle row */
  wfRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
  },

  wfName: {
    fontSize: 12,
    fontWeight: "600",
    color: "#222",
    flex: 1,
  },

  totalHrsLabel: {
    fontSize: 11,
    color: "#555",
  },

  totalHrsValue: {
    fontSize: 12,
    fontWeight: "700",
    color: "#222",
  },

  /* Date group */
  dateGroup: {
    paddingLeft: 18,
    paddingBottom: 4,
  },

  dateGroupText: {
    fontSize: 11,
    color: "#666",
    fontWeight: "600",
    marginBottom: 2,
    marginTop: 2,
  },

  /* Time entry header */
  timeEntryHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 3,
    paddingLeft: 4,
    backgroundColor: "#ececec",
    borderRadius: 4,
    marginBottom: 2,
  },

  timeEntryHeaderText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#555",
    flex: 1.2,
  },

  /* Time entry row */
  timeEntryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    paddingLeft: 4,
  },

  entryStatusCol: {
    flex: 1.2,
    fontSize: 11,
    color: "#333",
  },

  entryTimeCol: {
    flex: 1,
  },

  entryTotalCol: {
    flex: 0.8,
    alignItems: "flex-end",
    paddingRight: 2,
  },

  entryTimeBtn: {
    flexDirection: "row",
    alignItems: "center",
  },

  entryTimeDash: {
    fontSize: 11,
    color: "#aaa",
  },

  entryTime: {
    fontSize: 11,
    color: "#333",
  },

  entryEndWithTotal: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },

  entryDuration: {
    fontSize: 11,
    color: "#888",
    fontStyle: "italic",
  },

  editIconBtn: {
    marginHorizontal: 2,
    justifyContent: "center",
    alignItems: "center",
  },

  /* Total time row at end of hierarchical view */
  totalTimeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.blue7,
    borderRadius: 8,
  },

  totalTimeLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },

  totalTimeValue: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#fff",
  },

  /* picker styles */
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
