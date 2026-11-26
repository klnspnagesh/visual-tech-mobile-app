import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Switch } from 'react-native';
import CalendarIcon from '../../../../assets/Images/calendarFilled.svg';
import ClockIcon from '../../../../assets/Images/clock.svg';
import AddIcon from '../../../../assets/Images/AddIcon.svg';
import DeleteIcon from '../../../../assets/Images/Delete.svg';
import CustomTextInputField from '../../../../components/CustomTextInputField';
import DynamicButton from '../../../../components/DynamicButton';
import CustomCheckbox from '../../../../utils/CustomCheckbox';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import { UserMainHeader } from '../utils/UserMainHeader';
import { breakDurationFromDate, breakDurationToDate } from '../utils/breakDuration';
import { user_profile_test_ids } from '../../../../utils/AutomationTestId';
import Loader from '../../../../utils/Loader';
import { WorkFlowStyles } from '../../../workflow/WorkFlowStyles';
import { selectFontScale, selectOsTextScale, useAppScaleStore } from '../../../../theme/scaleStore';
import { combinedTextScale } from '../../../../theme/scaleConfig';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const emptyShift = () => ({ startTime: '', endTime: '', breakMinutes: '', note: '' });

// "09:00" / "9:00 AM" -> minutes since midnight, null when unset/unparseable.
const toMinutes = value => {
  const match = /^(\d{1,2}):(\d{2})\s*([AaPp][Mm])?$/.exec(String(value ?? '').trim());
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const period = match[3]?.toUpperCase();
  if (period) hours = (hours % 12) + (period === 'PM' ? 12 : 0);
  return hours * 60 + parseInt(match[2], 10);
};

// Minutes since midnight -> 24-hour "HH:mm" (the format the picker stores).
const minutesToTime = minutes =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

