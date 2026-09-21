import React, {useMemo, useState} from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import {Calendar} from 'react-native-calendars';
import moment from 'moment';
import Icon from 'react-native-vector-icons/Ionicons';
import {scale} from '../../../../utils/Responsive';
import Colors from '../../../../utils/Colors';
import {work_order_test_ids} from '../../../../utils/AutomationTestId';

const buildDateRange = (start, end) => {
  const dates = [];
  let cursor = moment(start);
  const last = moment(end);
  while (cursor.isSameOrBefore(last, 'day')) {
    dates.push(cursor.format('YYYY-MM-DD'));
    cursor = cursor.add(1, 'day');
  }
  return dates;
};

const WoCalendarModal = ({visible, onClose, onApply, initialDates = []}) => {
  const {width, height} = useWindowDimensions();
  const isLandscape = width > height;


  const [isApplying, setIsApplying] = useState(false);

  const [periods, setPeriods] = useState(() =>
    [...new Set(initialDates.map(date => moment(date).format('YYYY-MM-DD')))]
      .sort()
      .map(date => ({start: date, end: date})),
  );

  const markedDates = useMemo(() => {
    return periods.reduce((acc, period) => {
      const {start, end} = period;
      if (!end) {
        acc[start] = {
          startingDay: true,
          endingDay: true,
          color: Colors.blue7,
          textColor: Colors.white,
        };
        return acc;
      }
      const days = buildDateRange(start, end);
      days.forEach((date, index) => {
        acc[date] = {
          startingDay: index === 0,
          endingDay: index === days.length - 1,
          color: Colors.blue7,
          textColor: Colors.white,
        };
      });
      return acc;
    }, {});
  }, [periods]);

  const onDayPress = day => {
    const dateStr = day.dateString;

    setPeriods(prev => {
      const last = prev[prev.length - 1];

      if (last && !last.end) {
        if (dateStr === last.start) {
          return prev.slice(0, -1);
        }
        const start = moment(dateStr).isBefore(last.start) ? dateStr : last.start;
        const end = moment(dateStr).isBefore(last.start) ? last.start : dateStr;
        return [...prev.slice(0, -1), {start, end}];
      }

      const existingIndex = prev.findIndex(p =>
        moment(dateStr).isBetween(p.start, p.end, 'day', '[]'),
      );
      if (existingIndex !== -1) {
        return prev.filter((_, i) => i !== existingIndex);
      }

      return [...prev, {start: dateStr, end: null}];
    });
  };

  const handleReset = () => setPeriods([]);

  const totalSelectedDays = useMemo(
    () =>
      periods.reduce((count, period) => {
        if (!period.end) {
          return count + 1;
        }
        return count + buildDateRange(period.start, period.end).length;
      }, 0),
    [periods],
  );

  const handleApply = async () => {
    const dates = [
      ...new Set(
        periods.flatMap(period =>
          period.end ? buildDateRange(period.start, period.end) : [period.start],
        ),
      ),
    ].sort();
    try {
      setIsApplying(true);

      await onApply?.(dates);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View
          style={[
            styles.sheetContainer,
            {maxHeight: isLandscape ? '95%' : '80%', width: '100%'},
          ]}>
          <View style={styles.grabber} />

          <View style={styles.header}>
            <Text style={styles.title}>Select Dates</Text>
            <Pressable
              testID={work_order_test_ids.work_order_list_calendar_close}
              accessible={true}
              accessibilityLabel={work_order_test_ids.work_order_list_calendar_close}
              onPress={onClose}
              disabled={isApplying}
              hitSlop={8}>
              <Icon name="close" size={scale(20)} color={isApplying ? Colors.gray4 : Colors.black3} />
            </Pressable>
          </View>

          <View style={styles.calendarWrapper}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Calendar
                markedDates={markedDates}
                markingType="period"
                onDayPress={onDayPress}
                theme={{
                  selectedDayBackgroundColor: Colors.blue7,
                  todayTextColor: Colors.blue7,
                  arrowColor: Colors.blue7,
                }}
              />
            </ScrollView>
          </View>

          <View style={styles.footer}>
            <Pressable
              style={[styles.resetBtn, isApplying && styles.btnDisabled]}
              onPress={handleReset}
              disabled={isApplying}>
              <Text style={styles.resetText}>Reset</Text>
            </Pressable>
            <Pressable
              style={[styles.applyBtn, isApplying && styles.btnDisabled]}
              onPress={handleApply}
              disabled={isApplying}>
              {isApplying ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <Text style={styles.applyText}>
                  Apply{totalSelectedDays > 0 ? ` (${totalSelectedDays})` : ''}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default React.memo(WoCalendarModal);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: scale(16),
    paddingTop: scale(8),
    paddingBottom: scale(16),
  },
  grabber: {
    alignSelf: 'center',
    width: scale(40),
    height: scale(4),
    borderRadius: 2,
    backgroundColor: Colors.gray4,
    marginBottom: scale(8),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scale(8),
  },
  title: {
    fontSize: scale(18),
    fontWeight: '700',
    color: Colors.black3,
  },
  calendarWrapper: {
    flexShrink: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: scale(16),
    gap: scale(12),
    flexShrink: 0,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  resetBtn: {
    flex: 1,
    height: scale(48),
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.gray4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetText: {
    fontSize: scale(15),
    fontWeight: '600',
    color: Colors.black3,
  },
  applyBtn: {
    flex: 1,
    height: scale(48),
    borderRadius: 24,
    backgroundColor: Colors.blue7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    fontSize: scale(15),
    fontWeight: '600',
    color: Colors.white,
  },
});
