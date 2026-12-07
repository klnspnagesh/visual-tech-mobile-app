import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  FlatList,
  StyleSheet,
  Keyboard,
  Platform,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import moment from 'moment';
import 'react-native-get-random-values'; // crypto.getRandomValues for uuid
import { v4 as uuidv4 } from 'uuid';

import Colors from '../../../utils/Colors';
import { theme } from '../../../theme';
import { Varaitions } from '../../../utils/constants';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { labor_test_ids } from '../../../utils/AutomationTestId';
import { renameText, useRenamedText } from '../../../Hooks/usePageNames';
import CustomTextInputField from '../../../components/CustomTextInputField';
import DynamicButton from '../../../components/DynamicButton';
import ModalHeader from '../../../components/molecules/ModalHeader';
import DynamicButtonGroup from '../../../components/molecules/DynamicButtonGroup';
import { FormField, FormSelect } from '../../../components/form';
import CloseSVGIcon from '../../../assets/Images/CloseMain.svg';
import SaveSVGIcon from '../../../assets/Images/save.svg';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import TimeLogIcon from '../../../assets/Images/TimeLog.svg';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import { fetchBasicWorkflowsInfoByServiceOrderId } from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { MathTruncStringHandler } from '../../../components/MathTruncHandler';
import { useLoginDetailsStore } from '../../../store/globalStore';
import Strings from '../../../utils/Strings';
import { findOpenItem, nowInStoredTimeConvention } from '../laborTotals';
import { getSearchedWoByDatesAsync } from '../../../services/AuthService';
import { getActivityCodes } from '../../../services/StatusChangeService';

const BTN_ICON_SIZE = 22;

const STEP_WORK_ORDER = 'work_order';
const STEP_DETAILS = 'details';

const Separator = () => <View style={styles.separator} />;
const TimeIcon = () => (
  <TimeLogIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
);

/* The technician's assigned work orders, as loaded into the work order list.
   Lunch tasks, remote previews and completed work orders are left out. */
const readAssignedWorkOrders = () => {
  const { allWoAssignAndWoIdsMaster = [], workOrdersById = {} } =
    useWorkOrderListStore.getState();
  const seen = new Set();
  const list = [];
  allWoAssignAndWoIdsMaster.forEach(({ assignmentId, woId }) => {
    const wo = workOrdersById[assignmentId];
    if (!wo || wo.isTaskLunch || wo.isRemotePreview) return;
    if (Number(wo.status_data?.complete_status) === 1) return;
    const id = MathTruncStringHandler(woId ?? wo.id);
    if (!id || seen.has(String(id))) return;
    seen.add(String(id));
    list.push({
      work_order_id: id,
      // sent as the labor line's assignment_id
      assignment_id: Number(assignmentId) || 0,
      interface_number: wo.interfacenumber || wo.id || id,
      name: wo.name || '',
      status: wo.status || '',
    });
  });
  return list;
};

const SEARCH_DEBOUNCE_MS = 400;
const REMOTE_PAGE_SIZE = 20;

/* A work order from the global search API (VTSWorkOrders/SearchWorkOrderByWorkorderId),
   shaped like a downloaded one. Nothing is downloaded or stored. */
const fromSearchResult = (item) => {
  const id = item?.wo_id ?? item?.interface_number;
  if (!id) return null;
  return {
    work_order_id: MathTruncStringHandler(id),
    interface_number: item.interface_number || id,
    name: item.name || item.customer?.name || '',
    status: item.status || '',
    is_remote: true,
  };
};

const woLabel = (wo) =>
  wo ? `#${wo.interface_number}${wo.name ? ` - ${wo.name}` : ''}` : '';


/* Times are stored as local wall-clock values in UTC form (see formatTo12Hour),
   so a picked hh:mm on the shown day becomes that same hh:mm in UTC. */
const toStoredIso = (day, picked) =>
  moment
    .utc(`${moment(day).format('YYYY-MM-DD')}T${moment(picked).format('HH:mm')}:00.000`)
    .toISOString();

/* Clock In / Clock Out rows mark the shift; they aren't worked time, so a new line
   may sit across them (same grouping test as the Activities view). */
const isClockLine = (line) => /clock/i.test(line?.status || '');

