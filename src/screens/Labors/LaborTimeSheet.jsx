import React, { useEffect, useState, useCallback, memo, useRef, useMemo } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Alert, RefreshControl } from "react-native";
import { FlashList } from "@shopify/flash-list";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import moment from "moment";

import {
  ActivityLineUpdate,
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
import LockIcon from "../../assets/Images/lock_main.svg";
import UnlockIcon from "../../assets/Images/Unlock_main.svg";
import Strings from "../../utils/Strings";
import { HandleModeChange } from "../../utils/OrientationChange";
import { labor_test_ids } from "../../utils/AutomationTestId";
import Icon from "react-native-vector-icons/Ionicons";
import { EDITLABORTIMESHEET } from "../../utils/constants";
import LaborTimeSheetTypesModal from "./Modals/LaborTimeSheetTypesModal";
import LaborDropdownHeader from "./LaborDropdownHeader";
import TimeSheetDiscardModal from "./Modals/TimeSheetDiscardModal";
import InternetConnectionCheck from "../../components/molecules/InternetConnectionCheck";
import Loader from "../../utils/Loader";
import { WorkFlowStyles } from "../workflow/WorkFlowStyles";
import { useLoginDetailsStore } from "../../store/globalStore";
import {ActivityIndicator} from 'react-native-paper';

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

const TimeEntryRow = memo(({ item, onEdit, flagged }) => {
  const status = item?.status || "";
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
          <Pressable onPress={() => onEdit(item, "START")} style={[styles.entryTimeBtn, flagged && styles.entryTimeBtnFlagged]} disabled={!canEditStart}>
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
          <Pressable onPress={() => onEdit(item, "END")} style={[styles.entryTimeBtn, flagged && styles.entryTimeBtnFlagged]} disabled={!canEditEnd}>
            {canEditEnd && <EditIcon width={10} height={10} style={{ marginRight: 3 }} />}
            <Text style={styles.entryTime}>{endTime}</Text>
          </Pressable>
        ) : (
          <Text style={styles.entryTimeDash}>---</Text>
        )}
      </View>


    </View>
  );
});

/* =======================================================
    ROW COMPONENT — used by flat-list and activities view
======================================================= */
const Row = memo(
  ({ item, onEdit, orientation, inCard, hideActivity, flagged, isLocked }) => {
    const duration = calcDuration(item?.start_time, item?.end_time);
    const canEditTotal = !isLocked && !!item?.start_time;

    return (
    <View style={styles.row}>
      {!inCard && (
        <View style={styles.colWO(orientation)}>
          <Text style={styles.woText}>
            #{item?.is_started_workflow ? (item?.work_order_workflow_id || item?.work_order_id) : (item?.work_order_interface_number || item?.work_order_id)}
          </Text>
          <Text style={styles.woText}>{item?.is_started_workflow ? (item?.workflow_name || "") : (item?.work_order_name || "")}</Text>
        </View>
      )}

      {!hideActivity && (
        <View style={styles.colActivity(orientation)}>
          <Text style={styles.activityText}>{item?.status || ''}</Text>
        </View>
      )}

      <Pressable
        testID={labor_test_ids.labor_time_sheet_start_time}
        accessible={true}
        accessibilityLabel={labor_test_ids.labor_time_sheet_start_time}
        onPress={() => onEdit(item, "START")}
        disabled={!item?.start_time}
        style={[styles.timeCol, flagged && styles.timeColFlagged]}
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
        disabled={!item?.end_time}
        style={[styles.timeCol, { marginLeft: 10 }, flagged && styles.timeColFlagged]}
      >
        {item?.end_time ? (
          <Text style={styles.timeText}>{formatTo12Hour(item.end_time)}</Text>
        ) : (
          <Text style={styles.timeText}>---</Text>
        )}
      </Pressable>

      <Pressable
        style={[styles.totalCol, canEditTotal && styles.totalColEditable]}
        onPress={() => canEditTotal && onEdit(item, "TOTAL")}
        disabled={!canEditTotal}
      >
        <Text style={styles.totalColText}>
          {duration ?? "---"}
        </Text>
      </Pressable>
    </View>
    );
  },
  (prev, next) =>
    prev.item === next.item &&
    prev.orientation === next.orientation &&
    prev.inCard === next.inCard &&
    prev.hideActivity === next.hideActivity &&
    prev.flagged === next.flagged &&
    prev.isLocked === next.isLocked
);

