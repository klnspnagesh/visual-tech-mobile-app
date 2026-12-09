import React, { useEffect, useState, useCallback, useRef, useMemo } from "react";
import {theme} from '../../theme';
import { View, Text, Pressable } from "react-native";
import Animated, { SlideInRight } from "react-native-reanimated";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import moment from "moment";

import {
  ActivityLineCreate,
  ActivityLineUpdate,
  clockInOut,
  fetchLabourTimeSheetFromdb,
  getActivityLines,
  updateStartEndTimeinLocalDb,
  updateTimeSheetasync,
} from "../../services/StatusChangeService";

import Colors from "../../utils/Colors";
import ArrowIcon from "../../assets/Images/arrow.svg";
import SaveIcon from "../../assets/Images/save.svg";
import { LockIcon, UnlockIcon } from "../../components/atoms/LockIcons";
import ShareIcon from "../../assets/Images/share.svg";
import RNShare from "react-native-share";
import { generateTimeLogPdf } from "./generateTimeLogPdf";
import Strings from "../../utils/Strings";
import { HandleModeChange } from "../../utils/OrientationChange";
import { labor_test_ids } from "../../utils/AutomationTestId";
import { EDITLABORTIMESHEET, TIME_LOG_CREATE_PERMISSION, TIME_LOG_EDIT_PERMISSION, TIME_LOG_VIEW_PERMISSION } from "../../utils/constants";
import { useRolePermission, useRolePermissionsReady } from "../../utils/rolePermissions";
import LaborTimeSheetTypesModal from "./Modals/LaborTimeSheetTypesModal";
import LaborDropdownHeader from "./LaborDropdownHeader";
import TimeSheetDiscardModal from "./Modals/TimeSheetDiscardModal";
import AddTimeLineModal from "./Modals/AddTimeLineModal";
import ShowMessageModal from "../workflow/WorkFlowModals/ShowMessageModal";
import InternetConnectionCheck from "../../components/molecules/InternetConnectionCheck";
import { MathTruncStringHandler } from "../../components/MathTruncHandler";
import { getLocalActivityLinesForToday } from "../../sqlDatabase/LocalDbComponents/localdbTimeSheet";
import EmptyListView from "../../components/molecules/EmptyListView";
import Loader from "../../utils/Loader";
import { WorkFlowStyles } from "../workflow/WorkFlowStyles";
import { useLoginDetailsStore } from "../../store/globalStore";
import {ActivityIndicator} from 'react-native-paper';

import { getStyles, HEADER_SIDE_MIN } from "./LaborTimeSheetStyles";
import LaborTypeTime from "./LaborTypeTime";
import LaborTypeWO from "./LaborTypeWO";
import LaborTypeActivity from "./LaborTypeActivity";
import { useFontSize } from "../../components/FontSizeContext";
import { calculateTotalSeconds, diffSecondsExact } from "./laborTotals";
import Walkthrough from "../../components/organisms/walkthrough/Walkthrough";
import { useWalkthroughTarget } from "../../components/organisms/walkthrough/walkthroughRegistry";
import { LABOR_TIME_SHEET_TOUR_ID, LABOR_TIME_SHEET_WALKTHROUGH_STEPS } from "./LaborTimeSheetWalkthrough";
import LaborTotalHoursText from "./LaborTotalHoursText";

/* The API returns lines in workflow_activity_id order, so a hand-added line (newest id)
   comes back last. Show them by start time instead. The sort is stable, so lines that start
   at the same moment (Clock In, a zero-length Suspended, ...) keep the API's order;
   lines without a start time go last. */
const sortByStartTime = (lines) => {
  if (!Array.isArray(lines)) return [];
  const startMs = (line) => {
    const t = line?.start_time ? moment(line.start_time).valueOf() : NaN;
    return Number.isNaN(t) ? Infinity : t;
  };
  return [...lines].sort((a, b) => {
    const sa = startMs(a);
    const sb = startMs(b);
    return sa === sb ? 0 : sa < sb ? -1 : 1;
  });
};

