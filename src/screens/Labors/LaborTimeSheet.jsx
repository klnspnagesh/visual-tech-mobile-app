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
import SaveIcon from "../../assets/Images/save.svg";
import Strings from "../../utils/Strings";
import { HandleModeChange } from "../../utils/OrientationChange";
import { labor_test_ids } from "../../utils/AutomationTestId";
import Icon from "react-native-vector-icons/Ionicons";
import { EDITLABORTIMESHEET, TOP_TABS_NAVIGATION, WORK_ORDER_DETAILS, WORK_FLOW } from "../../utils/constants";
import { SubNavigation } from "../../navigation/SubNavigation";
import LaborTimeSheetTypesModal from "./Modals/LaborTimeSheetTypesModal";
import LaborDropdownHeader from "./LaborDropdownHeader";
import TimeSheetDiscardModal from "./Modals/TimeSheetDiscardModal";
import InternetConnectionCheck from "../../components/molecules/InternetConnectionCheck";
import Loader from "../../utils/Loader";
import { WorkFlowStyles } from "../workflow/WorkFlowStyles";
import { useAuthStore, useLoginDetailsStore } from "../../store/globalStore";
import { useWorkOrderListStore } from "../workorder/Store/WorkOrderListStore";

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
  const status = item?.status;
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

      
    </View>
  );
});