/* =======================================================
    MAIN COMPONENT
======================================================= */
export default function LaborTimeSheet({ route, navigation, assignmentId }) {
  const { sono } = route?.params;
  const orientation = HandleModeChange();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedType, setSelectedType] = useState(null);

  const [filterPickerVisible, setFilterPickerVisible] = useState(false);
  const [filterPickerMode, setFilterPickerMode] = useState("time");
  const [filterDate, setFilterDate] = useState(null);
  const [filterTime, setFilterTime] = useState(null);

  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const [typesModalVisible, setTypesModalVisible] = useState(false);
  const [selectedFilterType, setSelectedFilterType] = useState("time");
  const [timeBtnLayout, setTimeBtnLayout] = useState(null);
  const [isLocked, setIsLocked] = useState(true);
  const [alteredRecords, setAlteredRecords] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [flaggedIds, setFlaggedIds] = useState(new Set());
  const [baselineTotalMinutes, setBaselineTotalMinutes] = useState(null);
  const timeBtnRef = useRef(null);
  const [expandedWorkflows, setExpandedWorkflows] = useState(new Set());

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = useCallback(() => {
    fetchData(true);
  }, []);

  const fetchData = async (isRefresh = false) => {
    try {
      isRefresh ? setRefreshing(true) : setLoading(true);
      const network = await InternetConnectionCheck();
      let res = [];
      if (network) {
        const currentTechCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
        const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
        const payload = {
          TechnicianCode: String(currentTechCode),
          SponsorId: sponsor_id,
          WorkOrderId: 0,
          FromDate: new Date().toISOString(),
          ToDate: new Date().toISOString(),
          // HasActivity: true,
        }
        res = await getActivityLines(payload);
      } else {
        res = await fetchLabourTimeSheetFromdb(sono, assignmentId || route?.params?.assignmentId);
      }
      setData(res);
    } catch (err) {

    } finally {
      setLoading(false);
      setRefreshing(false);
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

  const toPickerDuration = useCallback((item) => {
    const d = new Date();
    let minutes = 0;
    if (item?.start_time && item?.end_time) {
      const start = moment.utc(item.start_time);
      const end = moment.utc(item.end_time);
      if (start.isValid() && end.isValid()) {
        let diff = end.diff(start, "minutes");
        if (diff < 0) diff += 24 * 60;
        minutes = diff;
      }
    }
    d.setHours(Math.floor(minutes / 60));
    d.setMinutes(minutes % 60);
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

  const [woSort, setWoSort] = useState(null); // null | 'asc' | 'desc'

  const toggleWoSort = useCallback(() => {
    setWoSort((prev) => (prev === "asc" ? "desc" : "asc"));
  }, []);

  /* ── filtered data ── */
  const filteredData = useMemo(() => {
    if (!filterDate) return data;
    return data.filter(
      (item) => item.start_time && moment(item.start_time).isSame(moment(filterDate), "day")
    );
  }, [data, filterDate]);

  /* ── sorted data (flat view only) ── */
  const sortedData = useMemo(() => {
    if (!woSort) return filteredData;
    return [...filteredData].sort((a, b) => {
      const aVal = String(a.work_order_interface_number || a.work_order_id || "");
      const bVal = String(b.work_order_interface_number || b.work_order_id || "");
      const cmp = aVal.localeCompare(bVal, undefined, { numeric: true });
      return woSort === "asc" ? cmp : -cmp;
    });
  }, [filteredData, woSort]);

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


  const getDisplayedTotalHours = useCallback(() => {
    if (baselineTotalMinutes != null) {
      return `${String(Math.floor(baselineTotalMinutes / 60)).padStart(2, "0")}:${String(baselineTotalMinutes % 60).padStart(2, "0")}`;
    }
    return calculateTotalHours();
  }, [baselineTotalMinutes, calculateTotalHours]);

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
    ({ item }) => (
      <Row
        item={item}
        onEdit={onEdit}
        orientation={orientation}
        flagged={flaggedIds.has(item?.workflow_activity_id)}
        isLocked={isLocked}
      />
    ),
    [onEdit, orientation, flaggedIds, isLocked]
  );

  const getEntryId = (item) => item?.workflow_activity_id;

  const sumDurationMinutes = (items) => {
    let total = 0;
    items.forEach((it) => {
      if (!it.start_time || !it.end_time) return;
      const s = moment(it.start_time);
      const e = moment(it.end_time);
      if (!s.isValid() || !e.isValid()) return;
      let diff = e.diff(s, "minutes");
      if (diff < 0) diff += 24 * 60;
      if (diff > 0) total += diff;
    });
    return total;
  };

  const rangesOverlap = (aStart, aEnd, bStart, bEnd) => {
    if (!aStart || !bStart) return false;
    const FAR_FUTURE = 100;
    const aS = moment(aStart);
    const aE = aEnd ? moment(aEnd) : moment(aStart).add(FAR_FUTURE, "years");
    const bS = moment(bStart);
    const bE = bEnd ? moment(bEnd) : moment(bStart).add(FAR_FUTURE, "years");
    if (!aS.isValid() || !bS.isValid()) return false;
    return aS.isBefore(bE) && bS.isBefore(aE);
  };

  const applyUnlockedEdit = (patch, editedId, newMoment) => {
    const field = selectedType === "START" ? "start_time" : "end_time";
    patch(editedId, { [field]: newMoment.toISOString() });

    const patchedItems = filteredData.map((item) =>
      getEntryId(item) === editedId ? { ...item, [field]: newMoment.toISOString() } : item
    );
    const editedItem = patchedItems.find((item) => getEntryId(item) === editedId);

    const overlapping = new Set();
    patchedItems.forEach((item) => {
      const id = getEntryId(item);
      if (id === editedId) return;
      if (rangesOverlap(editedItem?.start_time, editedItem?.end_time, item.start_time, item.end_time)) {
        overlapping.add(id);
      }
    });
    setFlaggedIds(overlapping);

    // the first time we drift out of sync, remember the total we need to get back to
    const baseline = baselineTotalMinutes ?? sumDurationMinutes(filteredData);
    const newTotal = sumDurationMinutes(patchedItems);
    const reconciled = newTotal === baseline;
    setBaselineTotalMinutes(reconciled ? null : baseline);

    // no overlap conflict, so nothing would otherwise indicate the total's now off —
    // tell the user right away instead of leaving them to notice the "Total Hours" bar quietly
    if (!reconciled && overlapping.size === 0) {
      Alert.alert(
        "Total time changed",
        "This change doesn't overlap with any other record, but the sum of all records' total times no longer matches the Total Hours. Edit another record to bring it back in balance."
      );
    }
  };

  const handleTimeConfirm = useCallback(async (time) => {
    try {
      if (!getEntryId(selectedItem)) return;

      if (selectedType === "TOTAL" && !selectedItem.start_time) return;

      const baseTime = selectedType === "START" ? selectedItem.start_time : selectedItem.end_time;
      const picked = moment(time);

      let newMoment;
      if (selectedType === "TOTAL") {
        const durationMinutes = picked.hours() * 60 + picked.minutes();
        newMoment = moment.utc(selectedItem.start_time).add(durationMinutes, "minutes");
      } else {
        newMoment = (baseTime ? moment.utc(baseTime) : moment.utc()).clone().set({
          hour: picked.hours(),
          minute: picked.minutes(),
          second: 0,
          millisecond: 0,
        });
      }
      const editedId = getEntryId(selectedItem);

      /* patches keyed by entry id */
      const patches = new Map();
      const patch = (id, fields) => patches.set(id, { ...(patches.get(id) || {}), ...fields });

      if (!isLocked) {
        applyUnlockedEdit(patch, editedId, newMoment);
      } else {
        const deltaMs = newMoment.diff(moment.utc(baseTime || undefined));
        // total is auto-preserved everywhere in locked mode, nothing needs manual reconciliation
        setFlaggedIds(new Set());
        setBaselineTotalMinutes(null);
        data.forEach((item) => {
          const id = getEntryId(item);
          const fields = {};
          if (item.start_time) {
            fields.start_time = id === editedId && selectedType === "START"
              ? newMoment.toISOString()
              : moment(item.start_time).add(deltaMs, "ms").toISOString();
          }
          if (item.end_time) {
            fields.end_time = id === editedId && selectedType === "END"
              ? newMoment.toISOString()
              : moment(item.end_time).add(deltaMs, "ms").toISOString();
          }
          if (Object.keys(fields).length) patch(id, fields);
        });
      }

      const today = moment.utc().format("YYYY-MM-DD");
      const crossesDay = Array.from(patches.values()).some(
        (fields) =>
          (fields.start_time && moment.utc(fields.start_time).format("YYYY-MM-DD") !== today) ||
          (fields.end_time && moment.utc(fields.end_time).format("YYYY-MM-DD") !== today)
      );
      if (crossesDay) {
        Alert.alert(
          "Warning",
          "This change moves one or more records' start/end time outside of today's date."
        );
      }

      const results = await Promise.all(
        Array.from(patches.entries()).map(([id, fields]) => {
          const source = data.find((i) => getEntryId(i) === id);
          const apiObj = {
            // work_order_timesheet_id: source?.work_order_timesheet_id ?? id,
            workflow_activity_id: source?.workflow_activity_id,
            sponsor_id: source?.sponsor_id,
            work_order_id: source?.work_order_id,
            start_time: fields.start_time ? fields.start_time : source?.start_time,
            end_time: fields.end_time ? fields.end_time : source?.end_time,
          };
          return apiObj;
          // return updateTimeSheetasync(apiObj, "TEMP_TOKEN");
        })
      );

      setAlteredRecords((prev) => {
        const merged = new Map(prev.map((r) => [getEntryId(r), r]));
        (results || []).forEach((r) => {
          if (r) merged.set(getEntryId(r), r);
        });
        return Array.from(merged.values());
      });

      

      setData((prev) =>
        prev.map((i) => {
          const id = getEntryId(i);
          if (!patches.has(id)) return i;
          const res = results.find((r) => r && getEntryId(r) === id);
          return { ...i, ...patches.get(id), ...(res || {}) };
        })
      );
      setHasChanges(true);
      // if (patches.size > 0) setHasChanges(true);
    } finally {
      setTimePickerVisible(false);
    }
  }, [selectedItem, selectedType, data, isLocked, filteredData, baselineTotalMinutes]);

  const handleSaveRecords = async () => {
    if (!isLocked && flaggedIds.size > 0) {
      Alert.alert(
        "Overlapping times",
        "Some records' start/end time overlaps with another record. Edit the highlighted (red) records to resolve the overlap before saving."
      );
      return;
    }

    const [dispH, dispM] = getDisplayedTotalHours().split(":").map(Number);
    const displayedMinutes = dispH * 60 + dispM;
    const liveMinutes = sumDurationMinutes(filteredData);
    if (displayedMinutes !== liveMinutes) {
      Alert.alert(
        "Unresolved changes",
        "The total time no longer matches the original total. Edit the affected records to reconcile the total time before saving."
      );
      return;
    }

    setIsSaving(true);
    if (alteredRecords?.length > 0) {
      const payloadObj = alteredRecords
      const data = await ActivityLineUpdate(payloadObj)
    } else {
      Alert.alert('no changes found')
    }
    setHasChanges(false);
    setIsSaving(false);

  }

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.mainView}>
        <Pressable
          testID={labor_test_ids.labor_time_sheet_back}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_time_sheet_back}
          onPress={() => (hasChanges ? setDiscardModalVisible(true) : navigation.goBack())}
          style={styles.backButtonView}
        >
          <ArrowIcon width={28} height={28} />
        </Pressable>

        <View style={styles.headerView}>
          <Text style={styles.headerTextView}>Time Log</Text>
        </View>

        <Pressable style={[styles.editButtonView, {pointerEvents: hasChanges ? 'none' : 'auto'}]} onPress={() => setIsLocked(prev => !prev)}>
          {isLocked ? <LockIcon width={22} height={22} /> : <UnlockIcon width={22} height={22} />}
        </Pressable>

        {hasChanges && (
          isSaving ? (
            <ActivityIndicator size="small" color={Colors.blue7} />
          ) : (
            <Pressable
              style={styles.editButtonView}
              onPress={handleSaveRecords}
            >
              <SaveIcon width={22} height={22} />
            </Pressable>
          )
        )}
      </View>

      <View style={styles.borderLine} />

      {/* Filters — hidden when loading or no data */}
      {!loading && filteredData.length > 0 && (
        <LaborDropdownHeader
          timeBtnRef={timeBtnRef}
          selectedFilterType={selectedFilterType}
          filterDate={filterDate}
          onOpenTypesDropdown={(layout) => {
            setTimeBtnLayout(layout);
            setTypesModalVisible(true);
          }}
          onDatePress={openFilterDatePicker}
          onClearDate={clearFilterDate}
          hasChanges={hasChanges}
        />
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
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            {/* Column headers */}
            <View style={styles.timeLogHeader}>
              <View style={styles.timeLogWOCol}>
                <Text style={styles.headerText}>WO #</Text>
                {/* <Icon name="swap-vertical" size={14} color="#555" style={{ marginLeft: 3 }} */}
                 {/* /> */}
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
                            <Text style={styles.wfName}>
                              #{wo.work_order_interface_number || wo.work_order_id} {' -- '}{wo.work_order_name}
                            </Text>
                            <Text style={styles.totalHrsLabel}>  Total</Text>
                            <Text style={styles.totalHrsValue}>  {wf.totalHrs}</Text>
                          </Pressable>

                          {/* Expanded: date groups */}
                          {isExpanded &&
                            wf.dates.map((dateGroup) => (
                              <View key={dateGroup.date} style={styles.dateGroup}>
                                <Text style={styles.dateGroupText}>{dateGroup.date}</Text>
                                {/* Column headers */}
                              
                                {dateGroup.items.map((item, idx) => (
                                  <TimeEntryRow
                                    key={item.workflow_activity_id ?? idx}
                                    item={item}
                                    onEdit={onEdit}
                                    flagged={flaggedIds.has(item?.workflow_activity_id)}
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

        ) : selectedFilterType === "activities" ? (
          /* ── Activities View ── */
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 80 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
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
                              <Text style={styles.wfName}>
                              #{wo.work_order_interface_number || wo.work_order_id} {' -- '}{wo.work_order_name}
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
                                  flagged={flaggedIds.has(item?.workflow_activity_id)}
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
                {/* <Pressable onPress={toggleWoSort} style={{ flex: 1, flexDirection: "row", alignItems: "center" }}> */}
                <View style={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
                  <Text style={styles.headerText}>WO #</Text>
                </View>
                  {/* <Icon
                    name={woSort === "asc" ? "chevron-up" : woSort === "desc" ? "chevron-down" : "swap-vertical"}
                    size={12}
                    color={woSort ? Colors.PRIMARY : "#aaa"}
                    style={{ marginLeft: 3 }}
                  />
                </Pressable> */}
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
                data={sortedData}
                keyExtractor={(item, index) =>
                  `${item?.work_order_timesheet_id ?? index}-${index}`
                }
                renderItem={renderItem}
                estimatedItemSize={40}
                refreshing={refreshing}
                onRefresh={onRefresh}
                ListEmptyComponent={
                  <View style={styles.emptyView}>
                    <Text style={styles.emptyText}>No data found</Text>
                  </View>
                }
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 80 }}
              />
            </View>
          </>
        )}
      </View>

      {/* Floating total hours bar */}
      {filteredData.length > 0 && (
        <View style={styles.floatingBottom}>
          <Text style={styles.bottomLabel}>Total Hours :</Text>
          <Text style={styles.bottomValue}>{getDisplayedTotalHours()}</Text>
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
        is24Hour={selectedType === "TOTAL"}
        date={
          selectedType === "TOTAL"
            ? toPickerDuration(selectedItem)
            : toPickerDate(selectedType === "START" ? selectedItem?.start_time : selectedItem?.end_time)
        }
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
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },

  separator: { height: 1, backgroundColor: "#ddd" },

  colWO: (orientation) => ({
    flex: orientation === "landscape" ? 1.8 : 1,
    paddingLeft:8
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

  timeColFlagged: {
    borderColor: Colors.red,
  },

  timeText: { fontSize: 12, color: "#333", textAlign: "center" },

  totalCol: {
    width: 55,
    marginLeft: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  totalColEditable: {
    borderWidth: 1,
    borderColor: "#eee",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: "#fafafa",
  },

  totalColText: { fontSize: 11, color: "#555", fontWeight: "600", textAlign: "center" },

  woText: { fontSize: 12, fontWeight: "600", color: Colors.blue7,textDecorationLine:'underline'},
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

  entryTimeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#eee",
    paddingVertical: 2,
    paddingHorizontal: 9,
    borderRadius: 6,
    backgroundColor: "#fafafa",
  },

  entryTimeBtnFlagged: {
    borderColor: Colors.red,
  },

  entryTimeDash: {
    fontSize: 11,
    color: "#aaa",
    textAlign: "center",
    borderWidth: 1,
    borderColor: "#eee",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: "#fafafa",
  },

  entryTime: {
    fontSize: 11,
    color: "#333",
    textAlign: "center",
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