// Display only: "16:00" -> "4:00 PM" (same style as the web). The stored value
// stays 24-hour "HH:mm", which is what usersetting/add expects.
const formatDisplayTime = value => {
  const minutes = toMinutes(value);
  if (minutes === null) return value ?? '';
  const hours24 = Math.floor(minutes / 60) % 24;
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes % 60).padStart(2, '0')} ${hours24 >= 12 ? 'PM' : 'AM'}`;
};

// The block's own time as a Date for the picker; now when the field is empty.
const timeToDate = value => {
  const minutes = toMinutes(value);
  const date = new Date();
  if (minutes !== null) date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
};

// Indexes of the first two blocks whose [start, end) ranges intersect - same
// check as the web's schedule section. Blocks without both times are skipped.
const findOverlappingPair = shifts => {
  const ranges = shifts.map(shift => ({ start: toMinutes(shift.startTime), end: toMinutes(shift.endTime) }));
  const isValid = r => r.start !== null && r.end !== null && r.end > r.start;
  for (let i = 0; i < ranges.length; i++) {
    if (!isValid(ranges[i])) continue;
    for (let j = i + 1; j < ranges.length; j++) {
      if (!isValid(ranges[j])) continue;
      if (ranges[i].start < ranges[j].end && ranges[j].start < ranges[i].end) return [i, j];
    }
  }
  return null;
};

// About what one of the three Start / End / Break columns needs at the default
// text size. Above it the columns get this much per unit of text scale, so they
// wrap onto their own rows instead of clipping their times; at the default size
// (or smaller) there is no minimum and the row is unchanged.
const SCHEDULE_FIELD_MIN_WIDTH = 96;

// The Break field shares the Start / End clock picker; its value is a length of
// time, not a time of day.
const BREAK_FIELD = 'breakMinutes';

// OLD: Start / End used the calendar icon; all three time fields now use the clock.
// const renderCalendarLogo = () => <CalendarIcon width={theme.iconSize.px18} height={theme.iconSize.px18} />;
const renderClockLogo = () => <ClockIcon width={theme.iconSize.px18} height={theme.iconSize.px18} />;
const NOOP = () => {};

const UserSchedulesScreen = ({ schedule, onChange, expanded, loading, autoClockInEnabled, onAutoClockInChange }) => {
  const [daysExpanded, setDaysExpanded] = useState(true);
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [activeDay, setActiveDay] = useState(null);
  const [activeShiftIndex, setActiveShiftIndex] = useState(null);
  const [activeField, setActiveField] = useState(null);
  const [pickerDate, setPickerDate] = useState(() => new Date());
  const textScale = combinedTextScale(
    useAppScaleStore(selectFontScale),
    useAppScaleStore(selectOsTextScale),
  );
  const scheduleFieldWidth = {
    minWidth: textScale > 1 ? Math.round(SCHEDULE_FIELD_MIN_WIDTH * textScale) : 0,
  };

  const getShifts = day => {
    const shifts = schedule[day]?.shifts;
    return shifts?.length ? shifts : [emptyShift()];
  };

  const openTimePicker = (day, shiftIndex, field) => {
    // Open on the block's current time, not the clock's. A break of 1h 30m opens at 01:30.
    const current = getShifts(day)[shiftIndex]?.[field];
    setPickerDate(field === BREAK_FIELD ? breakDurationToDate(current) : timeToDate(current));
    setActiveDay(day);
    setActiveShiftIndex(shiftIndex);
    setActiveField(field);
    setTimePickerVisible(true);
  };

  const handleTimeConfirm = date => {
    // Start / End: 24-hour "HH:mm" - the format usersetting/fetch returns and usersetting/add expects.
    // Break: the same label the web stores ("1h", "30m", "1h 30m"; "" for 00:00).
    const formatted =
      activeField === BREAK_FIELD
        ? breakDurationFromDate(date)
        : `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    if (activeDay && activeShiftIndex !== null && activeField) {
      updateShift(activeDay, activeShiftIndex, activeField, formatted);
    }
    setTimePickerVisible(false);
    setActiveDay(null);
    setActiveShiftIndex(null);
    setActiveField(null);
  };

  const toggleDay = (day, value) => onChange(day, 'enabled', value);

  const addShift = day => {
    const shifts = schedule[day]?.shifts ?? [];
    onChange(day, 'shifts', [...shifts, emptyShift()]);
    if (!schedule[day]?.enabled) onChange(day, 'enabled', true);
  };

  const removeShift = (day, shiftIndex) => {
    const updated = getShifts(day).filter((_, i) => i !== shiftIndex);
    onChange(day, 'shifts', updated);
    if (updated.length === 0) onChange(day, 'enabled', false);
  };

  const clearDay = day => {
    onChange(day, 'shifts', []);
    onChange(day, 'enabled', false);
  };

  const updateShift = (day, shiftIndex, field, value) => {
    const updated = getShifts(day).map((shift, i) => (i === shiftIndex ? { ...shift, [field]: value } : shift));
    onChange(day, 'shifts', updated);
    const hasData = updated.some(shift => Object.values(shift).some(v => v?.toString().trim()));
    if (hasData && !schedule[day]?.enabled) {
      onChange(day, 'enabled', true);
    }
  };

  // Overlap fixes - same two options the web offers.
  const endFirstBlockEarly = (day, earlierIndex, laterIndex) => {
    const shifts = getShifts(day);
    const laterStart = shifts[laterIndex].startTime;
    onChange(
      day,
      'shifts',
      shifts.map((shift, i) => (i === earlierIndex ? { ...shift, endTime: laterStart } : shift)),
    );
  };

  const mergeIntoOneBlock = (day, indexA, indexB) => {
    const shifts = getShifts(day);
    const blockA = shifts[indexA];
    const blockB = shifts[indexB];
    const merged = {
      startTime: minutesToTime(Math.min(toMinutes(blockA.startTime), toMinutes(blockB.startTime))),
      endTime: minutesToTime(Math.max(toMinutes(blockA.endTime), toMinutes(blockB.endTime))),
      breakMinutes: blockA.breakMinutes || blockB.breakMinutes || '',
      note: blockA.note || blockB.note || '',
    };
    onChange(day, 'shifts', [merged, ...shifts.filter((_, i) => i !== indexA && i !== indexB)]);
  };

  const renderOverlapWarning = (day, [indexA, indexB]) => {
    const shifts = getShifts(day);
    const aFirst = toMinutes(shifts[indexA].startTime) <= toMinutes(shifts[indexB].startTime);
    const earlierIndex = aFirst ? indexA : indexB;
    const laterIndex = aFirst ? indexB : indexA;
    return (
      <View style={styles.overlapBox}>
        <Text style={styles.overlapText}>Time blocks overlap. Choose a fix:</Text>
        <View style={styles.overlapActions}>
          <Pressable
            style={styles.overlapButton}
            onPress={() => endFirstBlockEarly(day, earlierIndex, laterIndex)}
            testID={user_profile_test_ids.schedule_overlap_end_first(day)}
            accessible={true}
            accessibilityLabel={user_profile_test_ids.schedule_overlap_end_first(day)}
          >
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.overlapButtonText}>
              End first block at {formatDisplayTime(shifts[laterIndex].startTime)}
            </Text>
          </Pressable>
          <Pressable
            style={styles.overlapButton}
            onPress={() => mergeIntoOneBlock(day, indexA, indexB)}
            testID={user_profile_test_ids.schedule_overlap_merge(day)}
            accessible={true}
            accessibilityLabel={user_profile_test_ids.schedule_overlap_merge(day)}
          >
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.overlapButtonText}>
              Merge into one block
            </Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const renderShiftCard = (day, shift, shiftIndex, isConflict) => (
    <View key={shiftIndex} style={styles.card}>
      <View style={styles.scheduleRow}>
        <Pressable
          style={[styles.scheduleRowItem, scheduleFieldWidth]}
          onPress={() => openTimePicker(day, shiftIndex, 'startTime')}
          testID={user_profile_test_ids.schedule_start_time_field(day, shiftIndex)}
          accessible={false}
        >
          <CustomTextInputField
            testID={user_profile_test_ids.schedule_start_time_input(day, shiftIndex)}
            label="Start Time"
            placeholder="Select"
            value={formatDisplayTime(shift.startTime)}
            onChangeText={NOOP}
            multiline={false}
            editable={false}
            errorBorder={isConflict}
            rightIconRequire
            LogoComponent={renderClockLogo}
          />
        </Pressable>
        <Pressable
          style={[styles.scheduleRowItem, scheduleFieldWidth]}
          onPress={() => openTimePicker(day, shiftIndex, 'endTime')}
          testID={user_profile_test_ids.schedule_end_time_field(day, shiftIndex)}
          accessible={false}
        >
          <CustomTextInputField
            testID={user_profile_test_ids.schedule_end_time_input(day, shiftIndex)}
            label="End Time"
            placeholder="Select"
            value={formatDisplayTime(shift.endTime)}
            onChangeText={NOOP}
            multiline={false}
            editable={false}
            errorBorder={isConflict}
            rightIconRequire
            LogoComponent={renderClockLogo}
          />
        </Pressable>
        {/* OLD: free-text break input
        <View style={[styles.scheduleRowItem, scheduleFieldWidth]}>
          <CustomTextInputField
            testID={user_profile_test_ids.schedule_break_input(day, shiftIndex)}
            label="Break"
            // Free text like the web ("1h", "30m") - both apps store the same string.
            placeholder="1h"
            value={shift.breakMinutes ?? ''}
            onChangeText={val => updateShift(day, shiftIndex, 'breakMinutes', val)}
            multiline={false}
          />
        </View> */}
        {/* Same clock picker as Start / End, 24-hour: 01:30 is saved as "1h 30m",
            the label the web stores. Older typed values are shown as they are. */}
        <Pressable
          style={[styles.scheduleRowItem, scheduleFieldWidth]}
          onPress={() => openTimePicker(day, shiftIndex, BREAK_FIELD)}
          testID={user_profile_test_ids.schedule_break_field(day, shiftIndex)}
          accessible={false}
        >
          <CustomTextInputField
            testID={user_profile_test_ids.schedule_break_input(day, shiftIndex)}
            label="Break"
            placeholder="Select"
            value={shift.breakMinutes ?? ''}
            onChangeText={NOOP}
            multiline={false}
            editable={false}
            rightIconRequire
            LogoComponent={renderClockLogo}
          />
        </Pressable>
      </View>
      <View style={styles.noteRow}>
        <View style={styles.noteField}>
          <CustomTextInputField
            testID={user_profile_test_ids.schedule_note_input(day, shiftIndex)}
            label="Note"
            placeholder="Add a note"
            value={shift.note ?? ''}
            onChangeText={val => updateShift(day, shiftIndex, 'note', val)}
            multiline
          />
        </View>
        <Pressable
          onPress={() => removeShift(day, shiftIndex)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.deleteButton}
          testID={user_profile_test_ids.schedule_delete_block(day, shiftIndex)}
          accessible={true}
          accessibilityLabel={user_profile_test_ids.schedule_delete_block(day, shiftIndex)}
        >
          <DeleteIcon width={theme.iconSize.px18} height={theme.iconSize.px18} />
        </Pressable>
      </View>
    </View>
  );

  const renderDayRow = day => {
    const dayData = schedule[day] ?? {};
    const overlappingPair = dayData.enabled ? findOverlappingPair(getShifts(day)) : null;
    return (
      <View key={day} style={styles.dayBlock}>
        <View style={styles.dayHeaderRow}>
          <CustomCheckbox
            value={!!dayData.enabled}
            onValueChange={val => toggleDay(day, val)}
            label={day}
            testID={user_profile_test_ids.schedule_day_checkbox(day)}
          />
          <Pressable
            onPress={() => clearDay(day)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.clearDayButton}
            testID={user_profile_test_ids.schedule_clear_day(day)}
            accessible={true}
            accessibilityLabel={user_profile_test_ids.schedule_clear_day(day)}
          >
            <DeleteIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
          </Pressable>
        </View>
        {dayData.enabled && (
          <>
            {getShifts(day).map((shift, index) =>
              renderShiftCard(day, shift, index, !!overlappingPair?.includes(index)),
            )}
            {overlappingPair && renderOverlapWarning(day, overlappingPair)}
            <DynamicButton
              title="Add Time Block"
              Icon={AddIcon}
              onPress={() => addShift(day)}
              btnSizeValue={16}
              style={styles.addTimeBlockButton}
              testID={user_profile_test_ids.schedule_add_time_block(day)}
            />
          </>
        )}
      </View>
    );
  };

  if (!expanded) return null;

  // Same loader as the work order details screen.
  if (loading) {
    return (
      <View style={WorkFlowStyles.loaderStyle}>
        <Loader />
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <UserMainHeader
        Icon={CalendarIcon}
        title="Schedule"
        showAdd={false}
        expanded={daysExpanded}
        onToggle={() => setDaysExpanded(v => !v)}
        rightAccessory={
          <View style={styles.autoClockInRow}>
            <Text style={styles.autoClockInLabel}>Auto Clock In</Text>
            <Switch
              value={!!autoClockInEnabled}
              onValueChange={onAutoClockInChange}
              trackColor={{ true: Colors.blue7 }}
              testID={user_profile_test_ids.schedule_auto_clock_in_switch}
              accessible={true}
              accessibilityLabel={user_profile_test_ids.schedule_auto_clock_in_switch}
            />
          </View>
        }
      />
      {daysExpanded && WEEKDAYS.map(renderDayRow)}

      {timePickerVisible && (
        <DateTimePickerModal
          isVisible={timePickerVisible}
          mode="time"
          date={pickerDate}
          // Break is hours + minutes, so no AM/PM: 24-hour on Android (is24Hour)
          // and iOS (a 24-hour locale).
          is24Hour={activeField === BREAK_FIELD}
          locale={activeField === BREAK_FIELD ? 'en_GB' : undefined}
          onConfirm={handleTimeConfirm}
          onCancel={() => setTimePickerVisible(false)}
        />
      )}
    </View>
  );
};

export default UserSchedulesScreen;

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
  },
  dayBlock: {
    paddingVertical: 8,
  },
  dayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  card: {
    marginTop: 6,
    padding: 8,
    borderRadius: 10,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray5,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  scheduleRow: {
    flexDirection: 'row',
    // Columns drop to the next row once their minWidth (scheduleFieldWidth) no longer fits.
    flexWrap: 'wrap',
    gap: 8,
  },
  scheduleRowItem: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noteField: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  deleteButton: {
    marginTop: 18,
    flexShrink: 0,
  },
  clearDayButton: {
    flexShrink: 0,
  },
  overlapBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.red,
  },
  overlapText: {
    color: Colors.red,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
  },
  overlapActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  overlapButton: {
    // Keeps a long label inside the box so it can shrink to fit.
    maxWidth: '100%',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.blue7,
  },
  overlapButtonText: {
    color: Colors.blue7,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
  },
  addTimeBlockButton: {
    width: '100%',
    marginTop: 8,
  },
  autoClockInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  autoClockInLabel: {
    flexShrink: 1,
    marginRight: 8,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
});