const findOverlappingLines = (lines, technicianCode, startIso, endIso) => {
  if (!Array.isArray(lines)) return [];
  const newStart = moment.utc(startIso);
  const newEnd = moment.utc(endIso);
  const openLine = findOpenItem(lines);
  return lines.filter((line) => {
    if (!line?.start_time || isClockLine(line)) return false;
    // the list is already this technician's; skip anything tagged as someone else's
    if (line.technician_code != null && technicianCode &&
        String(line.technician_code) !== String(technicianCode)) return false;
    const lineStart = moment.utc(line.start_time).startOf('minute');
    if (!lineStart.isValid() || !lineStart.isSame(newStart, 'day')) return false;
    let lineEnd;
    if (line.end_time) lineEnd = moment.utc(line.end_time).startOf('minute');
    else if (line === openLine) lineEnd = nowInStoredTimeConvention();
    else return false;
    if (!lineEnd.isValid()) return false;
    return newStart.isBefore(lineEnd) && lineStart.isBefore(newEnd);
  });
};

/* Auto-adjust: new start/end for an overlapping line so it only touches the new line,
   or null when it can't be trimmed (the new line covers all of it).
   - The new line covers its end: it now ends where the new line starts.
   - The new line covers its start: it now starts where the new line ends.
   - The new line sits inside it: keep the longer side (the other side's time is dropped).
   - A running line (no end time) is never ended; it starts again when the new line ends. */
const suggestAdjustment = (line, isOpen, startIso, endIso) => {
  const newStart = moment.utc(startIso);
  const newEnd = moment.utc(endIso);
  if (isOpen) return { start_time: endIso, end_time: null };
  const lineStart = moment.utc(line.start_time).startOf('minute');
  const lineEnd = moment.utc(line.end_time).startOf('minute');
  const coversStart = !newStart.isAfter(lineStart);
  const coversEnd = !newEnd.isBefore(lineEnd);
  if (coversStart && coversEnd) return null;
  const keepHead = { start_time: line.start_time, end_time: startIso };
  const keepTail = { start_time: endIso, end_time: line.end_time };
  if (coversEnd) return keepHead;
  if (coversStart) return keepTail;
  return newStart.diff(lineStart) >= lineEnd.diff(newEnd) ? keepHead : keepTail;
};

/* When a new line sits inside an existing one, the trim drops one side of it, leaving a
   gap. The line that touched that dropped side is stretched over the gap so no time is lost:
   - tail dropped (line now ends at the new start): the line that started where it used to
     end now starts where the new line ends;
   - head dropped (line now starts at the new end): the line that ended where it used to
     start now ends where the new line starts.
   Returns the neighbour with its stretched times, or null when nothing touched that side. */
const stretchNeighbourOverGap = (lines, technicianCode, line, trimmed, skip, startIso, endIso) => {
  if (!Array.isArray(lines) || !line?.end_time) return null;
  const sameMinute = (a, b) =>
    a && b && moment.utc(a).startOf('minute').isSame(moment.utc(b).startOf('minute'));
  const tailDropped = !sameMinute(trimmed.end_time, line.end_time);
  const headDropped = !sameMinute(trimmed.start_time, line.start_time);
  if (tailDropped === headDropped) return null; // nothing dropped, or not an inside trim
  const isCandidate = (other) =>
    other &&
    other !== line &&
    !skip.has(other) &&
    other.start_time &&
    !isClockLine(other) &&
    !(other.technician_code != null && technicianCode &&
      String(other.technician_code) !== String(technicianCode));
  const endOf = (l) => (l.end_time ? moment.utc(l.end_time) : nowInStoredTimeConvention());
  if (tailDropped) {
    // several can start at that minute (e.g. a zero-length Suspended row); take the first
    const next = lines
      .filter((o) => isCandidate(o) && sameMinute(o.start_time, line.end_time))
      .sort((a, b) => endOf(a).diff(endOf(b)))[0];
    return next ? { ...next, start_time: endIso, __source: next } : null;
  }
  const prev = lines
    .filter((o) => isCandidate(o) && o.end_time && sameMinute(o.end_time, line.start_time))
    .sort((a, b) => moment.utc(b.start_time).diff(moment.utc(a.start_time)))[0];
  return prev ? { ...prev, end_time: startIso, __source: prev } : null;
};

const lineWoLabel = (line) => {
  const number = line?.work_order_interface_number || MathTruncStringHandler(line?.work_order_id);
  return number ? renameText(`work order #${number}`) : 'another line';
};