/* =======================================================
    MAIN COMPONENT
======================================================= */
export default function LaborTimeSheet({ route, navigation }) {
  const { sono, initialFilterType } = route?.params;
  const orientation = HandleModeChange();
  const { fontSize, iconSize } = useFontSize();
  const styles = getStyles(fontSize, iconSize);
  // Without timeLog.edit the times are read-only: no time picker, no lock toggles
  const canEditTimeLog = useRolePermission(TIME_LOG_EDIT_PERMISSION);
  /* "Fix in list" from the + overlay is offered to every role. Until that change is saved, the
     times can be edited (picker only; the lock toggles still need timeLog.edit) so the
     overlap can actually be fixed. */
  const [fixingOverlap, setFixingOverlap] = useState(false);
  const canEditTimes = canEditTimeLog || fixingOverlap;
  // Without timeLog.create there is no "+" (hand-added line), as on web's TimeLogModal.
  const canCreateTimeLog = useRolePermission(TIME_LOG_CREATE_PERMISSION);
  // The entry points (WO details, drawer, file room) hide without timeLog.view; this
  // covers the other ways in (labour strip, deep links). Wait for permissions to load
  // so the pre-load state isn't shown as "denied".
  const canViewTimeLog = useRolePermission(TIME_LOG_VIEW_PERMISSION);
  const permissionsReady = useRolePermissionsReady();
  const timeLogDenied = permissionsReady && !canViewTimeLog;

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  // Width of the header's right-hand icons; the back-button column matches it
  // so the title stays centred while it sits in the row's flow.
  const [headerRightWidth, setHeaderRightWidth] = useState(0);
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
  const [selectedFilterType, setSelectedFilterType] = useState(initialFilterType ?? "work_order");
  const [timeBtnLayout, setTimeBtnLayout] = useState(null);
  const [isLocked, setIsLocked] = useState(true);
  const [isTotalTimeEditable, setIsTotalTimeEditable] = useState(true);
  const [alteredRecords, setAlteredRecords] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [flaggedIds, setFlaggedIds] = useState(new Set());
  const [warningModalVisible, setWarningModalVisible] = useState(false);
  const [totalMismatchModalVisible, setTotalMismatchModalVisible] = useState(false);
  const [messageModal, setMessageModal] = useState({ visible: false, message: "", onOk: null });
  const [baselineTotalSeconds, setBaselineTotalSeconds] = useState(null);
  const timeBtnRef = useRef(null);
  const [expandedWorkflows, setExpandedWorkflows] = useState(new Set());
  const [clockText, setClockText] = useState('');
  const [isClockingIn, setIsClockingIn] = useState(false);
  const clockInLockRef = useRef(false);
  const isShareOpenRef = useRef(false);
  const [addLineVisible, setAddLineVisible] = useState(false);
  // Page tour: share, lock, list and total here; the filters and clock button
  // register in LaborDropdownHeader.
  const shareTourRef = useWalkthroughTarget(LABOR_TIME_SHEET_TOUR_ID, 'share');
  const lockTourRef = useWalkthroughTarget(LABOR_TIME_SHEET_TOUR_ID, 'lock');
  const listTourRef = useWalkthroughTarget(LABOR_TIME_SHEET_TOUR_ID, 'list');
  const totalTourRef = useWalkthroughTarget(LABOR_TIME_SHEET_TOUR_ID, 'total');

  // Fetch once the role can view the time log (also when permissions arrive after mount).
  useEffect(() => {
    if (canViewTimeLog) fetchData();
  }, [canViewTimeLog]);

  const fetchData = async ({ silent = false } = {}) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      const network = await InternetConnectionCheck();
      let res;
      if (network) {
        res = await getActivityLines();
      } else {
        const techCode = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
        res = { data: await getLocalActivityLinesForToday(techCode) };
      }
      setData(sortByStartTime(res?.data));
      setClockText(res?.Clock || '');
    } catch (err) {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    if (hasChanges) return;
    fetchData({ silent: true });
  }, [hasChanges]);

  const formatHMS = (totalSeconds) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handleClockIn = async () => {
    if (clockInLockRef.current) return;
    clockInLockRef.current = true;
    setIsClockingIn(true);
    try {
      await clockInOut(clockText);
      await fetchData();
    } catch (err) {
      console.error('Clock in error:', err);
    } finally {
      clockInLockRef.current = false;
      setIsClockingIn(false);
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
      // floor of the exact duration, matching what the Total column displays before its seconds
      minutes = Math.floor(diffSecondsExact(item.start_time, item.end_time) / 60);
    }
    d.setHours(Math.floor(minutes / 60));
    d.setMinutes(minutes % 60);
    d.setSeconds(0);
    return d;
  }, []);

  const onEdit = useCallback((item, type) => {
    if (!canEditTimes) return;
    setSelectedItem(item);
    setSelectedType(type);
    setTimePickerVisible(true);
  }, [canEditTimes]);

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


  /* ── filtered data ── */
  const filteredData = useMemo(() => {
    let base = data;
    // arriving from work order details (sono set) scopes only the work order view to that work order
    if (sono && selectedFilterType === "work_order") {
      base = base.filter(
        (item) =>
          String(item.work_order_id) === String(sono) ||
          String(item.work_order_interface_number) === String(sono)
      );
    }
    if (!filterDate) return base;
    return base.filter(
      (item) => item.start_time && moment(item.start_time).isSame(moment(filterDate), "day")
    );
  }, [data, filterDate, sono, selectedFilterType]);


  const dataForTotals = useMemo(() => {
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

  /* ── total hours (flat) ── display-only, see calculateTotalSeconds */
  const calculateTotalHours = useCallback(
    () => formatHMS(calculateTotalSeconds(dataForTotals)),
    [dataForTotals],
  );


  /* ── workflow-level hours ── */
  const calcWorkflowHours = useCallback((items) => {
    let totalSeconds = 0;
    items.forEach((item) => {
      if (!item.start_time || !item.end_time) return;
      const diff = diffSecondsExact(item.start_time, item.end_time);
      if (diff > 0) totalSeconds += diff;
    });
    if (!totalSeconds) return "0:00:00";
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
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
          status: item?.status,
          workflow_name: item?.workflow_name || null,
          work_order_workflow_id: item?.work_order_workflow_id,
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
          workflow_name: item?.workflow_name || null,
          status: item?.status,
          work_order_workflow_id: item?.work_order_workflow_id,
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
        status: wo?.status,
        workflow_name: wo?.workflow_name,
        work_order_workflow_id: wo?.work_order_workflow_id,
        workflows: wo.wfOrder.map((wfKey) => {
          const wf = wo.wfMap[wfKey];
          return {
            workflow_id: wf.workflow_id,
            workflow_name: wf.workflow_name,
            totalHrs: calcWorkflowHours(wf.allItems),
            status: wf?.status,
            work_order_workflow_id: wf?.work_order_workflow_id,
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
      const actKey = /clock/i.test(item?.status || '')
        ? "Clock"
        : (item.workflow_name || item.assignment_status || "Unknown");
      if (!groupMap[actKey]) {
        groupMap[actKey] = { activity: actKey, woMap: {}, woOrder: [], activity_code: item?.activity_code, };
        groupOrder.push(actKey);
      }
      const group = groupMap[actKey];

      const woKey = item.work_order_id ?? "unknown";
      if (!group.woMap[woKey]) {
        group.woMap[woKey] = {
          work_order_id: woKey,
          work_order_interface_number: item.work_order_interface_number,
          work_order_name: item.work_order_name,
          status: item?.status,
          workflow_name: item?.workflow_name,
          work_order_workflow_id: item?.work_order_workflow_id,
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
        activity_code: g?.activity_code,
        workOrders: g.woOrder.map((woKey) => {
          const wo = g.woMap[woKey];
          return {
            work_order_id: wo.work_order_id,
            work_order_interface_number: wo.work_order_interface_number,
            work_order_name: wo.work_order_name,
            status: wo?.status,
            workflow_name: wo?.workflow_name,
            work_order_workflow_id: wo?.work_order_workflow_id,
            dates: wo.dateOrder.map((dk) => ({ date: dk, items: wo.dateMap[dk] })),
          };
        }),
      };
    });
  }, [filteredData]);

  const getEntryId = (item) => item?.workflow_activity_id;

  const sumDurationSeconds = (items) => {
    let total = 0;
    items.forEach((it) => {
      if (!it.start_time || !it.end_time) return;
      const diff = diffSecondsExact(it.start_time, it.end_time);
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

  // flaggedIds holds "<id>:start" / "<id>:end" keys so each boundary can be
  // highlighted independently instead of flagging the whole row
  const boundaryKey = (id, field) => `${id}:${field}`;

  const computeBoundaryFlags = (items) => {
    const flags = new Set();

    // any two records whose ranges overlap, regardless of adjacency
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        if (rangesOverlap(items[i].start_time, items[i].end_time, items[j].start_time, items[j].end_time)) {
          const idA = getEntryId(items[i]);
          const idB = getEntryId(items[j]);
          flags.add(boundaryKey(idA, "start"));
          flags.add(boundaryKey(idA, "end"));
          flags.add(boundaryKey(idB, "start"));
          flags.add(boundaryKey(idB, "end"));
        }
      }
    }

    // chronologically adjacent records must join end-to-start with no gap —
    // flag the specific boundary (end of prev / start of next) that doesn't line up
    const chronological = items
      .filter((item) => item.start_time)
      .slice()
      .sort((a, b) => moment(a.start_time).diff(moment(b.start_time)));

    for (let i = 0; i < chronological.length - 1; i++) {
      const prev = chronological[i];
      const next = chronological[i + 1];
      if (!prev.end_time || !next.start_time) continue;
      if (!moment(prev.end_time).isSame(moment(next.start_time))) {
        flags.add(boundaryKey(getEntryId(prev), "end"));
        flags.add(boundaryKey(getEntryId(next), "start"));
      }
    }

    return flags;
  };

  const applyUnlockedEdit = (patch, editedId, newMoment) => {
    const field = selectedType === "START" ? "start_time" : "end_time";
    patch(editedId, { [field]: newMoment.toISOString() });

    const patchedItems = filteredData.map((item) =>
      getEntryId(item) === editedId ? { ...item, [field]: newMoment.toISOString() } : item
    );

    const flags = computeBoundaryFlags(patchedItems);
    setFlaggedIds(flags);

    // the first time we drift out of sync, remember the total we need to get back to
    const baseline = baselineTotalSeconds ?? sumDurationSeconds(filteredData);
    const newTotal = sumDurationSeconds(patchedItems);
    const reconciled = newTotal === baseline;
    setBaselineTotalSeconds(reconciled ? null : baseline);

    // no boundary conflict, so nothing would otherwise indicate the total's now off —
    // tell the user right away instead of leaving them to notice the "Total Hours" bar quietly
    if (!reconciled && flags.size === 0) {
      setTotalMismatchModalVisible(true);
    }
  };

  const handleTimeConfirm = useCallback(async (time) => {
    try {
      if (!getEntryId(selectedItem)) return;

      if (selectedType === "TOTAL" && !selectedItem.start_time) return;

      const baseTime = selectedType === "START" ? selectedItem.start_time : selectedItem.end_time;
      const picked = moment(time);
      const baseMoment = baseTime ? moment.utc(baseTime) : moment.utc();

      let newMoment;
      if (selectedType === "TOTAL") {
        // the picker only offers hour/minute (seeded from the floored duration), so shift end_time
        // by exactly how many minutes the duration changed — seconds are only ever carried along, never reset
        const pickedMinutes = picked.hours() * 60 + picked.minutes();
        const currentMinutes = Math.floor(diffSecondsExact(selectedItem.start_time, selectedItem.end_time) / 60);
        const deltaMinutes = pickedMinutes - currentMinutes;
        newMoment = baseMoment.clone().add(deltaMinutes, "minutes");
      } else {
        // the picker only offers hour/minute, so shift by exactly how many minutes changed —
        // adding the delta (instead of overwriting hour/minute/second) keeps the original seconds intact
        const deltaMinutes = (picked.hours() * 60 + picked.minutes()) - (baseMoment.hours() * 60 + baseMoment.minutes());
        newMoment = baseMoment.clone().add(deltaMinutes, "minutes");
      }
      const editedId = getEntryId(selectedItem);

      /* patches keyed by entry id */
      const patches = new Map();
      const patch = (id, fields) => patches.set(id, { ...(patches.get(id) || {}), ...fields });

      if (!isLocked) {
        applyUnlockedEdit(patch, editedId, newMoment);
      } else {
        const deltaMs = newMoment.diff(baseMoment);
        // total is auto-preserved everywhere in locked mode, nothing needs manual reconciliation
        setFlaggedIds(new Set());
        setBaselineTotalSeconds(null);
        data.forEach((item) => {
          const id = getEntryId(item);
          const fields = {};
          if (item.start_time) {
            fields.start_time = moment(item.start_time).add(deltaMs, "ms").toISOString();
          }
          if (item.end_time) {
            fields.end_time = moment(item.end_time).add(deltaMs, "ms").toISOString();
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
        setWarningModalVisible(true);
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
  }, [selectedItem, selectedType, data, isLocked, filteredData, baselineTotalSeconds]);

  /* ── hand-added time lines ("+" in the filter row) ── */
  const openAddLine = async () => {
    // online only: Save sends the new lines to the create API
    const network = await InternetConnectionCheck();
    if (!network) {
      showAppMessage("No Connection", "Connect to the internet to add a time line.");
      return;
    }
    setAddLineVisible(true);
  };

  // A line from the "+" overlay, saved with the list's Save (edits first, then creates).
  // adjustments: overlapping lines the user chose to auto-adjust, with their trimmed times.
  // fixInList: the line overlaps others and the user will fix those times in the list.
  const handleAddLine = (line, { adjustments = [], fixInList = false } = {}) => {
      setAddLineVisible(false);

      const adjusted = new Map(adjustments.map((a) => [getEntryId(a), a]));
      const applyAdjustments = (items) =>
        items.map((item) => {
          const a = adjusted.get(getEntryId(item));
          return a ? { ...item, start_time: a.start_time, end_time: a.end_time } : item;
        });
      // keep the list chronological so the new line sits where it happened
      const insertSorted = (items) => {
        const idx = items.findIndex(
          (item) => item.start_time && moment(item.start_time).isAfter(moment(line.start_time))
        );
        return idx === -1 ? [...items, line] : [...items.slice(0, idx), line, ...items.slice(idx)];
      };
      const withLine = (items) => insertSorted(applyAdjustments(items));

      setData((prev) => withLine(prev));
      // adjusted lines are saved like any time edit in the list (same shape as handleTimeConfirm)
      setAlteredRecords((prev) => {
        const merged = new Map(prev.map((r) => [getEntryId(r), r]));
        adjustments.forEach((a) => {
          merged.set(getEntryId(a), {
            workflow_activity_id: a.workflow_activity_id,
            sponsor_id: a.sponsor_id,
            work_order_id: a.work_order_id,
            start_time: a.start_time,
            end_time: a.end_time,
          });
        });
        merged.set(getEntryId(line), line);
        return Array.from(merged.values());
      });
      setHasChanges(true);

      // a pending unlocked edit is reconciling against a baseline total; the new
      // line's time and any auto-adjust trims are deliberate, so move the baseline with them
      if (baselineTotalSeconds != null) {
        const trimmedBefore = sumDurationSeconds(data.filter((item) => adjusted.has(getEntryId(item))));
        const trimmedAfter = sumDurationSeconds(adjustments);
        setBaselineTotalSeconds(
          baselineTotalSeconds + sumDurationSeconds([line]) + trimmedAfter - trimmedBefore
        );
      }

      // Fixing in the list means editing single records, and a locked edit shifts every
      // line, so unlock. Then the overlaps show in red and Save waits until they're fixed.
      if (fixInList && isLocked) setIsLocked(false);
      if (fixInList) setFixingOverlap(true);
      // same gap/overlap highlighting an unlocked edit gets
      if (!isLocked || fixInList) {
        setFlaggedIds(computeBoundaryFlags(withLine(filteredData)));
      }
  };

  const showAppMessage = (title, message, onOk) => {
    setMessageModal({
      visible: true,
      message: title && message ? `${title}\n\n${message}` : message || title,
      onOk: onOk || null,
    });
  };

  const handleSaveRecords = async () => {
    if (!isLocked && flaggedIds.size > 0) {
      showAppMessage(
        "Time mismatch",
        "Some records' start/end times don't line up with the adjacent record (gap or overlap). Edit the highlighted (red) times to resolve this before saving."
      );
      return;
    }


    const expectedSeconds = baselineTotalSeconds ?? sumDurationSeconds(dataForTotals);
    const liveSeconds = sumDurationSeconds(dataForTotals);
    if (expectedSeconds !== liveSeconds) {
      showAppMessage(
        "Unresolved changes",
        "The total time no longer matches the original total. Edit the affected records to reconcile the total time before saving."
      );
      return;
    }

    setIsSaving(true);
    try {
      if (alteredRecords?.length > 0) {
        // hand-added lines go to the create call, with their latest times from data
        const newIds = new Set(data.filter((i) => i.is_new).map(getEntryId));
        const newLines = data.filter((i) => newIds.has(getEntryId(i)));
        const updates = alteredRecords.filter((r) => !newIds.has(getEntryId(r)));

        const messages = [];
        if (updates.length > 0) {
          const response = await ActivityLineUpdate(updates);
          messages.push(response?.message || response?.Message || 'Your time entries have been saved successfully.');
          // saved: a failed create below must not resend these
          setAlteredRecords((prev) => prev.filter((r) => newIds.has(getEntryId(r))));
        }

        let failedLines = [];
        let createErrors = {};
        if (newLines.length > 0) {
          const { created, failed, errors } = await ActivityLineCreate(newLines);
          createErrors = errors || {};
          failedLines = newLines.filter((l) => failed.includes(getEntryId(l)));
          if (created.length > 0) {
            messages.push(`${created.length} new time line(s) added.`);
          }
        }

        if (failedLines.length > 0) {
          // refresh to pick up what did save, then put the failed lines back so they can be retried
          await fetchData();
          setData((prev) =>
            [...prev, ...failedLines].sort((a, b) => moment(a.start_time).diff(moment(b.start_time)))
          );
          setAlteredRecords(failedLines);
          setHasChanges(true);
          // the rejected lines are fixed one by one in the list, whatever the role (see fixingOverlap)
          setIsLocked(false);
          setFixingOverlap(true);
          // the server's reason per line (e.g. an overlap), so the technician knows what to change
          const reasons = failedLines.map((l) => {
            const wo = l.work_order_interface_number || MathTruncStringHandler(l.work_order_id);
            const times = `${moment.utc(l.start_time).format('h:mm A')} - ${moment.utc(l.end_time).format('h:mm A')}`;
            const reason = createErrors[getEntryId(l)] || "The server didn't say why.";
            return `• #${wo} (${times}): ${reason}`;
          });
          showAppMessage(
            'Some Lines Not Added',
            [
              ...messages,
              `${failedLines.length} new time line(s) couldn't be added:\n${reasons.join('\n')}`,
              "They're still in the list. Fix the times and tap Save to try again.",
            ].join('\n\n')
          );
        } else {
          showAppMessage('Changes Saved', messages.join('\n\n'), () => fetchData());
          setHasChanges(false);
          setAlteredRecords([]);
          setFixingOverlap(false);
        }
      } else {
        showAppMessage('No Changes to Save', "You haven't made any changes to these time entries.");
      }
    } catch (err) {
      showAppMessage('Save Failed', "We couldn't save your time entries. Please check your connection and try again.");
    } finally {
      setIsSaving(false);
    }

  } 

  // const handleShare = useCallback(async () => {
  //   try {
  //     let pdfData;
  //     if (selectedFilterType === 'work_order') pdfData = timeLogSections;
  //     else if (selectedFilterType === 'activities') pdfData = activitySections;
  //     else pdfData = sortedData;
  //     const filePath = await generateTimeLogPdf(pdfData, filterDate, selectedFilterType);
  //     await RNShare.open({ url: `file://${filePath}`, type: 'application/pdf', failOnCancel: false });
  //   } catch (err) {}
  // }, [selectedFilterType, timeLogSections, activitySections, sortedData, filterDate]);

  const handleShare = useCallback(async () => {
    if (isShareOpenRef.current) {
      return;
    }

    try {
      let pdfData;

      if (selectedFilterType === 'work_order') {
        pdfData = timeLogSections;
      } else if (selectedFilterType === 'activities') {
        pdfData = activitySections;
      } else {
        pdfData = sortedData;
      }

      const filePath = await generateTimeLogPdf(
        pdfData,
        filterDate,
        selectedFilterType,
      );

      isShareOpenRef.current = true;

      await RNShare.open({
        url: `file://${filePath}`,
        type: 'application/pdf',
        failOnCancel: false,
      });
    } catch (err) {
      console.error('Share error:', err);
    } finally {
      isShareOpenRef.current = false;
    }
  }, [
    selectedFilterType,
    timeLogSections,
    activitySections,
    sortedData,
    filterDate,
  ]);

  const handleBackPress = () => {
    if (hasChanges) {
      setDiscardModalVisible(true);
    } else {
      navigation.goBack();
    }
  };

  return (
    <View style={styles.container}>

      {/* Header */}
      {/* Back | title | icons, all in the row's flow so the title sets the
          header's height and can follow the text size like any other header.
          The two sides are kept the same width so the title stays centred. */}
      <View style={styles.mainView}>
        <View style={[styles.headerSide, { width: Math.max(HEADER_SIDE_MIN, headerRightWidth) }]}>
          <Pressable
            testID={labor_test_ids.labor_time_sheet_back}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_time_sheet_back}
            onPress={handleBackPress}
            style={styles.backButtonView}
          >
            <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
          </Pressable>
        </View>

        <View style={styles.headerView}>
          <Text style={styles.headerTextView} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>Time Log</Text>
        </View>

        <View
          style={[styles.headerSide, styles.headerRight]}
          onLayout={e => setHeaderRightWidth(Math.ceil(e.nativeEvent.layout.width))}>
        {filteredData.length > 0 && (
          <Pressable
            ref={shareTourRef}
            testID={labor_test_ids.labor_time_sheet_share}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_time_sheet_share}
            style={styles.editButtonView}
            onPress={handleShare}>
            <ShareIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
          </Pressable>
        )}

        {selectedFilterType === "time" && canEditTimeLog && !timeLogDenied && (
          <Pressable
            ref={lockTourRef}
            testID={labor_test_ids.labor_time_sheet_lock_toggle}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_time_sheet_lock_toggle}
            style={[styles.editButtonView, { pointerEvents: hasChanges ? 'none' : 'auto' }]}
            onPress={() => setIsLocked(prev => !prev)}>
            {isLocked ? <LockIcon width={theme.iconSize.base} height={theme.iconSize.base} /> : <UnlockIcon width={theme.iconSize.base} height={theme.iconSize.base} />}
          </Pressable>
        )}

        {hasChanges && (
          isSaving ? (
            <View style={styles.editButtonView}>
              <ActivityIndicator size={22} color={Colors.blue7} />
            </View>
          ) : (
            <Pressable
              testID={labor_test_ids.labor_time_sheet_save}
              accessible={true}
              accessibilityLabel={labor_test_ids.labor_time_sheet_save}
              style={styles.editButtonView}
              onPress={handleSaveRecords}
            >
              <SaveIcon width={theme.iconSize.base} height={theme.iconSize.base} />
            </Pressable>
          )
        )}
        </View>
      </View>

      <View style={styles.borderLine} />

      {/* Filters — hidden when loading or no data */}
      {!loading && permissionsReady && !timeLogDenied && (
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
          onClockIn={handleClockIn}
          clockText={clockText}
          isClockingIn={isClockingIn}
          // hand-added lines only from the Time view, and only with timeLog.create
          onAddLine={selectedFilterType === "time" && canCreateTimeLog ? openAddLine : undefined}
          walkthroughTourId={LABOR_TIME_SHEET_TOUR_ID}
        />
      )}

      {/* Table */}
      {/* Registered for the tour only while it holds entries, not the loader,
          the empty message or the no-access message. */}
      <View
        ref={
          !timeLogDenied && permissionsReady && !loading && filteredData.length > 0
            ? listTourRef
            : undefined
        }
        collapsable={false}
        style={[styles.tableWrapper, { flex: 1 }]}>
        {timeLogDenied ? (
          <EmptyListView
            message={Strings.TIMELOG_NO_ACCESS}
            testID={labor_test_ids.labor_time_sheet_no_access}
          />
        ) : loading || !permissionsReady ? (
          <View style={WorkFlowStyles.loaderStyle}>
            <Loader />
          </View>
        ) : filteredData.length === 0 ? (
          <EmptyListView message={Strings.NO_DATA_FOUND} />
        ) : selectedFilterType === "work_order" ? (
          <LaborTypeWO
            timeLogSections={timeLogSections}
            expandedWorkflows={expandedWorkflows}
            toggleWorkflow={toggleWorkflow}
            onEdit={onEdit}
            canEdit={canEditTimes}
            flaggedIds={flaggedIds}
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        ) : selectedFilterType === "activities" ? (
          <LaborTypeActivity
            activitySections={activitySections}
            expandedWorkflows={expandedWorkflows}
            toggleWorkflow={toggleWorkflow}
            onEdit={onEdit}
            canEdit={canEditTimes}
            flaggedIds={flaggedIds}
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        ) : (
          <LaborTypeTime
            sortedData={sortedData}
            onEdit={onEdit}
            canEdit={canEditTimes}
            orientation={orientation}
            flaggedIds={flaggedIds}
            isLocked={isLocked}
            isTotalTimeEditable={isTotalTimeEditable}
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        )}
      </View>

      {/* Floating total hours bar(s) */}
      {filteredData?.length > 0 && (
        <View style={styles.floatingRow}>
          {/* {!isLocked && (
            <View style={[styles.floatingBottom, styles.floatingCurrentTotal]}>
              <Text style={styles.bottomLabel}>Current :</Text>
              <Text style={styles.bottomValue}>{calculateTotalHours()}</Text>
            </View>
          )} */}
          {/* flexShrink: the bar stays inside floatingRow at a large text size; the
              label gives way (shrinks to fit) and the running total keeps its size. */}
          <Animated.View ref={totalTourRef} entering={SlideInRight.duration(800)} style={[styles.floatingBottom, styles.shrink]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 }}>
              {!isLocked && canEditTimeLog &&
              (<Pressable
                testID={labor_test_ids.labor_time_sheet_total_lock_toggle}
                accessible={true}
                accessibilityLabel={labor_test_ids.labor_time_sheet_total_lock_toggle}
                onPress={() => setIsTotalTimeEditable(prev => !prev)}>
                {isTotalTimeEditable ? <LockIcon width={theme.iconSize.px18} height={theme.iconSize.px18} color="#fff" /> : <UnlockIcon width={theme.iconSize.px18} height={theme.iconSize.px18} color="#fff" />}
              </Pressable>
              )}
              <Text
                style={[styles.bottomLabel, styles.shrink]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.5}>
                Total Hours
              </Text>
            </View>
            <LaborTotalHoursText
              items={dataForTotals}
              baselineSeconds={baselineTotalSeconds}
              style={styles.bottomValue}
            />
          </Animated.View>
        </View>
      )}

      {/* Filter date picker */}
      {filterPickerVisible && (
        <DateTimePickerModal
          isVisible={filterPickerVisible}
          mode={filterPickerMode}
          is24Hour={false}
          date={filterPickerMode === "time" ? filterTime || new Date() : filterDate || new Date()}
          maximumDate={filterPickerMode === "time" ? undefined : new Date()}
          onCancel={() => setFilterPickerVisible(false)}
          onConfirm={handleFilterConfirm}
          modalPropsIOS={styles.modalPropsIOS}
          pickerStyleIOS={styles.pickerStyleIOS}
          pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
        />
      )}

      {/* Types Modal */}
      {typesModalVisible && (
        <LaborTimeSheetTypesModal
          visible={typesModalVisible}
          selectedType={selectedFilterType}
          anchorLayout={timeBtnLayout}
          onSelect={setSelectedFilterType}
          onClose={() => setTypesModalVisible(false)}
        />
      )}

      {/* Add time line overlay */}
      {addLineVisible && (
        <AddTimeLineModal
          visible={addLineVisible}
          lineDate={filterDate || new Date()}
          // every line on screen (today's, this technician's), including unsaved edits and
          // hand-added lines, so a new line can't overlap any of them on any work order
          existingLines={data}
          onClose={() => setAddLineVisible(false)}
          onAdd={handleAddLine}
        />
      )}

      {/* Discard Modal */}
      {discardModalVisible && (
        <TimeSheetDiscardModal
          isVisible={discardModalVisible}
          onClose={() => setDiscardModalVisible(false)}
          onSave={() => {
            setDiscardModalVisible(false);
            navigation.goBack();
          }}
        />
      )}

      {/* Warning Modal */}
      {warningModalVisible && (
        <ShowMessageModal
          messageModalVisible={warningModalVisible}
          showMessage="This change moves one or more records' start/end time outside of today's date."
          primaryResponseButton="OK"
          handleMessageModal={() => setWarningModalVisible(false)}
        />
      )}

      {/* Total Mismatch Modal */}
      {totalMismatchModalVisible && (
        <ShowMessageModal
          messageModalVisible={totalMismatchModalVisible}
          showMessage="The total time no longer matches Total Hours. Edit another record to bring it back in balance."
          primaryResponseButton="OK"
          handleMessageModal={() => setTotalMismatchModalVisible(false)}
        />
      )}

      {/* Generic Message Modal */}
      {messageModal.visible && (
        <ShowMessageModal
          messageModalVisible={messageModal.visible}
          showMessage={messageModal.message}
          primaryResponseButton="OK"
          handleMessageModal={() => {
            const onOk = messageModal?.onOk;
            setMessageModal({ visible: false, message: "", onOk: null });
            if (onOk) onOk();
          }}
        />
      )}

      {/* Time picker */}
      {timePickerVisible && (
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
      )}

      <Walkthrough
        tourId={LABOR_TIME_SHEET_TOUR_ID}
        steps={LABOR_TIME_SHEET_WALKTHROUGH_STEPS}
        ready={!loading}
      />
    </View>
  );
}
