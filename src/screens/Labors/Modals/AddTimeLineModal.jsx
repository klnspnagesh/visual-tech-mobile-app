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

import Colors from '../../../utils/Colors';
import { theme } from '../../../theme';
import { Varaitions } from '../../../utils/constants';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { labor_test_ids } from '../../../utils/AutomationTestId';
import CustomTextInputField from '../../../components/CustomTextInputField';
import DynamicButton from '../../../components/DynamicButton';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CloseSVGIcon from '../../../assets/Images/CloseMain.svg';
import SaveSVGIcon from '../../../assets/Images/save.svg';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import TimeLogIcon from '../../../assets/Images/TimeLog.svg';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import { fetchBasicWorkflowsInfoByServiceOrderId } from '../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { MathTruncStringHandler } from '../../../components/MathTruncHandler';
import { useLoginDetailsStore } from '../../../store/globalStore';
import Strings from '../../../utils/Strings';
import { nowInStoredTimeConvention } from '../laborTotals';
import { getSearchedWoByDatesAsync } from '../../../services/AuthService';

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

const AddTimeLineModal = ({ visible, lineDate, onClose, onAdd }) => {
  const insets = useSafeAreaInsets();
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
        if (seq === searchSeqRef.current) setRemoteError("Couldn't search all work orders.");
      } finally {
        if (seq === searchSeqRef.current) setSearchingRemote(false);
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search, visible]);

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
  };

  const onSubmit = () => {
    if (!startTime) return setError('Choose a start time.');
    if (!endTime) return setError('Choose an end time.');
    const startIso = toStoredIso(day, startTime);
    const endIso = toStoredIso(day, endTime);
    if (!moment(endIso).isAfter(moment(startIso))) {
      return setError('End time must be after the start time.');
    }
    const now = nowInStoredTimeConvention();
    if (moment(endIso).isAfter(now)) {
      return setError("Times can't be in the future.");
    }

    onAdd({
      workflow_activity_id: `new_${Date.now()}`,
      is_new: true,
      sponsor_id: useLoginDetailsStore.getState()?.[Strings.SPONSOR],
      technician_code: technicianCode,
      work_order_id: workOrder.work_order_id,
      work_order_interface_number: workOrder.interface_number,
      work_order_name: workOrder.name,
      work_order_workflow_id: workflow?.work_order_workflow_id ?? null,
      start_time: startIso,
      end_time: endIso,
    });
  };

  const formatTime = (value) => (value ? moment(value).format('h:mm A') : '');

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
            <View style={styles.header}>
              {!isListStep && (
                <Pressable
                  testID={labor_test_ids.labor_add_line_back}
                  accessible={true}
                  accessibilityLabel={labor_test_ids.labor_add_line_back}
                  onPress={() => setStep(STEP_WORK_ORDER)}
                  hitSlop={10}
                  style={styles.backBtn}
                >
                  <ArrowIcon width={theme.iconSize.base} height={theme.iconSize.base} />
                </Pressable>
              )}
              <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
                {isListStep ? 'Select Work Order' : 'New Time Line'}
              </Text>
              <Pressable
                testID={labor_test_ids.labor_add_line_close}
                accessible={true}
                accessibilityLabel={labor_test_ids.labor_add_line_close}
                onPress={handleClose}
                hitSlop={10}
              >
                <CloseIcon width={BTN_ICON_SIZE} height={BTN_ICON_SIZE} />
              </Pressable>
            </View>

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
                        {search.trim()
                          ? 'No work orders match your search.'
                          : 'No assigned work orders.'}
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
                </ScrollView>

                {!!error && (
                  <Text testID={labor_test_ids.labor_add_line_error} style={styles.errorText}>
                    {error}
                  </Text>
                )}

                {/* ===== Footer ===== */}
                <View style={styles.footer}>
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
                </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  backBtn: {
    flexShrink: 0,
    marginRight: 8,
  },
  headerTitle: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
  },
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
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 10,
  },
  errorText: {
    color: Colors.red,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    marginTop: 4,
  },
});
