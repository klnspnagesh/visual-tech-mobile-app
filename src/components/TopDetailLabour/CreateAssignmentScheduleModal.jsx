import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
  ScrollView,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import moment from 'moment';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import { notesTagsTypes, Varaitions } from '../../utils/constants';
import { HandleModeChange } from '../../utils/OrientationChange';
import CustomTextInputField from '../CustomTextInputField';
import DynamicButton from '../DynamicButton';
// import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import CloseSVGIcon from '../../assets/Images/CloseMain.svg';
import SaveSVGIcon from '../../assets/Images/save.svg';
import CalendarIcon from '../../assets/Images/calendarFilled.svg';
import TimeLogIcon from '../../assets/Images/TimeLog.svg';
import { createAssignmentSchedule } from '../../services/StatusChangeService';
import { labor_test_ids } from '../../utils/AutomationTestId';
import ModalHeader from '../molecules/ModalHeader';

const CreateAssignmentScheduleModal = ({
  visible,
  onClose,
  onSave,
  onBeforeSave,
  status,
  technician,
  technicianCode,
  scheduleType,
  scheduleTypeCode = 'WO',
  workOrder,
  interface_number,
}) => {
  const iconSizeValue = 22;
  const insets = useSafeAreaInsets();

  const [time, setTime] = useState(new Date());
  const [date, setDate] = useState(new Date());
  const [workOrderNo, setWorkOrderNo] = useState(String(interface_number ?? ''));
  const [ettc, setEttc] = useState('0');
  const [pickerMode, setPickerMode] = useState(null); // 'time' | 'date' | null
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [ettcError, setEttcError] = useState('');
  const [modalReady, setModalReady] = useState(false);

  const orientation = HandleModeChange();

  useEffect(() => {
    if (visible) {
      setTime(new Date());
      setDate(new Date());
      setWorkOrderNo(String(interface_number ?? ''));
      setEttc('0');
      setSaveError('');
      setEttcError('');
    }
  }, [visible, interface_number]);

  const handleEttcChange = (text) => {
    setEttc(text);
    if (ettcError) setEttcError('');
  };

  const handleCancel = () => {
    Keyboard.dismiss();
    onClose?.();
  };

  const handleSave = async () => {
    Keyboard.dismiss();
    setSaveError('');

    if (!(Number(ettc) > 0)) {
      setEttcError('ETTC must be greater than 0');
      return;
    }
    setEttcError('');
    setSaving(true);
    const payload = {
      assignment_id: 0,
      technician_code: String(technicianCode ?? ''),
      reference_type: notesTagsTypes.work_order,
      reference_id: String(interface_number ?? ''),
      scheduled: moment(date).format('YYYY-MM-DD'),
      schedule_type_code: scheduleTypeCode,
      ettc: Number(ettc) || 0,
      scheduled_time: moment(time).format('HH:mm:ss'),
      status: String(status ?? '').toUpperCase(),
    };
    try {
      if (onBeforeSave) {
        const closedPrevious = await onBeforeSave();
        if (!closedPrevious) {
          setSaveError('Failed to close current assignment. Please try again.');
          setSaving(false);
          return;
        }
      }
      const response = await createAssignmentSchedule(payload);
      await onSave?.(response, payload);
    } catch (error) {
      setSaveError('Failed to save assignment schedule. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handlePickerConfirm = (selected) => {
    if (pickerMode === 'time') setTime(selected);
    else if (pickerMode === 'date') setDate(selected);
    setPickerMode(null);
  };

  return (
    <Modal
      key={orientation}
      visible={visible}
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={handleCancel}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'translate-with-padding'}
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', paddingTop: insets.top }}
      >
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={StyleSheet.absoluteFillObject} />
          </TouchableWithoutFeedback>

          <View style={styles.centerWrapper} onLayout={() => setModalReady(true)}>
            {modalReady && (
              <View style={styles.container(orientation, modalReady)}>
                {/* ===== Header ===== */}
                <ModalHeader
                  title="Create Scheduled Assignment"
                  onClose={handleCancel}
                  closeTestID={labor_test_ids.labor_schedule_modal_close}
                  inset={16}
                  radius={12}
                />
                {/* <View style={styles.header}> */}
                {/*   <Text style={[styles.headerTitle, { fontSize: theme.fontSize.lg }]}> */}
                {/*     Create Scheduled Assignment */}
                {/*   </Text> */}
                {/*   <Pressable */}
                {/*     testID={labor_test_ids.labor_schedule_modal_close} */}
                {/*     accessible={true} */}
                {/*     accessibilityLabel={labor_test_ids.labor_schedule_modal_close} */}
                {/*     onPress={handleCancel} */}
                {/*     hitSlop={10}> */}
                {/*     <CloseIcon width={iconSizeValue} height={iconSizeValue} /> */}
                {/*   </Pressable> */}
                {/* </View> */}

                <ScrollView
                  style={styles.scrollArea}
                  contentContainerStyle={styles.body}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  {/* Time */}
                  <Pressable
                    testID={labor_test_ids.labor_schedule_modal_time}
                    accessible={true}
                    accessibilityLabel={labor_test_ids.labor_schedule_modal_time}
                    onPress={() => setPickerMode('time')}>
                    <CustomTextInputField
                      label="Time"
                      value={moment(time).format('h:mm A')}
                      onChangeText={() => {}}
                      editable={false}
                      multiline={false}
                      rightIconRequire
                      LogoComponent={() => <TimeLogIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />}
                    />
                  </Pressable>

                  {/* Date */}
                  <Pressable
                    testID={labor_test_ids.labor_schedule_modal_date}
                    accessible={true}
                    accessibilityLabel={labor_test_ids.labor_schedule_modal_date}
                    onPress={() => setPickerMode('date')}>
                    <CustomTextInputField
                      label="Date"
                      required
                      value={moment(date).format('MM/DD/YYYY')}
                      onChangeText={() => {}}
                      editable={false}
                      multiline={false}
                      rightIconRequire
                      LogoComponent={() => <CalendarIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />}
                    />
                  </Pressable>

                  {/* ETTC */}
                  {!!ettcError && <Text style={styles.errorText}>{ettcError}</Text>}
                  <CustomTextInputField
                    label="ETTC"
                    value={ettc}
                    onChangeText={handleEttcChange}
                    multiline={false}
                    keyboardType="numeric"
                    errorBorder={!!ettcError}
                    testID={labor_test_ids.labor_schedule_modal_ettc_input}
                  />

                  {/* Work Order — not editable */}
                  <CustomTextInputField
                    testID={labor_test_ids.labor_schedule_modal_work_order}
                    label="Work Order"
                    value={workOrderNo}
                    onChangeText={() => {}}
                    editable={false}
                    isDisabled
                    multiline={false}
                  />

                  {/* Status — dropdown disabled for now, shown as read-only */}
                  <CustomTextInputField
                    testID={labor_test_ids.labor_schedule_modal_status}
                    label="Status"
                    required
                    value={status}
                    onChangeText={() => {}}
                    editable={false}
                    isDisabled
                    multiline={false}
                  />

                  {/* Schedule Type — dropdown disabled for now, shown as read-only */}
                  <CustomTextInputField
                    testID={labor_test_ids.labor_schedule_modal_schedule_type}
                    label="Schedule Type"
                    value={scheduleType}
                    onChangeText={() => {}}
                    editable={false}
                    isDisabled
                    multiline={false}
                  />

                  {/* Technicians — dropdown disabled for now, shown as read-only */}
                  <CustomTextInputField
                    testID={labor_test_ids.labor_schedule_modal_technicians}
                    label="Technicians"
                    required
                    value={technician}
                    onChangeText={() => {}}
                    editable={false}
                    isDisabled
                    multiline={false}
                  />
                </ScrollView>

                {!!saveError && <Text style={styles.errorText}>{saveError}</Text>}

                {/* ===== Footer ===== */}
                <View style={styles.footer}>
                  <DynamicButton
                    testID={labor_test_ids.labor_schedule_modal_cancel}
                    title="Cancel"
                    Icon={CloseSVGIcon}
                    btnSizeValue={iconSizeValue}
                    onPress={handleCancel}
                    disabled={saving}
                  />
                  <DynamicButton
                    testID={labor_test_ids.labor_schedule_modal_save}
                    title="Save"
                    Icon={SaveSVGIcon}
                    btnSizeValue={iconSizeValue}
                    onPress={handleSave}
                    loading={saving}
                    disabled={saving}
                  />
                </View>
              </View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>

      <DateTimePickerModal
        isVisible={!!pickerMode}
        mode={pickerMode ?? 'time'}
        date={pickerMode === 'time' ? time : date}
        onConfirm={handlePickerConfirm}
        onCancel={() => setPickerMode(null)}
      />
    </Modal>
  );
};

export default React.memo(CreateAssignmentScheduleModal);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  centerWrapper: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  container: (orientation, modalReady) => ({
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    maxHeight: '60%',
    overflow: 'hidden',
    elevation: 12,
    opacity: modalReady ? 1 : 0,
  }),
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the container padding so the red bar runs edge to edge.
    marginTop: -16,
    marginHorizontal: -16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  headerTitle: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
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