const formatStoredTime = (iso) => (iso ? moment.utc(iso).format('h:mm A') : 'now');

const AddTimeLineModal = ({
  visible,
  lineDate,
  existingLines = [],
  onClose,
  // adds the line to the list, to be saved with the list's Save
  onAdd,
}) => {
  const insets = useSafeAreaInsets();
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const orientation = HandleModeChange();
  const technicianCode = String(
    useLoginDetailsStore.getState()?.[Strings.TECH_ID] ?? ''
  );

  const [step, setStep] = useState(STEP_WORK_ORDER);
  const [search, setSearch] = useState('');
  const [workOrder, setWorkOrder] = useState(null);
  const [workflow, setWorkflow] = useState(null);
  const [loadingWorkflow, setLoadingWorkflow] = useState(false);
  const [startTime, setStartTime] = useState(null); // Date (only hh:mm used)
  const [endTime, setEndTime] = useState(null);
  const [pickerField, setPickerField] = useState(null); // 'start' | 'end' | null
  const [error, setError] = useState('');
  // existing lines the new line overlaps; shown with Auto-adjust / Fix in list instead of Add
  const [conflicts, setConflicts] = useState([]);

  // Activity codes (middleware /Maintenance/ActivityCode), loaded each time the overlay opens
  const [activityCodes, setActivityCodes] = useState([]);
  const [loadingActivityCodes, setLoadingActivityCodes] = useState(false);
  const [activityCodesError, setActivityCodesError] = useState('');
  const [activityCode, setActivityCode] = useState(null); // { code, description }
  const activityLoadSeqRef = useRef(0);

  const loadActivityCodes = useCallback(async () => {
    const seq = ++activityLoadSeqRef.current;
    setLoadingActivityCodes(true);
    setActivityCodesError('');
    try {
      const codes = await getActivityCodes();
      if (seq !== activityLoadSeqRef.current) return;
      setActivityCodes(codes);
      if (codes.length === 0) setActivityCodesError('No activity codes are set up.');
    } catch (e) {
      if (seq !== activityLoadSeqRef.current) return;
      setActivityCodes([]);
      setActivityCodesError("Couldn't load activity codes.");
    } finally {
      if (seq === activityLoadSeqRef.current) setLoadingActivityCodes(false);
    }
  }, []);

  useEffect(() => {
    if (visible) loadActivityCodes();
  }, [visible, loadActivityCodes]);

  const day = lineDate || new Date();
  const workOrders = useMemo(
    () => (visible ? readAssignedWorkOrders() : []),
    [visible]
  );

  // Global search: work orders matching the typed number that aren't downloaded
  const [remoteResults, setRemoteResults] = useState([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [remoteError, setRemoteError] = useState('');
  const searchSeqRef = useRef(0);

  useEffect(() => {
    const term = search.trim();
    const seq = ++searchSeqRef.current;
    setRemoteResults([]);
    setRemoteError('');
    if (!visible || !term) {
      setSearchingRemote(false);
      return undefined;
    }
    setSearchingRemote(true);
    const timer = setTimeout(async () => {
      try {
        const response = await getSearchedWoByDatesAsync(term, 1, REMOTE_PAGE_SIZE);
        if (seq !== searchSeqRef.current) return; // a newer search replaced this one
        setRemoteResults((response?.data || []).map(fromSearchResult).filter(Boolean));
      } catch (e) {
        if (seq === searchSeqRef.current) setRemoteError(rt("Couldn't search all work orders."));
      } finally {
        if (seq === searchSeqRef.current) setSearchingRemote(false);
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search, visible, rt]);

  const filteredWorkOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return workOrders;
    const local = workOrders.filter(
      (wo) =>
        String(wo.interface_number).toLowerCase().includes(q) ||
        String(wo.name).toLowerCase().includes(q)
    );
    // downloaded matches first, then search results not already listed
    const listed = new Set(local.map((wo) => String(wo.interface_number)));
    return [...local, ...remoteResults.filter((wo) => !listed.has(String(wo.interface_number)))];
  }, [workOrders, search, remoteResults]);

  // Start fresh every time the overlay opens
  useEffect(() => {
    if (!visible) return;
    setStep(STEP_WORK_ORDER);
    setSearch('');
    setWorkOrder(null);
    setWorkflow(null);
    setStartTime(null);
    setEndTime(null);
    setError('');
    setConflicts([]);
    setActivityCode(null);
  }, [visible]);

  const handleClose = () => {
    Keyboard.dismiss();
    onClose?.();
  };

  const onSelectWorkOrder = useCallback(async (wo) => {
    Keyboard.dismiss();
    setWorkOrder(wo);
    setError('');
    setStep(STEP_DETAILS);
    // a search result isn't downloaded, so there are no local workflows to look up
    if (wo.is_remote) {
      setWorkflow(null);
      return;
    }
    // the line always goes on the work order's main (first) workflow
    setLoadingWorkflow(true);
    try {
      const workflows = await fetchBasicWorkflowsInfoByServiceOrderId(wo.work_order_id);
      setWorkflow(workflows?.[0] || null);
    } catch (e) {
      setWorkflow(null);
    } finally {
      setLoadingWorkflow(false);
    }
  }, []);

  const onPickTime = (value) => {
    if (pickerField === 'start') setStartTime(value);
    else if (pickerField === 'end') setEndTime(value);
    setPickerField(null);
    setError('');
    // the overlaps were for the old times; Add checks again
    setConflicts([]);
  };


  const validTimes = () => {
    const fail = (message) => {
      setError(message);
      return null;
    };
    if (!activityCode?.code) return fail('Choose an activity code.');
    if (!startTime) return fail('Choose a start time.');
    if (!endTime) return fail('Choose an end time.');
    const startIso = toStoredIso(day, startTime);
    const endIso = toStoredIso(day, endTime);
    if (!moment(endIso).isAfter(moment(startIso))) {
      return fail('End time must be after the start time.');
    }
    if (moment(endIso).isAfter(nowInStoredTimeConvention())) {
      return fail("Times can't be in the future.");
    }
    return { startIso, endIso };
  };

  const buildLine = ({ startIso, endIso }) => ({
    workflow_activity_id: `new_${Date.now()}`,
    is_new: true,
    sponsor_id: useLoginDetailsStore.getState()?.[Strings.SPONSOR],
    technician_code: technicianCode,
    work_order_id: workOrder.work_order_id,
    // the technician's assignment on this work order; a searched work order has none
    assignment_id: workOrder.assignment_id || 0,
    // made once per line so a retried save sends the same uuid and can't create a duplicate
    uuid: uuidv4(),
    work_order_interface_number: workOrder.interface_number,
    work_order_name: workOrder.name,
    work_order_workflow_id: workflow?.work_order_workflow_id ?? null,
    // sent as the labor line's actcode
    activity_code: activityCode.code,
    start_time: startIso,
    end_time: endIso,
  });

  /* Overlaps are checked here against the lines on screen and offered Auto-adjust / Fix in
     list, for every role. The line is saved with the list's Save, after the edits;
     the create API's own overlap check is the second check there. */
  const onSubmit = () => {
    const times = validTimes();
    if (!times) return;
    const overlapping = findOverlappingLines(existingLines, technicianCode, times.startIso, times.endIso);
    if (overlapping.length > 0) {
      // every role gets Auto-adjust / Fix in list (the list opens time edits for Fix in list)
      setError('');
      return setConflicts(overlapping);
    }
    onAdd(buildLine(times));
  };

  // Trim every overlapping line (see suggestAdjustment), then add the new line
  const onAutoAdjust = () => {
    const times = validTimes();
    if (!times) return;
    const openLine = findOpenItem(existingLines);
    const adjustments = [];
    const trimmedPairs = [];
    const untrimmable = [];
    conflicts.forEach((line) => {
      const next = suggestAdjustment(line, line === openLine, times.startIso, times.endIso);
      if (next) {
        const trimmed = { ...line, ...next };
        adjustments.push(trimmed);
        trimmedPairs.push({ line, trimmed });
      } else untrimmable.push(line);
    });
    if (untrimmable.length > 0) {
      return setError(
        `The new line covers all of your time on ${lineWoLabel(untrimmable[0])} ` +
          `(${formatStoredTime(untrimmable[0].start_time)} - ${formatStoredTime(untrimmable[0].end_time)}), ` +
          "so it can't be trimmed. Use Fix in list, or change the new line's times."
      );
    }
    // close the gap an inside trim leaves by stretching the line next to it
    const touched = new Set(conflicts);
    trimmedPairs.forEach(({ line, trimmed }) => {
      if (line === openLine) return;
      const stretched = stretchNeighbourOverGap(
        existingLines, technicianCode, line, trimmed, touched, times.startIso, times.endIso
      );
      if (!stretched) return;
      touched.add(stretched.__source);
      delete stretched.__source;
      adjustments.push(stretched);
    });
    onAdd(buildLine(times), { adjustments });
  };

  // Add the line as it is; the list highlights the overlaps and Save waits until they're fixed
  const onFixInList = () => {
    const times = validTimes();
    if (!times) return;
    onAdd(buildLine(times), { fixInList: true });
  };

  const formatTime = (value) => (value ? moment(value).format('h:mm A') : '');

  const billableTime = (() => {
    if (!startTime || !endTime) return '';
    const minutes = moment(toStoredIso(day, endTime)).diff(moment(toStoredIso(day, startTime)), 'minutes');
    if (minutes <= 0) return '';
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  })();

  const renderWorkOrder = ({ item }) => (
    <Pressable
      testID={labor_test_ids.labor_add_line_wo_item(item.work_order_id)}
      accessible={true}
      accessibilityLabel={labor_test_ids.labor_add_line_wo_item(item.work_order_id)}
      onPress={() => onSelectWorkOrder(item)}
      android_ripple={{ color: Colors.grey45 }}
      style={styles.woRow}
    >
      <Text style={styles.woTitle} numberOfLines={2} ellipsizeMode="tail">
        {woLabel(item)}
      </Text>
      {!!item.status && (
        <Text style={styles.woSubtitle} numberOfLines={1} ellipsizeMode="tail">
          {item.status}
        </Text>
      )}
    </Pressable>
  );

  // FormSelect options: { value, label, description }
  const activityOptions = useMemo(
    () => activityCodes.map((item) => ({ value: item.code, label: item.code, description: item.description })),
    [activityCodes]
  );

  const isListStep = step === STEP_WORK_ORDER;

  return (
    <Modal
      key={orientation}
      visible={visible}
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'translate-with-padding'}
        style={[styles.backdrop, { paddingTop: insets.top }]}
      >
        <View style={styles.overlay}>
          <TouchableWithoutFeedback
            testID={labor_test_ids.labor_add_line_backdrop}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_add_line_backdrop}
            onPress={Keyboard.dismiss}
          >
            <View style={StyleSheet.absoluteFillObject} />
          </TouchableWithoutFeedback>

          <View style={styles.container(orientation, isListStep)}>
            {/* ===== Header ===== */}
            <ModalHeader
              title={isListStep ? 'Select Work Order' : 'New Time Line'}
              onClose={handleClose}
              closeTestID={labor_test_ids.labor_add_line_close}
              inset={16}
              radius={12}
              left={
                !isListStep ? (
                  <Pressable
                    testID={labor_test_ids.labor_add_line_back}
                    accessible={true}
                    accessibilityLabel={labor_test_ids.labor_add_line_back}
                    onPress={() => setStep(STEP_WORK_ORDER)}
                    hitSlop={10}
                  >
                    <ArrowIcon width={theme.iconSize.base} height={theme.iconSize.base} />
                  </Pressable>
                ) : null
              }
            />

            {isListStep ? (
              /* ── Step 1: work order list ── */
              <>
                <CustomTextInputField
                  testID={labor_test_ids.labor_add_line_search}
                  placeholder="Search work orders"
                  value={search}
                  onChangeText={setSearch}
                  multiline={false}
                />
                <FlatList
                  style={styles.list}
                  data={filteredWorkOrders}
                  keyExtractor={(item) => String(item.work_order_id)}
                  renderItem={renderWorkOrder}
                  keyboardShouldPersistTaps="handled"
                  ItemSeparatorComponent={Separator}
                  ListEmptyComponent={
                    searchingRemote ? null : (
                      <Text style={styles.emptyText}>
                        {rt(search.trim()
                          ? 'No work orders match your search.'
                          : 'No assigned work orders.')}
                      </Text>
                    )
                  }
                  ListFooterComponent={
                    searchingRemote ? (
                      <ActivityIndicator
                        testID={labor_test_ids.labor_add_line_search_loading}
                        size="small"
                        color={Colors.blue7}
                        style={styles.searchLoader}
                      />
                    ) : remoteError ? (
                      <Text testID={labor_test_ids.labor_add_line_search_error} style={styles.errorText}>
                        {remoteError}
                      </Text>
                    ) : null
                  }
                />
              </>
            ) : (
              /* ── Step 2: the line's fields in one form ── */
              <>
                <ScrollView
                  style={styles.scrollArea}
                  contentContainerStyle={styles.body}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  {/* Work order: tap to pick a different one */}
                  <Pressable
                    testID={labor_test_ids.labor_add_line_selected_wo}
                    accessible={true}
                    accessibilityLabel={labor_test_ids.labor_add_line_selected_wo}
                    onPress={() => setStep(STEP_WORK_ORDER)}
                  >
                    <CustomTextInputField
                      label="Work Order"
                      required
                      value={woLabel(workOrder)}
                      onChangeText={() => {}}
                      editable={false}
                      multiline={false}
                    />
                  </Pressable>

                  {/* Technician — read-only, the logged-in technician */}
                  <CustomTextInputField
                    testID={labor_test_ids.labor_add_line_technician}
                    label="Technician Code"
                    value={technicianCode}
                    onChangeText={() => {}}
                    editable={false}
                    isDisabled
                    multiline={false}
                  />

                  {/* Activity code — sent as the labor line's actcode */}
                  <FormField label="Activity Code" required error={activityCodesError}>
                    <FormSelect
                      testID={labor_test_ids.labor_add_line_activity_code}
                      value={activityCode?.code}
                      options={activityOptions}
                      onChange={(code, option) => {
                        setActivityCode({ code, description: option?.description || '' });
                        setError('');
                      }}
                      placeholder="Select"
                      searchable
                      searchPlaceholder="Search activity codes"
                      isLoading={loadingActivityCodes}
                      disabled={!loadingActivityCodes && activityOptions.length === 0}
                      hasError={!!error && !activityCode}
                      statusBarTranslucent
                    />
                  </FormField>
                  {!loadingActivityCodes && !!activityCodesError && (
                    <DynamicButtonGroup style={styles.retryRow}>
                      <DynamicButton
                        testID={labor_test_ids.labor_add_line_activity_code_retry}
                        title="Retry"
                        onPress={loadActivityCodes}
                      />
                    </DynamicButtonGroup>
                  )}

                  <Pressable
                    testID={labor_test_ids.labor_add_line_start_time}
                    accessible={true}
                    accessibilityLabel={labor_test_ids.labor_add_line_start_time}
                    onPress={() => setPickerField('start')}
                  >
                    <CustomTextInputField
                      label="Start Time"
                      required
                      placeholder="Select"
                      value={formatTime(startTime)}
                      onChangeText={() => {}}
                      editable={false}
                      multiline={false}
                      errorBorder={!!error && !startTime}
                      rightIconRequire
                      LogoComponent={TimeIcon}
                    />
                  </Pressable>

                  <Pressable
                    testID={labor_test_ids.labor_add_line_end_time}
                    accessible={true}
                    accessibilityLabel={labor_test_ids.labor_add_line_end_time}
                    onPress={() => setPickerField('end')}
                  >
                    <CustomTextInputField
                      label="End Time"
                      required
                      placeholder="Select"
                      value={formatTime(endTime)}
                      onChangeText={() => {}}
                      editable={false}
                      multiline={false}
                      errorBorder={!!error && !!startTime && !endTime}
                      rightIconRequire
                      LogoComponent={TimeIcon}
                    />
                  </Pressable>

                  {/* Billable time — read-only, end minus start */}
                  {!!billableTime && (
                    <CustomTextInputField
                      testID={labor_test_ids.labor_add_line_billable_time}
                      label="Billable Time"
                      value={billableTime}
                      onChangeText={() => {}}
                      editable={false}
                      isDisabled
                      multiline={false}
                    />
                  )}

                  {/* Overlap notice — the footer offers Auto-adjust / Fix in list while it shows */}
                  {conflicts.length > 0 && (
                    <View testID={labor_test_ids.labor_add_line_conflict_notice} style={styles.conflictNotice}>
                      <Text style={styles.conflictTitle}>
                        {conflicts.length === 1
                          ? 'This time overlaps your existing time on:'
                          : `This time overlaps ${conflicts.length} of your existing lines:`}
                      </Text>
                      {conflicts.map((line) => (
                        <Text key={String(line.workflow_activity_id)} style={styles.conflictLine}>
                          {`• ${woLabel({
                            interface_number:
                              line.work_order_interface_number || MathTruncStringHandler(line.work_order_id),
                            name: line.work_order_name,
                          })} (${formatStoredTime(line.start_time)} - ${formatStoredTime(line.end_time)})`}
                        </Text>
                      ))}
                      <Text style={styles.conflictHint}>
                        Auto-adjust trims those lines so they end where the new line starts, or
                        start where it ends; any time left over moves to the next line so
                        nothing is lost. Fix in list adds the new line and highlights the
                        overlapping times in red for you to edit before saving.
                      </Text>
                    </View>
                  )}
                </ScrollView>

                {!!error && (
                  <Text testID={labor_test_ids.labor_add_line_error} style={styles.errorText}>
                    {error}
                  </Text>
                )}

                {/* ===== Footer ===== */}
                {conflicts.length > 0 ? (
                  /* Overlap found: resolve here or in the list (the X still cancels) */
                  <DynamicButtonGroup style={styles.footer}>
                    <DynamicButton
                      testID={labor_test_ids.labor_add_line_fix_in_list}
                      title="Fix in list"
                      onPress={onFixInList}
                      loading={loadingWorkflow}
                      disabled={loadingWorkflow}
                    />
                    <DynamicButton
                      testID={labor_test_ids.labor_add_line_auto_adjust}
                      title="Auto-adjust"
                      Icon={SaveSVGIcon}
                      btnSizeValue={BTN_ICON_SIZE}
                      onPress={onAutoAdjust}
                      loading={loadingWorkflow}
                      disabled={loadingWorkflow}
                    />
                  </DynamicButtonGroup>
                ) : (
                  <DynamicButtonGroup style={styles.footer}>
                    <DynamicButton
                      testID={labor_test_ids.labor_add_line_cancel}
                      title="Cancel"
                      Icon={CloseSVGIcon}
                      btnSizeValue={BTN_ICON_SIZE}
                      onPress={handleClose}
                    />
                    <DynamicButton
                      testID={labor_test_ids.labor_add_line_submit}
                      title="Add"
                      Icon={SaveSVGIcon}
                      btnSizeValue={BTN_ICON_SIZE}
                      onPress={onSubmit}
                      loading={loadingWorkflow}
                      disabled={loadingWorkflow}
                    />
                  </DynamicButtonGroup>
                )}
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>

      <DateTimePickerModal
        isVisible={!!pickerField}
        mode="time"
        is24Hour={false}
        date={(pickerField === 'start' ? startTime : endTime) || startTime || new Date()}
        onConfirm={onPickTime}
        onCancel={() => setPickerField(null)}
      />
    </Modal>
  );
};

export default AddTimeLineModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 20,
  },
  // the list step gets a fixed share of the screen so it doesn't jump while searching
  container: (orientation, isListStep) => ({
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    ...(isListStep ? { height: '70%' } : { maxHeight: '70%' }),
    overflow: 'hidden',
    elevation: 12,
  }),
  list: {
    flex: 1,
    marginTop: 8,
  },
  woRow: {
    minHeight: theme.hitTarget,
    justifyContent: 'center',
    paddingVertical: 10,
  },
  woTitle: {
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.bold,
    color: Colors.blue7,
  },
  woSubtitle: {
    marginTop: 2,
    fontSize: theme.fontSize.xs,
    color: Colors.gray2,
  },
  searchLoader: {
    paddingVertical: 16,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.gray5,
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 24,
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
  },
  scrollArea: {
    flexGrow: 0,
    flexShrink: 1,
  },
  body: {
    paddingBottom: 8,
    gap: 4,
  },
  footer: {
    marginTop: 10,
  },
  retryRow: {
    marginTop: 4,
  },
  conflictNotice: {
    marginTop: 8,
    padding: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.red,
    borderRadius: 8,
    backgroundColor: Colors.white,
  },
  conflictTitle: {
    color: Colors.red,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
  },
  conflictLine: {
    color: Colors.black3,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
  },
  conflictHint: {
    marginTop: 4,
    color: Colors.gray2,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
  },
  errorText: {
    color: Colors.red,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    marginTop: 4,
  },
});
