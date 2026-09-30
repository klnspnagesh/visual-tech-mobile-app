import React, { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet, Switch } from 'react-native';
import CalendarIcon from '../../../../assets/Images/calendarFilled.svg';
import AddIcon from '../../../../assets/Images/AddIcon.svg';
import DeleteIcon from '../../../../assets/Images/Delete.svg';
import CustomTextInputField from '../../../../components/CustomTextInputField';
import DynamicButton from '../../../../components/DynamicButton';
import CustomCheckbox from '../../../../utils/CustomCheckbox';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import { UserMainHeader } from '../utils/UserMainHeader';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const emptyShift = () => ({ startTime: '', endTime: '', breakMinutes: '', note: '' });

const renderCalendarLogo = () => <CalendarIcon width={theme.iconSize.px18} height={theme.iconSize.px18} />;
const NOOP = () => {};

const UserSchedulesScreen = ({ schedule, onChange, expanded, loading, autoClockInEnabled, onAutoClockInChange }) => {
  const [daysExpanded, setDaysExpanded] = useState(true);
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [activeDay, setActiveDay] = useState(null);
  const [activeShiftIndex, setActiveShiftIndex] = useState(null);
  const [activeField, setActiveField] = useState(null);

  const getShifts = day => {
    const shifts = schedule[day]?.shifts;
    return shifts?.length ? shifts : [emptyShift()];
  };

  const openTimePicker = (day, shiftIndex, field) => {
    setActiveDay(day);
    setActiveShiftIndex(shiftIndex);
    setActiveField(field);
    setTimePickerVisible(true);
  };

  const handleTimeConfirm = date => {
    const formatted = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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

  const renderShiftCard = (day, shift, shiftIndex) => (
    <View key={shiftIndex} style={styles.card}>
      <View style={styles.scheduleRow}>
        <Pressable style={styles.scheduleRowItem} onPress={() => openTimePicker(day, shiftIndex, 'startTime')}>
          <CustomTextInputField
            label="Start Time"
            placeholder="Select"
            value={shift.startTime ?? ''}
            onChangeText={NOOP}
            multiline={false}
            editable={false}
            rightIconRequire
            LogoComponent={renderCalendarLogo}
          />
        </Pressable>
        <Pressable style={styles.scheduleRowItem} onPress={() => openTimePicker(day, shiftIndex, 'endTime')}>
          <CustomTextInputField
            label="End Time"
            placeholder="Select"
            value={shift.endTime ?? ''}
            onChangeText={NOOP}
            multiline={false}
            editable={false}
            rightIconRequire
            LogoComponent={renderCalendarLogo}
          />
        </Pressable>
        <View style={styles.scheduleRowItem}>
          <CustomTextInputField
            label="Break"
            placeholder="Mins"
            value={shift.breakMinutes ?? ''}
            onChangeText={val => updateShift(day, shiftIndex, 'breakMinutes', val)}
            keyboardType="numeric"
            multiline={false}
          />
        </View>
      </View>
      <View style={styles.noteRow}>
        <View style={styles.noteField}>
          <CustomTextInputField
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
        >
          <DeleteIcon width={theme.iconSize.px18} height={theme.iconSize.px18} />
        </Pressable>
      </View>
    </View>
  );

  const renderDayRow = day => {
    const dayData = schedule[day] ?? {};
    return (
      <View key={day} style={styles.dayBlock}>
        <View style={styles.dayHeaderRow}>
          <CustomCheckbox
            value={!!dayData.enabled}
            onValueChange={val => toggleDay(day, val)}
            label={day}
          />
          <Pressable
            onPress={() => clearDay(day)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <DeleteIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
          </Pressable>
        </View>
        {dayData.enabled && (
          <>
            {getShifts(day).map((shift, index) => renderShiftCard(day, shift, index))}
            <DynamicButton
              title="Add Time Block"
              Icon={AddIcon}
              onPress={() => addShift(day)}
              btnSizeValue={16}
              style={styles.addTimeBlockButton}
            />
          </>
        )}
      </View>
    );
  };

  if (!expanded) return null;

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.blue7} />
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
            />
          </View>
        }
      />
      {daysExpanded && WEEKDAYS.map(renderDayRow)}

      {timePickerVisible && (
        <DateTimePickerModal
          isVisible={timePickerVisible}
          mode="time"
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
  loaderContainer: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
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
    gap: 8,
  },
  scheduleRowItem: {
    flex: 1,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noteField: {
    flex: 1,
  },
  deleteButton: {
    marginTop: 18,
  },
  addTimeBlockButton: {
    width: '100%',
    marginTop: 8,
  },
  autoClockInRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  autoClockInLabel: {
    marginRight: 8,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
});