/* =======================================================
    ROW COMPONENT — used by flat-list and activities view
======================================================= */
const Row = memo(
  ({ item, onEdit, orientation, inCard, hideActivity, onWoPress, onWfPress }) => (
    <View style={styles.row}>
      {!inCard && (
        <Pressable
          style={styles.colWO(orientation)}
          onPress={() =>
            item?.is_started_workflow
              ? onWfPress?.(item)
              : onWoPress?.(item?.work_order_id, item?.work_order_interface_number, item?.work_order_name)
          }
        >
          <Text style={styles.woText}>
            #{item?.is_started_workflow ? (item?.work_order_workflow_id || item?.work_order_id) : (item?.work_order_interface_number || item?.work_order_id)}
          </Text>
          <Text style={styles.woText}>
            {item?.is_started_workflow ? (item?.workflow_name || "") : (item?.work_order_name || "")}
          </Text>
        </Pressable>
      )}

      {!hideActivity && (
        <View style={styles.colActivity(orientation)}>
          <Text style={styles.activityText}>{item?.status}</Text>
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
    prev.hideActivity === next.hideActivity &&
    prev.onWoPress === next.onWoPress &&
    prev.onWfPress === next.onWfPress
);

/* =======================================================
    MAIN COMPONENT
======================================================= */
export default function LaborTimeSheet({ route, navigation, assignmentId }) {
  const { sono } = route?.params;
  const orientation = HandleModeChange();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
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
            WorkOrderId: sono,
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

  const navigateToWorkOrder = useCallback((workOrderId, interfaceNumber, woName) => {
    const storeState = useWorkOrderListStore.getState();
    const workorderPreferences = useAuthStore.getState().preferences?.work_order ?? [];

    const listItem = storeState.allWoAssignAndWoIds.find(
      (i) => String(i.woId) === String(workOrderId)
    );
    const assignmentId = listItem?.assignmentId;
    const woMeta = assignmentId ? storeState.workOrdersById?.[assignmentId] : null;
    const assignment = assignmentId ? storeState.assignments?.[assignmentId] : null;
    const customer = assignment?.customerId ? storeState.customersById?.[assignment.customerId] : null;

    navigation.navigate(TOP_TABS_NAVIGATION, {
      sono: workOrderId,
      interfacenumber: interfaceNumber,
      custNo: customer?.id ?? assignment?.customerId,
      customerName: customer?.name ?? '',
      customerDesc: customer?.description ?? '',
      woId: workOrderId,
      custId: customer?.id ?? assignment?.customerId,
      assignmentId,
      cookies: '',
      attachment: [],
      woObject: woMeta ?? {},
      woName: woName ?? '',
      screen: WORK_ORDER_DETAILS,
      workorderPreferences,
    });
  }, [navigation]);

  const navigateToWorkflow = useCallback((item) => {
    const storeState = useWorkOrderListStore.getState();
    const workorderPreferences = useAuthStore.getState().preferences?.work_order ?? [];

    const listItem = storeState.allWoAssignAndWoIds.find(
      (i) => String(i.woId) === String(item.work_order_id)
    );
    const assignmentId = listItem?.assignmentId;
    const woMeta = assignmentId ? storeState.workOrdersById?.[assignmentId] : null;
    const assignment = assignmentId ? storeState.assignments?.[assignmentId] : null;
    const customer = assignment?.customerId ? storeState.customersById?.[assignment.customerId] : null;

    navigation.navigate(TOP_TABS_NAVIGATION, {
      sono: item.work_order_id,
      interfacenumber: item.work_order_interface_number,
      custNo: customer?.id ?? assignment?.customerId,
      customerName: customer?.name ?? '',
      customerDesc: customer?.description ?? '',
      woId: item.work_order_id,
      custId: customer?.id ?? assignment?.customerId,
      assignmentId,
      cookies: '',
      attachment: [],
      woObject: woMeta ?? {},
      woName: item.work_order_name ?? '',
      screen: WORK_FLOW,
      workorderPreferences,
    });
  }, [navigation]);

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
    ({ item }) => <Row item={item} onEdit={onEdit} orientation={orientation} onWoPress={navigateToWorkOrder} onWfPress={navigateToWorkflow} />,
    [onEdit, orientation, navigateToWorkOrder, navigateToWorkflow]
  );

  /* ── grouping key: same WO + workflow + date, mirrors timeLogSections grouping ── */
  const getGroupKey = (item) => ({
    wo: item.work_order_id ?? "unknown",
    wf: item.work_order_workflow_id ?? item.workflow_name ?? "default",
    date: item.start_time ? moment(item.start_time).format("M/DD/YY") : "Unknown",
  });

  const sameGroup = (a, b) => {
    const ka = getGroupKey(a);
    const kb = getGroupKey(b);
    return ka.wo === kb.wo && ka.wf === kb.wf && ka.date === kb.date;
  };

  /* activity rows may not have a work_order_timesheet_id yet (created lazily), fall back to workflow_activity_id */
  const getEntryId = (item) => item?.workflow_activity_id;

  /* ── save edited time, cascading the adjacent record so total time is preserved ── */
  const handleTimeConfirm = useCallback(async (time) => {
    try {
      console.log(getEntryId(selectedItem),selectedType,'urfhuefuefbgefe')
      if (!getEntryId(selectedItem)) return;
console.log('jjjjjjjjjjjjjj')
      const baseTime = selectedType === "START" ? selectedItem.start_time : selectedItem.end_time;
      // stored times encode wall-clock time in the UTC fields (see formatTo12Hour/toPickerDate),
      // so the new value must be built in UTC mode too — building it in local mode and calling
      // toISOString() would shift the instant by the device's timezone offset.
      const picked = moment(time);
      const newMoment = (baseTime ? moment.utc(baseTime) : moment.utc()).clone().set({
        hour: picked.hours(),
        minute: picked.minutes(),
        second: 0,
        millisecond: 0,
      });

      // records in the same WO + workflow + date group, ordered chronologically
      const groupItems = data
        .filter((i) => sameGroup(i, selectedItem))
        .slice()
        .sort((a, b) => {
          if (!a.start_time) return 1;
          if (!b.start_time) return -1;
          return moment(a.start_time).diff(moment(b.start_time));
        });
      const idx = groupItems.findIndex((i) => getEntryId(i) === getEntryId(selectedItem));
      console.log('CASCADE DEBUG', JSON.stringify({
        selected: { id: getEntryId(selectedItem), wo: selectedItem.work_order_id, wf: selectedItem.work_order_workflow_id, start: selectedItem.start_time, end: selectedItem.end_time },
        groupItems: groupItems.map((i) => ({ id: getEntryId(i), wo: i.work_order_id, wf: i.work_order_workflow_id, start: i.start_time, end: i.end_time })),
        idx,
      }));

      /* patches keyed by entry id */
      const patches = new Map();
      const patch = (id, fields) => patches.set(id, { ...(patches.get(id) || {}), ...fields });
      const shiftNeighbor = (neighbor, deltaMs) => {
        if (!neighbor) return;
        // shift whichever of start/end this neighbor has — an in-progress record (still
        // running, no end_time yet) still needs its start_time kept contiguous
        const fields = {};
        if (neighbor.start_time) fields.start_time = moment(neighbor.start_time).add(deltaMs, "ms").toISOString();
        if (neighbor.end_time) fields.end_time = moment(neighbor.end_time).add(deltaMs, "ms").toISOString();
        if (Object.keys(fields).length) patch(getEntryId(neighbor), fields);
      };
      // shift every record on one side of idx (exclusive) by the same delta, so each keeps
      // its own duration while its boundary stays contiguous with the one before/after it
      const shiftRange = (fromIdx, toIdx, step, deltaMs) => {
        for (let k = fromIdx; step > 0 ? k <= toIdx : k >= toIdx; k += step) {
          shiftNeighbor(groupItems[k], deltaMs);
        }
      };

      if (idx === -1) {
        // selected item couldn't be located in its own group — apply the direct edit only
        patch(getEntryId(selectedItem), {
          [selectedType === "START" ? "start_time" : "end_time"]: newMoment.toISOString(),
        });
      } else if (selectedType === "START") {
        const oldStart = moment(selectedItem.start_time);
        const newStart = newMoment;
        const deltaMs = newStart.diff(oldStart);

        const ownEnd = selectedItem.end_time ? moment(selectedItem.end_time) : null;
        // start moved past this record's own end -> the whole record must shift to stay valid
        const overflow = !!ownEnd && !newStart.isBefore(ownEnd);

        patch(getEntryId(selectedItem), {
          start_time: newStart.toISOString(),
          ...(overflow ? { end_time: ownEnd.clone().add(deltaMs, "ms").toISOString() } : {}),
        });

        // every earlier record shifts wholesale, all the way back to the first
        if (idx > 0) shiftRange(idx - 1, 0, -1, deltaMs);
        // own end also moved (overflow) -> every later record's boundary moved too, till the last
        if (overflow && idx < groupItems.length - 1) shiftRange(idx + 1, groupItems.length - 1, 1, deltaMs);
      } else {
        const oldEnd = moment(selectedItem.end_time);
        const newEnd = newMoment;
        const deltaMs = newEnd.diff(oldEnd);

        const ownStart = selectedItem.start_time ? moment(selectedItem.start_time) : null;
        // end moved prior to this record's own start -> the whole record must shift to stay valid
        const overflow = !!ownStart && !newEnd.isAfter(ownStart);

        patch(getEntryId(selectedItem), {
          end_time: newEnd.toISOString(),
          ...(overflow ? { start_time: ownStart.clone().add(deltaMs, "ms").toISOString() } : {}),
        });

        // every later record shifts wholesale, all the way through to the last
        if (idx < groupItems.length - 1) shiftRange(idx + 1, groupItems.length - 1, 1, deltaMs);
        // own start also moved (overflow) -> every earlier record's boundary moved too, back to the first
        if (overflow && idx > 0) shiftRange(idx - 1, 0, -1, deltaMs);
      }

      const results = await Promise.all(
        Array.from(patches.entries()).map(([id, fields]) => {
          const source = groupItems.find((i) => getEntryId(i) === id);
          const apiObj = {
            work_order_timesheet_id: source?.work_order_timesheet_id ?? id,
            workflow_activity_id: source?.workflow_activity_id,
            start_time: fields.start_time ? moment(fields.start_time).format("DDMMYYYYHHmm") : null,
            end_time: fields.end_time ? moment(fields.end_time).format("DDMMYYYYHHmm") : null,
          };
          return updateTimeSheetasync(apiObj, "TEMP_TOKEN");
        })
      );

      for (const res of results) {
        if (!res) continue;
        try {
          await updateStartEndTimeinLocalDb(res);
        } catch (e) {
          // local db mirror is best-effort; API is the source of truth
        }
      }

      setData((prev) =>
        prev.map((i) => {
          const id = getEntryId(i);
          if (!patches.has(id)) return i;
          const res = results.find((r) => r && getEntryId(r) === id);
          return { ...i, ...patches.get(id), ...(res || {}) };
        })
      );
      if (patches.size > 0) setHasChanges(true);
    } finally {
      setTimePickerVisible(false);
    }
  }, [selectedItem, selectedType, data]);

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

        <Pressable style={styles.editButtonView}>
          {hasChanges && <SaveIcon width={22} height={22} />}
        </Pressable>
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
                  <Pressable
                    style={styles.timeLogWOCol}
                    onPress={() => navigateToWorkOrder(wo.work_order_id, wo.work_order_interface_number, wo.work_order_name)}
                  >
                    <Text style={styles.woLinkText}>
                      #{wo.work_order_interface_number || wo.work_order_id}
                    </Text>
                    {wo.work_order_name ? (
                      <Text style={styles.woNameText}>{wo.work_order_name}</Text>
                    ) : null}
                  </Pressable>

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
                <Pressable onPress={toggleWoSort} style={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
                  <Text style={styles.headerText}>WO #</Text>
                  <Icon
                    name={woSort === "asc" ? "chevron-up" : woSort === "desc" ? "chevron-down" : "swap-vertical"}
                    size={12}
                    color={woSort ? Colors.PRIMARY : "#aaa"}
                    style={{ marginLeft: 3 }}
                  />
                </Pressable>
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

  timeText: { fontSize: 12, color: "#333", textAlign: "center" },

  totalCol: {
    width: 55,
    marginLeft: 10,
    alignItems: "center",
    justifyContent: "center",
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
    flex: 0.7,
  },

  entryTotalCol: {
    flex: 0.8,
    alignItems: "flex-end",
    paddingRight: 2,
  },

  entryTimeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#eee",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: "#fafafa",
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
